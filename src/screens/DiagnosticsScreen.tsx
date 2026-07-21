import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { DiagnosticsInfo } from '../services/MultiRoomAudioService';
import { BackIcon, ThemeToggleIcon } from '../components/Icons';

interface DiagnosticsScreenProps {
  diagnostics: DiagnosticsInfo;
  onBack: () => void;
  theme: any;
  toggleTheme: () => void;
}

export const DiagnosticsScreen: React.FC<DiagnosticsScreenProps> = ({
  diagnostics,
  onBack,
  theme,
  toggleTheme,
}) => {
  const styles = getStyles(theme);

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
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <View style={styles.backButtonContent}>
            <BackIcon color={theme.text} size={14} />
            <Text style={styles.backButtonText}>Back</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Engine Diagnostics</Text>
        <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.7}>
          <ThemeToggleIcon isLight={theme.statusBar === 'dark-content'} color={theme.text} size={18} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Connection & Role Overview */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Role & Connection Details</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Active Role</Text>
            <Text style={[styles.val, { color: theme.accent, fontWeight: 'bold' }]}>
              {diagnostics.role}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>IP Address</Text>
            <Text style={styles.val}>{diagnostics.ipAddress || 'Unavailable'}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Control TCP Port</Text>
            <Text style={styles.val}>{diagnostics.controlPort}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Audio UDP Port</Text>
            <Text style={styles.val}>{diagnostics.audioPort}</Text>
          </View>
        </View>

        {/* Jitter & Sync Stats */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Clock Sync & Drift (NTP)</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Sync Status</Text>
            <Text style={[styles.val, { color: syncStatus.color, fontWeight: 'bold' }]}>
              {syncStatus.text}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Roundtrip RTT</Text>
            <Text style={styles.val}>{diagnostics.rttMs} ms</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Offset from Host</Text>
            <Text style={styles.val}>{formatOffset(diagnostics.clockOffsetNanos)}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Timeline Jitter</Text>
            <Text style={styles.val}>{diagnostics.jitterMs} ms</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Track Drift</Text>
            <Text style={styles.val}>{diagnostics.currentDriftMs} ms</Text>
          </View>
        </View>

        {/* Jitter Buffer Stats */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Jitter Buffer Status</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Buffer Depth</Text>
            <Text style={styles.val}>{diagnostics.bufferDepthMs} ms</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Buffer Underruns</Text>
            <Text style={[styles.val, diagnostics.bufferUnderruns > 0 && { color: '#EF5350' }]}>
              {diagnostics.bufferUnderruns}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Udp Packets Rx</Text>
            <Text style={styles.val}>{diagnostics.packetsReceived}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Dropped Packets</Text>
            <Text style={[styles.val, diagnostics.packetsDropped > 0 && { color: '#EF5350' }]}>
              {diagnostics.packetsDropped}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Packet Loss %</Text>
            <Text style={[styles.val, diagnostics.packetLossPercent > 1 && { color: '#EF5350' }]}>
              {diagnostics.packetLossPercent.toFixed(2)} %
            </Text>
          </View>
        </View>

        {/* Audio Track Parameters */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Audio Hardware Properties</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Sample Rate</Text>
            <Text style={styles.val}>{diagnostics.audioSampleRate} Hz</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Channels</Text>
            <Text style={styles.val}>
              {diagnostics.channelCount === 1 ? 'Mono' : 'Stereo (2 channels)'}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Epoch Generation</Text>
            <Text style={styles.val}>{diagnostics.streamEpoch}</Text>
          </View>
        </View>
      </ScrollView>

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
    backButtonText: {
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
    content: {
      padding: 20,
      gap: 16,
      paddingBottom: 48,
    },
    card: {
      backgroundColor: theme.cardBg,
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    cardHeader: {
      fontSize: 13,
      fontWeight: 'bold',
      color: theme.subText,
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: theme.divider,
      paddingBottom: 8,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 8,
    },
    label: {
      fontSize: 14,
      color: theme.subText,
    },
    val: {
      fontSize: 14,
      color: theme.text,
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
