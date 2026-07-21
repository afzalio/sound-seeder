import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from 'react-native';
import { SpeakerDevice, PlaybackState } from '../services/MultiRoomAudioService';
import { PlayIcon, PauseIcon, NextIcon, PreviousIcon, QueueIcon, SettingsIcon, DiagnosticsIcon } from '../components/Icons';

const { width } = Dimensions.get('window');

interface HostDashboardScreenProps {
  hostIp: string;
  playbackState: PlaybackState;
  speakers: SpeakerDevice[];
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (positionMs: number) => void;
  onStopHost: () => void;
  onRemoveSpeaker: (id: string) => void;
  onOpenQueue: () => void;
  onOpenSettings: () => void;
  onOpenDiagnostics: () => void;
}

export const HostDashboardScreen: React.FC<HostDashboardScreenProps> = ({
  hostIp,
  playbackState,
  speakers,
  onPlayPause,
  onNext,
  onPrevious,
  onSeek,
  onStopHost,
  onRemoveSpeaker,
  onOpenQueue,
  onOpenSettings,
  onOpenDiagnostics,
}) => {
  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getSyncBadgeColor = (state: string) => {
    switch (state) {
      case 'Excellent':
        return '#00E676'; // Vibrant green
      case 'Good':
        return '#29B6F6'; // Sky blue
      case 'Adjusting':
        return '#FFCA28'; // Warm yellow
      default:
        return '#EF5350'; // Coral red
    }
  };

  const progressPercent = playbackState.durationMs > 0
    ? (playbackState.positionMs / playbackState.durationMs) * 100
    : 0;

  return (
    <View style={styles.container}>
      {/* Decorative Blob */}
      <View style={styles.neonBlob} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Host Panel</Text>
          <Text style={styles.ipText}>IP: {hostIp || 'Initializing...'}</Text>
        </View>
        <TouchableOpacity style={styles.stopButton} onPress={onStopHost}>
          <Text style={styles.stopButtonText}>Stop</Text>
        </TouchableOpacity>
      </View>

      {/* Media Player Card */}
      <View style={styles.playerCard}>
        <View style={styles.artworkPlaceholder}>
          <Text style={styles.artworkNote}>🔊 STREAMING</Text>
        </View>

        <Text style={styles.trackName} numberOfLines={1}>
          {playbackState.trackName || 'No Track Selected'}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {playbackState.artist || 'Tap "Queue" to add music'}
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

        {/* Control Buttons */}
        <View style={styles.controls}>
          <TouchableOpacity style={styles.controlButton} onPress={onPrevious}>
            <PreviousIcon color="#ffffff" size={18} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, styles.playButton]}
            onPress={onPlayPause}
          >
            {playbackState.isPlaying ? (
              <PauseIcon color="#ffffff" size={22} />
            ) : (
              <PlayIcon color="#ffffff" size={22} />
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlButton} onPress={onNext}>
            <NextIcon color="#ffffff" size={18} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Navigation Footer */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity style={styles.tabButton} onPress={onOpenQueue}>
          <View style={styles.tabIconContainer}>
            <QueueIcon color="#a0a0ab" size={18} />
          </View>
          <Text style={styles.tabText}>Queue</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabButton} onPress={onOpenSettings}>
          <View style={styles.tabIconContainer}>
            <SettingsIcon color="#a0a0ab" size={18} />
          </View>
          <Text style={styles.tabText}>Settings</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabButton} onPress={onOpenDiagnostics}>
          <View style={styles.tabIconContainer}>
            <DiagnosticsIcon color="#a0a0ab" size={18} />
          </View>
          <Text style={styles.tabText}>Diagnostics</Text>
        </TouchableOpacity>
      </View>

      {/* Speakers Header */}
      <View style={styles.speakersHeader}>
        <Text style={styles.speakersSectionTitle}>
          Speakers ({speakers.length})
        </Text>
      </View>

      {/* Connected Speakers List */}
      <FlatList
        data={speakers}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.speakerRow}>
            <View style={styles.speakerInfo}>
              <Text style={styles.speakerName}>{item.name}</Text>
              <Text style={styles.speakerDetails}>
                IP: {item.ip}  •  RTT: {item.latencyMs}ms  •  Drift: {item.driftMs}ms
              </Text>
            </View>

            <View style={styles.speakerRight}>
              <View
                style={[
                  styles.syncBadge,
                  { backgroundColor: getSyncBadgeColor(item.syncState) },
                ]}
              >
                <Text style={styles.syncBadgeText}>{item.syncState}</Text>
              </View>

              <TouchableOpacity
                onPress={() => onRemoveSpeaker(item.id)}
                style={styles.disconnectBtn}
              >
                <Text style={styles.disconnectBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No Speakers Connected</Text>
            <Text style={styles.emptySubtitle}>
              Speakers will see your session "{hostIp}" automatically.
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0c',
    paddingTop: 12,
  },
  neonBlob: {
    position: 'absolute',
    top: '20%',
    right: '-20%',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(138, 43, 226, 0.12)',
    blurRadius: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  ipText: {
    fontSize: 14,
    color: '#8A2BE2',
    fontWeight: '600',
    marginTop: 2,
  },
  stopButton: {
    backgroundColor: 'rgba(239, 83, 80, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(239, 83, 80, 0.4)',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  stopButtonText: {
    color: '#EF5350',
    fontWeight: 'bold',
    fontSize: 13,
  },
  playerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24,
    marginHorizontal: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  artworkPlaceholder: {
    width: width * 0.4,
    height: width * 0.4,
    borderRadius: 16,
    backgroundColor: 'rgba(138, 43, 226, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.3)',
  },
  artworkNote: {
    color: '#8A2BE2',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 2,
  },
  trackName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 4,
  },
  artistName: {
    fontSize: 14,
    color: '#888899',
    textAlign: 'center',
    marginBottom: 24,
  },
  progressContainer: {
    width: '100%',
    marginBottom: 24,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#8A2BE2',
    borderRadius: 2,
  },
  timeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeText: {
    color: '#6e6e7a',
    fontSize: 12,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 32,
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#8A2BE2',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  controlIcon: {
    fontSize: 20,
    color: '#ffffff',
  },
  playIcon: {
    fontSize: 24,
    marginLeft: 2,
  },
  tabsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 12,
    marginBottom: 20,
  },
  tabButton: {
    alignItems: 'center',
    flex: 1,
  },
  tabIconContainer: {
    marginBottom: 6,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabText: {
    fontSize: 12,
    color: '#a0a0ab',
    fontWeight: '600',
  },
  speakersHeader: {
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  speakersSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  speakerInfo: {
    flex: 1,
  },
  speakerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  speakerDetails: {
    fontSize: 12,
    color: '#6e6e7a',
    marginTop: 4,
  },
  speakerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  syncBadge: {
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  syncBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#000000',
  },
  disconnectBtn: {
    padding: 8,
  },
  disconnectBtnText: {
    color: '#EF5350',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#6e6e7a',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#4e4e5a',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 20,
  },
});
