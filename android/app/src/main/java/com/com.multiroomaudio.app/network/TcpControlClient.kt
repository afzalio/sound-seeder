package com.multiroomaudio.app.network

import android.util.Log
import com.multiroomaudio.app.protocol.ControlMessage
import com.multiroomaudio.app.sync.ClockSynchronizer
import org.json.JSONObject
import java.io.IOException
import java.net.Socket
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit

class TcpControlClient(
    private val hostIp: String,
    private val hostPort: Int,
    private val clientId: String,
    private val deviceName: String,
    private val localUdpPort: Int,
    private val clockSynchronizer: ClockSynchronizer,
    private val onConnected: (bufferSizeMs: Int, sampleRate: Int, channels: Int, epoch: Int) -> Unit,
    private val onDisconnected: () -> Unit,
    private val onCommandReceived: (type: String, params: JSONObject) -> Unit
) {
    private val TAG = "TcpControlClient"
    
    private var socket: Socket? = null
    private var isConnected = false
    private var readThread: Thread? = null
    
    private var executorService: ExecutorService? = null
    private var syncScheduler: ScheduledExecutorService? = null
    
    fun connect() {
        if (isConnected) return
        executorService = Executors.newSingleThreadExecutor()
        
        executorService?.submit {
            try {
                Log.d(TAG, "Connecting to Host TCP: $hostIp:$hostPort")
                socket = Socket(hostIp, hostPort)
                isConnected = true
                
                val outStream = socket?.getOutputStream() ?: throw IOException("No output stream")
                val inStream = socket?.getInputStream() ?: throw IOException("No input stream")
                
                // 1. Send JOIN_REQUEST
                val joinJson = ControlMessage.createJoinRequest(clientId, deviceName, localUdpPort)
                ControlMessage.write(outStream, joinJson)
                
                // 2. Read JOIN_ACCEPTED
                val acceptJson = ControlMessage.read(inStream) ?: throw IOException("No reply for JOIN_REQUEST")
                val type = acceptJson.optString("type")
                if (type != "JOIN_ACCEPTED") {
                    throw IOException("Invalid handshake: $type")
                }
                
                val bufferSizeMs = acceptJson.getInt("bufferSizeMs")
                val sampleRate = acceptJson.getInt("sampleRate")
                val channels = acceptJson.getInt("channelCount")
                val epoch = acceptJson.getInt("streamEpoch")
                
                Log.d(TAG, "Handshake accepted. Config: Buffer=$bufferSizeMs ms, SampleRate=$sampleRate Hz, Channels=$channels")
                
                // Trigger connection callback
                onConnected(bufferSizeMs, sampleRate, channels, epoch)
                
                // 3. Start background read loop
                readThread = Thread {
                    runReadLoop(inStream)
                }.apply { start() }
                
                // 4. Start periodic NTP clock synchronization
                startClockSyncScheduler()
                
            } catch (e: Exception) {
                Log.e(TAG, "Connection failed to $hostIp:$hostPort", e)
                cleanup()
                onDisconnected()
            }
        }
    }

    fun disconnect() {
        if (!isConnected) return
        
        // Notify host that we are leaving
        executorService?.submit {
            try {
                val outStream = socket?.getOutputStream()
                if (outStream != null) {
                    val leaveJson = JSONObject().apply { put("type", "LEAVE").put("clientId", clientId) }
                    ControlMessage.write(outStream, leaveJson)
                }
            } catch (e: Exception) {
                // Ignore
            } finally {
                cleanup()
                onDisconnected()
            }
        }
    }

    private fun cleanup() {
        isConnected = false
        try {
            socket?.close()
        } catch (e: Exception) {
            // Ignore
        }
        socket = null
        
        syncScheduler?.shutdownNow()
        syncScheduler = null
        
        readThread = null
        executorService?.shutdownNow()
        executorService = null
        Log.d(TAG, "TCP Control Client cleaned up")
    }

    private fun runReadLoop(inStream: java.io.InputStream) {
        try {
            while (isConnected) {
                val msg = ControlMessage.read(inStream) ?: break // Returns null on stream disconnect
                
                val type = msg.optString("type")
                if (type == "SYNC_RESPONSE") {
                    val t4 = System.nanoTime() // Client local receive time
                    val t1 = msg.getLong("t1")
                    val t2 = msg.getLong("t2")
                    val t3 = msg.getLong("t3")
                    
                    clockSynchronizer.addSample(t1, t2, t3, t4)
                } else {
                    // Forward control actions (PLAY_AT, PAUSE_AT, SEEK, TRACK_CHANGED)
                    onCommandReceived(type, msg)
                }
            }
        } catch (e: Exception) {
            if (isConnected) {
                Log.e(TAG, "TCP Client read loop error", e)
            }
        } finally {
            if (isConnected) {
                cleanup()
                onDisconnected()
            }
        }
    }

    private fun startClockSyncScheduler() {
        syncScheduler = Executors.newSingleThreadScheduledExecutor()
        
        // Phase A: Rapid initial sync (10 roundtrips, 200ms apart) to seed ClockSynchronizer
        var syncCount = 0
        val rapidSyncTask = object : Runnable {
            override fun run() {
                if (!isConnected) return
                sendSyncRequest()
                syncCount++
                if (syncCount < 10) {
                    syncScheduler?.schedule(this, 200, TimeUnit.MILLISECONDS)
                } else {
                    // Phase B: Transition to periodic drift tracking (every 5 seconds)
                    syncScheduler?.scheduleWithFixedDelay(
                        { sendSyncRequest() },
                        5, 5, TimeUnit.SECONDS
                    )
                }
            }
        }
        syncScheduler?.schedule(rapidSyncTask, 100, TimeUnit.MILLISECONDS)
    }

    private fun sendSyncRequest() {
        val outStream = socket?.getOutputStream() ?: return
        try {
            val t1 = System.nanoTime() // local send time
            val syncReq = ControlMessage.createSyncRequest(clientId, t1)
            ControlMessage.write(outStream, syncReq)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to send SYNC_REQUEST", e)
        }
    }

    fun sendDeviceStatus(
        deviceName: String, rttMs: Int, clockOffsetNanos: Long,
        bufferDepthMs: Int, driftMs: Int, underruns: Int, packetLossPercent: Double
    ) {
        if (!isConnected) return
        executorService?.submit {
            val out = socket?.getOutputStream() ?: return@submit
            try {
                val statusJson = ControlMessage.createDeviceStatus(
                    clientId, deviceName, rttMs, clockOffsetNanos,
                    bufferDepthMs, driftMs, underruns, packetLossPercent
                )
                ControlMessage.write(out, statusJson)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to send DEVICE_STATUS", e)
            }
        }
    }

    fun triggerRapidSync() {
        syncScheduler?.submit {
            var syncCount = 0
            val rapidSyncTask = object : Runnable {
                override fun run() {
                    if (!isConnected) return
                    sendSyncRequest()
                    syncCount++
                    if (syncCount < 10) {
                        syncScheduler?.schedule(this, 150, java.util.concurrent.TimeUnit.MILLISECONDS)
                    }
                }
            }
            syncScheduler?.schedule(rapidSyncTask, 0, java.util.concurrent.TimeUnit.MILLISECONDS)
        }
    }
}
