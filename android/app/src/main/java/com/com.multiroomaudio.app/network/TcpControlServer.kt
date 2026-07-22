package com.multiroomaudio.app.network

import android.util.Log
import com.multiroomaudio.app.protocol.ControlMessage
import org.json.JSONObject
import java.io.IOException
import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

class TcpControlServer(
    private val port: Int,
    private val getStreamEpoch: () -> Int = { 1 },
    private val onSpeakerJoined: (clientId: String, deviceName: String, ip: String, udpPort: Int) -> Unit,
    private val onSpeakerLeft: (clientId: String) -> Unit,
    private val onStatusReceived: (clientId: String, status: JSONObject) -> Unit
) {
    private val TAG = "TcpControlServer"
    
    private var serverSocket: ServerSocket? = null
    private var isRunning = false
    private val clientHandlers = ConcurrentHashMap<String, ClientHandler>()
    private var serverThread: Thread? = null
    
    // Executor for handling individual client socket reads
    private var executorService: ExecutorService? = null

    // Speaker Client metadata structure
    class ConnectedSpeaker(
        val clientId: String,
        val deviceName: String,
        val ip: String,
        val udpPort: Int,
        var lastSeen: Long = System.currentTimeMillis()
    )

    fun start() {
        if (isRunning) return
        isRunning = true
        executorService = Executors.newCachedThreadPool()
        
        serverThread = Thread {
            try {
                serverSocket = ServerSocket(port)
                Log.d(TAG, "TCP Control Server listening on port $port")
                
                while (isRunning) {
                    val socket = serverSocket?.accept() ?: break
                    Log.d(TAG, "New TCP Client connected from ${socket.inetAddress.hostAddress}")
                    executorService?.submit {
                        handleNewClient(socket)
                    }
                }
            } catch (e: IOException) {
                if (isRunning) {
                    Log.e(TAG, "Server socket exception", e)
                }
            }
        }.apply { start() }
    }

    fun stop() {
        isRunning = false
        try {
            serverSocket?.close()
        } catch (e: Exception) {
            Log.e(TAG, "Error closing server socket", e)
        }
        
        // Disconnect all client handlers
        val handlers = clientHandlers.values.toList()
        for (handler in handlers) {
            handler.close()
        }
        clientHandlers.clear()
        
        executorService?.shutdownNow()
        executorService = null
        serverThread = null
        Log.d(TAG, "TCP Control Server stopped")
    }

    private fun handleNewClient(socket: Socket) {
        val ip = socket.inetAddress.hostAddress ?: ""
        var clientId = ""
        var clientHandler: ClientHandler? = null
        
        try {
            val inputStream = socket.getInputStream()
            val outputStream = socket.getOutputStream()
            
            // 1. Wait for JOIN_REQUEST message first
            val joinMessage = ControlMessage.read(inputStream) ?: throw IOException("Failed to read JOIN_REQUEST")
            val msgType = joinMessage.optString("type")
            
            if (msgType != "JOIN_REQUEST") {
                Log.e(TAG, "Invalid message type received: $msgType. Expected JOIN_REQUEST.")
                socket.close()
                return
            }

            clientId = joinMessage.getString("clientId")
            val deviceName = joinMessage.getString("deviceName")
            val udpPort = joinMessage.getInt("udpPort")
            
            Log.d(TAG, "JOIN_REQUEST from $deviceName (id: $clientId, IP: $ip, UDPPort: $udpPort)")
            
            // Create client handler
            clientHandler = ClientHandler(clientId, deviceName, ip, udpPort, socket)
            clientHandlers[clientId] = clientHandler
            
            // Trigger join callback (bridges to React Native)
            onSpeakerJoined(clientId, deviceName, ip, udpPort)
            
            // Send JOIN_ACCEPTED back (e.g. bufferSizeMs=500, sampleRate=48000, channels=2, epoch=1)
            // Actual session values should be negotiated or set by Host config
            val acceptJson = ControlMessage.createJoinAccepted(
                clientId = clientId,
                bufferMs = 500,
                sampleRate = 48000,
                channels = 2,
                epoch = getStreamEpoch()
            )
            ControlMessage.write(outputStream, acceptJson)

            // Start the message loop for this client
            clientHandler.runLoop()

        } catch (e: Exception) {
            Log.e(TAG, "Error handling client connection from $ip", e)
            if (clientId.isNotEmpty()) {
                removeClient(clientId)
            } else {
                try { socket.close() } catch (ex: Exception) {}
            }
        }
    }

    fun broadcast(json: JSONObject) {
        val handlers = clientHandlers.values.toList()
        for (handler in handlers) {
            handler.send(json)
        }
    }

    fun sendToClient(clientId: String, json: JSONObject): Boolean {
        return clientHandlers[clientId]?.send(json) ?: false
    }

    @Synchronized
    private fun removeClient(clientId: String) {
        val handler = clientHandlers.remove(clientId)
        if (handler != null) {
            handler.close()
            onSpeakerLeft(clientId)
            Log.d(TAG, "Speaker client disconnected: ${handler.deviceName} ($clientId)")
        }
    }

    inner class ClientHandler(
        val clientId: String,
        val deviceName: String,
        val ip: String,
        val udpPort: Int,
        private val socket: Socket
    ) {
        private val outStream = socket.getOutputStream()
        private val inStream = socket.getInputStream()
        private var isClosed = false

        fun runLoop() {
            try {
                while (isRunning && !isClosed) {
                    val msg = ControlMessage.read(inStream) ?: break // returns null on stream close
                    
                    val type = msg.optString("type")
                    if (type == "SYNC_REQUEST") {
                        val t2 = System.nanoTime() // Receive time
                        val t1 = msg.getLong("t1")
                        val t3 = System.nanoTime() // Send time
                        
                        val response = ControlMessage.createSyncResponse(t1, t2, t3)
                        send(response)
                    } else if (type == "DEVICE_STATUS") {
                        onStatusReceived(clientId, msg)
                    } else if (type == "LEAVE") {
                        break
                    }
                }
            } catch (e: Exception) {
                if (!isClosed) {
                    Log.e(TAG, "Read loop exception for client $clientId", e)
                }
            } finally {
                removeClient(clientId)
            }
        }

        @Synchronized
        fun send(json: JSONObject): Boolean {
            if (isClosed) return false
            return try {
                ControlMessage.write(outStream, json)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to write TCP message to client $clientId", e)
                close()
                false
            }
        }

        @Synchronized
        fun close() {
            if (isClosed) return
            isClosed = true
            try {
                socket.close()
            } catch (e: Exception) {
                // Ignore
            }
        }
    }
}
