import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  PermissionsAndroid,
  ToastAndroid,
} from 'react-native';
import { DiscoveredHost, MultiRoomAudioService } from '../services/MultiRoomAudioService';
import { BackIcon, ThemeToggleIcon, QrCodeIcon } from '../components/Icons';

// Decodes Room Code back to IPv4 Address
const roomCodeToIp = (code: string): string => {
  try {
    const trimmed = code.trim();
    // Check if it's already an IP address
    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(trimmed)) {
      return trimmed;
    }
    // Assume Base36 Room Code
    let value = parseInt(trimmed.toLowerCase(), 36);
    if (isNaN(value)) return '';
    const d = value % 256;
    value = Math.floor(value / 256);
    const c = value % 256;
    value = Math.floor(value / 256);
    const b = value % 256;
    value = Math.floor(value / 256);
    const a = value % 256;
    return `${a}.${b}.${c}.${d}`;
  } catch (err) {
    return '';
  }
};

// Encodes IP Address to Room Code for rendering list
const ipToRoomCode = (ip: string): string => {
  if (!ip) return '';
  const parts = ip.split('.');
  if (parts.length !== 4) return '';
  try {
    let value = 0;
    for (const part of parts) {
      value = (value * 256) + parseInt(part, 10);
    }
    return value.toString(36).toUpperCase();
  } catch (e) {
    return '';
  }
};

interface FindHostScreenProps {
  discoveredHosts: DiscoveredHost[];
  isScanning: boolean;
  onConnect: (host: DiscoveredHost) => void;
  onManualConnect: (ip: string) => void;
  onBack: () => void;
  theme: any;
  toggleTheme: () => void;
}

