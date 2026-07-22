import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

const { MultiRoomAudioModule } = NativeModules;

export interface DiscoveredHost {
  name: string;
  ip: string;
  port: number;
}

export interface SpeakerDevice {
  id: string;
  name: string;
  ip: string;
  latencyMs: number;
  syncState: 'Excellent' | 'Good' | 'Adjusting' | 'Poor';
  bufferDepthMs: number;
  driftMs: number;
  underruns: number;
  packetLoss: number;
  volume?: number;
}

export interface PlaybackState {
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  trackName: string;
  artist: string;
  trackId: string;
}

export interface DiagnosticsInfo {
  role: 'Host' | 'Speaker' | 'None';
  ipAddress: string;
  controlPort: number;
  audioPort: number;
  protocolVersion: number;
  rttMs: number;
  clockOffsetNanos: number;
  clockSampleCount: number;
  jitterMs: number;
  packetLossPercent: number;
  packetsReceived: number;
  packetsDropped: number;
  bufferDepthMs: number;
  bufferUnderruns: number;
  expectedPositionMs: number;
  actualPositionMs: number;
  currentDriftMs: number;
  audioSampleRate: number;
  channelCount: number;
  streamEpoch: number;
}

// Define mock state variables for fallback mode
let mockIsPlaying = false;
let mockPositionMs = 0;
let mockInterval: any = null;
let mockHosts: DiscoveredHost[] = [];
let mockSpeakers: SpeakerDevice[] = [];
const eventListeners: { [key: string]: Set<(...args: any[]) => void> } = {};

const triggerEvent = (event: string, ...args: any[]) => {
  if (eventListeners[event]) {
    eventListeners[event].forEach(cb => cb(...args));
  }
};

// Fallback implementation for non-Android platforms or when native module is missing
const mockModule = {
  pickAudioFile: async (): Promise<any> => {
    console.log('[MOCK] Picking audio file');
    return {
      uri: 'content://mock-media-provider/audio/1',
      name: 'Mock Chosen Track.mp3',
      artist: 'Local Audio',
      durationMs: 240000
    };
  },
  startHost: async (deviceName: string, bufferSizeMs: number, allowLocalPlayback: boolean): Promise<string> => {
    console.log('[MOCK] Starting Host:', deviceName, bufferSizeMs, allowLocalPlayback);
    mockSpeakers = [
      { id: '1', name: 'Living Room Speaker', ip: '192.168.1.10', latencyMs: 12, syncState: 'Excellent', bufferDepthMs: 500, driftMs: 1, underruns: 0, packetLoss: 0.1 },
      { id: '2', name: 'Kitchen Phone', ip: '192.168.1.11', latencyMs: 25, syncState: 'Good', bufferDepthMs: 510, driftMs: -3, underruns: 1, packetLoss: 0.5 },
      { id: '3', name: 'Old Tablet', ip: '192.168.1.15', latencyMs: 48, syncState: 'Adjusting', bufferDepthMs: 480, driftMs: 12, underruns: 4, packetLoss: 2.3 }
    ];
    setTimeout(() => {
      triggerEvent('onSpeakerListChanged', mockSpeakers);
    }, 1000);
    return '192.168.1.5'; // Mock Host IP
  },
  stopHost: async (): Promise<void> => {
    console.log('[MOCK] Stopping Host');
    clearInterval(mockInterval);
    mockIsPlaying = false;
    mockSpeakers = [];
  },
  startSpeaker: async (deviceName: string): Promise<void> => {
    console.log('[MOCK] Starting Speaker:', deviceName);
    // Simulate discovery of host
    mockHosts = [
      { name: 'Living Room Host', ip: '192.168.1.5', port: 8080 },
      { name: 'Afzal\'s Player', ip: '192.168.1.12', port: 8080 }
    ];
    setTimeout(() => {
      triggerEvent('onHostDiscovered', mockHosts[0]);
      triggerEvent('onHostDiscovered', mockHosts[1]);
    }, 1500);
  },
  stopSpeaker: async (): Promise<void> => {
    console.log('[MOCK] Stopping Speaker');
    clearInterval(mockInterval);
    mockIsPlaying = false;
    mockHosts = [];
  },
  connectToHost: async (ip: string, port: number, udpPort: number): Promise<void> => {
    console.log('[MOCK] Connecting to Host:', ip, port, udpPort);
    setTimeout(() => {
      triggerEvent('onSpeakerConnected', { hostIp: ip, hostName: 'Living Room Host' });
      // Start simulated state update
      triggerEvent('onPlaybackStateChanged', {
        isPlaying: mockIsPlaying,
        positionMs: mockPositionMs,
        durationMs: 240000,
        trackName: 'Example Song (Mock)',
        artist: 'Creative Commons Artist',
        trackId: '1'
      });
    }, 1000);
  },
  disconnect: async (): Promise<void> => {
    console.log('[MOCK] Disconnecting');
    clearInterval(mockInterval);
    triggerEvent('onSpeakerDisconnected');
  },
  selectTrack: async (uri: string, name: string, artist: string, durationMs: number): Promise<void> => {
    console.log('[MOCK] Selected track:', name, artist, durationMs);
    mockPositionMs = 0;
    triggerEvent('onPlaybackStateChanged', {
      isPlaying: mockIsPlaying,
      positionMs: mockPositionMs,
      durationMs,
      trackName: name,
      artist,
      trackId: 'track_unique_id'
    });
  },
  play: async (): Promise<void> => {
    console.log('[MOCK] Play');
    mockIsPlaying = true;
    if (mockInterval) clearInterval(mockInterval);
    mockInterval = setInterval(() => {
      mockPositionMs += 1000;
      triggerEvent('onPlaybackStateChanged', {
        isPlaying: mockIsPlaying,
        positionMs: mockPositionMs,
        durationMs: 240000,
        trackName: 'Example Song (Mock)',
        artist: 'Creative Commons Artist',
        trackId: '1'
      });
      triggerEvent('onDiagnosticsUpdated', getMockDiagnostics());
    }, 1000);
  },
  pause: async (): Promise<void> => {
    console.log('[MOCK] Pause');
    mockIsPlaying = false;
    if (mockInterval) clearInterval(mockInterval);
    triggerEvent('onPlaybackStateChanged', {
      isPlaying: mockIsPlaying,
      positionMs: mockPositionMs,
      durationMs: 240000,
      trackName: 'Example Song (Mock)',
      artist: 'Creative Commons Artist',
      trackId: '1'
    });
  },
  seek: async (positionMs: number): Promise<void> => {
    console.log('[MOCK] Seek to:', positionMs);
    mockPositionMs = positionMs;
    triggerEvent('onPlaybackStateChanged', {
      isPlaying: mockIsPlaying,
      positionMs: mockPositionMs,
      durationMs: 240000,
      trackName: 'Example Song (Mock)',
      artist: 'Creative Commons Artist',
      trackId: '1'
    });
  },
  next: async (): Promise<void> => {
    console.log('[MOCK] Next');
  },
  previous: async (): Promise<void> => {
    console.log('[MOCK] Previous');
  },
  setVolume: async (volume: number): Promise<void> => {
    console.log('[MOCK] Volume set to:', volume);
  },
  setSpeakerVolume: async (clientId: string, volume: number): Promise<void> => {
    console.log('[MOCK] Speaker volume set for:', clientId, 'to', volume);
    // Simulate updating list
    mockSpeakers = mockSpeakers.map(s => s.id === clientId ? { ...s, volume } : s);
    triggerEvent('onSpeakerListChanged', mockSpeakers);
  },
  triggerManualSync: async (): Promise<void> => {
    console.log('[MOCK] Triggering manual resync');
  },
  scanQrCode: async (): Promise<string> => {
    console.log('[MOCK] Scanning QR Code...');
    return '192.168.1.5';
  }
};

