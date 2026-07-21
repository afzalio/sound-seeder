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
import { ThemeToggleIcon } from '../components/Icons';

interface HomeScreenProps {
  deviceName: string;
  setDeviceName: (name: string) => void;
  onStartHost: () => void;
  onJoinSpeaker: () => void;
  theme: any;
  toggleTheme: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  deviceName,
  setDeviceName,
  onStartHost,
  onJoinSpeaker,
  theme,
  toggleTheme,
}) => {
  const styles = getStyles(theme);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Decorative Neon Blobs */}
        <View style={styles.neonBlob1} />
        <View style={styles.neonBlob2} />

        {/* Theme Toggle in Top Right */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.7}>
            <ThemeToggleIcon isLight={theme.statusBar === 'dark-content'} color={theme.text} size={22} />
          </TouchableOpacity>
        </View>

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
            placeholderTextColor={theme.subText}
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
              <Text style={[styles.buttonTitle, { color: theme.text }]}>Join as Speaker</Text>
              <Text style={[styles.buttonSubtitle, { color: theme.subText }]}>
                Discover hosts & play synchronized audio
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>Wi-Fi or Hotspot Network required</Text>
          <Text style={styles.versionText}>Protocol Version 1.0 (v1)</Text>
          
          <View style={styles.devContainer}>
            <Text style={styles.devText}>Developed by</Text>
            <View style={styles.devBadge}>
              <Text style={styles.devName}>Afzal Ali</Text>
              <Text style={styles.devGithub}>@afzalio</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContainer: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: 24,
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      marginBottom: 8,
    },
    themeToggle: {
      padding: 10,
      borderRadius: 12,
      backgroundColor: theme.cardBg,
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    neonBlob1: {
      position: 'absolute',
      top: '10%',
      left: '-10%',
      width: 250,
      height: 250,
      borderRadius: 125,
      backgroundColor: theme.blob1,
      blurRadius: 50,
    },
    neonBlob2: {
      position: 'absolute',
      bottom: '20%',
      right: '-10%',
      width: 300,
      height: 300,
      borderRadius: 150,
      backgroundColor: theme.blob2,
      blurRadius: 60,
    },
    headerContainer: {
      alignItems: 'center',
      marginBottom: 36,
    },
    appName: {
      fontSize: 48,
      fontWeight: '900',
      color: theme.text,
      letterSpacing: -1,
    },
    appSubName: {
      fontSize: 24,
      fontWeight: '800',
      color: '#FF007F', // Accent color
      marginTop: -8,
      letterSpacing: 4,
      textTransform: 'uppercase',
    },
    tagline: {
      fontSize: 15,
      color: theme.subText,
      textAlign: 'center',
      marginTop: 20,
      lineHeight: 22,
      paddingHorizontal: 20,
    },
    card: {
      backgroundColor: theme.cardBg,
      borderRadius: 16,
      padding: 20,
      borderWidth: 1,
      borderColor: theme.cardBorder,
      marginBottom: 32,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 6,
    },
    label: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.subText,
      marginBottom: 8,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    input: {
      backgroundColor: theme.inputBg,
      borderRadius: 8,
      padding: 14,
      fontSize: 16,
      color: theme.text,
      borderWidth: 1,
      borderColor: theme.inputBorder,
    },
    infoText: {
      fontSize: 12,
      color: theme.subText,
      marginTop: 8,
      opacity: 0.8,
    },
    actionsContainer: {
      gap: 16,
      marginBottom: 40,
    },
    button: {
      borderRadius: 16,
      padding: 20,
      flexDirection: 'row',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    },
    primaryButton: {
      backgroundColor: theme.accent, // Purple
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.15)',
    },
    secondaryButton: {
      backgroundColor: theme.cardBg,
      borderWidth: 1,
      borderColor: theme.cardBorder,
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
      color: theme.subText,
    },
    versionText: {
      fontSize: 11,
      color: theme.subText,
      marginTop: 4,
      opacity: 0.6,
    },
    devContainer: {
      marginTop: 20,
      alignItems: 'center',
    },
    devText: {
      fontSize: 10,
      color: theme.subText,
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: 6,
      opacity: 0.7,
    },
    devBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.05)' : 'rgba(138, 43, 226, 0.08)',
      borderRadius: 20,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: theme.statusBar === 'dark-content' ? 'rgba(138, 43, 226, 0.15)' : 'rgba(138, 43, 226, 0.25)',
    },
    devName: {
      fontSize: 12,
      fontWeight: 'bold',
      color: theme.text,
    },
    devGithub: {
      fontSize: 11,
      color: theme.accent,
      fontWeight: 'bold',
      marginLeft: 6,
    },
  });
