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
import { BackIcon, ThemeToggleIcon } from '../components/Icons';

interface SettingsScreenProps {
  deviceName: string;
  setDeviceName: (name: string) => void;
  bufferSizeMs: number;
  setBufferSizeMs: (size: number) => void;
  allowLocalPlayback: boolean;
  setAllowLocalPlayback: (allow: boolean) => void;
  onBack: () => void;
  theme: any;
  toggleTheme: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  deviceName,
  setDeviceName,
  bufferSizeMs,
  setBufferSizeMs,
  allowLocalPlayback,
  setAllowLocalPlayback,
  onBack,
  theme,
  toggleTheme,
}) => {
  const styles = getStyles(theme);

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
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <View style={styles.backButtonContent}>
            <BackIcon color={theme.text} size={14} />
            <Text style={styles.backButtonText}>Back</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.7}>
          <ThemeToggleIcon isLight={theme.statusBar === 'dark-content'} color={theme.text} size={18} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Device Name Setting */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Device Name</Text>
          <Text style={styles.sectionDesc}>
            Specify how this device appears to others on the local network.
          </Text>
          <TextInput
            style={styles.input}
            value={deviceName}
            onChangeText={setDeviceName}
            placeholder="Enter device name..."
            placeholderTextColor={theme.subText}
          />
        </View>

        {/* Local Playback Setting */}
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={styles.sectionTitle}>Play Audio Locally</Text>
              <Text style={styles.sectionDesc}>
                Play audio on this Host device speakers while streaming to others. Turn off to use this device solely as a controller.
              </Text>
            </View>
            <Switch
              value={allowLocalPlayback}
              onValueChange={setAllowLocalPlayback}
              trackColor={{ false: 'rgba(255, 255, 255, 0.08)', true: theme.accent + '60' }}
              thumbColor={allowLocalPlayback ? theme.accent : '#888899'}
            />
          </View>
        </View>

        {/* Jitter Buffer Latency Setting */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Jitter Buffer Size</Text>
          <Text style={styles.sectionDesc}>
            A larger buffer helps prevent crackles on weak networks, but increases delay after playback commands.
          </Text>

          <View style={styles.optionsList}>
            {bufferOptions.map((opt) => {
              const isSelected = bufferSizeMs === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.optRow,
                    isSelected && styles.optRowSelected,
                  ]}
                  onPress={() => setBufferSizeMs(opt.value)}
                  activeOpacity={0.8}
                >
                  <View style={styles.optRadio}>
                    <View
                      style={[
                        styles.optRadioInner,
                        isSelected && { backgroundColor: theme.accent },
                      ]}
                    />
                  </View>
                  <View style={styles.optInfo}>
                    <Text style={styles.optLabel}>{opt.label}</Text>
                    <Text style={styles.optDesc}>{opt.desc}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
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
    scrollContent: {
      padding: 20,
      gap: 20,
      paddingBottom: 48,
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
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: 'bold',
      color: theme.text,
    },
    sectionDesc: {
      fontSize: 12,
      color: theme.subText,
      marginTop: 4,
      lineHeight: 18,
      opacity: 0.8,
    },
    input: {
      backgroundColor: theme.inputBg,
      borderRadius: 8,
      padding: 12,
      fontSize: 15,
      color: theme.text,
      borderWidth: 1,
      borderColor: theme.inputBorder,
      marginTop: 14,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
    },
    switchTextCol: {
      flex: 1,
    },
    optionsList: {
      marginTop: 16,
      gap: 12,
    },
    optRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(0, 0, 0, 0.02)' : 'rgba(255, 255, 255, 0.02)',
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      gap: 12,
    },
    optRowSelected: {
      borderColor: theme.accent,
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.03)' : 'rgba(138, 43, 226, 0.08)',
    },
    optRadio: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 1.5,
      borderColor: theme.subText,
      justifyContent: 'center',
      alignItems: 'center',
    },
    optRadioInner: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    optInfo: {
      flex: 1,
    },
    optLabel: {
      fontSize: 14,
      fontWeight: 'bold',
      color: theme.text,
    },
    optDesc: {
      fontSize: 11,
      color: theme.subText,
      marginTop: 2,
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
