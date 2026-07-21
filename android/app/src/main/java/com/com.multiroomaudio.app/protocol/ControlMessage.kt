package com.multiroomaudio.app.protocol

import org.json.JSONObject
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.nio.charset.StandardCharsets

object ControlMessage {
    
    // Read a single length-prefixed JSON message from InputStream
    fun read(inputStream: InputStream): JSONObject? {
        val dataInput = DataInputStream(inputStream)
        return try {
            val length = dataInput.readInt() // Reads 4-byte big-endian int
            if (length <= 0 || length > 1024 * 1024) { // 1MB limit for safety
                return null
            }
            val bytes = ByteArray(length)
            dataInput.readFully(bytes)
            val jsonStr = String(bytes, StandardCharsets.UTF_8)
            JSONObject(jsonStr)
        } catch (e: Exception) {
            null
        }
    }

    // Write a single length-prefixed JSON message to OutputStream
    fun write(outputStream: OutputStream, json: JSONObject): Boolean {
        val dataOutput = DataOutputStream(outputStream)
        return try {
            val bytes = json.toString().toByteArray(StandardCharsets.UTF_8)
            dataOutput.writeInt(bytes.size) // Writes 4-byte big-endian int
            dataOutput.write(bytes)
            dataOutput.flush()
            true
        } catch (e: Exception) {
            false
        }
    }

    // Builder methods for typical commands
    fun createJoinRequest(clientId: String, deviceName: String, udpPort: Int): JSONObject {
        return JSONObject().apply {
            put("type", "JOIN_REQUEST")
            put("clientId", clientId)
            put("deviceName", deviceName)
            put("udpPort", udpPort)
        }
    }

    fun createJoinAccepted(clientId: String, bufferMs: Int, sampleRate: Int, channels: Int, epoch: Int): JSONObject {
        return JSONObject().apply {
            put("type", "JOIN_ACCEPTED")
            put("clientId", clientId)
            put("protocolVersion", 1)
            put("bufferSizeMs", bufferMs)
            put("sampleRate", sampleRate)
            put("channelCount", channels)
            put("streamEpoch", epoch)
        }
    }

    fun createSyncRequest(clientId: String, t1: Long): JSONObject {
        return JSONObject().apply {
            put("type", "SYNC_REQUEST")
            put("clientId", clientId)
            put("t1", t1)
        }
    }

    fun createSyncResponse(t1: Long, t2: Long, t3: Long): JSONObject {
        return JSONObject().apply {
            put("type", "SYNC_RESPONSE")
            put("t1", t1)
            put("t2", t2)
            put("t3", t3)
        }
    }

    fun createPlayAt(presentationTimeNanos: Long, epoch: Int, trackId: Int): JSONObject {
        return JSONObject().apply {
            put("type", "PLAY_AT")
            put("presentationTimeNanos", presentationTimeNanos)
            put("streamEpoch", epoch)
            put("trackId", trackId)
        }
    }

    fun createPauseAt(presentationTimeNanos: Long, epoch: Int): JSONObject {
        return JSONObject().apply {
            put("type", "PAUSE_AT")
            put("presentationTimeNanos", presentationTimeNanos)
            put("streamEpoch", epoch)
        }
    }

    fun createSeek(positionMs: Int, executeAtNanos: Long, epoch: Int): JSONObject {
        return JSONObject().apply {
            put("type", "SEEK")
            put("positionMs", positionMs)
            put("executeAtNanos", executeAtNanos)
            put("streamEpoch", epoch)
        }
    }

    fun createTrackChanged(trackId: Int, name: String, artist: String, durationMs: Int, epoch: Int, sampleRate: Int, channels: Int): JSONObject {
        return JSONObject().apply {
            put("type", "TRACK_CHANGED")
            put("trackId", trackId)
            put("trackName", name)
            put("artist", artist)
            put("durationMs", durationMs)
            put("streamEpoch", epoch)
            put("sampleRate", sampleRate)
            put("channelCount", channels)
        }
    }

    fun createDeviceStatus(
        clientId: String, deviceName: String, rttMs: Int, clockOffsetNanos: Long,
        bufferDepthMs: Int, driftMs: Int, underruns: Int, packetLossPercent: Double
    ): JSONObject {
        return JSONObject().apply {
            put("type", "DEVICE_STATUS")
            put("clientId", clientId)
            put("deviceName", deviceName)
            put("rttMs", rttMs)
            put("clockOffsetNanos", clockOffsetNanos)
            put("bufferDepthMs", bufferDepthMs)
            put("driftMs", driftMs)
            put("underruns", underruns)
            put("packetLossPercent", packetLossPercent)
        }
    }
}
