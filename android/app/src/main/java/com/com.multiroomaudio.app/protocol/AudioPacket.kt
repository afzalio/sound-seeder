package com.multiroomaudio.app.protocol

import java.nio.ByteBuffer
import java.nio.ByteOrder

class AudioPacket(
    val magic: Short = MAGIC_VAL,
    val version: Byte = PROTOCOL_VERSION,
    val packetType: Byte,
    val streamEpoch: Int,
    val trackId: Int,
    val sequenceNumber: Long, // Use Long to store unsigned 32-bit value cleanly
    val presentationTimestampNanos: Long,
    val payloadLength: Int,
    val payload: ByteArray
) {
    companion object {
        const val MAGIC_VAL: Short = 0x5353.toShort() // 'SS'
        const val PROTOCOL_VERSION: Byte = 1
        
        const val TYPE_AUDIO: Byte = 1
        const val TYPE_SILENCE: Byte = 2
        
        const val HEADER_SIZE = 32 // 2 + 1 + 1 + 4 + 4 + 8 + 8 + 4

        fun encode(packet: AudioPacket): ByteArray {
            val buffer = ByteBuffer.allocate(HEADER_SIZE + packet.payloadLength)
            buffer.order(ByteOrder.BIG_ENDIAN)
            buffer.putShort(packet.magic)
            buffer.put(packet.version)
            buffer.put(packet.packetType)
            buffer.putInt(packet.streamEpoch)
            buffer.putInt(packet.trackId)
            // Store unsigned 32-bit seq as 8-byte long to prevent overflow sign issues
            buffer.putLong(packet.sequenceNumber) 
            buffer.putLong(packet.presentationTimestampNanos)
            buffer.putInt(packet.payloadLength)
            buffer.put(packet.payload, 0, packet.payloadLength)
            return buffer.array()
        }

        fun decode(bytes: ByteArray, length: Int): AudioPacket? {
            if (length < HEADER_SIZE) return null
            
            val buffer = ByteBuffer.wrap(bytes, 0, length)
            buffer.order(ByteOrder.BIG_ENDIAN)
            
            val magic = buffer.short
            if (magic != MAGIC_VAL) return null
            
            val version = buffer.get()
            val packetType = buffer.get()
            val streamEpoch = buffer.getInt()
            val trackId = buffer.getInt()
            val sequenceNumber = buffer.long
            val presentationTimestampNanos = buffer.long
            val payloadLength = buffer.int
            
            if (payloadLength < 0 || payloadLength > (length - HEADER_SIZE)) return null
            
            val payload = ByteArray(payloadLength)
            buffer.get(payload, 0, payloadLength)
            
            return AudioPacket(
                magic, version, packetType, streamEpoch, trackId,
                sequenceNumber, presentationTimestampNanos, payloadLength, payload
            )
        }
    }
}
