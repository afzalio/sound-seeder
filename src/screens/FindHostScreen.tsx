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
} from 'react-native';
import { DiscoveredHost } from '../services/MultiRoomAudioService';
import { BackIcon } from '../components/Icons';

interface FindHostScreenProps {
  discoveredHosts: DiscoveredHost[];
  isScanning: boolean;
  onConnect: (host: DiscoveredHost) => void;
  onManualConnect: (ip: string) => void;
  onBack: () => void;
}

export const FindHostScreen: React.FC<FindHostScreenProps> = ({
  discoveredHosts,
  isScanning,
  onConnect,
  onManualConnect,
  onBack,
}) => {
  const [manualIp, setManualIp] = useState('');

  const handleManualConnectPress = () => {
    if (manualIp.trim()) {
      onManualConnect(manualIp.trim());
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
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <BackIcon color="#a0a0ab" size={14} />
            <Text style={styles.backButtonText}>Back</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Available Players</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      {/* Scanning status banner */}
      <View style={styles.scanningBanner}>
        {isScanning ? (
          <View style={styles.row}>
            <ActivityIndicator size="small" color="#FF007F" style={styles.spinner} />
            <Text style={styles.scanningText}>Scanning local Wi-Fi network...</Text>
          </View>
        ) : (
          <Text style={styles.scanningText}>Scan idle. Discovered hosts listed below.</Text>
        )}
      </View>

      {/* Hosts list */}
      <FlatList
        data={discoveredHosts}
        keyExtractor={(item) => item.ip}
        renderItem={({ item }) => (
          <View style={styles.hostCard}>
            <View style={styles.hostInfo}>
              <Text style={styles.hostName}>{item.name}</Text>
              <Text style={styles.hostIp}>IP Address: {item.ip}</Text>
              <Text style={styles.hostPort}>Control Port: {item.port}</Text>
            </View>
            <TouchableOpacity
              style={styles.connectButton}
              onPress={() => onConnect(item)}
              activeOpacity={0.8}
            >
              <Text style={styles.connectButtonText}>Connect</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No Players Found</Text>
            <Text style={styles.emptySubtitle}>
              Make sure the Host player is running on the same Wi-Fi / Hotspot network.
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />

      {/* Manual Connection Section */}
      <View style={styles.manualConnectContainer}>
        <Text style={styles.manualLabel}>Connect Manually</Text>
        <Text style={styles.manualInstructions}>
          If Host isn't discovered automatically, enter its IP address below.
        </Text>
        <View style={styles.manualInputRow}>
          <TextInput
            style={styles.manualInput}
            value={manualIp}
            onChangeText={setManualIp}
            placeholder="e.g. 192.168.1.5"
            placeholderTextColor="#6e6e7a"
            keyboardType="numeric"
          />
          <TouchableOpacity
            style={styles.manualConnectBtn}
            onPress={handleManualConnectPress}
            activeOpacity={0.8}
          >
            <Text style={styles.manualConnectBtnText}>Connect</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0c',
  },
  neonBlob: {
    position: 'absolute',
    bottom: '10%',
    left: '-20%',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(255, 0, 127, 0.08)',
    blurRadius: 50,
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
  scanningBanner: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spinner: {
    marginRight: 10,
  },
  scanningText: {
    fontSize: 13,
    color: '#888899',
  },
  listContent: {
    padding: 24,
  },
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
  },
  hostInfo: {
    flex: 1,
    paddingRight: 12,
  },
  hostName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  hostIp: {
    fontSize: 12,
    color: '#8A2BE2',
    fontWeight: '600',
  },
  hostPort: {
    fontSize: 11,
    color: '#6e6e7a',
    marginTop: 2,
  },
  connectButton: {
    backgroundColor: '#8A2BE2',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  connectButtonText: {
    color: '#ffffff',
    fontSize: 14,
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
  manualConnectContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  manualLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  manualInstructions: {
    fontSize: 12,
    color: '#6e6e7a',
    marginBottom: 16,
  },
  manualInputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  manualInput: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  manualConnectBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  manualConnectBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
