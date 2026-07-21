package com.multiroomaudio.app.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTimestamp
import android.media.AudioTrack
import android.os.Build
import android.util.Log
import com.multiroomaudio.app.protocol.AudioPacket
import java.util.concurrent.atomic.AtomicBoolean

class AudioTrackPlayer(
    private val sampleRate: Int,
    private val channels: Int
) {
    private val TAG = "AudioTrackPlayer"
    private var audioTrack: AudioTrack? = null
    private val isPlaying = AtomicBoolean(false)
    private var basePlaybackRate = sampleRate
    
    // Track stats
    @Volatile var totalFramesWritten: Long = 0
        private set
    @Volatile var driftMs: Int = 0
        private set
    @Volatile var underrunCount: Int = 0
        private set

    // Hardware alignment
    private val audioTimestamp = AudioTimestamp()
    
    init {
        val channelConfig = if (channels == 2) {
            AudioFormat.CHANNEL_OUT_STEREO
        } else {
            AudioFormat.CHANNEL_OUT_MONO
        }
        
        val minBufferSize = AudioTrack.getMinBufferSize(
            sampleRate,
            channelConfig,
            AudioFormat.ENCODING_PCM_16BIT
        )
        
        // Use double or triple buffer size for stability
        val bufferSize = Math.max(minBufferSize, 4 * 1024 * channels)
        
        try {
            audioTrack = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(channelConfig)
                        .build()
                )
                .setBufferSizeInBytes(bufferSize)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .build()
                
            basePlaybackRate = audioTrack?.sampleRate ?: sampleRate
            Log.d(TAG, "AudioTrack initialized: sampleRate=$sampleRate, channels=$channels, bufferSize=$bufferSize")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to initialize AudioTrack", e)
        }
    }

    fun start() {
        try {
            audioTrack?.play()
            isPlaying.set(true)
            Log.d(TAG, "AudioTrack playback started")
        } catch (e: Exception) {
            Log.e(TAG, "Error starting AudioTrack", e)
        }
    }

    fun stop() {
        isPlaying.set(false)
        try {
            audioTrack?.stop()
            audioTrack?.flush()
            totalFramesWritten = 0
            driftMs = 0
            Log.d(TAG, "AudioTrack playback stopped and flushed")
        } catch (e: Exception) {
            Log.e(TAG, "Error stopping AudioTrack", e)
        }
    }

    fun release() {
        isPlaying.set(false)
        try {
            audioTrack?.release()
            audioTrack = null
            Log.d(TAG, "AudioTrack released")
        } catch (e: Exception) {
            Log.e(TAG, "Error releasing AudioTrack", e)
        }
    }

    fun write(data: ByteArray, offset: Int, size: Int): Int {
        val track = audioTrack ?: return -1
        val written = track.write(data, offset, size)
        if (written > 0) {
            // 2 bytes per sample. Stereo (2 channels) = 4 bytes per frame. Mono = 2 bytes per frame.
            val bytesPerFrame = channels * 2
            totalFramesWritten += (written / bytesPerFrame)
        }
        
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            underrunCount = track.underrunCount
        }
        
        return written
    }

    // Get actual hardware position in milliseconds
    fun getActualPlaybackPositionMs(): Long {
        val track = audioTrack ?: return 0
        
        // 1. Try to get high-precision hardware timestamps where supported
        if (track.getTimestamp(audioTimestamp)) {
            val localTimeNanos = System.nanoTime()
            val timeDiffNanos = localTimeNanos - audioTimestamp.nanoTime
            
            // Calculate how many frames have elapsed since the timestamp was taken
            val framesDiff = (timeDiffNanos.toDouble() / 1_000_000_000.0) * sampleRate
            val currentFramePosition = audioTimestamp.framePosition + framesDiff.toLong()
            
            return (currentFramePosition * 1000L) / sampleRate
        }
        
        // 2. Fallback to basic playback head position
        return (track.playbackHeadPosition * 1000L) / sampleRate
    }

    // Adjust playback rate to correct drift
    // expectedPositionMs: what timeline position we SHOULD be playing right now
    // Returns: boolean indicating if an aggressive resync (flush) is required
    fun correctDrift(expectedPositionMs: Long): Boolean {
        val track = audioTrack ?: return false
        val actualPositionMs = getActualPlaybackPositionMs()
        
        // If track hasn't played anything yet, don't correct
        if (actualPositionMs <= 0) return false
        
        val drift = (actualPositionMs - expectedPositionMs).toInt()
        driftMs = drift
        
        val absDrift = Math.abs(drift)
        
        // 1. Critical drift - trigger resync/flush
        if (absDrift > 50) {
            Log.w(TAG, "Critical drift detected: actual=${actualPositionMs}ms, expected=${expectedPositionMs}ms, drift=${drift}ms. Requesting aggressive resync.")
            return true
        }
        
        // 2. Adjust playback speed using a conservative hysteresis model
        // drift > 0 means actual is ahead (playing too fast), slow down.
        // drift < 0 means actual is behind (playing too slow), speed up.
        val targetRate = when {
            absDrift <= 5 -> {
                // Dead band: no change needed
                basePlaybackRate
            }
            drift > 20 -> {
                // Fast: slow down by 0.2%
                (basePlaybackRate * 0.998).toInt()
            }
            drift > 5 -> {
                // Slightly fast: slow down by 0.1%
                (basePlaybackRate * 0.999).toInt()
            }
            drift < -20 -> {
                // Slow: speed up by 0.2%
                (basePlaybackRate * 1.002).toInt()
            }
            else -> { // drift < -5
                // Slightly slow: speed up by 0.1%
                (basePlaybackRate * 1.001).toInt()
            }
        }
        
        try {
            if (track.playbackRate != targetRate) {
                track.playbackRate = targetRate
                Log.v(TAG, "Drift adjusted. Drift: ${drift}ms. Set playbackRate to $targetRate")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to set playback rate", e)
        }
        
        return false
    }

    fun setVolume(volume: Float) {
        audioTrack?.setVolume(volume)
    }

    fun flush() {
        audioTrack?.flush()
    }
}
