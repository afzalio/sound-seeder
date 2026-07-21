package com.multiroomaudio.app.network

import android.util.Log
import com.multiroomaudio.app.protocol.AudioPacket
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit

class UdpAudioSender {
    private val TAG = "UdpAudioSender"
    
    private var socket: DatagramSocket? = null
    private val targets = ConcurrentHashMap<String, SpeakerEndpoint>()
    private var isRunning = false
    
    // Bounded thread pool executor to handle UDP packet delivery asynchronously.
    // Discards the oldest task if the queue is full, implementing simple backpressure.
    private var senderExecutor: ThreadPoolExecutor? = null

    class SpeakerEndpoint(
        val ipAddress: String,
        val port: Int,
        val inetAddress: InetAddress
    )

    fun start() {
        if (isRunning) return
        isRunning = true
        
        try {
            socket = DatagramSocket()
            
            // Bounded executor: max 1 thread, max 100 queued tasks
            senderExecutor = ThreadPoolExecutor(
                1, 1,
                0L, TimeUnit.MILLISECONDS,
                LinkedBlockingQueue(100),
                ThreadPoolExecutor.DiscardOldestPolicy() // Discard oldest if backpressure builds up
            )
            
            Log.d(TAG, "UDP Audio Sender initialized on port ${socket?.localPort}")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to initialize DatagramSocket", e)
        }
    }

    fun stop() {
        isRunning = false
        senderExecutor?.shutdownNow()
        senderExecutor = null
        
        socket?.close()
        socket = null
        targets.clear()
        Log.d(TAG, "UDP Audio Sender stopped")
    }

    fun addSpeaker(clientId: String, ip: String, port: Int) {
        try {
            val addr = InetAddress.getByName(ip)
            targets[clientId] = SpeakerEndpoint(ip, port, addr)
            Log.d(TAG, "Added UDP target: SpeakerId=$clientId, Endpoint=$ip:$port")
        } catch (e: Exception) {
            Log.e(TAG, "Invalid host address $ip", e)
        }
    }

    fun removeSpeaker(clientId: String) {
        if (targets.remove(clientId) != null) {
            Log.d(TAG, "Removed UDP target: SpeakerId=$clientId")
        }
    }

    fun sendAudioFrame(packet: AudioPacket) {
        val currentSocket = socket ?: return
        val currentExecutor = senderExecutor ?: return
        if (!isRunning || targets.isEmpty()) return

        // Perform binary encoding of the packet (Magic, Version, Epoch, Seq, Time, Payload)
        val data = AudioPacket.encode(packet)
        
        // Safety check: ensure total packet size fits comfortably below common MTU constraints
        if (data.size > 1400) {
            Log.w(TAG, "Warning: UDP Packet size (${data.size} bytes) exceeds standard MTU limits!")
        }

        val snapshotTargets = targets.values.toList()
        
        // Submit the send tasks asynchronously to the queue
        currentExecutor.execute {
            for (target in snapshotTargets) {
                try {
                    val datagram = DatagramPacket(data, data.size, target.inetAddress, target.port)
                    currentSocket.send(datagram)
                } catch (e: Exception) {
                    Log.e(TAG, "Failed to send UDP datagram to ${target.ipAddress}:${target.port}", e)
                }
            }
        }
    }
}
