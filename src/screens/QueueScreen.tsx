import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { MultiRoomAudioService } from '../services/MultiRoomAudioService';
import { BackIcon, ThemeToggleIcon } from '../components/Icons';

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
  theme: any;
  toggleTheme: () => void;
}

export const QueueScreen: React.FC<QueueScreenProps> = ({
  queue,
  currentTrackIndex,
  onAddTrack,
  onRemoveTrack,
  onPlayTrack,
  onClearQueue,
  onBack,
  theme,
  toggleTheme,
}) => {
  const styles = getStyles(theme);

  const handlePickDocument = async () => {
    try {
      const res = await MultiRoomAudioService.pickAudioFile();

      const track: QueueItem = {
        uri: res.uri,
        name: res.name || 'Unknown Track',
        artist: 'Local File',
        durationMs: res.durationMs || 240000,
      };

      onAddTrack(track);
    } catch (err) {
      console.log('Pick cancelled or failed:', err);
    }
  };

  const formatDuration = (ms: number) => {
    const secs = Math.floor(ms / 1000);
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
  };

  return (
    <View style={styles.container}>
      {/* Decorative Blob */}
      <View style={styles.neonBlob} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <View style={styles.backButtonContent}>
            <BackIcon color={theme.text} size={14} />
            <Text style={styles.backText}>Back</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Play Queue</Text>
        <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.7}>
          <ThemeToggleIcon isLight={theme.statusBar === 'dark-content'} color={theme.text} size={18} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={queue}
        keyExtractor={(_, index) => index.toString()}
        ListHeaderComponent={
          <View style={styles.actionsBar}>
            <TouchableOpacity
              style={styles.addButton}
              onPress={handlePickDocument}
              activeOpacity={0.8}
            >
              <Text style={styles.addButtonText}>＋ Import Audio Track</Text>
            </TouchableOpacity>

            {queue.length > 0 && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={onClearQueue}
                activeOpacity={0.8}
              >
                <Text style={styles.clearButtonText}>Clear Queue</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item, index }) => {
          const isActive = index === currentTrackIndex;
          return (
            <TouchableOpacity
              style={[
                styles.trackRow,
                isActive && styles.activeTrackRow,
              ]}
              onPress={() => onPlayTrack(index)}
              activeOpacity={0.8}
            >
              <View style={styles.trackInfo}>
                <Text
                  style={[
                    styles.trackName,
                    isActive && styles.activeTrackName,
                  ]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text style={styles.trackArtist}>{item.artist}</Text>
              </View>

              <View style={styles.trackRight}>
                <Text style={styles.trackDuration}>
                  {formatDuration(item.durationMs)}
                </Text>
                <TouchableOpacity
                  onPress={() => onRemoveTrack(index)}
                  style={styles.deleteButton}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.deleteButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Queue is empty</Text>
            <Text style={styles.emptySubtitle}>
              Tap "Import Audio Track" to load a music file from your device storage.
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />

      {/* Developer Badge Footer */}
      <View style={styles.devFooter}>
        <Text style={styles.devText}>Developed by </Text>
        <Text style={styles.devName}>Afzal Ali </Text>
        <Text style={styles.devGithub}>(@afzalio)</Text>
      </View>
    </View>
  );
};

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    neonBlob: {
      position: 'absolute',
      top: '10%',
      right: '-20%',
      width: 250,
      height: 250,
      borderRadius: 125,
      backgroundColor: theme.blob1,
      blurRadius: 50,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderColor: theme.cardBorder,
    },
    backButton: {
      paddingVertical: 6,
      paddingRight: 12,
    },
    backButtonContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    backText: {
      color: theme.text,
      fontSize: 14,
      fontWeight: '600',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.text,
    },
    themeToggle: {
      padding: 6,
      borderRadius: 8,
      backgroundColor: theme.cardBg,
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    actionsBar: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingVertical: 16,
      gap: 12,
    },
    addButton: {
      flex: 1,
      backgroundColor: theme.accent,
      borderRadius: 10,
      paddingVertical: 12,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.15)',
    },
    addButtonText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: 14,
    },
    clearButton: {
      backgroundColor: theme.cardBg,
      borderRadius: 10,
      paddingVertical: 12,
      paddingHorizontal: 16,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    clearButtonText: {
      color: '#EF5350',
      fontWeight: 'bold',
      fontSize: 14,
    },
    listContent: {
      paddingBottom: 48,
    },
    trackRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 16,
      paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderColor: theme.cardBorder,
    },
    activeTrackRow: {
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.04)' : 'rgba(138, 43, 226, 0.08)',
    },
    trackInfo: {
      flex: 1,
      paddingRight: 16,
    },
    trackName: {
      fontSize: 15,
      fontWeight: 'bold',
      color: theme.text,
    },
    activeTrackName: {
      color: theme.accent,
    },
    trackArtist: {
      fontSize: 12,
      color: theme.subText,
      marginTop: 4,
      opacity: 0.8,
    },
    trackRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    trackDuration: {
      fontSize: 13,
      color: theme.subText,
    },
    deleteButton: {
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    deleteButtonText: {
      color: '#EF5350',
      fontSize: 13,
      fontWeight: 'bold',
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 80,
      paddingHorizontal: 40,
    },
    emptyTitle: {
      fontSize: 15,
      fontWeight: 'bold',
      color: theme.subText,
    },
    emptySubtitle: {
      fontSize: 12,
      color: theme.subText,
      textAlign: 'center',
      marginTop: 6,
      lineHeight: 18,
      opacity: 0.8,
    },
    devFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 0, 0, 0.03)' : 'rgba(0, 0, 0, 0.2)',
      borderTopWidth: 1,
      borderTopColor: theme.cardBorder,
    },
    devText: {
      fontSize: 10,
      color: theme.subText,
      opacity: 0.7,
    },
    devName: {
      fontSize: 10,
      color: theme.text,
      fontWeight: 'bold',
    },
    devGithub: {
      fontSize: 9,
      color: theme.accent,
      fontWeight: 'bold',
    },
  });
