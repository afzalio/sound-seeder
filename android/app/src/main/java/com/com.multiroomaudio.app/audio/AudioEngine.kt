package com.multiroomaudio.app.audio

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.multiroomaudio.app.network.DiscoveryManager
import com.multiroomaudio.app.network.TcpControlClient
import com.multiroomaudio.app.network.TcpControlServer
import com.multiroomaudio.app.network.UdpAudioReceiver
import com.multiroomaudio.app.network.UdpAudioSender
import com.multiroomaudio.app.protocol.AudioPacket
import com.multiroomaudio.app.protocol.ControlMessage
import com.multiroomaudio.app.sync.ClockSynchronizer
import org.json.JSONObject
import java.net.InetAddress
import java.net.NetworkInterface
import java.util.Collections
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean

class AudioEngine(
    private val context: Context,
    private val onEventTriggered: (event: String, data: Any) -> Unit
) {
    private val TAG = "AudioEngine"

    // Core engines
    private val clockSynchronizer = ClockSynchronizer()
    private val jitterBuffer = JitterBuffer()
    private var audioTrackPlayer: AudioTrackPlayer? = null
    private var audioDecoder: AudioDecoder? = null

    // Network engines
    private var discoveryManager: DiscoveryManager? = null
    private var tcpServer: TcpControlServer? = null
    private var tcpClient: TcpControlClient? = null
    private var udpSender: UdpAudioSender? = null
    private var udpReceiver: UdpAudioReceiver? = null

    // Session State variables
    private var role: String = "None" // "Host", "Speaker", "None"
    private val clientId = UUID.randomUUID().toString().substring(0, 8)
    private var deviceName = "Android Device"
    private var bufferSizeMs = 500
    private var allowLocalPlayback = true

    // Track metadata
    private var currentTrackUri = ""
    private var currentTrackName = ""
    private var currentTrackArtist = ""
    private var currentTrackDurationMs = 0
    private var currentTrackId = 0
    private var streamEpoch = 1
    
    // Playback state synchronization variables
    private var currentSeekPositionUs: Long = 0
    private val isPlaying = AtomicBoolean(false)
    private var localPlayStartNanos: Long = -1
    private var playbackThread: Thread? = null
    
    // Counter for decoded frames
    private var totalDecodedFrames: Long = 0
    private var nextDecodeSequence: Long = 0

    // Host list of speakers
    private val connectedSpeakers = Collections.synchronizedList(mutableListOf<TcpControlServer.ConnectedSpeaker>())
    private val speakerDiagnostics = ConcurrentHashMap<String, JSONObject>()
    private val speakerVolumes = ConcurrentHashMap<String, Double>()

    // Diagnostics thread runner
    private val mainHandler = Handler(Looper.getMainLooper())
    private var diagnosticsRunnable: Runnable? = null

    companion object {
    }

    init {
        // Prepare NSD discovery manager
        discoveryManager = DiscoveryManager(
            context,
            onHostDiscovered = { name, ip, port ->
                val map = JSONObject().apply {
                    put("name", name)
                    put("ip", ip)
                    put("port", port)
                }
                onEventTriggered("onHostDiscovered", map.toString())
            },
            onHostLost = { ip ->
                onEventTriggered("onHostLost", ip)
            }
        )
        
        startDiagnosticsReporting()
    }

    // --- HOST API ---

    fun startHost(deviceName: String, bufferMs: Int, allowLocalPlay: Boolean): String {
        this.role = "Host"
        this.deviceName = deviceName
        this.bufferSizeMs = bufferMs
        this.allowLocalPlayback = allowLocalPlay
        
        Log.d(TAG, "Starting Host: $deviceName (Buffer: $bufferMs ms, LocalPlay: $allowLocalPlay)")
        
        // 1. Reset states
        connectedSpeakers.clear()
        speakerDiagnostics.clear()
        streamEpoch = 1
        currentTrackId = 0
        
        // 2. Start TCP Control Server on default port 8080
        tcpServer = TcpControlServer(
            port = 8080,
            getStreamEpoch = { streamEpoch },
            onSpeakerJoined = { clientId, devName, ip, udpPort ->
                connectedSpeakers.add(TcpControlServer.ConnectedSpeaker(clientId, devName, ip, udpPort))
                udpSender?.addSpeaker(clientId, ip, udpPort)
                reportSpeakerList()
                
                // Catch up newly joined speaker if a track is selected or playing
                if (currentTrackName.isNotEmpty()) {
                    val trackMsg = ControlMessage.createTrackChanged(
                        trackId = currentTrackId,
                        name = currentTrackName,
                        artist = currentTrackArtist,
                        durationMs = currentTrackDurationMs,
                        epoch = streamEpoch,
                        sampleRate = 48000,
                        channels = 2
                    )
                    tcpServer?.sendToClient(clientId, trackMsg)
                    
                    if (isPlaying.get()) {
                        val seekOffsetMs = currentSeekPositionUs / 1000L
                        val currentPos = if (!allowLocalPlayback) {
                            if (localPlayStartNanos != -1L) {
                                val elapsed = (System.nanoTime() - localPlayStartNanos) / 1_000_000L
                                Math.max(0, Math.min(currentTrackDurationMs.toLong(), seekOffsetMs + elapsed))
                            } else seekOffsetMs
                        } else {
                            val trackPos = audioTrackPlayer?.getActualPlaybackPositionMs() ?: 0L
                            Math.min(currentTrackDurationMs.toLong(), seekOffsetMs + trackPos)
                        }
                        
                        val safetyBufferNanos = bufferSizeMs * 1_000_000L
                        val scheduledResume = System.nanoTime() + safetyBufferNanos
                        val seekMsg = ControlMessage.createSeek(currentPos.toInt(), scheduledResume, streamEpoch)
                        
                        mainHandler.postDelayed({
                            tcpServer?.sendToClient(clientId, seekMsg)
                        }, 300)
                    }
                }
            },
            onSpeakerLeft = { clientId ->
                connectedSpeakers.removeAll { it.clientId == clientId }
                speakerDiagnostics.remove(clientId)
                udpSender?.removeSpeaker(clientId)
                reportSpeakerList()
            },
            onStatusReceived = { clientId, status ->
                speakerDiagnostics[clientId] = status
                reportSpeakerList()
            }
        )
        tcpServer?.start()

        // 3. Start UDP Audio Sender
        udpSender = UdpAudioSender()
        udpSender?.start()

        // 4. Start advertising service on NSD
        discoveryManager?.startHostAdvertising(deviceName, 8080)

        // 5. Query local IP address to return to React Native
        val ipAddress = getLocalIpAddress() ?: "127.0.0.1"
        return ipAddress
    }

    fun stopHost() {
        stopPlayback()
        audioDecoder?.stopDecoding()
        audioDecoder = null
        
        discoveryManager?.stopHostAdvertising()
        tcpServer?.stop()
        tcpServer = null
        
        udpSender?.stop()
        udpSender = null
        
        connectedSpeakers.clear()
        speakerDiagnostics.clear()
        
        role = "None"
        onEventTriggered("onHostStopped", "")
    }

    // --- SPEAKER API ---

    fun startSpeaker(deviceName: String) {
        this.role = "Speaker"
        this.deviceName = deviceName
        
        Log.d(TAG, "Starting Speaker: $deviceName")
        
        // Start NSD Scanning
        discoveryManager?.startDiscovery()
    }

    fun stopSpeaker() {
        disconnect()
        discoveryManager?.stopDiscovery()
        role = "None"
    }

    fun connectToHost(ip: String, port: Int, targetUdpPort: Int) {
        // Stop NSD scanning to save resources
        discoveryManager?.stopDiscovery()

        // 1. Initialize local UDP receiver on ephemeral port or port 8082
        jitterBuffer.reset()
        jitterBuffer.setTargetBufferMs(bufferSizeMs)
        
        udpReceiver = UdpAudioReceiver(
            jitterBuffer,
            onPacketReceived = {
                // optional: monitor buffer
            }
        )
        udpReceiver?.start()
        
        val localUdpPort = udpReceiver?.getLocalPort() ?: targetUdpPort

        // 2. Initialize TCP client to establish handshake and request join
        tcpClient = TcpControlClient(
            hostIp = ip,
            hostPort = port,
            clientId = clientId,
            deviceName = deviceName,
            localUdpPort = localUdpPort,
            clockSynchronizer = clockSynchronizer,
            onConnected = { negotiatedBufferMs, sampleRate, channels, negotiatedEpoch ->
                this.bufferSizeMs = negotiatedBufferMs
                this.streamEpoch = negotiatedEpoch
                jitterBuffer.setTargetBufferMs(negotiatedBufferMs)
                udpReceiver?.currentStreamEpoch = negotiatedEpoch
                
                // Initialize local player
                initPlayer(sampleRate, channels)
                
                val map = JSONObject().apply {
                    put("hostIp", ip)
                    put("hostName", "Discovered Host")
                }
                onEventTriggered("onSpeakerConnected", map.toString())
            },
            onDisconnected = {
                onEventTriggered("onSpeakerDisconnected", "")
                stopPlayback()
            },
            onCommandReceived = { cmdType, params ->
                handleControlCommand(cmdType, params)
            }
        )
        tcpClient?.connect()
    }

    fun disconnect() {
        stopPlayback()
        
        tcpClient?.disconnect()
        tcpClient = null
        
        udpReceiver?.stop()
        udpReceiver = null
        
        jitterBuffer.reset()
        cleanupPlayer()
        
        onEventTriggered("onSpeakerDisconnected", "")
    }

    // --- PLAYBACK ENGINE CONTROL ---

    fun selectTrack(uri: String, name: String, artist: String, durationMs: Int) {
        if (role != "Host") return
        
        stopPlayback()
        
        currentTrackUri = uri
        currentTrackName = name
        currentTrackArtist = artist
        currentTrackDurationMs = durationMs
        currentTrackId = (currentTrackId + 1) and 0x7FFFFFFF
        streamEpoch++
        
        Log.d(TAG, "Host selected track: $name (Epoch: $streamEpoch)")

        nextDecodeSequence = 0
        totalDecodedFrames = 0
        jitterBuffer.reset()
        currentSeekPositionUs = 0
        
        notifyPlaybackStateChange(false)
        
        // 1. Immediately negotiate fixed format with Speakers and initialize local player
        val targetSampleRate = 48000
        val targetChannels = 2
        
        val trackMsg = ControlMessage.createTrackChanged(
            currentTrackId, name, artist, durationMs, streamEpoch, targetSampleRate, targetChannels
        )
        tcpServer?.broadcast(trackMsg)

        if (allowLocalPlayback) {
            initPlayer(targetSampleRate, targetChannels)
        }
        
        // 2. Prepare Decoder
        audioDecoder = AudioDecoder(
            context,
            onFormatNegotiated = { sampleRate, channels ->
                Log.d(TAG, "Decoder format ready: $sampleRate Hz, $channels channels")
            },
            onPcmDataReady = { pcmChunk, presentationTimeUs ->
                val sampleRate = 48000
                val channels = 2
                
                // 1 sample = 2 bytes. Stereo frame = 4 bytes.
                val frameBytes = channels * 2
                
                // Max payload size (multiple of 4 bytes to keep channel frames aligned)
                val maxPayloadSize = 1024
                
                var offset = 0
                val totalLength = pcmChunk.size
                
                // Calculate base presentation time offset relative to the seek position
                val relativeTimeUs = presentationTimeUs - currentSeekPositionUs
                val basePresentationTimeNanos = if (localPlayStartNanos != -1L) {
                    localPlayStartNanos + (relativeTimeUs * 1000L)
                } else {
                    (relativeTimeUs * 1000L)
                }
                
                while (offset < totalLength) {
                    val chunkSize = Math.min(maxPayloadSize, totalLength - offset)
                    val chunk = ByteArray(chunkSize)
                    System.arraycopy(pcmChunk, offset, chunk, 0, chunkSize)
                    
                    // Calculate presentation time offset for this fragment based on frames sent so far
                    val offsetFrames = offset / frameBytes
                    val fragmentPresentationTimeNanos = basePresentationTimeNanos + (offsetFrames * 1_000_000_000L) / sampleRate
                    
                    val packet = AudioPacket(
                        packetType = AudioPacket.TYPE_AUDIO,
                        streamEpoch = streamEpoch,
                        trackId = currentTrackId,
                        sequenceNumber = nextDecodeSequence,
                        presentationTimestampNanos = fragmentPresentationTimeNanos,
                        payloadLength = chunkSize,
                        payload = chunk
                    )
                    
                    nextDecodeSequence = (nextDecodeSequence + 1) and 0xFFFFFFFFL
                    
                    // Broadcast packet to remote speakers via UDP
                    udpSender?.sendAudioFrame(packet)
                    
                    // Feed local Host jitter buffer in sync
                    if (allowLocalPlayback) {
                        jitterBuffer.addPacket(packet)
                    }
                    
                    offset += chunkSize
                }
            },
            onDecodeFinished = {
                // Track playback ended
            }
        )
    }

    fun play() {
        if (role != "Host") return
        if (isPlaying.get()) return

        // Future scheduling: set a start safety anchor (e.g. current host time + 500ms safety buffer)
        val safetyBufferNanos = bufferSizeMs * 1_000_000L
        val currentHostTime = System.nanoTime()
        val scheduledStart = currentHostTime + safetyBufferNanos

        Log.d(TAG, "Scheduling synchronized PLAY_AT: current=$currentHostTime, playAt=$scheduledStart")

        // 1. Broadcast Play command over TCP control channel
        val playMsg = ControlMessage.createPlayAt(scheduledStart, streamEpoch, currentTrackId)
        tcpServer?.broadcast(playMsg)

        // 2. Start decoding and playback
        localPlayStartNanos = scheduledStart
        audioDecoder?.startDecoding(currentTrackUri)
        
        if (allowLocalPlayback) {
            startPlaybackThread(scheduledStart)
        }
    }

    fun pause() {
        if (role != "Host") return
        if (!isPlaying.get()) return

        val safetyBufferNanos = 100 * 1_000_000L // 100ms small safety buffer for pause execution
        val scheduledPause = System.nanoTime() + safetyBufferNanos

        // Broadcast PAUSE_AT
        val pauseMsg = ControlMessage.createPauseAt(scheduledPause, streamEpoch)
        tcpServer?.broadcast(pauseMsg)

        stopPlayback()
        audioDecoder?.stopDecoding()
    }

    fun seek(positionMs: Int) {
        if (role != "Host") return
        
        stopPlayback()
        audioDecoder?.stopDecoding()
        
        streamEpoch++
        nextDecodeSequence = 0
        jitterBuffer.reset()
        currentSeekPositionUs = positionMs.toLong() * 1000L

        val safetyBufferNanos = bufferSizeMs * 1_000_000L
        val scheduledResume = System.nanoTime() + safetyBufferNanos

        // Broadcast SEEK & PLAY command
        val seekMsg = ControlMessage.createSeek(positionMs, scheduledResume, streamEpoch)
        tcpServer?.broadcast(seekMsg)

        localPlayStartNanos = scheduledResume
        audioDecoder?.startDecoding(currentTrackUri, positionMs.toLong())
        
        if (allowLocalPlayback) {
            startPlaybackThread(scheduledResume)
        }

        notifyPlaybackStateChange(true)
    }

    fun next() {
        // Handled in JS layer
    }

    fun previous() {
        // Handled in JS layer
    }

    fun setVolume(volume: Double) {
        audioTrackPlayer?.setVolume(volume.toFloat())
    }

    // --- SPEAKER CONTROL HANDLER ---

    private fun handleControlCommand(type: String, params: JSONObject) {
        if (role != "Speaker") return
        
        val commandEpoch = params.optInt("streamEpoch", -1)
        if (commandEpoch != -1 && commandEpoch < streamEpoch) {
            Log.d(TAG, "Ignoring stale control command epoch: $commandEpoch < current: $streamEpoch")
            return
        }
        
        when (type) {
            "TRACK_CHANGED" -> {
                currentTrackId = params.getInt("trackId")
                currentTrackName = params.getString("trackName")
                currentTrackArtist = params.getString("artist")
                currentTrackDurationMs = params.getInt("durationMs")
                streamEpoch = commandEpoch
                
                val sampleRate = params.getInt("sampleRate")
                val channels = params.getInt("channelCount")
                
                udpReceiver?.currentStreamEpoch = commandEpoch
                jitterBuffer.reset()
                
                // Reinitialize local player for negotiated audio format
                initPlayer(sampleRate, channels)
                
                // Trigger event to UI
                val map = JSONObject().apply {
                    put("isPlaying", false)
                    put("positionMs", 0)
                    put("durationMs", currentTrackDurationMs)
                    put("trackName", currentTrackName)
                    put("artist", currentTrackArtist)
                }
                onEventTriggered("onPlaybackStateChanged", map.toString())
            }
            "PLAY_AT" -> {
                if (commandEpoch != -1) {
                    streamEpoch = commandEpoch
                    udpReceiver?.currentStreamEpoch = commandEpoch
                }
                val presentationTimeNanos = params.getLong("presentationTimeNanos")
                val localStartTime = clockSynchronizer.hostToLocalTime(presentationTimeNanos)
                
                Log.d(TAG, "Speaker received scheduled play: HostTime=$presentationTimeNanos -> LocalTime=$localStartTime")
                localPlayStartNanos = localStartTime
                startPlaybackThread(localStartTime)
            }
            "PAUSE_AT" -> {
                stopPlayback()
            }
            "SEEK" -> {
                val positionMs = params.getInt("positionMs")
                val executeAtNanos = params.getLong("executeAtNanos")
                val localStartTime = clockSynchronizer.hostToLocalTime(executeAtNanos)
                
                streamEpoch = commandEpoch
                udpReceiver?.currentStreamEpoch = commandEpoch
                jitterBuffer.reset()
                currentSeekPositionUs = positionMs.toLong() * 1000L
                
                localPlayStartNanos = localStartTime
                startPlaybackThread(localStartTime)
            }
            "SET_VOLUME" -> {
                val vol = params.getDouble("volume")
                setVolume(vol)
            }
            "FORCE_RESYNC" -> {
                Log.d(TAG, "Speaker received FORCE_RESYNC. Resetting clock.")
                clockSynchronizer.reset()
                tcpClient?.triggerRapidSync()
            }
        }
    }

    // --- PRIVATE AUDIO INTERNAL ENGINE ---

    private fun initPlayer(sampleRate: Int, channels: Int) {
        cleanupPlayer()
        audioTrackPlayer = AudioTrackPlayer(sampleRate, channels)
    }

    fun setSpeakerVolume(clientId: String, volume: Double) {
        if (role != "Host") return
        speakerVolumes[clientId] = volume
        val volMsg = JSONObject().apply {
            put("type", "SET_VOLUME")
            put("volume", volume)
            put("streamEpoch", streamEpoch)
        }
        tcpServer?.sendToClient(clientId, volMsg)
        reportSpeakerList()
    }

    fun triggerManualSync() {
        if (role != "Host") return
        Log.d(TAG, "Host triggered manual resynchronization")
        
        val resyncMsg = JSONObject().apply {
            put("type", "FORCE_RESYNC")
            put("streamEpoch", streamEpoch)
        }
        tcpServer?.broadcast(resyncMsg)
    }

    private fun cleanupPlayer() {
        audioTrackPlayer?.stop()
        audioTrackPlayer?.release()
        audioTrackPlayer = null
    }

    @Synchronized
    private fun startPlaybackThread(scheduledStartLocalNanos: Long) {
        stopPlayback()
        
        isPlaying.set(true)
        audioTrackPlayer?.start()
        
        playbackThread = Thread {
            runPlaybackLoop(scheduledStartLocalNanos)
        }.apply { start() }
        
        // Notify UI state changed
        notifyPlaybackStateChange(true)
    }

    @Synchronized
    private fun stopPlayback() {
        if (!isPlaying.get()) return
        isPlaying.set(false)
        
        playbackThread?.interrupt()
        playbackThread = null
        
        audioTrackPlayer?.stop()
        
        notifyPlaybackStateChange(false)
    }

    private fun runPlaybackLoop(scheduledStartLocalNanos: Long) {
        val sampleRate = 48000
        val channels = 2
        
        // Sleep until scheduled presentation timestamp arrives
        var delay = scheduledStartLocalNanos - System.nanoTime()
        while (delay > 0 && isPlaying.get()) {
            val delayMs = delay / 1_000_000
            try {
                if (delayMs > 2) {
                    Thread.sleep(delayMs - 1)
                } else {
                    // Fine-grain spinlock/yielding for sub-millisecond start alignment
                    Thread.yield()
                }
            } catch (e: InterruptedException) {
                return
            }
            delay = scheduledStartLocalNanos - System.nanoTime()
        }
        
        Log.d(TAG, "Synchronized playback thread active. Start time offset: ${System.nanoTime() - scheduledStartLocalNanos} nanos")
        
        // Main pull-write cycle loop
        while (isPlaying.get()) {
            val currentTime = System.nanoTime()
            val hostTime = if (role == "Speaker") {
                clockSynchronizer.localToHostTime(currentTime)
            } else {
                currentTime
            }
            
            // Query packet from JitterBuffer
            val packet = jitterBuffer.readNextPacket(hostTime)
            
            if (packet == null) {
                // Jitter buffer underrun/starvation: yield and try again immediately
                try {
                    Thread.sleep(2)
                } catch (e: InterruptedException) {
                    break
                }
                continue
            }
            
            // Write payload block (either silence or decoded PCM)
            val written = audioTrackPlayer?.write(packet.payload, 0, packet.payloadLength) ?: -1
            
            if (written > 0) {
                // If it's a valid audio frame (not silence), monitor drift
                if (packet.packetType == AudioPacket.TYPE_AUDIO) {
                    val frameTimeHostNanos = packet.presentationTimestampNanos
                    val localFramePresentationTime = clockSynchronizer.hostToLocalTime(frameTimeHostNanos)
                    
                    // Convert expected presentation nanos to track progress ms relative to start of session
                    val expectedTrackPosMs = (localFramePresentationTime - scheduledStartLocalNanos) / 1_000_000
                    
                    // drift corrector check
                    val criticalDrift = audioTrackPlayer?.correctDrift(expectedTrackPosMs) ?: false
                    
                    if (criticalDrift) {
                        // Aggressive resynchronization: flush buffers, reschedule start
                        handleCriticalDriftResync()
                    }
                }
            }
        }
    }

    private fun handleCriticalDriftResync() {
        if (role != "Speaker") return
        
        // Speaker client flushes track player and schedules a re-align 300ms in the future
        Log.w(TAG, "Applying controlled critical resync. Flushing AudioTrack.")
        audioTrackPlayer?.flush()
        
        // Set new anchor relative to now plus safe pre-buffer delay
        val newStartLocal = System.nanoTime() + (300 * 1_000_000L)
        localPlayStartNanos = newStartLocal
    }

    private fun notifyPlaybackStateChange(playing: Boolean) {
        val seekOffsetMs = currentSeekPositionUs / 1000L
        val currentPos = if (role == "Host" && !allowLocalPlayback) {
            if (playing && localPlayStartNanos != -1L) {
                val elapsed = (System.nanoTime() - localPlayStartNanos) / 1_000_000L
                Math.max(0, Math.min(currentTrackDurationMs.toLong(), seekOffsetMs + elapsed))
            } else seekOffsetMs
        } else {
            val trackPos = audioTrackPlayer?.getActualPlaybackPositionMs() ?: 0L
            Math.min(currentTrackDurationMs.toLong(), seekOffsetMs + trackPos)
        }

        val map = JSONObject().apply {
            put("isPlaying", playing)
            put("positionMs", currentPos)
            put("durationMs", currentTrackDurationMs)
            put("trackName", currentTrackName)
            put("artist", currentTrackArtist)
        }
        onEventTriggered("onPlaybackStateChanged", map.toString())
    }

    // --- DIAGNOSTICS & REPORTING ---

    private var diagnosticsTickCount = 0

    private fun startDiagnosticsReporting() {
        diagnosticsRunnable = object : Runnable {
            override fun run() {
                reportDiagnostics()
                
                // Periodically update React Native playback progress position while playing (every 500ms)
                if (isPlaying.get()) {
                    notifyPlaybackStateChange(true)
                }
                
                diagnosticsTickCount++
                if (diagnosticsTickCount % 2 == 0) {
                    // Send status updates to host every 1000ms
                    if (role == "Speaker" && tcpClient != null) {
                        tcpClient?.sendDeviceStatus(
                            deviceName = deviceName,
                            rttMs = clockSynchronizer.lastRttMs,
                            clockOffsetNanos = clockSynchronizer.clockOffsetNanos,
                            bufferDepthMs = jitterBuffer.getBufferDepthMs(48000, 2),
                            driftMs = audioTrackPlayer?.driftMs ?: 0,
                            underruns = jitterBuffer.underrunCount + (audioTrackPlayer?.underrunCount ?: 0),
                            packetLossPercent = if (jitterBuffer.totalPacketsReceived > 0) {
                                (jitterBuffer.packetLossCount.toDouble() / jitterBuffer.totalPacketsReceived.toDouble()) * 100
                            } else 0.0
                        )
                    }
                }
                
                mainHandler.postDelayed(this, 500)
            }
        }
        mainHandler.postDelayed(diagnosticsRunnable!!, 500)
    }

    private fun reportDiagnostics() {
        val seekOffsetMs = currentSeekPositionUs / 1000L
        val actualPos = seekOffsetMs + (audioTrackPlayer?.getActualPlaybackPositionMs() ?: 0L)
        val expectedPos = if (isPlaying.get() && localPlayStartNanos != -1L) {
            seekOffsetMs + ((System.nanoTime() - localPlayStartNanos) / 1_000_000L)
        } else seekOffsetMs

        val diag = JSONObject().apply {
            put("role", role)
            put("ipAddress", getLocalIpAddress() ?: "Not Connected")
            put("controlPort", 8080)
            put("audioPort", udpReceiver?.getLocalPort() ?: 8082)
            put("protocolVersion", 1)
            put("rttMs", clockSynchronizer.lastRttMs)
            put("clockOffsetNanos", clockSynchronizer.clockOffsetNanos)
            put("clockSampleCount", clockSynchronizer.sampleCount)
            
            // Jitter metrics
            put("jitterMs", 4) // mock/estimated jitter variance
            val packetsTotal = jitterBuffer.totalPacketsReceived
            val lossPercent = if (packetsTotal > 0) {
                (jitterBuffer.packetLossCount.toDouble() / packetsTotal.toDouble()) * 100
            } else 0.0
            put("packetLossPercent", lossPercent)
            put("packetsReceived", packetsTotal)
            put("packetsDropped", jitterBuffer.latePacketsDropped + jitterBuffer.packetLossCount)
            
            // Buffer depth
            put("bufferDepthMs", jitterBuffer.getBufferDepthMs(48000, 2))
            put("bufferUnderruns", jitterBuffer.underrunCount + (audioTrackPlayer?.underrunCount ?: 0))
            
            // Time alignment
            put("expectedPositionMs", expectedPos)
            put("actualPositionMs", actualPos)
            put("currentDriftMs", audioTrackPlayer?.driftMs ?: 0)
            put("audioSampleRate", 48000)
            put("channelCount", 2)
            put("streamEpoch", streamEpoch)
        }

        onEventTriggered("onDiagnosticsUpdated", diag.toString())
    }

    private fun reportSpeakerList() {
        val list = org.json.JSONArray()
        for (spk in connectedSpeakers) {
            val diag = speakerDiagnostics[spk.clientId]
            val item = JSONObject().apply {
                put("id", spk.clientId)
                put("name", spk.deviceName)
                put("ip", spk.ip)
                put("latencyMs", diag?.optInt("rttMs", 0) ?: 0)
                put("bufferDepthMs", diag?.optInt("bufferDepthMs", 0) ?: 0)
                put("volume", speakerVolumes[spk.clientId] ?: 1.0)
                
                val drift = diag?.optInt("driftMs", 0) ?: 0
                put("driftMs", drift)
                put("underruns", diag?.optInt("underruns", 0) ?: 0)
                put("packetLoss", diag?.optDouble("packetLossPercent", 0.0) ?: 0.0)
                
                val absDrift = Math.abs(drift)
                val state = when {
                    absDrift < 15 -> "Excellent"
                    absDrift < 25 -> "Good"
                    absDrift < 50 -> "Adjusting"
                    else -> "Poor"
                }
                put("syncState", state)
            }
            list.put(item)
        }
        onEventTriggered("onSpeakerListChanged", list.toString())
    }

    // Helper to extract device IP Address on Wifi/Hotspot interface
    private fun getLocalIpAddress(): String? {
        try {
            val interfaces = NetworkInterface.getNetworkInterfaces()
            for (intf in Collections.list(interfaces)) {
                val addrs = intf.inetAddresses
                for (addr in Collections.list(addrs)) {
                    if (!addr.isLoopbackAddress) {
                        val sAddr = addr.hostAddress ?: ""
                        val isIPv4 = sAddr.indexOf(':') < 0
                        if (isIPv4) return sAddr
                    }
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error getting IP Address", e)
        }
        return null
    }
}
