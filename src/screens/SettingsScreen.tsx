import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Switch,
  ScrollView,
} from 'react-native';
import { BackIcon } from '../components/Icons';

interface SettingsScreenProps {
  deviceName: string;
  setDeviceName: (name: string) => void;
  bufferSizeMs: number;
  setBufferSizeMs: (size: number) => void;
  allowLocalPlayback: boolean;
  setAllowLocalPlayback: (allow: boolean) => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  deviceName,
  setDeviceName,
  bufferSizeMs,
  setBufferSizeMs,
  allowLocalPlayback,
  setAllowLocalPlayback,
  onBack,
}) => {
  const bufferOptions = [
    { label: 'Low (300ms)', value: 300, desc: 'Requires excellent local Wi-Fi' },
    { label: 'Balanced (500ms)', value: 500, desc: 'Recommended for general use' },
    { label: 'Stable (800ms)', value: 800, desc: 'Compensates for network spikes' },
    { label: 'Safe (1200ms)', value: 1200, desc: 'Maximum latency, best connection reliability' },
  ];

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
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Profile Card */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Device Configuration</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Device Identity Name</Text>
            <TextInput
              style={styles.input}
              value={deviceName}
              onChangeText={setDeviceName}
              placeholder="e.g. Living Room Phone"
              placeholderTextColor="#6e6e7a"
            />
          </View>
        </View>

        {/* Audio/Buffer Card */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Jitter Buffer Setup</Text>
          <Text style={styles.sectionDesc}>
            Larger buffer depth values make audio playback more resilient to local network packet jitter, but add starting delays.
          </Text>

          <View style={styles.card}>
            {bufferOptions.map((opt) => {
              const isSelected = bufferSizeMs === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.optionRow, isSelected && styles.selectedOptionRow]}
                  onPress={() => setBufferSizeMs(opt.value)}
                  activeOpacity={0.7}
                >
                  <View style={styles.optionInfo}>
                    <Text
                      style={[styles.optionLabel, isSelected && styles.selectedText]}
                    >
                      {opt.label}
                    </Text>
                    <Text style={styles.optionDesc}>{opt.desc}</Text>
                  </View>
                  <View
                    style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}
                  >
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Session Options Card */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Playback Preferences</Text>
          <View style={styles.card}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleInfo}>
                <Text style={styles.toggleLabel}>Allow Host Playback</Text>
                <Text style={styles.toggleDesc}>
                  Play audio locally on this Host device in sync with Speakers.
                </Text>
              </View>
              <Switch
                value={allowLocalPlayback}
                onValueChange={setAllowLocalPlayback}
                trackColor={{ false: '#2a2a30', true: '#8A2BE2' }}
                thumbColor={allowLocalPlayback ? '#ffffff' : '#888899'}
              />
            </View>
          </View>
        </View>
      </ScrollView>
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
  headerRightSpacer: {
    width: 60,
  },
  content: {
    padding: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#8A2BE2',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionDesc: {
    fontSize: 12,
    color: '#6e6e7a',
    lineHeight: 18,
    marginBottom: 12,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    overflow: 'hidden',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#a0a0ab',
    paddingHorizontal: 16,
    paddingTop: 16,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 8,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 12,
    fontSize: 15,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  selectedOptionRow: {
    backgroundColor: 'rgba(138, 43, 226, 0.04)',
  },
  optionInfo: {
    flex: 1,
    paddingRight: 16,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  selectedText: {
    color: '#8A2BE2',
  },
  optionDesc: {
    fontSize: 12,
    color: '#6e6e7a',
    marginTop: 4,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#4e4e5a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: '#8A2BE2',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#8A2BE2',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  toggleInfo: {
    flex: 1,
    paddingRight: 24,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  toggleDesc: {
    fontSize: 12,
    color: '#6e6e7a',
    marginTop: 4,
    lineHeight: 16,
  },
});