const getMockDiagnostics = (): DiagnosticsInfo => {
  return {
    role: mockSpeakers.length > 0 ? 'Host' : 'Speaker',
    ipAddress: mockSpeakers.length > 0 ? '192.168.1.5' : '192.168.1.10',
    controlPort: 8080,
    audioPort: 8082,
    protocolVersion: 1,
    rttMs: 14,
    clockOffsetNanos: -1200000,
    clockSampleCount: 10,
    jitterMs: 4,
    packetLossPercent: 0.2,
    packetsReceived: 2940,
    packetsDropped: 1,
    bufferDepthMs: 512,
    bufferUnderruns: 0,
    expectedPositionMs: mockPositionMs,
    actualPositionMs: mockPositionMs + 2,
    currentDriftMs: 2,
    audioSampleRate: 48000,
    channelCount: 2,
    streamEpoch: 1
  };
};

const hasNativeModule = !!MultiRoomAudioModule;
const activeModule = hasNativeModule ? MultiRoomAudioModule : mockModule;

// Wrap emitter for events
let nativeEmitter: NativeEventEmitter | null = null;
if (hasNativeModule) {
  nativeEmitter = new NativeEventEmitter(MultiRoomAudioModule);
}

export const MultiRoomAudioService = {
  pickAudioFile: (): Promise<any> => {
    return activeModule.pickAudioFile();
  },
  startHost: (deviceName: string, bufferSizeMs: number, allowLocalPlayback: boolean): Promise<string> => {
    return activeModule.startHost(deviceName, bufferSizeMs, allowLocalPlayback);
  },
  stopHost: (): Promise<void> => {
    return activeModule.stopHost();
  },
  startSpeaker: (deviceName: string): Promise<void> => {
    return activeModule.startSpeaker(deviceName);
  },
  stopSpeaker: (): Promise<void> => {
    return activeModule.stopSpeaker();
  },
  connectToHost: (ip: string, port: number, udpPort: number): Promise<void> => {
    return activeModule.connectToHost(ip, port, udpPort);
  },
  disconnect: (): Promise<void> => {
    return activeModule.disconnect();
  },
  selectTrack: (uri: string, name: string, artist: string, durationMs: number): Promise<void> => {
    return activeModule.selectTrack(uri, name, artist, durationMs);
  },
  play: (): Promise<void> => {
    return activeModule.play();
  },
  pause: (): Promise<void> => {
    return activeModule.pause();
  },
  seek: (positionMs: number): Promise<void> => {
    return activeModule.seek(positionMs);
  },
  next: (): Promise<void> => {
    return activeModule.next();
  },
  previous: (): Promise<void> => {
    return activeModule.previous();
  },
  setVolume: (volume: number): Promise<void> => {
    return activeModule.setVolume(volume);
  },
  setSpeakerVolume: (clientId: string, volume: number): Promise<void> => {
    return activeModule.setSpeakerVolume(clientId, volume);
  },
  triggerManualSync: (): Promise<void> => {
    return activeModule.triggerManualSync();
  },
  scanQrCode: (): Promise<string> => {
    return activeModule.scanQrCode();
  },

  // Event Subscription
  addListener: (event: string, callback: (...args: any[]) => void) => {
    if (nativeEmitter) {
      const subscription = nativeEmitter.addListener(event, callback);
      return () => subscription.remove();
    } else {
      if (!eventListeners[event]) {
        eventListeners[event] = new Set();
      }
      eventListeners[event].add(callback);
      return () => {
        eventListeners[event]?.delete(callback);
      };
    }
  }
};