export const FindHostScreen: React.FC<FindHostScreenProps> = ({
  discoveredHosts,
  isScanning,
  onConnect,
  onManualConnect,
  onBack,
  theme,
  toggleTheme,
}) => {
  const [manualInput, setManualInput] = useState('');
  const styles = getStyles(theme);

  const handleManualConnectPress = () => {
    const input = manualInput.trim();
    if (!input) return;
    const ip = roomCodeToIp(input);
    if (ip && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) {
      onManualConnect(ip);
    }
  };

  const handleScanQrPress = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'SoundSeeder requires camera access to scan Host QR codes.',
            buttonPositive: 'Grant',
            buttonNegative: 'Cancel',
          }
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          ToastAndroid.show('Camera permission denied', ToastAndroid.SHORT);
          return;
        }
      }
      const code = await MultiRoomAudioService.scanQrCode();
      if (code) {
        const ip = roomCodeToIp(code);
        if (ip && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) {
          onManualConnect(ip);
          ToastAndroid.show(`Connecting to ${ip}...`, ToastAndroid.SHORT);
        } else {
          ToastAndroid.show(`Invalid Host QR Code: ${code}`, ToastAndroid.SHORT);
        }
      }
    } catch (err: any) {
      if (err.message && !err.message.includes('cancelled')) {
        ToastAndroid.show(`QR Scan Error: ${err.message}`, ToastAndroid.LONG);
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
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
        <Text style={styles.headerTitle}>Join Host</Text>
        <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.7}>
          <ThemeToggleIcon isLight={theme.statusBar === 'dark-content'} color={theme.text} size={18} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={discoveredHosts}
        keyExtractor={(item) => item.ip}
        ListHeaderComponent={
          <View style={styles.contentContainer}>
            {/* Scan QR Code Button Card */}
            <TouchableOpacity
              style={[styles.card, styles.qrScanCard]}
              onPress={handleScanQrPress}
              activeOpacity={0.8}
            >
              <View style={styles.qrScanContent}>
                <View style={[styles.qrIconBadge, { backgroundColor: theme.accent }]}>
                  <QrCodeIcon color="#ffffff" size={24} />
                </View>
                <View style={styles.qrScanTextCol}>
                  <Text style={styles.qrScanTitle}>Scan Host QR Code</Text>
                  <Text style={styles.qrScanSubtitle}>
                    Point camera at Host's panel QR code to join instantly
                  </Text>
                </View>
                <Text style={[styles.qrScanArrow, { color: theme.accent }]}>Scan →</Text>
              </View>
            </TouchableOpacity>

            {/* Manual Room Code Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Join by Room Code</Text>
              <Text style={styles.cardSubtitle}>
                Enter the 6-letter Room Code shown on the Host's panel
              </Text>
              
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  value={manualInput}
                  onChangeText={setManualInput}
                  placeholder="Enter Room Code"
                  placeholderTextColor={theme.subText}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.connectButton}
                  onPress={handleManualConnectPress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.connectButtonText}>Connect</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Scanning Status */}
            <View style={styles.scanningSection}>
              <View style={styles.scanningHeader}>
                <Text style={styles.sectionTitle}>Discovered on Network</Text>
                {isScanning && (
                  <ActivityIndicator size="small" color={theme.accent} />
                )}
              </View>
              {!isScanning && discoveredHosts.length === 0 && (
                <Text style={styles.infoNote}>
                  Scanning completed. Ensure devices are on the same Wi-Fi.
                </Text>
              )}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.hostRow}
            onPress={() => onConnect(item)}
            activeOpacity={0.8}
          >
            <View style={styles.hostInfo}>
              <Text style={styles.hostName}>{item.name}</Text>
              <Text style={styles.hostIp}>IP: {item.ip}</Text>
            </View>
            <View style={styles.hostRight}>
              <View style={styles.roomCodeBadge}>
                <Text style={styles.roomCodeText}>{ipToRoomCode(item.ip)}</Text>
              </View>
              <Text style={styles.joinText}>Join →</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No hosts discovered yet</Text>
            <Text style={styles.emptySubtitle}>
              Make sure the Host is running, and both devices are connected to the same Wi-Fi or mobile hotspot.
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContainer}
      />
    </KeyboardAvoidingView>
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
      top: '15%',
      left: '-20%',
      width: 250,
      height: 250,
      borderRadius: 125,
      backgroundColor: theme.blob1,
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
    contentContainer: {
      paddingHorizontal: 20,
      paddingTop: 16,
    },
    card: {
      backgroundColor: theme.cardBg,
      borderRadius: 16,
      padding: 20,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
      marginBottom: 24,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: theme.text,
    },
    cardSubtitle: {
      fontSize: 12,
      color: theme.subText,
      marginTop: 4,
      marginBottom: 16,
      lineHeight: 16,
      opacity: 0.8,
    },
    inputContainer: {
      flexDirection: 'row',
      gap: 10,
    },
    input: {
      flex: 1,
      backgroundColor: theme.inputBg,
      borderRadius: 8,
      paddingHorizontal: 14,
      height: 46,
      fontSize: 15,
      color: theme.text,
      borderWidth: 1,
      borderColor: theme.inputBorder,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    connectButton: {
      backgroundColor: theme.accent,
      borderRadius: 8,
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    connectButtonText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: 14,
    },
    scanningSection: {
      marginBottom: 16,
    },
    scanningHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: 'bold',
      color: theme.text,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    infoNote: {
      fontSize: 12,
      color: theme.subText,
      marginTop: 6,
      opacity: 0.8,
    },
    listContainer: {
      paddingBottom: 48,
    },
    hostRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: theme.cardBg,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      borderRadius: 14,
      marginHorizontal: 20,
      padding: 16,
      marginBottom: 12,
    },
    hostInfo: {
      flex: 1,
    },
    hostName: {
      fontSize: 15,
      fontWeight: 'bold',
      color: theme.text,
    },
    hostIp: {
      fontSize: 12,
      color: theme.subText,
      marginTop: 4,
      opacity: 0.8,
    },
    hostRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    roomCodeBadge: {
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 230, 118, 0.05)' : 'rgba(0, 230, 118, 0.08)',
      borderRadius: 6,
      paddingVertical: 3,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: theme.statusBar === 'dark-content' ? 'rgba(0, 230, 118, 0.15)' : 'rgba(0, 230, 118, 0.25)',
    },
    roomCodeText: {
      fontSize: 10,
      color: '#00E676',
      fontWeight: 'bold',
    },
    joinText: {
      fontSize: 13,
      color: theme.accent,
      fontWeight: 'bold',
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 60,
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
    qrScanCard: {
      borderWidth: 1.5,
      borderColor: theme.accent + '40',
      marginBottom: 16,
    },
    qrScanContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    qrIconBadge: {
      width: 44,
      height: 44,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    qrScanTextCol: {
      flex: 1,
    },
    qrScanTitle: {
      fontSize: 15,
      fontWeight: 'bold',
      color: theme.text,
    },
    qrScanSubtitle: {
      fontSize: 11,
      color: theme.subText,
      marginTop: 2,
      lineHeight: 15,
      opacity: 0.85,
    },
    qrScanArrow: {
      fontSize: 13,
      fontWeight: 'bold',
    },
  });
