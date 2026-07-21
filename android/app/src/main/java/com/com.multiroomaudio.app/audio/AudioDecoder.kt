package com.multiroomaudio.app.audio

import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import android.util.Log
import java.io.IOException
import java.nio.ByteBuffer
import java.nio.ByteOrder

class AudioDecoder(
    private val context: Context,
    private val onFormatNegotiated: (sampleRate: Int, channels: Int) -> Unit,
    private val onPcmDataReady: (data: ByteArray, presentationTimeUs: Long) -> Unit,
    private val onDecodeFinished: () -> Unit
) {
    private val TAG = "AudioDecoder"
    
    private var extractor: MediaExtractor? = null
    private var codec: MediaCodec? = null
    private var decodeThread: Thread? = null
    @Volatile var isDecoding = false
        private set
        
    private val TARGET_SAMPLE_RATE = 48000
    private val TARGET_CHANNELS = 2

    fun startDecoding(fileUriStr: String, startPositionMs: Long = 0) {
        if (isDecoding) {
            stopDecoding()
        }
        
        isDecoding = true
        decodeThread = Thread {
            runDecodeLoop(fileUriStr, startPositionMs)
        }.apply { start() }
    }

    fun stopDecoding() {
        isDecoding = false
        decodeThread?.join(500)
        decodeThread = null
        
        cleanupCodec()
        Log.d(TAG, "Audio decoding stopped")
    }

    private fun cleanupCodec() {
        try {
            codec?.stop()
            codec?.release()
        } catch (e: Exception) {}
        codec = null
        
        try {
            extractor?.release()
        } catch (e: Exception) {}
        extractor = null
    }

    private fun runDecodeLoop(fileUriStr: String, startPositionMs: Long) {
        try {
            extractor = MediaExtractor()
            val uri = Uri.parse(fileUriStr)
            
            // Set content source using ContentResolver
            context.contentResolver.openFileDescriptor(uri, "r")?.use { fd ->
                extractor?.setDataSource(fd.fileDescriptor)
            } ?: throw IOException("Failed to open file descriptor for URI: $fileUriStr")
            
            // Locate audio track
            var trackIndex = -1
            var mime: String? = null
            var format: MediaFormat? = null
            
            val count = extractor?.trackCount ?: 0
            for (i in 0 until count) {
                val f = extractor?.getTrackFormat(i)
                val m = f?.getString(MediaFormat.KEY_MIME)
                if (m != null && m.startsWith("audio/")) {
                    trackIndex = i
                    mime = m
                    format = f
                    break
                }
            }
            
            if (trackIndex == -1 || mime == null || format == null) {
                throw IOException("No audio track found in URI: $fileUriStr")
            }
            
            extractor?.selectTrack(trackIndex)
            
            // Seek if necessary
            if (startPositionMs > 0) {
                extractor?.seekTo(startPositionMs * 1000L, MediaExtractor.SEEK_TO_CLOSEST_SYNC)
            }
            
            // Extract file metadata parameters
            val srcSampleRate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
            val srcChannels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
            Log.d(TAG, "Source File: Mime=$mime, SampleRate=$srcSampleRate, Channels=$srcChannels")
            
            // Configure MediaCodec
            codec = MediaCodec.createDecoderByType(mime)
            codec?.configure(format, null, null, 0)
            codec?.start()
            
            // Communicate negotiated formats to speakers (which will be 48kHz Stereo)
            onFormatNegotiated(TARGET_SAMPLE_RATE, TARGET_CHANNELS)
            
            val info = MediaCodec.BufferInfo()
            var isInputEOS = false
            var isOutputEOS = false
            
            val inputBuffers = codec?.inputBuffers ?: emptyArray()
            val outputBuffers = codec?.outputBuffers ?: emptyArray()
            
            while (isDecoding && !isOutputEOS) {
                // 1. Feed input buffer to MediaCodec
                if (!isInputEOS) {
                    val inputIndex = codec?.dequeueInputBuffer(10000) ?: -1
                    if (inputIndex >= 0) {
                        val inputBuf = inputBuffers[inputIndex]
                        inputBuf.clear()
                        
                        val sampleSize = extractor?.readSampleData(inputBuf, 0) ?: -1
                        val presentationTimeUs = extractor?.sampleTime ?: 0L
                        
                        if (sampleSize < 0) {
                            codec?.queueInputBuffer(
                                inputIndex, 0, 0, 0L,
                                MediaCodec.BUFFER_FLAG_END_OF_STREAM
                            )
                            isInputEOS = true
                        } else {
                            codec?.queueInputBuffer(
                                inputIndex, 0, sampleSize, presentationTimeUs, 0
                            )
                            extractor?.advance()
                        }
                    }
                }
                
                // 2. Retrieve decoded PCM output buffer
                val outputIndex = codec?.dequeueOutputBuffer(info, 10000) ?: -1
                if (outputIndex >= 0) {
                    if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) {
                        isOutputEOS = true
                    }
                    
                    val outputBuf = outputBuffers[outputIndex]
                    if (info.size > 0) {
                        // Extract PCM bytes
                        outputBuf.position(info.offset)
                        outputBuf.limit(info.offset + info.size)
                        
                        val rawPcm = ByteArray(info.size)
                        outputBuf.get(rawPcm)
                        outputBuf.clear()
                        
                        // Process channel and sample rate conversions
                        var processedPcm = rawPcm
                        if (srcChannels == 1) {
                            processedPcm = convertMonoToStereo(processedPcm)
                        }
                        
                        if (srcSampleRate != TARGET_SAMPLE_RATE) {
                            processedPcm = resampleStereo(processedPcm, srcSampleRate, TARGET_SAMPLE_RATE)
                        }
                        
                        // Deliver chunk (PCM Data Ready Callback)
                        if (processedPcm.isNotEmpty()) {
                            onPcmDataReady(processedPcm, info.presentationTimeUs)
                        }
                    }
                    
                    codec?.releaseOutputBuffer(outputIndex, false)
                } else if (outputIndex == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    // Update variables if target format changed on compile
                    val newFormat = codec?.outputFormat
                    Log.d(TAG, "Codec output format changed: $newFormat")
                }
            }
            
            if (isOutputEOS) {
                Log.d(TAG, "Audio decode reached End Of Stream (EOS)")
                onDecodeFinished()
            }
            
        } catch (e: Exception) {
            Log.e(TAG, "Error in decoder loop", e)
        } finally {
            cleanupCodec()
        }
    }

    private fun convertMonoToStereo(monoPcm: ByteArray): ByteArray {
        // Mono to Stereo: duplicate each 16-bit sample (2 bytes) for Left and Right channels
        val count = monoPcm.size / 2
        val stereoPcm = ByteArray(monoPcm.size * 2)
        
        val srcBuffer = ByteBuffer.wrap(monoPcm).order(ByteOrder.LITTLE_ENDIAN)
        val dstBuffer = ByteBuffer.wrap(stereoPcm).order(ByteOrder.LITTLE_ENDIAN)
        
        for (i in 0 until count) {
            val sample = srcBuffer.short
            dstBuffer.putShort(sample) // Left
            dstBuffer.putShort(sample) // Right
        }
        return stereoPcm
    }

    private fun resampleStereo(source: ByteArray, srcRate: Int, destRate: Int): ByteArray {
        val ratio = srcRate.toDouble() / destRate.toDouble()
        
        val srcShorts = ShortArray(source.size / 2)
        ByteBuffer.wrap(source).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(srcShorts)
        
        val srcFrames = srcShorts.size / 2
        val destFrames = (srcFrames / ratio).toInt()
        
        if (destFrames <= 0) return ByteArray(0)
        
        val destShorts = ShortArray(destFrames * 2)
        
        for (i in 0 until destFrames) {
            val srcIndexDouble = i * ratio
            val srcIndex = srcIndexDouble.toInt()
            val fraction = srcIndexDouble - srcIndex
            
            val nextIndex = if (srcIndex + 1 < srcFrames) srcIndex + 1 else srcIndex
            
            // Left Channel Interpolation
            val left1 = srcShorts[srcIndex * 2].toInt()
            val left2 = srcShorts[nextIndex * 2].toInt()
            val leftInterp = (left1 + fraction * (left2 - left1)).toInt()
            destShorts[i * 2] = leftInterp.toShort()
            
            // Right Channel Interpolation
            val right1 = srcShorts[srcIndex * 2 + 1].toInt()
            val right2 = srcShorts[nextIndex * 2 + 1].toInt()
            val rightInterp = (right1 + fraction * (right2 - right1)).toInt()
            destShorts[i * 2 + 1] = rightInterp.toShort()
        }
        
        val destBytes = ByteArray(destShorts.size * 2)
        ByteBuffer.wrap(destBytes).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().put(destShorts)
        return destBytes
    }
}
