package com.multiroomaudio.app.sync

import java.util.Collections

class ClockSynchronizer {
    
    // Live synchronization statistics
    @Volatile var clockOffsetNanos: Long = 0
        private set
    @Volatile var lastRttMs: Int = 0
        private set
    @Volatile var sampleCount: Int = 0
        private set

    // Simple data class for sync samples
    private data class SyncSample(val rttNanos: Long, val offsetNanos: Long)

    private val samples = Collections.synchronizedList(mutableListOf<SyncSample>())
    private val maxSamples = 10

    fun reset() {
        samples.clear()
        clockOffsetNanos = 0
        lastRttMs = 0
        sampleCount = 0
    }

    // Capture a sync sample:
    // t1: Speaker client sent sync request (local elapsed time)
    // t2: Host server received request (Host elapsed time)
    // t3: Host server sent response (Host elapsed time)
    // t4: Speaker client received response (local elapsed time)
    fun addSample(t1Nanos: Long, t2Nanos: Long, t3Nanos: Long, t4Nanos: Long) {
        val rttNanos = (t4Nanos - t1Nanos) - (t3Nanos - t2Nanos)
        val offsetNanos = ((t2Nanos - t1Nanos) + (t3Nanos - t4Nanos)) / 2
        
        lastRttMs = (rttNanos / 1_000_000).toInt()
        
        samples.add(SyncSample(rttNanos, offsetNanos))
        if (samples.size > maxSamples) {
            samples.removeAt(0)
        }

        recalculateOffset()
    }

    private fun recalculateOffset() {
        if (samples.isEmpty()) return

        val snapshot = synchronized(samples) { ArrayList(samples) }
        sampleCount = snapshot.size

        // If we only have a few samples, just average them
        if (snapshot.size < 4) {
            var sumOffset = 0L
            for (s in snapshot) {
                sumOffset += s.offsetNanos
            }
            clockOffsetNanos = sumOffset / snapshot.size
            return
        }

        // Sort by RTT (lowest latency is best, having least network queuing noise)
        snapshot.sortBy { it.rttNanos }

        // Keep the best 50% samples (lowest RTTs) to average the offset
        val bestCount = Math.max(1, snapshot.size / 2)
        var sumOffset = 0L
        for (i in 0 until bestCount) {
            sumOffset += snapshot[i].offsetNanos
        }
        clockOffsetNanos = sumOffset / bestCount
    }

    // Convert Host Monotonic Time to Speaker Local Monotonic Time
    fun hostToLocalTime(hostTimeNanos: Long): Long {
        return hostTimeNanos - clockOffsetNanos
    }

    // Convert Speaker Local Monotonic Time to Host Monotonic Time
    fun localToHostTime(localTimeNanos: Long): Long {
        return localTimeNanos + clockOffsetNanos
    }

    // Utility to get current local monotonic time in nanoseconds
    fun getCurrentMonotonicTimeNanos(): Long {
        return System.nanoTime()
    }
}
