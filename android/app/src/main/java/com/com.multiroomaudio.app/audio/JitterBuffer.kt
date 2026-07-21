package com.multiroomaudio.app.audio

import com.multiroomaudio.app.protocol.AudioPacket
import java.util.TreeMap

class JitterBuffer(private var targetBufferMs: Int = 500) {
    
    private val packetMap = TreeMap<Long, AudioPacket> { seq1, seq2 ->
        compareSequences(seq1, seq2)
    }

    private var expectedSequence: Long = -1
    private var lastFrameDurationNanos: Long = 20_000_000 // Default 20ms
    private var lastReleasedPresentationTime: Long = -1

    // Statistics
    @Volatile var underrunCount = 0
        private set
    @Volatile var packetLossCount = 0
        private set
    @Volatile var latePacketsDropped = 0
        private set
    @Volatile var totalPacketsReceived = 0
        private set

    companion object {
        // Unsigned 32-bit sequence number comparator
        fun compareSequences(seq1: Long, seq2: Long): Int {
            if (seq1 == seq2) return 0
            val diff = (seq1 - seq2) and 0xFFFFFFFFL
            return if (diff < 0x80000000L) 1 else -1
        }
    }

    fun setTargetBufferMs(ms: Int) {
        targetBufferMs = ms
    }

    @Synchronized
    fun reset() {
        packetMap.clear()
        expectedSequence = -1
        lastReleasedPresentationTime = -1
        underrunCount = 0
        packetLossCount = 0
        latePacketsDropped = 0
        totalPacketsReceived = 0
    }

    @Synchronized
    fun addPacket(packet: AudioPacket) {
        totalPacketsReceived++
        
        // If it's a packet from a new epoch/generation, we should clear older packets
        // (Or handled externally by stream epoch checks)
        
        val seq = packet.sequenceNumber
        
        // If we have an active stream and this packet is older than expected, drop it as late
        if (expectedSequence != -1L && compareSequences(seq, expectedSequence) < 0) {
            latePacketsDropped++
            return
        }

        packetMap[seq] = packet
    }

    @Synchronized
    fun getBufferDepthMs(sampleRate: Int, channels: Int): Int {
        if (packetMap.isEmpty()) return 0
        val size = packetMap.size
        // 1 sample = 2 bytes (16-bit). So frame size = channels * 2
        val bytesPerFrame = channels * 2
        var totalBytes = 0
        for (packet in packetMap.values) {
            totalBytes += packet.payloadLength
        }
        val totalSamples = totalBytes / bytesPerFrame
        return (totalSamples * 1000L / sampleRate).toInt()
    }

    // Read the next contiguous packet to play.
    // If the expected packet is missing and its deadline has passed, return a silence packet
    // to preserve timeline sync instead of blocking.
    @Synchronized
    fun readNextPacket(currentHostTimeNanos: Long): AudioPacket? {
        if (packetMap.isEmpty()) {
            if (expectedSequence != -1L) {
                underrunCount++
            }
            return null
        }

        // Initialize expected sequence with the first packet available
        if (expectedSequence == -1L) {
            val first = packetMap.firstEntry()
            expectedSequence = first.key
            lastReleasedPresentationTime = first.value.presentationTimestampNanos
        }

        // 1. Discard any packets in the map that are older than expectedSequence
        while (packetMap.isNotEmpty()) {
            val firstKey = packetMap.firstKey()
            if (compareSequences(firstKey, expectedSequence) < 0) {
                packetMap.remove(firstKey)
                latePacketsDropped++
            } else {
                break
            }
        }

        if (packetMap.isEmpty()) return null

        val firstKey = packetMap.firstKey()
        
        // 2. We have the exact packet we want
        if (firstKey == expectedSequence) {
            val packet = packetMap.remove(firstKey)!!
            expectedSequence = (expectedSequence + 1) and 0xFFFFFFFFL
            lastReleasedPresentationTime = packet.presentationTimestampNanos
            return packet
        }

        // 3. The packet is missing! firstKey > expectedSequence.
        // Check if the expected presentation deadline has passed.
        val expectedPresentationTime = lastReleasedPresentationTime + lastFrameDurationNanos
        
        // If the current time is past the expected presentation time (plus a small safety window),
        // or if our buffer is piling up too much data (overflow prevention),
        // we must insert silence and skip the missing packet.
        if (currentHostTimeNanos >= expectedPresentationTime || packetMap.size > 25) {
            packetLossCount++
            
            // Create a fake silence packet to keep sync aligned
            val sampleRate = 48000 // fallback default
            val channels = 2
            val bytesPerSec = sampleRate * channels * 2
            val silentPayloadSize = ((lastFrameDurationNanos.toDouble() / 1_000_000_000) * bytesPerSec).toInt()
            
            val silencePacket = AudioPacket(
                packetType = AudioPacket.TYPE_SILENCE,
                streamEpoch = -1, // Wildcard epoch
                trackId = -1,
                sequenceNumber = expectedSequence,
                presentationTimestampNanos = expectedPresentationTime,
                payloadLength = silentPayloadSize,
                payload = ByteArray(silentPayloadSize) // Zero-filled bytes
            )
            
            expectedSequence = (expectedSequence + 1) and 0xFFFFFFFFL
            lastReleasedPresentationTime = expectedPresentationTime
            return silencePacket
        }

        // We are missing the packet, but the playback deadline hasn't arrived yet.
        // Wait for it (return null for this tick, we'll try again on next write tick).
        return null
    }
}
