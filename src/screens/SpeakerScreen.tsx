import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { PlaybackState, DiagnosticsInfo } from '../services/MultiRoomAudioService';
import { DiagnosticsIcon, SettingsIcon, ThemeToggleIcon } from '../components/Icons';

const { width } = Dimensions.get('window');

interface SpeakerScreenProps {
  hostName: string;
  hostIp: string;
  playbackState: PlaybackState;
  diagnostics: DiagnosticsInfo;
  onDisconnect: () => void;
  onOpenDiagnostics: () => void;
  onOpenSettings: () => void;
  theme: any;
  toggleTheme: () => void;
}

export const SpeakerScreen: React.FC<SpeakerScreenProps> = ({
  hostName,
  hostIp,
  playbackState,
  diagnostics,
  onDisconnect,
  onOpenDiagnostics,
  onOpenSettings,
  theme,
  toggleTheme,
}) => {
  const styles = getStyles(theme);

  const getStatusColor = () => {
    if (!playbackState.isPlaying) return '#888899';
    if (diagnostics.bufferDepthMs < 100) return '#EF5350';
    if (Math.abs(diagnostics.currentDriftMs) > 25) return '#FFCA28';
    return '#00E676';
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

  return (
    <View style={styles.container}>
      {/* Decorative Blob */}
      <View style={styles.neonBlob} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Speaker Panel</Text>
          <Text style={styles.hostText}>Connected to: {hostName || 'Host'}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.7}>
            <ThemeToggleIcon isLight={theme.statusBar === 'dark-content'} color={theme.text} size={18} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.disconnectButton} onPress={onDisconnect} activeOpacity={0.7}>
            <Text style={styles.disconnectButtonText}>Disconnect</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Audio Wave / Speaker Glowing Circle */}
      <View style={styles.audioWaveContainer}>
        <View
          style={[
            styles.glowOuterCircle,
            playbackState.isPlaying && { borderColor: getStatusColor() },
          ]}
        >
          <View
            style={[
              styles.glowInnerCircle,
              playbackState.isPlaying && { backgroundColor: getStatusColor() + '20' },
            ]}
          >
            <Text style={[styles.speakerEmoji, { color: theme.text }]}>🔊</Text>
          </View>
        </View>
      </View>

      {/* Playback Details */}
      <View style={styles.playbackDetailsCard}>
        <Text style={styles.statusLabel} style={[styles.statusLabel, { color: getStatusColor() }]}>
          ● {getStatusText()}
        </Text>

        <Text style={styles.trackTitle} numberOfLines={1}>
          {playbackState.trackName || 'Waiting for audio...'}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {playbackState.artist || 'Host has not started playback'}
        </Text>

        {/* Progress Bar (Mirror of Host) */}
        {playbackState.durationMs > 0 && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${(playbackState.positionMs / playbackState.durationMs) * 100}%`,
                    backgroundColor: getStatusColor(),
                  },
                ]}
              />
            </View>
            <View style={styles.timeLabels}>
              <Text style={styles.timeText}>{formatTime(playbackState.positionMs)}</Text>
              <Text style={styles.timeText}>{formatTime(playbackState.durationMs)}</Text>
            </View>
          </View>
        )}
      </View>

      {/* Quick Nav Footer Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity style={styles.tabButton} onPress={onOpenSettings} activeOpacity={0.7}>
          <View style={styles.tabIconContainer}>
            <SettingsIcon color={theme.subText} size={18} />
          </View>
          <Text style={styles.tabText}>Settings</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabButton} onPress={onOpenDiagnostics} activeOpacity={0.7}>
          <View style={styles.tabIconContainer}>
            <DiagnosticsIcon color={theme.subText} size={18} />
          </View>
          <Text style={styles.tabText}>Diagnostics</Text>
        </TouchableOpacity>
      </View>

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
      paddingTop: 12,
    },
    neonBlob: {
      position: 'absolute',
      bottom: '10%',
      left: '-20%',
      width: 250,
      height: 250,
      borderRadius: 125,
      backgroundColor: theme.blob2,
      blurRadius: 50,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 24,
      marginBottom: 32,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.text,
    },
    hostText: {
      fontSize: 13,
      color: theme.accent,
      fontWeight: '600',
      marginTop: 2,
    },
    headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    themeToggle: {
      padding: 8,
      borderRadius: 8,
      backgroundColor: theme.cardBg,
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    disconnectButton: {
      backgroundColor: 'rgba(239, 83, 80, 0.15)',
      borderWidth: 1,
      borderColor: 'rgba(239, 83, 80, 0.3)',
      borderRadius: 8,
      paddingVertical: 6,
      paddingHorizontal: 16,
    },
    disconnectButtonText: {
      color: '#EF5350',
      fontWeight: 'bold',
      fontSize: 13,
    },
    audioWaveContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: 20,
    },
    glowOuterCircle: {
      width: width * 0.44,
      height: width * 0.44,
      borderRadius: (width * 0.44) / 2,
      borderWidth: 1.5,
      borderColor: 'rgba(255, 255, 255, 0.06)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    glowInnerCircle: {
      width: width * 0.34,
      height: width * 0.34,
      borderRadius: (width * 0.34) / 2,
      backgroundColor: theme.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 10,
      elevation: 4,
    },
    speakerEmoji: {
      fontSize: 48,
    },
    playbackDetailsCard: {
      backgroundColor: theme.cardBg,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      borderRadius: 24,
      marginHorizontal: 24,
      padding: 24,
      alignItems: 'center',
      marginBottom: 32,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.1,
      shadowRadius: 16,
      elevation: 4,
    },
    statusLabel: {
      fontSize: 11,
      fontWeight: '900',
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: 16,
    },
    trackTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.text,
      textAlign: 'center',
      marginBottom: 6,
      paddingHorizontal: 12,
    },
    artistName: {
      fontSize: 13,
      color: theme.subText,
      textAlign: 'center',
      marginBottom: 20,
      opacity: 0.8,
    },
    progressContainer: {
      width: '100%',
    },
    progressBarBg: {
      height: 4,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)',
      borderRadius: 2,
      width: '100%',
      overflow: 'hidden',
    },
    progressBarFill: {
      height: '100%',
      borderRadius: 2,
    },
    timeLabels: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
    },
    timeText: {
      color: theme.subText,
      fontSize: 11,
      opacity: 0.8,
    },
    tabsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      backgroundColor: theme.cardBg,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: theme.cardBorder,
      paddingVertical: 12,
      marginBottom: 20,
      marginTop: 'auto',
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
      color: theme.subText,
      fontWeight: '600',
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
