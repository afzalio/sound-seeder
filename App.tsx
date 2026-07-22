import React, { useState, useEffect } from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  PermissionsAndroid,
  Platform,
  ToastAndroid,
  BackHandler,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { HomeScreen } from './src/screens/HomeScreen';
import { HostDashboardScreen } from './src/screens/HostDashboardScreen';
import { FindHostScreen } from './src/screens/FindHostScreen';
import { SpeakerScreen } from './src/screens/SpeakerScreen';
import { QueueScreen, QueueItem } from './src/screens/QueueScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { DiagnosticsScreen } from './src/screens/DiagnosticsScreen';

import {
  MultiRoomAudioService,
  DiscoveredHost,
  SpeakerDevice,
  PlaybackState,
  DiagnosticsInfo,
} from './src/services/MultiRoomAudioService';

type Screen =
  | 'Home'
  | 'HostDashboard'
  | 'FindHost'
  | 'Speaker'
  | 'Queue'
  | 'Settings'
  | 'Diagnostics';

function App() {
  // App Config States
  const [deviceName, setDeviceName] = useState('Android Device');
  const [bufferSizeMs, setBufferSizeMs] = useState(500); // 500ms balanced default
  const [allowLocalPlayback, setAllowLocalPlayback] = useState(true);
  const [isLightTheme, setIsLightTheme] = useState(true);
  const [accentColor, setAccentColor] = useState('#8A2BE2'); // Default Neon Purple

  const theme = {
    background: isLightTheme ? '#f8f9fa' : '#0a0a0c',
    text: isLightTheme ? '#1a1a1e' : '#ffffff',
    subText: isLightTheme ? '#6e6e73' : '#a0a0ab',
    cardBg: isLightTheme ? '#ffffff' : 'rgba(255, 255, 255, 0.04)',
    cardBorder: isLightTheme ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)',
    accent: accentColor,
    accentText: isLightTheme ? accentColor : '#ffffff',
    inputBg: isLightTheme ? 'rgba(0, 0, 0, 0.03)' : 'rgba(0, 0, 0, 0.4)',
    inputBorder: isLightTheme ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.15)',
    blob1: isLightTheme ? 'rgba(138, 43, 226, 0.04)' : 'rgba(138, 43, 226, 0.15)',
    blob2: isLightTheme ? 'rgba(255, 0, 127, 0.03)' : 'rgba(255, 0, 127, 0.12)',
    statusBar: isLightTheme ? 'dark-content' : 'light-content',
    statusBg: isLightTheme ? '#f8f9fa' : '#0a0a0c',
    divider: isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.06)',
  };

  const toggleTheme = () => {
    setIsLightTheme((prev) => !prev);
  };

  // Router States
  const [activeScreen, setActiveScreen] = useState<Screen>('Home');
  const [screenHistory, setScreenHistory] = useState<Screen[]>([]);

  // Engine States
  const [hostIp, setHostIp] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [discoveredHosts, setDiscoveredHosts] = useState<DiscoveredHost[]>([]);
  const [connectedSpeakers, setConnectedSpeakers] = useState<SpeakerDevice[]>([]);
  const [connectedHostName, setConnectedHostName] = useState('');
  const [connectedHostIp, setConnectedHostIp] = useState('');
  
  // Playback & Queue States
  const [playbackState, setPlaybackState] = useState<PlaybackState>({
    isPlaying: false,
    positionMs: 0,
    durationMs: 0,
    trackName: '',
    artist: '',
    trackId: '',
  });
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(-1);

  // Diagnostics state
  const [diagnostics, setDiagnostics] = useState<DiagnosticsInfo>({
    role: 'None',
    ipAddress: '',
    controlPort: 8080,
    audioPort: 8082,
    protocolVersion: 1,
    rttMs: 0,
    clockOffsetNanos: 0,
    clockSampleCount: 0,
    jitterMs: 0,
    packetLossPercent: 0,
    packetsReceived: 0,
    packetsDropped: 0,
    bufferDepthMs: 0,
    bufferUnderruns: 0,
    expectedPositionMs: 0,
    actualPositionMs: 0,
    currentDriftMs: 0,
    audioSampleRate: 48000,
    channelCount: 2,
    streamEpoch: 0,
  });

  // Request Permissions on Startup
  useEffect(() => {
    const requestPermissions = async () => {
      if (Platform.OS === 'android') {
        try {
          const permissionsToRequest: (typeof PermissionsAndroid.PERMISSIONS[keyof typeof PermissionsAndroid.PERMISSIONS])[] = [];
          
          // Android 13+ Notification Permission for Foreground Service
          if (Platform.Version >= 33) {
            permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
          }

          if (permissionsToRequest.length > 0) {
            const granted = await PermissionsAndroid.requestMultiple(permissionsToRequest);
            console.log('[PERMISSIONS] Request results:', granted);
          }
        } catch (err) {
          console.warn('[PERMISSIONS] Error requesting permissions:', err);
        }
      }
    };
    
    requestPermissions();
  }, []);

  // Handle Android Hardware Back Press
  useEffect(() => {
    const handleBackPress = () => {
      if (activeScreen !== 'Home') {
        navigateBack();
        return true; // Prevent default app exit
      }
      return false; // Perform default behavior (exit)
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress
    );

    return () => subscription.remove();
  }, [activeScreen, screenHistory]);

  // Set up Event Listeners from Native Audio Engine
  useEffect(() => {
    const subs: (() => void)[] = [];

    // Discovered Host event
    subs.push(
      MultiRoomAudioService.addListener(
        'onHostDiscovered',
        (host: DiscoveredHost) => {
          setDiscoveredHosts((prev) => {
            if (prev.some((h) => h.ip === host.ip)) return prev;
            return [...prev, host];
          });
        }
      )
    );

    // Host Lost event
    subs.push(
      MultiRoomAudioService.addListener(
        'onHostLost',
        (hostIpAddress: string) => {
          setDiscoveredHosts((prev) =>
            prev.filter((h) => h.ip !== hostIpAddress)
          );
        }
      )
    );

    // Speaker list change event
    subs.push(
      MultiRoomAudioService.addListener(
        'onSpeakerListChanged',
        (speakers: SpeakerDevice[]) => {
          setConnectedSpeakers(speakers);
        }
      )
    );

    // Speaker Connected Event
    subs.push(
      MultiRoomAudioService.addListener(
        'onSpeakerConnected',
        (data: { hostIp: string; hostName: string }) => {
          setConnectedHostIp(data.hostIp);
          setConnectedHostName(data.hostName);
          navigateTo('Speaker');
          ToastAndroid.show(`Connected to Host: ${data.hostName}`, ToastAndroid.SHORT);
        }
      )
    );

    // Speaker Disconnected Event
    subs.push(
      MultiRoomAudioService.addListener(
        'onSpeakerDisconnected',
        () => {
          setConnectedHostIp('');
          setConnectedHostName('');
          navigateTo('Home');
          ToastAndroid.show('Disconnected from Host', ToastAndroid.SHORT);
        }
      )
    );

    // Playback state update event
    subs.push(
      MultiRoomAudioService.addListener(
        'onPlaybackStateChanged',
        (state: PlaybackState) => {
          setPlaybackState(state);
        }
      )
    );

    // Diagnostics update event
    subs.push(
      MultiRoomAudioService.addListener(
        'onDiagnosticsUpdated',
        (info: DiagnosticsInfo) => {
          setDiagnostics(info);
        }
      )
    );

    // Error event
    subs.push(
      MultiRoomAudioService.addListener(
        'onError',
        (errorMessage: string) => {
          ToastAndroid.show(`Engine Error: ${errorMessage}`, ToastAndroid.LONG);
        }
      )
    );

    return () => {
      subs.forEach((unsub) => unsub());
    };
  }, []);

  // Simple Router Navigation functions
  const navigateTo = (screen: Screen) => {
    setScreenHistory((prev) => [...prev, activeScreen]);
    setActiveScreen(screen);
  };

  const navigateBack = () => {
    if (screenHistory.length > 0) {
      const nextHistory = [...screenHistory];
      const prevScreen = nextHistory.pop()!;
      setScreenHistory(nextHistory);
      setActiveScreen(prevScreen);
    } else {
      setActiveScreen('Home');
    }
  };

  // Action: Start Host Session
  const handleStartHost = async () => {
    try {
      setDiscoveredHosts([]);
      const ip = await MultiRoomAudioService.startHost(
        deviceName,
        bufferSizeMs,
        allowLocalPlayback
      );
      setHostIp(ip);
      navigateTo('HostDashboard');
      ToastAndroid.show('Host Session Started', ToastAndroid.SHORT);
    } catch (err: any) {
      ToastAndroid.show(`Failed to start Host: ${err.message}`, ToastAndroid.LONG);
    }
  };

  // Action: Stop Host Session
  const handleStopHost = async () => {
    try {
      await MultiRoomAudioService.stopHost();
      setHostIp('');
      setConnectedSpeakers([]);
      setQueue([]);
      setCurrentTrackIndex(-1);
      setPlaybackState({
        isPlaying: false,
        positionMs: 0,
        durationMs: 0,
        trackName: '',
        artist: '',
        trackId: '',
      });
      navigateTo('Home');
    } catch (err: any) {
      console.error(err);
    }
  };

  // Action: Join Speaker Mode (Start scanning)
  const handleJoinSpeaker = async () => {
    try {
      setDiscoveredHosts([]);
      setIsScanning(true);
      await MultiRoomAudioService.startSpeaker(deviceName);
      navigateTo('FindHost');
    } catch (err: any) {
      ToastAndroid.show(`Failed to start speaker: ${err.message}`, ToastAndroid.LONG);
    }
  };

  // Action: Stop Speaker Mode / Scan
  const handleExitFindHost = async () => {
    try {
      setIsScanning(false);
      await MultiRoomAudioService.stopSpeaker();
      navigateBack();
    } catch (err: any) {
      console.error(err);
    }
  };

  // Action: Connect to Discovered Host
  const handleConnectToHost = async (host: DiscoveredHost) => {
    try {
      // Connect to discovery port and set target UDP audio port (e.g. 8082)
      await MultiRoomAudioService.connectToHost(host.ip, host.port, 8082);
    } catch (err: any) {
      ToastAndroid.show(`Connection failed: ${err.message}`, ToastAndroid.LONG);
    }
  };

  // Action: Connect Manually to IP
  const handleManualConnect = async (ip: string) => {
    try {
      // Default control port 8080, UDP port 8082
      await MultiRoomAudioService.connectToHost(ip, 8080, 8082);
    } catch (err: any) {
      ToastAndroid.show(`Connection failed: ${err.message}`, ToastAndroid.LONG);
    }
  };

  // Action: Disconnect from Speaker Mode
  const handleDisconnectSpeaker = async () => {
    try {
      await MultiRoomAudioService.disconnect();
      await MultiRoomAudioService.stopSpeaker();
      setConnectedHostIp('');
      setConnectedHostName('');
      navigateTo('Home');
    } catch (err: any) {
      console.error(err);
    }
  };

  // Action: Add local track to Queue
  const handleAddTrack = (track: QueueItem) => {
    const nextQueue = [...queue, track];
    setQueue(nextQueue);
    ToastAndroid.show('Song added to queue', ToastAndroid.SHORT);
    
    // If no song is playing, load this track
    if (currentTrackIndex === -1) {
      handlePlayTrack(0, nextQueue);
    }
  };

  // Action: Remove track from Queue
  const handleRemoveTrack = (index: number) => {
    const nextQueue = queue.filter((_, i) => i !== index);
    setQueue(nextQueue);
    
    if (index === currentTrackIndex) {
      if (nextQueue.length > 0) {
        // Play the next available track
        const nextIndex = index >= nextQueue.length ? 0 : index;
        handlePlayTrack(nextIndex, nextQueue);
      } else {
        // Queue is empty now
        setCurrentTrackIndex(-1);
        MultiRoomAudioService.pause(); // Stop play
      }
    } else if (index < currentTrackIndex) {
      setCurrentTrackIndex((prev) => prev - 1);
    }
  };

  // Action: Play selected track from Queue
  const handlePlayTrack = async (index: number, currentQueue = queue) => {
    if (index < 0 || index >= currentQueue.length) return;
    
    setCurrentTrackIndex(index);
    const track = currentQueue[index];
    try {
      // Pass details to Native Audio Engine. 
      // SelectTrack reads the file metadata, sets format, prepares buffers, streams to speakers, schedules playback
      await MultiRoomAudioService.selectTrack(
        track.uri,
        track.name,
        track.artist,
        track.durationMs
      );
      await MultiRoomAudioService.play();
    } catch (err: any) {
      ToastAndroid.show(`Play failed: ${err.message}`, ToastAndroid.LONG);
    }
  };

  // Action: Play/Pause toggler
  const handlePlayPause = async () => {
    try {
      if (playbackState.isPlaying) {
        await MultiRoomAudioService.pause();
      } else {
        if (currentTrackIndex === -1 && queue.length > 0) {
          handlePlayTrack(0);
        } else {
          await MultiRoomAudioService.play();
        }
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  // Action: Skip Next track
  const handleNextTrack = () => {
    if (queue.length === 0) return;
    const nextIndex = (currentTrackIndex + 1) % queue.length;
    handlePlayTrack(nextIndex);
  };

  // Action: Go to Previous track
  const handlePreviousTrack = () => {
    if (queue.length === 0) return;
    let prevIndex = currentTrackIndex - 1;
    if (prevIndex < 0) prevIndex = queue.length - 1;
    handlePlayTrack(prevIndex);
  };

  // Action: Seek timeline position
  const handleSeek = async (positionMs: number) => {
    try {
      await MultiRoomAudioService.seek(positionMs);
    } catch (err: any) {
      console.error(err);
    }
  };

  // Action: Clear whole Queue
  const handleClearQueue = () => {
    setQueue([]);
    setCurrentTrackIndex(-1);
    MultiRoomAudioService.pause();
    ToastAndroid.show('Queue cleared', ToastAndroid.SHORT);
  };

  // Action: Remove connected Speaker from Host Dashboard
  const handleRemoveSpeaker = async (speakerId: string) => {
    ToastAndroid.show('Removing speaker...', ToastAndroid.SHORT);
  };

  // Action: Set Speaker volume from Host
  const handleSetSpeakerVolume = async (clientId: string, volume: number) => {
    try {
      await MultiRoomAudioService.setSpeakerVolume(clientId, volume);
    } catch (err: any) {
      console.error('[VOLUME] Set speaker volume error:', err);
    }
  };

  // Action: Trigger Manual Resync from Host
  const handleManualSync = async () => {
    try {
      await MultiRoomAudioService.triggerManualSync();
      ToastAndroid.show('Manual Sync command sent', ToastAndroid.SHORT);
    } catch (err: any) {
      console.error('[SYNC] Manual sync error:', err);
    }
  };

  // Router screen selection
  const renderScreen = () => {
    switch (activeScreen) {
      case 'Home':
        return (
          <HomeScreen
            deviceName={deviceName}
            setDeviceName={setDeviceName}
            onStartHost={handleStartHost}
            onJoinSpeaker={handleJoinSpeaker}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        );
      case 'HostDashboard':
        return (
          <HostDashboardScreen
            hostIp={hostIp}
            playbackState={playbackState}
            speakers={connectedSpeakers}
            onPlayPause={handlePlayPause}
            onNext={handleNextTrack}
            onPrevious={handlePreviousTrack}
            onSeek={handleSeek}
            onStopHost={handleStopHost}
            onRemoveSpeaker={handleRemoveSpeaker}
            onOpenQueue={() => navigateTo('Queue')}
            onOpenSettings={() => navigateTo('Settings')}
            onOpenDiagnostics={() => navigateTo('Diagnostics')}
            onSetSpeakerVolume={handleSetSpeakerVolume}
            onManualSync={handleManualSync}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        );
      case 'FindHost':
        return (
          <FindHostScreen
            discoveredHosts={discoveredHosts}
            isScanning={isScanning}
            onConnect={handleConnectToHost}
            onManualConnect={handleManualConnect}
            onBack={handleExitFindHost}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        );
      case 'Speaker':
        return (
          <SpeakerScreen
            hostName={connectedHostName}
            hostIp={connectedHostIp}
            playbackState={playbackState}
            diagnostics={diagnostics}
            onDisconnect={handleDisconnectSpeaker}
            onOpenDiagnostics={() => navigateTo('Diagnostics')}
            onOpenSettings={() => navigateTo('Settings')}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        );
      case 'Queue':
        return (
          <QueueScreen
            queue={queue}
            currentTrackIndex={currentTrackIndex}
            onAddTrack={handleAddTrack}
            onRemoveTrack={handleRemoveTrack}
            onPlayTrack={handlePlayTrack}
            onClearQueue={handleClearQueue}
            onBack={navigateBack}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        );
      case 'Settings':
        return (
          <SettingsScreen
            deviceName={deviceName}
            setDeviceName={setDeviceName}
            bufferSizeMs={bufferSizeMs}
            setBufferSizeMs={setBufferSizeMs}
            allowLocalPlayback={allowLocalPlayback}
            setAllowLocalPlayback={setAllowLocalPlayback}
            accentColor={accentColor}
            setAccentColor={setAccentColor}
            onBack={navigateBack}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        );
      case 'Diagnostics':
        return (
          <DiagnosticsScreen
            diagnostics={diagnostics}
            onBack={navigateBack}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        );
      default:
        return (
          <HomeScreen
            deviceName={deviceName}
            setDeviceName={setDeviceName}
            onStartHost={handleStartHost}
            onJoinSpeaker={handleJoinSpeaker}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        );
    }
  };

  return (
    <SafeAreaProvider>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <StatusBar barStyle={theme.statusBar as any} backgroundColor={theme.statusBg} />
        <SafeAreaView style={styles.safeArea} edges={['top', 'right', 'bottom', 'left']}>{renderScreen()}</SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0c',
  },
  safeArea: {
    flex: 1,
  },
});

export default App;
