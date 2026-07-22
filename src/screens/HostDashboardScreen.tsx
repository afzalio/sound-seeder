import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Modal,
  PanResponder,
  GestureResponderEvent,
} from 'react-native';
import { SpeakerDevice, PlaybackState } from '../services/MultiRoomAudioService';
import { QRCodeView } from '../components/QRCodeView';
import {
  PlayIcon,
  PauseIcon,
  NextIcon,
  PreviousIcon,
  QueueIcon,
  SettingsIcon,
  DiagnosticsIcon,
  QrCodeIcon,
  ThemeToggleIcon,
  SyncIcon,
} from '../components/Icons';

const { width } = Dimensions.get('window');

// Utility to encode IP Address to 6-7 letter Room Code
const ipToRoomCode = (ip: string): string => {
  if (!ip) return '...';
  const parts = ip.split('.');
  if (parts.length !== 4) return '...';
  try {
    let value = 0;
    for (const part of parts) {
      value = (value * 256) + parseInt(part, 10);
    }
    return value.toString(36).toUpperCase();
  } catch (e) {
    return '...';
  }
};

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
  onSetSpeakerVolume: (id: string, volume: number) => void;
  onManualSync: () => void;
  theme: any;
  toggleTheme: () => void;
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
  onSetSpeakerVolume,
  onManualSync,
  theme,
  toggleTheme,
}) => {
  const [showQrModal, setShowQrModal] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubPosMs, setScrubPosMs] = useState(0);

  const styles = getStyles(theme);

  const roomCode = ipToRoomCode(hostIp);

  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getSyncBadgeColor = (state: string) => {
    switch (state) {
      case 'Excellent':
        return '#00E676';
      case 'Good':
        return '#29B6F6';
      case 'Adjusting':
        return '#FFCA28';
      default:
        return '#EF5350';
    }
  };

  const playbackStateRef = useRef(playbackState);
  useEffect(() => {
    playbackStateRef.current = playbackState;
  }, [playbackState]);

  const barWidthRef = useRef(0);

  const calculatePosFromTouch = (evt: GestureResponderEvent) => {
    const duration = playbackStateRef.current.durationMs;
    if (!duration) return 0;
    const touchX = evt.nativeEvent.locationX;
    const actualWidth = barWidthRef.current || Math.max(1, width - 96);
    const ratio = Math.max(0, Math.min(1, touchX / actualWidth));
    return Math.round(ratio * duration);
  };

  const isTouchNearThumb = (evt: GestureResponderEvent) => {
    const duration = playbackStateRef.current.durationMs;
    const actualWidth = barWidthRef.current || Math.max(1, width - 96);
    if (!duration || actualWidth <= 0) return false;

    const currentPosMs = playbackStateRef.current.positionMs;
    const currentRatio = Math.max(0, Math.min(1, currentPosMs / duration));
    const thumbX = currentRatio * actualWidth;

    const touchX = evt.nativeEvent.locationX;

    // Allow a touch radius threshold around the thumb ball (36px radius = 72px touch target)
    const HIT_RADIUS = 36;
    return Math.abs(touchX - thumbX) <= HIT_RADIUS;
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (evt) => isTouchNearThumb(evt),
      onStartShouldSetPanResponderCapture: (evt) => isTouchNearThumb(evt),
      onMoveShouldSetPanResponder: (evt) => isTouchNearThumb(evt),
      onMoveShouldSetPanResponderCapture: (evt) => isTouchNearThumb(evt),
      onPanResponderGrant: (evt) => {
        if (!playbackStateRef.current.durationMs) return;
        setIsScrubbing(true);
        const pos = calculatePosFromTouch(evt);
        setScrubPosMs(pos);
      },
      onPanResponderMove: (evt) => {
        if (!playbackStateRef.current.durationMs) return;
        const pos = calculatePosFromTouch(evt);
        setScrubPosMs(pos);
      },
      onPanResponderRelease: (evt) => {
        if (!playbackStateRef.current.durationMs) return;
        const pos = calculatePosFromTouch(evt);
        setIsScrubbing(false);
        onSeek(pos);
      },
      onPanResponderTerminate: () => {
        setIsScrubbing(false);
      },
    })
  ).current;

  const currentDisplayMs = isScrubbing ? scrubPosMs : playbackState.positionMs;
  const progressPercent = playbackState.durationMs > 0
    ? Math.min(100, Math.max(0, (currentDisplayMs / playbackState.durationMs) * 100))
    : 0;

  return (
    <View style={styles.container}>
      {/* Decorative Blob */}
      <View style={styles.neonBlob} />

      {/* QR Code Modal Overlay */}
      <Modal
        visible={showQrModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowQrModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Host QR Code</Text>
            <Text style={styles.modalSubtitle}>
              Scan with SoundSeeder on speaker devices to join automatically
            </Text>

            <View style={styles.qrContainer}>
              <QRCodeView
                value={roomCode || hostIp}
                size={220}
                color={theme.statusBar === 'dark-content' ? '#1c1c1e' : '#000000'}
                backgroundColor="#FFFFFF"
              />
            </View>

            <View style={styles.modalCodeRow}>
              <Text style={styles.modalCodeLabel}>ROOM CODE: </Text>
              <Text style={styles.modalCodeValue}>{roomCode}</Text>
            </View>

            <Text style={styles.modalIpText}>Host IP: {hostIp}</Text>

            <TouchableOpacity
              style={[styles.closeModalBtn, { backgroundColor: theme.accent }]}
              onPress={() => setShowQrModal(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.closeModalBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Host Panel</Text>
          <View style={styles.badgeRow}>
            <View style={styles.badgePill}>
              <Text style={styles.badgePillLabel}>ROOM CODE: </Text>
              <Text style={styles.badgePillValue}>{roomCode}</Text>
            </View>
            <TouchableOpacity
              style={styles.badgePillButton}
              onPress={() => setShowQrModal(true)}
              activeOpacity={0.8}
            >
              <QrCodeIcon color={theme.accent} size={14} />
              <Text style={[styles.badgePillButtonText, { color: theme.accent }]}>QR CODE</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.7}>
            <ThemeToggleIcon isLight={theme.statusBar === 'dark-content'} color={theme.text} size={18} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.stopButton} onPress={onStopHost}>
            <Text style={styles.stopButtonText}>Stop</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Media Player Card */}
      <View style={styles.playerCard}>
        <View style={styles.artworkPlaceholder}>
          <View style={styles.artworkRing1}>
            <View style={styles.artworkRing2}>
              <View style={styles.artworkRing3}>
                <View style={styles.speakerIconContainer}>
                  {/* Custom Speaker Shape */}
                  <View style={[styles.speakerBase, { backgroundColor: theme.text }]} />
                  <View style={[styles.speakerCone, { borderRightColor: theme.text }]} />
                  <View style={[styles.soundWave, { height: 12, opacity: 0.9, backgroundColor: theme.accent }]} />
                  <View style={[styles.soundWave, { height: 18, opacity: 0.6, backgroundColor: theme.accent }]} />
                  <View style={[styles.soundWave, { height: 24, opacity: 0.3, backgroundColor: theme.accent }]} />
                </View>
              </View>
            </View>
          </View>
          <Text style={styles.artworkTitle}>
            {playbackState.isPlaying ? 'Streaming Active' : 'Streaming Idle'}
          </Text>
          <Text style={styles.artworkSubtitle}>SoundSeeder Sync Protocol</Text>
        </View>

        <Text style={styles.trackName} numberOfLines={1}>
          {playbackState.trackName || 'No Track Selected'}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {playbackState.artist || 'Tap "Queue" to add music'}
        </Text>

        {/* Interactive Swipable Progress Bar */}
        <View style={styles.progressContainer}>
          <View
            style={styles.progressTouchTarget}
            onLayout={(e) => {
              barWidthRef.current = e.nativeEvent.layout.width;
            }}
            {...panResponder.panHandlers}
          >
            <View style={styles.progressBarBg} pointerEvents="none">
              <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
              {playbackState.durationMs > 0 && (
                <View
                  style={[
                    styles.progressThumb,
                    {
                      left: `${progressPercent}%`,
                      backgroundColor: theme.accent,
                    },
                    isScrubbing && styles.progressThumbActive,
                  ]}
                />
              )}
            </View>
          </View>
          <View style={styles.timeLabels}>
            <Text style={styles.timeText}>{formatTime(currentDisplayMs)}</Text>
            <Text style={styles.timeText}>{formatTime(playbackState.durationMs)}</Text>
          </View>
        </View>

        {/* 3 Master Control Buttons: [Previous] [Play/Pause] [Next] */}
        <View style={styles.controls}>
          {/* Skip Previous Track */}
          <TouchableOpacity style={styles.controlButton} onPress={onPrevious} activeOpacity={0.7}>
            <PreviousIcon color={theme.text} size={18} />
          </TouchableOpacity>

          {/* Play / Pause Toggle */}
          <TouchableOpacity
            style={[styles.controlButton, styles.playButton]}
            onPress={onPlayPause}
            activeOpacity={0.8}
          >
            {playbackState.isPlaying ? (
              <PauseIcon color="#ffffff" size={24} />
            ) : (
              <PlayIcon color="#ffffff" size={24} />
            )}
          </TouchableOpacity>

          {/* Skip Next Track */}
          <TouchableOpacity style={styles.controlButton} onPress={onNext} activeOpacity={0.7}>
            <NextIcon color={theme.text} size={18} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Navigation Footer */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity style={styles.tabButton} onPress={onOpenQueue}>
          <View style={styles.tabIconContainer}>
            <QueueIcon color={theme.subText} size={18} />
          </View>
          <Text style={styles.tabText}>Queue</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabButton} onPress={onOpenSettings}>
          <View style={styles.tabIconContainer}>
            <SettingsIcon color={theme.subText} size={18} />
          </View>
          <Text style={styles.tabText}>Settings</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabButton} onPress={onOpenDiagnostics}>
          <View style={styles.tabIconContainer}>
            <DiagnosticsIcon color={theme.subText} size={18} />
          </View>
          <Text style={styles.tabText}>Diagnostics</Text>
        </TouchableOpacity>
      </View>

      {/* Speakers Header */}
      <View style={styles.speakersHeader}>
        <Text style={styles.speakersSectionTitle}>
          Speakers ({speakers.length})
        </Text>
        {speakers.length > 0 && (
          <TouchableOpacity style={styles.resyncButton} onPress={onManualSync} activeOpacity={0.7}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <SyncIcon color={theme.accentText} size={12} />
              <Text style={styles.resyncButtonText}>Force Resync</Text>
            </View>
          </TouchableOpacity>
        )}
      </View>

      {/* Connected Speakers List */}
      <FlatList
        data={speakers}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.speakerCard}>
            <View style={styles.speakerMainRow}>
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

            {/* Individual Volume Control */}
            <View style={styles.speakerVolumeRow}>
              <Text style={styles.volumeLabel}>
                Vol: {Math.round((item.volume ?? 1.0) * 100)}%
              </Text>
              <View style={styles.volumeButtons}>
                <TouchableOpacity
                  style={styles.volBtn}
                  onPress={() => onSetSpeakerVolume(item.id, Math.max(0, (item.volume ?? 1.0) - 0.1))}
                >
                  <Text style={styles.volBtnText}>-</Text>
                </TouchableOpacity>
                <View style={styles.volBarBg}>
                  <View style={[styles.volBarFill, { width: `${(item.volume ?? 1.0) * 100}%` }]} />
                </View>
                <TouchableOpacity
                  style={styles.volBtn}
                  onPress={() => onSetSpeakerVolume(item.id, Math.min(1.0, (item.volume ?? 1.0) + 0.1))}
                >
                  <Text style={styles.volBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No Speakers Connected</Text>
            <Text style={styles.emptySubtitle}>
              Joiners can type Room Code "{ipToRoomCode(hostIp)}" or scan QR Code to link up.
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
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
      top: '20%',
      right: '-25%',
      width: 250,
      height: 250,
      borderRadius: 125,
      backgroundColor: theme.blob1,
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
      color: theme.text,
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
    badgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 6,
    },
    badgePill: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 28,
      paddingHorizontal: 10,
      borderRadius: 8,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 230, 118, 0.06)' : 'rgba(0, 230, 118, 0.12)',
      borderWidth: 1,
      borderColor: theme.statusBar === 'dark-content' ? 'rgba(0, 230, 118, 0.2)' : 'rgba(0, 230, 118, 0.35)',
    },
    badgePillLabel: {
      fontSize: 10,
      color: theme.subText,
      fontWeight: 'bold',
    },
    badgePillValue: {
      fontSize: 12,
      color: '#00E676',
      fontWeight: '900',
      letterSpacing: 0.5,
    },
    badgePillButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 28,
      paddingHorizontal: 10,
      borderRadius: 8,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.06)' : 'rgba(138, 43, 226, 0.12)',
      borderWidth: 1,
      borderColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.2)' : 'rgba(138, 43, 226, 0.35)',
    },
    badgePillButtonText: {
      fontSize: 10,
      fontWeight: 'bold',
      letterSpacing: 0.5,
    },
    stopButton: {
      backgroundColor: 'rgba(239, 83, 80, 0.15)',
      borderWidth: 1,
      borderColor: 'rgba(239, 83, 80, 0.3)',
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
      backgroundColor: theme.cardBg,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      borderRadius: 24,
      marginHorizontal: 24,
      padding: 24,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.2,
      shadowRadius: 24,
      elevation: 6,
      marginBottom: 16,
    },
    artworkPlaceholder: {
      width: '100%',
      height: 160,
      borderRadius: 20,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 0, 0, 0.03)' : 'rgba(0, 0, 0, 0.2)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    artworkRing1: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: 'rgba(138, 43, 226, 0.03)',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(138, 43, 226, 0.1)',
    },
    artworkRing2: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: 'rgba(138, 43, 226, 0.05)',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(138, 43, 226, 0.15)',
    },
    artworkRing3: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: 'rgba(138, 43, 226, 0.12)',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: theme.accent,
      shadowColor: theme.accent,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.6,
      shadowRadius: 8,
      elevation: 4,
    },
    speakerIconContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      marginLeft: -3,
    },
    speakerBase: {
      width: 6,
      height: 10,
      borderRadius: 1,
    },
    speakerCone: {
      width: 0,
      height: 0,
      borderStyle: 'solid',
      borderRightWidth: 8,
      borderTopWidth: 8,
      borderBottomWidth: 8,
      borderTopColor: 'transparent',
      borderBottomColor: 'transparent',
    },
    soundWave: {
      width: 2.2,
      borderRadius: 1.1,
      marginLeft: 1.5,
    },
    artworkTitle: {
      color: theme.text,
      fontSize: 12,
      fontWeight: 'bold',
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginTop: 12,
    },
    artworkSubtitle: {
      color: theme.subText,
      fontSize: 10,
      marginTop: 4,
      fontWeight: '500',
      opacity: 0.8,
    },
    trackName: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.text,
      textAlign: 'center',
      marginBottom: 6,
      paddingHorizontal: 12,
    },
    artistName: {
      fontSize: 14,
      color: theme.subText,
      textAlign: 'center',
      marginBottom: 24,
    },
    progressContainer: {
      width: '100%',
      marginBottom: 24,
    },
    progressTouchTarget: {
      width: '100%',
      paddingVertical: 10,
      justifyContent: 'center',
    },
    progressBarBg: {
      height: 6,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.12)',
      borderRadius: 3,
      width: '100%',
      position: 'relative',
      justifyContent: 'center',
    },
    progressBarFill: {
      height: '100%',
      backgroundColor: theme.accent,
      borderRadius: 3,
    },
    progressThumb: {
      position: 'absolute',
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 2.5,
      borderColor: '#FFFFFF',
      marginLeft: -8,
      top: -5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 3,
      elevation: 4,
    },
    progressThumbActive: {
      transform: [{ scale: 1.3 }],
      shadowRadius: 6,
      elevation: 8,
    },
    timeLabels: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    timeText: {
      color: theme.subText,
      fontSize: 11,
      opacity: 0.8,
    },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 32,
    },
    controlButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: theme.cardBg,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    playButton: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.accent,
      borderColor: 'rgba(255, 255, 255, 0.15)',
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
    speakersHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 24,
      marginBottom: 12,
    },
    speakersSectionTitle: {
      fontSize: 15,
      fontWeight: 'bold',
      color: theme.text,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    resyncButton: {
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.05)' : 'rgba(138, 43, 226, 0.1)',
      borderWidth: 1,
      borderColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.15)' : 'rgba(138, 43, 226, 0.3)',
      borderRadius: 6,
      paddingVertical: 4,
      paddingHorizontal: 10,
    },
    resyncButtonText: {
      color: theme.accentText,
      fontSize: 11,
      fontWeight: 'bold',
    },
    listContent: {
      paddingHorizontal: 24,
      paddingBottom: 48,
      gap: 12,
    },
    speakerCard: {
      backgroundColor: theme.cardBg,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      padding: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    speakerMainRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: theme.divider,
      paddingBottom: 12,
    },
    speakerInfo: {
      flex: 1,
    },
    speakerName: {
      fontSize: 15,
      fontWeight: 'bold',
      color: theme.text,
    },
    speakerDetails: {
      fontSize: 11,
      color: theme.subText,
      marginTop: 4,
      opacity: 0.8,
    },
    speakerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    syncBadge: {
      borderRadius: 6,
      paddingVertical: 4,
      paddingHorizontal: 8,
    },
    syncBadgeText: {
      fontSize: 9,
      fontWeight: 'bold',
      color: '#000000',
    },
    disconnectBtn: {
      padding: 6,
    },
    disconnectBtnText: {
      color: '#EF5350',
      fontSize: 14,
      fontWeight: 'bold',
    },
    speakerVolumeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 12,
    },
    volumeLabel: {
      fontSize: 12,
      color: theme.subText,
      fontWeight: '600',
      width: 60,
    },
    volumeButtons: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      justifyContent: 'flex-end',
      gap: 8,
    },
    volBtn: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.06)',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    volBtnText: {
      color: theme.text,
      fontSize: 14,
      fontWeight: 'bold',
    },
    volBarBg: {
      flex: 1,
      height: 4,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.06)',
      borderRadius: 2,
      maxWidth: 120,
      overflow: 'hidden',
    },
    volBarFill: {
      height: '100%',
      backgroundColor: '#00E676',
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 40,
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
      paddingHorizontal: 20,
      opacity: 0.8,
    },
    qrHeaderBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.08)' : 'rgba(138, 43, 226, 0.15)',
      borderRadius: 6,
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.2)' : 'rgba(138, 43, 226, 0.35)',
    },
    qrHeaderBtnText: {
      fontSize: 11,
      fontWeight: 'bold',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    modalCard: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: theme.statusBar === 'dark-content' ? '#ffffff' : '#1c1c1e',
      borderRadius: 24,
      padding: 24,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.3,
      shadowRadius: 24,
      elevation: 10,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.statusBar === 'dark-content' ? '#1c1c1e' : '#ffffff',
    },
    modalSubtitle: {
      fontSize: 12,
      color: theme.statusBar === 'dark-content' ? '#6c6c70' : '#a0a0ab',
      textAlign: 'center',
      marginTop: 4,
      marginBottom: 20,
      lineHeight: 16,
    },
    qrContainer: {
      padding: 12,
      backgroundColor: '#ffffff',
      borderRadius: 16,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 2,
    },
    modalCodeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
    },
    modalCodeLabel: {
      fontSize: 12,
      fontWeight: 'bold',
      color: theme.statusBar === 'dark-content' ? '#6c6c70' : '#a0a0ab',
    },
    modalCodeValue: {
      fontSize: 18,
      fontWeight: '900',
      color: '#00E676',
      letterSpacing: 1,
    },
    modalIpText: {
      fontSize: 12,
      color: theme.statusBar === 'dark-content' ? '#6c6c70' : '#a0a0ab',
      marginBottom: 20,
    },
    closeModalBtn: {
      width: '100%',
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
    },
    closeModalBtnText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: 15,
    },
  });
