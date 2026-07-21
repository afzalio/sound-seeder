import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { DiagnosticsInfo } from '../services/MultiRoomAudioService';
import { BackIcon } from '../components/Icons';

interface DiagnosticsScreenProps {
  diagnostics: DiagnosticsInfo;
  onBack: () => void;
}

export const DiagnosticsScreen: React.FC<DiagnosticsScreenProps> = ({
  diagnostics,
  onBack,
}) => {
  const formatOffset = (nanos: number) => {
    const ms = nanos / 1000000;
    return `${ms > 0 ? '+' : ''}${ms.toFixed(3)} ms`;
  };

  const getSyncErrorStatus = (errorMs: number) => {
    const absError = Math.abs(errorMs);
    if (absError < 15) return { text: 'Excellent', color: '#00E676' };
    if (absError < 25) return { text: 'Good', color: '#29B6F6' };
    if (absError < 50) return { text: 'Adjusting', color: '#FFCA28' };
    return { text: 'Poor (Resync Needed)', color: '#EF5350' };
  };

  const syncStatus = getSyncErrorStatus(diagnostics.currentDriftMs);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <BackIcon color="#a0a0ab" size={14} />
            <Text style={styles.backButtonText}>Back</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Engine Diagnostics</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Sync Summary Card */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Automated Sync Alignment</Text>
          <Text style={[styles.summaryValue, { color: syncStatus.color }]}>
            {syncStatus.text}
          </Text>
          <Text style={styles.summarySubtext}>
            Measured Timeline Error: {diagnostics.currentDriftMs > 0 ? '+' : ''}
            {diagnostics.currentDriftMs} ms
          </Text>
        </View>

        {/* Sync Parameters */}
        <Text style={styles.sectionHeader}>Clock Synchronization (NTP)</Text>
        <View style={styles.statsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Estimated RTT</Text>
            <Text style={styles.value}>{diagnostics.rttMs} ms</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Calculated Clock Offset</Text>
            <Text style={styles.value}>{formatOffset(diagnostics.clockOffsetNanos)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>NTP Sample Count</Text>
            <Text style={styles.value}>{diagnostics.clockSampleCount} / 10</Text>
          </View>
        </View>

        {/* Audio Buffer & Stream Parameters */}
        <Text style={styles.sectionHeader}>Audio Stream & Buffering</Text>
        <View style={styles.statsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Jitter Buffer Depth</Text>
            <Text style={styles.value}>{diagnostics.bufferDepthMs} ms</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Buffer Underruns</Text>
            <Text style={styles.value}>{diagnostics.bufferUnderruns}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Sample Format</Text>
            <Text style={styles.value}>
              PCM {diagnostics.audioSampleRate}Hz Stereo 16-bit
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Stream Epoch</Text>
            <Text style={styles.value}>Gen #{diagnostics.streamEpoch}</Text>
          </View>
        </View>

        {/* Networking Stats */}
        <Text style={styles.sectionHeader}>Network Quality (UDP)</Text>
        <View style={styles.statsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Packets Received</Text>
            <Text style={styles.value}>{diagnostics.packetsReceived}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Packets Discarded</Text>
            <Text style={styles.value}>{diagnostics.packetsDropped}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Estimated Packet Loss</Text>
            <Text style={[styles.value, diagnostics.packetLossPercent > 2 && { color: '#EF5350' }]}>
              {diagnostics.packetLossPercent.toFixed(2)}%
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Jitter Deviation</Text>
            <Text style={styles.value}>{diagnostics.jitterMs} ms</Text>
          </View>
        </View>

        {/* Monotonic timeline offsets */}
        <Text style={styles.sectionHeader}>Timeline Tracking</Text>
        <View style={styles.statsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Expected Session Pos</Text>
            <Text style={styles.value}>{diagnostics.expectedPositionMs} ms</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Actual Playback Pos</Text>
            <Text style={styles.value}>{diagnostics.actualPositionMs} ms</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Drift Correction Target</Text>
            <Text style={styles.value}>
              {diagnostics.currentDriftMs > 0 ? 'Slow Down' : 'Speed Up'} (
              {diagnostics.currentDriftMs} ms)
            </Text>
          </View>
        </View>

        {/* Connection status footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Local IP: {diagnostics.ipAddress || 'Not Connected'}  •  Ports:{' '}
            {diagnostics.controlPort} (TCP) / {diagnostics.audioPort} (UDP)
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0c',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  backButtonText: {
    color: '#a0a0ab',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  headerRightSpacer: {
    width: 60,
  },
  content: {
    padding: 24,
  },
  summaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 24,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6e6e7a',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '900',
    marginVertical: 8,
  },
  summarySubtext: {
    fontSize: 13,
    color: '#a0a0ab',
    fontWeight: '600',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#8A2BE2',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 12,
    marginBottom: 8,
  },
  statsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  label: {
    fontSize: 14,
    color: '#a0a0ab',
  },
  value: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  footer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  footerText: {
    fontSize: 11,
    color: '#4e4e5a',
    textAlign: 'center',
  },
});
