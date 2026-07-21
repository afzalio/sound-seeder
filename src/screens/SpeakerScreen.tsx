import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { PlaybackState, DiagnosticsInfo } from '../services/MultiRoomAudioService';
import { DiagnosticsIcon, SettingsIcon } from '../components/Icons';

const { width } = Dimensions.get('window');

interface SpeakerScreenProps {
  hostName: string;
  hostIp: string;
  playbackState: PlaybackState;
  diagnostics: DiagnosticsInfo;
  onDisconnect: () => void;
  onOpenDiagnostics: () => void;
  onOpenSettings: () => void;
}

export const SpeakerScreen: React.FC<SpeakerScreenProps> = ({
  hostName,
  hostIp,
  playbackState,
  diagnostics,
  onDisconnect,
  onOpenDiagnostics,
  onOpenSettings,
}) => {
  const getStatusColor = () => {
    if (!playbackState.isPlaying) return '#888899'; // Grey
    if (diagnostics.bufferDepthMs < 100) return '#EF5350'; // Red - underrun risk
    if (Math.abs(diagnostics.currentDriftMs) > 25) return '#FFCA28'; // Yellow - syncing/drift
    return '#00E676'; // Green - synchronized
  };

  const getStatusText = () => {
    if (!playbackState.isPlaying) return 'Paused';
    if (diagnostics.bufferDepthMs < 100) return 'Buffering...';
    if (Math.abs(diagnostics.currentDriftMs) > 25) return 'Syncing Timeline';
    return 'Synchronized & Playing';
  };

  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const progressPercent = playbackState.durationMs > 0
    ? (playbackState.positionMs / playbackState.durationMs) * 100
    : 0;

  return (
    <View style={styles.container}>
      {/* Background neon elements */}
      <View style={styles.neonBlob} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSubtitle}>Connected Speaker</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {hostName || 'Living Room Host'}
          </Text>
          <Text style={styles.hostIp}>Host IP: {hostIp}</Text>
        </View>
        <TouchableOpacity style={styles.disconnectButton} onPress={onDisconnect}>
          <Text style={styles.disconnectButtonText}>Disconnect</Text>
        </TouchableOpacity>
      </View>

      {/* Status Ring / Indicator */}
      <View style={styles.statusContainer}>
        <View style={[styles.statusRing, { borderColor: getStatusColor() }]}>
          <Text style={[styles.statusMainText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
          <Text style={styles.statusSubText}>
            Sync: {diagnostics.currentDriftMs > 0 ? '+' : ''}
            {diagnostics.currentDriftMs} ms
          </Text>
        </View>
      </View>

      {/* Track Information Card */}
      <View style={styles.trackCard}>
        <Text style={styles.trackName} numberOfLines={1}>
          {playbackState.trackName || 'Waiting for stream...'}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {playbackState.artist || 'Waiting for Host to play music'}
        </Text>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>
          <View style={styles.timeLabels}>
            <Text style={styles.timeText}>{formatTime(playbackState.positionMs)}</Text>
            <Text style={styles.timeText}>{formatTime(playbackState.durationMs)}</Text>
          </View>
        </View>
      </View>

      {/* Connection Info Panel */}
      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Ping Latency</Text>
          <Text style={styles.statValue}>{diagnostics.rttMs} ms</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Jitter Buffer</Text>
          <Text style={styles.statValue}>{diagnostics.bufferDepthMs} ms</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Packet Loss</Text>
          <Text style={styles.statValue}>
            {diagnostics.packetLossPercent.toFixed(1)}%
          </Text>
        </View>
      </View>

      {/* Navigation shortcuts */}
      <View style={styles.shortcutsContainer}>
        <TouchableOpacity
          style={[styles.shortcutButton, styles.primaryShortcut]}
          onPress={onOpenDiagnostics}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <DiagnosticsIcon color="#ffffff" size={14} />
            <Text style={styles.shortcutBtnText}>Detailed Diagnostics</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shortcutButton, styles.secondaryShortcut]}
          onPress={onOpenSettings}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <SettingsIcon color="#ffffff" size={14} />
            <Text style={styles.shortcutBtnText}>Settings</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0c',
    paddingTop: 12,
    justifyContent: 'space-between',
  },
  neonBlob: {
    position: 'absolute',
    top: '30%',
    left: '-20%',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(0, 230, 118, 0.08)', // Neon Green
    blurRadius: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6e6e7a',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 2,
    maxWidth: width - 180,
  },
  hostIp: {
    fontSize: 12,
    color: '#00E676',
    fontWeight: '600',
    marginTop: 2,
  },
  disconnectButton: {
    backgroundColor: 'rgba(239, 83, 80, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 83, 80, 0.3)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  disconnectButtonText: {
    color: '#EF5350',
    fontWeight: 'bold',
    fontSize: 13,
  },
  statusContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  statusRing: {
    width: width * 0.55,
    height: width * 0.55,
    borderRadius: (width * 0.55) / 2,
    borderWidth: 6,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 5,
  },
  statusMainText: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  statusSubText: {
    fontSize: 12,
    color: '#a0a0ab',
    marginTop: 8,
    fontWeight: '600',
  },
  trackCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    marginHorizontal: 24,
    padding: 20,
  },
  trackName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  artistName: {
    fontSize: 13,
    color: '#888899',
    marginBottom: 16,
  },
  progressContainer: {
    width: '100%',
  },
  progressBarBg: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#00E676',
    borderRadius: 2,
  },
  timeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  timeText: {
    color: '#6e6e7a',
    fontSize: 11,
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    marginHorizontal: 24,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#6e6e7a',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 4,
  },
  divider: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  shortcutsContainer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 12,
  },
  shortcutButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  primaryShortcut: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  secondaryShortcut: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  shortcutBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
