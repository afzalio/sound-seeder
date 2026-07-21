import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { MultiRoomAudioService } from '../services/MultiRoomAudioService';
import { BackIcon } from '../components/Icons';

export interface QueueItem {
  uri: string;
  name: string;
  artist: string;
  durationMs: number;
}

interface QueueScreenProps {
  queue: QueueItem[];
  currentTrackIndex: number;
  onAddTrack: (track: QueueItem) => void;
  onRemoveTrack: (index: number) => void;
  onPlayTrack: (index: number) => void;
  onClearQueue: () => void;
  onBack: () => void;
}

export const QueueScreen: React.FC<QueueScreenProps> = ({
  queue,
  currentTrackIndex,
  onAddTrack,
  onRemoveTrack,
  onPlayTrack,
  onClearQueue,
  onBack,
}) => {
  const handlePickDocument = async () => {
    try {
      const res = await MultiRoomAudioService.pickAudioFile();

      // Extract details from chosen file
      const track: QueueItem = {
        uri: res.uri,
        name: res.name || 'Unknown Track',
        artist: 'Local File',
        durationMs: res.durationMs || 240000,
      };

      onAddTrack(track);
    } catch (err: any) {
      if (err?.code === 'PICK_CANCELLED') {
        console.log('[DocumentPicker] Cancelled picker');
      } else {
        console.error('[DocumentPicker] Error', err);
      }
    }
  };

  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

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
        <Text style={styles.headerTitle}>Playback Queue</Text>
        <TouchableOpacity style={styles.clearButton} onPress={onClearQueue}>
          <Text style={styles.clearButtonText}>Clear</Text>
        </TouchableOpacity>
      </View>

      {/* Add Track Button */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={handlePickDocument}
        activeOpacity={0.8}
      >
        <Text style={styles.addButtonText}>+ Add Local Audio File</Text>
      </TouchableOpacity>

      {/* Playlist Queue */}
      <FlatList
        data={queue}
        keyExtractor={(item, index) => `${item.uri}-${index}`}
        renderItem={({ item, index }) => {
          const isPlaying = index === currentTrackIndex;
          return (
            <View style={[styles.trackRow, isPlaying && styles.activeTrackRow]}>
              <TouchableOpacity
                style={styles.trackInfo}
                onPress={() => onPlayTrack(index)}
              >
                <Text
                  style={[styles.trackName, isPlaying && styles.activeTrackText]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text style={styles.trackArtist}>{item.artist}</Text>
              </TouchableOpacity>

              <View style={styles.trackRight}>
                <Text style={styles.trackDuration}>{formatTime(item.durationMs)}</Text>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => onRemoveTrack(index)}
                >
                  <Text style={styles.removeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Queue is Empty</Text>
            <Text style={styles.emptySubtitle}>
              Tap the button above to import local songs from your device.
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
  clearButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  clearButtonText: {
    color: '#EF5350',
    fontSize: 14,
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.3)',
    borderRadius: 12,
    margin: 24,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#8A2BE2',
    fontSize: 15,
    fontWeight: 'bold',
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  trackRow: {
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
  activeTrackRow: {
    backgroundColor: 'rgba(138, 43, 226, 0.08)',
    borderColor: 'rgba(138, 43, 226, 0.25)',
  },
  trackInfo: {
    flex: 1,
    marginRight: 12,
  },
  trackName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  activeTrackText: {
    color: '#8A2BE2',
  },
  trackArtist: {
    fontSize: 12,
    color: '#6e6e7a',
    marginTop: 4,
  },
  trackRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  trackDuration: {
    fontSize: 13,
    color: '#6e6e7a',
  },
  removeButton: {
    padding: 8,
  },
  removeButtonText: {
    color: '#EF5350',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6e6e7a',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#4e4e5a',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
});
