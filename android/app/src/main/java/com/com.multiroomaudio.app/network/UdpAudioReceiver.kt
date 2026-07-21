package com.multiroomaudio.app.network

import android.util.Log
import com.multiroomaudio.app.audio.JitterBuffer
import com.multiroomaudio.app.protocol.AudioPacket
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.SocketTimeoutException

class UdpAudioReceiver(
    private val jitterBuffer: JitterBuffer,
    private val onPacketReceived: (packet: AudioPacket) -> Unit
) {
    private val TAG = "UdpAudioReceiver"
    
    private var socket: DatagramSocket? = null
    private var isRunning = false
    private var receiverThread: Thread? = null
    
    // Live stream generation trackers
    @Volatile var currentStreamEpoch: Int = -1
    
    @Volatile var totalPacketsReceived: Long = 0
        private set
    @Volatile var packetsDiscardedBadEpoch: Long = 0
        private set

    fun getLocalPort(): Int {
        return socket?.localPort ?: -1
    }

    fun start() {
        if (isRunning) return
        isRunning = true
        totalPacketsReceived = 0
        packetsDiscardedBadEpoch = 0
        
        try {
            // Bind to an ephemeral port, or port 8082 if free, or any free local port
            socket = try {
                DatagramSocket(8082)
            } catch (e: Exception) {
                DatagramSocket() // bind to any available free port
            }
            socket?.soTimeout = 1000 // 1-second socket timeout for check loop exit
            
            Log.d(TAG, "UDP Audio Receiver started on port ${getLocalPort()}")
            
            receiverThread = Thread {
                runReceiveLoop()
            }.apply { start() }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start UDP Receiver", e)
        }
    }

    fun stop() {
        isRunning = false
        socket?.close()
        socket = null
        receiverThread = null
        Log.d(TAG, "UDP Audio Receiver stopped")
    }

    private fun runReceiveLoop() {
        val buffer = ByteArray(2048) // fits any standard MTU frame comfortably
        val datagram = DatagramPacket(buffer, buffer.size)
        
        while (isRunning) {
            val currentSocket = socket ?: break
            try {
                currentSocket.receive(datagram)
                val len = datagram.length
                
                // Decode binary packet
                val packet = AudioPacket.decode(buffer, len)
                if (packet != null) {
                    totalPacketsReceived++
                    
                    // Discard packets from old playback epochs (e.g. before seek or track change)
                    // If currentStreamEpoch is -1, it means we accept all epochs (e.g. fresh start)
                    if (currentStreamEpoch == -1 || packet.streamEpoch == currentStreamEpoch) {
                        jitterBuffer.addPacket(packet)
                        onPacketReceived(packet)
                    } else {
                        packetsDiscardedBadEpoch++
                    }
                }
            } catch (e: SocketTimeoutException) {
                // Normal timeout, loop and check isRunning
            } catch (e: Exception) {
                if (isRunning) {
                    Log.e(TAG, "UDP Receiver socket exception", e)
                }
            }
        }
    }
}
