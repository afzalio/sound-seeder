package com.multiroomaudio.app.bridge

import android.app.Activity
import android.content.Intent
import android.provider.OpenableColumns
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.multiroomaudio.app.audio.AudioEngine
import com.multiroomaudio.app.service.PlaybackForegroundService
import org.json.JSONArray
import org.json.JSONObject
import com.google.zxing.integration.android.IntentIntegrator

class MultiRoomAudioModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {
    
    private val TAG = "MultiRoomAudioModule"
    private var audioEngine: AudioEngine? = null
    
    private var pickerPromise: Promise? = null
    private var qrScanPromise: Promise? = null
    private val REQUEST_CODE_PICK_AUDIO = 9002

    override fun getName(): String = "MultiRoomAudioModule"

    private val activityEventListener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            val qrResult = IntentIntegrator.parseActivityResult(requestCode, resultCode, data)
            if (qrResult != null && qrScanPromise != null) {
                val promise = qrScanPromise
                qrScanPromise = null
                if (qrResult.contents != null) {
                    promise?.resolve(qrResult.contents)
                } else {
                    promise?.reject("SCAN_CANCELLED", "User cancelled QR scan")
                }
                return
            }

            if (requestCode == REQUEST_CODE_PICK_AUDIO) {
                val promise = pickerPromise ?: return
                pickerPromise = null
                
                if (resultCode == Activity.RESULT_OK && data != null) {
                    val uri = data.data
                    if (uri != null) {
                        try {
                            // Persist permission to read this URI across app restarts/backgroundings
                            val takeFlags: Int = Intent.FLAG_GRANT_READ_URI_PERMISSION
                            reactContext.contentResolver.takePersistableUriPermission(uri, takeFlags)
                        } catch (e: Exception) {
                            Log.d(TAG, "Persistable permission not granted or applicable: ${e.message}")
                        }
                        
                        val name = getFileName(uri) ?: "Selected Track"
                        val map = Arguments.createMap().apply {
                            putString("uri", uri.toString())
                            putString("name", name)
                            putString("artist", "Local Audio")
                            putDouble("durationMs", 240000.0) // default fallback; actual length parsed on decode
                        }
                        promise.resolve(map)
                    } else {
                        promise.reject("PICK_FAILED", "No URI returned")
                    }
                } else {
                    promise.reject("PICK_CANCELLED", "User cancelled file picker")
                }
            }
        }
    }

    init {
        // Initialize AudioEngine and bridge events to JS emitter
        audioEngine = AudioEngine(reactContext) { eventName, eventData ->
            sendEvent(eventName, eventData)
        }
        
        reactContext.addActivityEventListener(activityEventListener)
    }

    private fun getFileName(uri: android.net.Uri): String? {
        var result: String? = null
        if (uri.scheme == "content") {
            val cursor = reactContext.contentResolver.query(uri, null, null, null, null)
            try {
                if (cursor != null && cursor.moveToFirst()) {
                    val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (index >= 0) {
                        result = cursor.getString(index)
                    }
                }
            } finally {
                cursor?.close()
            }
        }
        if (result == null) {
            result = uri.path
            val cut = result?.lastIndexOf('/') ?: -1
            if (cut != -1) {
                result = result?.substring(cut + 1)
            }
        }
        return result
    }

    private fun sendEvent(eventName: String, data: Any) {
        try {
            val emitter = reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            
            when (data) {
                is String -> {
                    if (data.startsWith("{")) {
                        emitter.emit(eventName, convertJsonToMap(JSONObject(data)))
                    } else if (data.startsWith("[")) {
                        emitter.emit(eventName, convertJsonToArray(JSONArray(data)))
                    } else {
                        emitter.emit(eventName, data)
                    }
                }
                else -> {
                    emitter.emit(eventName, data)
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error emitting event $eventName", e)
        }
    }

    private fun convertJsonToMap(jsonObject: JSONObject): com.facebook.react.bridge.WritableMap {
        val map = Arguments.createMap()
        val keys = jsonObject.keys()
        while (keys.hasNext()) {
            val key = keys.next()
            val value = jsonObject.get(key)
            when (value) {
                is JSONObject -> map.putMap(key, convertJsonToMap(value))
                is JSONArray -> map.putArray(key, convertJsonToArray(value))
                is Boolean -> map.putBoolean(key, value)
                is Int -> map.putInt(key, value)
                is Long -> map.putDouble(key, value.toDouble())
                is Double -> map.putDouble(key, value)
                is String -> map.putString(key, value)
                else -> {
                    if (value == JSONObject.NULL) {
                        map.putNull(key)
                    } else {
                        map.putString(key, value.toString())
                    }
                }
            }
        }
        return map
    }

    private fun convertJsonToArray(jsonArray: JSONArray): com.facebook.react.bridge.WritableArray {
        val array = Arguments.createArray()
        for (i in 0 until jsonArray.length()) {
            val value = jsonArray.get(i)
            when (value) {
                is JSONObject -> array.pushMap(convertJsonToMap(value))
                is JSONArray -> array.pushArray(convertJsonToArray(value))
                is Boolean -> array.pushBoolean(value)
                is Int -> array.pushInt(value)
                is Long -> array.pushDouble(value.toDouble())
                is Double -> array.pushDouble(value)
                is String -> array.pushString(value)
                else -> {
                    if (value == JSONObject.NULL) {
                        array.pushNull()
                    } else {
                        array.pushString(value.toString())
                    }
                }
            }
        }
        return array
    }

    // --- JS BRIDGE METHODS ---

    @ReactMethod
    fun pickAudioFile(promise: Promise) {
        val currentActivity = reactContext.currentActivity
        if (currentActivity == null) {
            promise.reject("NO_ACTIVITY", "Activity doesn't exist")
            return
        }
        
        pickerPromise = promise
        
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "audio/*"
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false)
        }
        
        try {
            currentActivity.startActivityForResult(intent, REQUEST_CODE_PICK_AUDIO)
        } catch (e: Exception) {
            pickerPromise = null
            promise.reject("PICK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun startHost(deviceName: String, bufferMs: Int, allowLocalPlayback: Boolean, promise: Promise) {
        try {
            // 1. Start foreground service
            val serviceIntent = Intent(reactContext, PlaybackForegroundService::class.java)
            reactContext.startService(serviceIntent)
            
            // 2. Start Host
            val hostIp = audioEngine?.startHost(deviceName, bufferMs, allowLocalPlayback) ?: ""
            
            promise.resolve(hostIp)
        } catch (e: Exception) {
            promise.reject("START_HOST_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun stopHost(promise: Promise) {
        try {
            audioEngine?.stopHost()
            
            // Stop foreground service
            val serviceIntent = Intent(reactContext, PlaybackForegroundService::class.java)
            reactContext.stopService(serviceIntent)
            
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("STOP_HOST_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun startSpeaker(deviceName: String, promise: Promise) {
        try {
            audioEngine?.startSpeaker(deviceName)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("START_SPEAKER_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun stopSpeaker(promise: Promise) {
        try {
            audioEngine?.stopSpeaker()
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("STOP_SPEAKER_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun connectToHost(ip: String, port: Int, udpPort: Int, promise: Promise) {
        try {
            // 1. Start foreground service
            val serviceIntent = Intent(reactContext, PlaybackForegroundService::class.java)
            reactContext.startService(serviceIntent)

            // 2. Connect
            audioEngine?.connectToHost(ip, port, udpPort)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("CONNECT_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun disconnect(promise: Promise) {
        try {
            audioEngine?.disconnect()
            
            // Stop foreground service
            val serviceIntent = Intent(reactContext, PlaybackForegroundService::class.java)
            reactContext.stopService(serviceIntent)
            
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("DISCONNECT_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun selectTrack(uri: String, name: String, artist: String, durationMs: Int, promise: Promise) {
        try {
            audioEngine?.selectTrack(uri, name, artist, durationMs)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("SELECT_TRACK_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun play(promise: Promise) {
        try {
            audioEngine?.play()
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("PLAY_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun pause(promise: Promise) {
        try {
            audioEngine?.pause()
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("PAUSE_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun seek(positionMs: Int, promise: Promise) {
        try {
            audioEngine?.seek(positionMs)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("SEEK_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun next(promise: Promise) {
        audioEngine?.next()
        promise.resolve(null)
    }

    @ReactMethod
    fun previous(promise: Promise) {
        audioEngine?.previous()
        promise.resolve(null)
    }

    @ReactMethod
    fun setVolume(volume: Double, promise: Promise) {
        try {
            audioEngine?.setVolume(volume)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("SET_VOLUME_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun setSpeakerVolume(clientId: String, volume: Double, promise: Promise) {
        try {
            audioEngine?.setSpeakerVolume(clientId, volume)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("SET_SPEAKER_VOLUME_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun triggerManualSync(promise: Promise) {
        try {
            audioEngine?.triggerManualSync()
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("MANUAL_SYNC_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun scanQrCode(promise: Promise) {
        val currentActivity = reactContext.currentActivity
        if (currentActivity == null) {
            promise.reject("NO_ACTIVITY", "Activity doesn't exist")
            return
        }

        qrScanPromise = promise

        try {
            val integrator = IntentIntegrator(currentActivity)
            integrator.captureActivity = CustomScannerActivity::class.java
            integrator.setDesiredBarcodeFormats(IntentIntegrator.QR_CODE)
            integrator.setCameraId(0)
            integrator.setBeepEnabled(true)
            integrator.setBarcodeImageEnabled(false)
            integrator.setOrientationLocked(true)
            integrator.initiateScan()
        } catch (e: Exception) {
            qrScanPromise = null
            promise.reject("SCAN_ERROR", e.message, e)
        }
    }
}
