package com.multiroomaudio.app.network

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.util.Log
import java.net.InetAddress
import java.util.concurrent.ConcurrentLinkedQueue

class DiscoveryManager(
    context: Context,
    private val onHostDiscovered: (name: String, ip: String, port: Int) -> Unit,
    private val onHostLost: (ip: String) -> Unit
) {
    private val TAG = "DiscoveryManager"
    private val SERVICE_TYPE = "_multiroomaudio._tcp."
    private val nsdManager = context.getSystemService(Context.NSD_SERVICE) as NsdManager
    
    private var registrationListener: NsdManager.RegistrationListener? = null
    private var discoveryListener: NsdManager.DiscoveryListener? = null
    
    private var registeredServiceName: String? = null
    private var isDiscovering = false
    private var isRegistered = false

    // Queue to prevent concurrent service resolutions (which fail on some Android versions)
    private val resolveQueue = ConcurrentLinkedQueue<NsdServiceInfo>()
    private var isResolving = false

    @Synchronized
    fun startHostAdvertising(deviceName: String, controlPort: Int) {
        if (isRegistered) {
            stopHostAdvertising()
        }

        registrationListener = object : NsdManager.RegistrationListener {
            override fun onServiceRegistered(nsdServiceInfo: NsdServiceInfo) {
                registeredServiceName = nsdServiceInfo.serviceName
                isRegistered = true
                Log.d(TAG, "NSD Service registered: ${nsdServiceInfo.serviceName}")
            }

            override fun onRegistrationFailed(nsdServiceInfo: NsdServiceInfo, errorCode: Int) {
                Log.e(TAG, "NSD Registration failed: $errorCode")
            }

            override fun onServiceUnregistered(nsdServiceInfo: NsdServiceInfo) {
                isRegistered = false
                Log.d(TAG, "NSD Service unregistered: ${nsdServiceInfo.serviceName}")
            }

            override fun onUnregistrationFailed(nsdServiceInfo: NsdServiceInfo, errorCode: Int) {
                Log.e(TAG, "NSD Unregistration failed: $errorCode")
            }
        }

        val serviceInfo = NsdServiceInfo().apply {
            serviceName = deviceName
            serviceType = SERVICE_TYPE
            port = controlPort
        }

        try {
            nsdManager.registerService(
                serviceInfo,
                NsdManager.PROTOCOL_DNS_SD,
                registrationListener
            )
        } catch (e: Exception) {
            Log.e(TAG, "Failed to register NSD service", e)
        }
    }

    @Synchronized
    fun stopHostAdvertising() {
        if (isRegistered && registrationListener != null) {
            try {
                nsdManager.unregisterService(registrationListener)
            } catch (e: Exception) {
                Log.e(TAG, "Error unregistering NSD service", e)
            }
            registrationListener = null
            isRegistered = false
        }
    }

    @Synchronized
    fun startDiscovery() {
        if (isDiscovering) return

        discoveryListener = object : NsdManager.DiscoveryListener {
            override fun onStartDiscoveryFailed(serviceType: String, errorCode: Int) {
                Log.e(TAG, "Discovery start failed: $errorCode")
                nsdManager.stopServiceDiscovery(this)
            }

            override fun onStopDiscoveryFailed(serviceType: String, errorCode: Int) {
                Log.e(TAG, "Discovery stop failed: $errorCode")
                nsdManager.stopServiceDiscovery(this)
            }

            override fun onDiscoveryStarted(serviceType: String) {
                isDiscovering = true
                Log.d(TAG, "Service discovery started")
            }

            override fun onDiscoveryStopped(serviceType: String) {
                isDiscovering = false
                Log.d(TAG, "Service discovery stopped")
            }

            override fun onServiceFound(serviceInfo: NsdServiceInfo) {
                Log.d(TAG, "Service found: ${serviceInfo.serviceName}")
                
                // Only resolve services that match our service type
                if (serviceInfo.serviceType.equals(SERVICE_TYPE, ignoreCase = true) ||
                    serviceInfo.serviceType.startsWith(SERVICE_TYPE)) {
                    // Ignore our own advertisement if we are also the host
                    if (serviceInfo.serviceName != registeredServiceName) {
                        queueResolve(serviceInfo)
                    }
                }
            }

            override fun onServiceLost(serviceInfo: NsdServiceInfo) {
                Log.d(TAG, "Service lost: ${serviceInfo.serviceName}")
                // On lost, we can't easily query host IP from the lost info. 
                // However, we'll notify that discovery state has changed.
                // We'll pass the name or trigger a list refresh.
                // For simplicity, we trigger lost based on IP (if resolved earlier) or name.
                onHostLost(serviceInfo.serviceName)
            }
        }

        try {
            nsdManager.discoverServices(
                SERVICE_TYPE,
                NsdManager.PROTOCOL_DNS_SD,
                discoveryListener
            )
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start service discovery", e)
        }
    }

    @Synchronized
    fun stopDiscovery() {
        if (isDiscovering && discoveryListener != null) {
            try {
                nsdManager.stopServiceDiscovery(discoveryListener)
            } catch (e: Exception) {
                Log.e(TAG, "Error stopping service discovery", e)
            }
            discoveryListener = null
            isDiscovering = false
            resolveQueue.clear()
            isResolving = false
        }
    }

    @Synchronized
    private fun queueResolve(serviceInfo: NsdServiceInfo) {
        resolveQueue.add(serviceInfo)
        processNextResolve()
    }

    @Synchronized
    private fun processNextResolve() {
        if (isResolving || resolveQueue.isEmpty()) return

        val nextService = resolveQueue.poll() ?: return
        isResolving = true

        nsdManager.resolveService(nextService, object : NsdManager.ResolveListener {
            override fun onResolveFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {
                Log.e(TAG, "Resolve failed for ${serviceInfo.serviceName}: $errorCode")
                isResolving = false
                processNextResolve()
            }

            override fun onServiceResolved(resolvedServiceInfo: NsdServiceInfo) {
                val name = resolvedServiceInfo.serviceName
                val host: InetAddress = resolvedServiceInfo.host
                val ipAddress = host.hostAddress ?: ""
                val port = resolvedServiceInfo.port
                
                Log.d(TAG, "Service resolved: Name=$name, IP=$ipAddress, Port=$port")
                if (ipAddress.isNotEmpty()) {
                    onHostDiscovered(name, ipAddress, port)
                }
                
                isResolving = false
                processNextResolve()
            }
        })
    }
}
