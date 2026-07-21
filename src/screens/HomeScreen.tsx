import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

interface HomeScreenProps {
  deviceName: string;
  setDeviceName: (name: string) => void;
  onStartHost: () => void;
  onJoinSpeaker: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  deviceName,
  setDeviceName,
  onStartHost,
  onJoinSpeaker,
}) => {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Decorative Neon Blobs */}
        <View style={styles.neonBlob1} />
        <View style={styles.neonBlob2} />

        <View style={styles.headerContainer}>
          <Text style={styles.appName}>SoundSeeder</Text>
          <Text style={styles.appSubName}>Sync</Text>
          <Text style={styles.tagline}>
            Stream local audio in perfect sync across multiple devices.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Device Identity Name</Text>
          <TextInput
            style={styles.input}
            value={deviceName}
            onChangeText={setDeviceName}
            placeholder="Enter device name..."
            placeholderTextColor="#888899"
          />
          <Text style={styles.infoText}>
            This name will be shown to other devices on the local network.
          </Text>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={onStartHost}
            activeOpacity={0.8}
          >
            <View style={styles.buttonTextContainer}>
              <Text style={styles.buttonTitle}>Start Host Player</Text>
              <Text style={styles.buttonSubtitle}>
                Select music & stream to speakers
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={onJoinSpeaker}
            activeOpacity={0.8}
          >
            <View style={styles.buttonTextContainer}>
              <Text style={styles.buttonTitle}>Join as Speaker</Text>
              <Text style={styles.buttonSubtitle}>
                Discover hosts & play synchronized audio
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>Wi-Fi or Hotspot Network required</Text>
          <Text style={styles.versionText}>Protocol Version 1.0 (v1)</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0c',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  neonBlob1: {
    position: 'absolute',
    top: '10%',
    left: '-10%',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(138, 43, 226, 0.15)', // Neon Purple
    blurRadius: 50,
  },
  neonBlob2: {
    position: 'absolute',
    bottom: '20%',
    right: '-10%',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255, 0, 127, 0.12)', // Hot Pink
    blurRadius: 60,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  appName: {
    fontSize: 48,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1,
  },
  appSubName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FF007F', // Hot Pink accent
    marginTop: -8,
    letterSpacing: 4,
    textTransform: 'uppercase',
  },
  tagline: {
    fontSize: 16,
    color: '#a0a0ab',
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#a0a0ab',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  infoText: {
    fontSize: 12,
    color: '#6e6e7a',
    marginTop: 8,
  },
  actionsContainer: {
    gap: 16,
    marginBottom: 48,
  },
  button: {
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButton: {
    backgroundColor: '#8A2BE2', // Neon Purple
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  secondaryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  buttonTextContainer: {
    flex: 1,
  },
  buttonTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  buttonSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
  },
  footerContainer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: '#6e6e7a',
  },
  versionText: {
    fontSize: 11,
    color: '#4e4e5a',
    marginTop: 4,
  },
});
