# SoundSeeder Sync 🎵

Stream local audio in perfect, sub-millisecond synchronization from one Host Android device to multiple Speaker Android devices over local Wi-Fi or mobile hotspot.

---

### 📲 [Download Pre-compiled Android APK (v1.2 Release)](https://github.com/afzalio/sound-seeder/raw/main/releases/sound-seeder-v1.2.apk)

> *Compatible with Android 8.0 (API level 26 / SDK 24+) and above. Simply download the APK directly to your device, install, and start streaming!*

---

## 🚀 Key Features & Highlights

1. **Light Mode Default & Custom Accent Colors**:
   - Launches by default in a clean, high-contrast Light Theme.
   - Choose from 7 vibrant Theme Accent Colors in Settings (Neon Purple 🟣, Ocean Blue 🔵, Emerald Green 🟢, Neon Pink 💖, Sunset Orange 🟧, Crimson Red 🔴, Cyber Cyan 🩵).

2. **Instant QR Code & Room Code Joining**:
   - **QR Code Scan**: Host displays an on-screen QR Code on its dashboard. Joiners can simply tap **Scan Host QR Code** to point their camera and connect instantly.
   - **Room Code**: Host automatically encodes its IP address into a 6-letter Room Code (e.g. `X7A9B`). Speakers can join by entering this code without typing IP addresses manually.

3. **Dynamic 9-Bar Music Visualizer**:
   - Features an animated 9-bar audio frequency equalizer and pulsing concentric aura rings on Host and Speaker playback cards that bounce rhythmically during active streaming.

4. **Seamless Background Force Resync**:
   - Tapping **Force Resync** recalibrates NTP clock synchronization live in the background without pausing playback or resetting the song position to 0.

5. **Individual Speaker Volume Control**:
   - Host can adjust volume independently for each connected speaker device in real time.

6. **Sub-Millisecond Clock Synchronization**:
   - Uses high-throughput UDP packet streaming combined with a custom NTP algorithm on the TCP control channel to calculate Round Trip Time (RTT), clock offset, and jitter buffer depth for phase-aligned audio playback.

---

## 🛠️ How It Works (Technical Architecture)

SoundSeeder Sync uses a dual-protocol architecture combining **TCP** for control signaling and **UDP** for real-time PCM audio payload delivery:

```
                  +-----------------------+
                  |  Host Player (Master) |
                  +-----------+-----------+
                              |
       +----------------------+----------------------+
       | (TCP Control - 8080) | (UDP Audio - 8082)   |
       v                      v                      v
+--------------+       +--------------+       +--------------+
| Speaker 1    |       | Speaker 2    |       | Speaker N    |
| (Receiver)   |       | (Receiver)   |       | (Receiver)   |
+--------------+       +--------------+       +--------------+
```

### 1. Network Discovery & Handshake
- **NSD (Network Service Discovery)**: Host advertises its service on the local network via Android NSD.
- **Handshake Protocol**: Joiner connects to Host's TCP control port (`8080`). Host returns a `JOIN_ACCEPTED` message containing the current `streamEpoch`, audio sample rate (48,000 Hz), channels (2), and target jitter buffer depth.

### 2. Live NTP Clock Synchronization
- Speaker devices periodically send high-resolution timestamped `SYNC_REQUEST` messages ($t_1, t_2, t_3, t_4$).
- `ClockSynchronizer` calculates Round Trip Time (RTT) and host-to-local clock offset:
  $$\text{RTT} = (t_4 - t_1) - (t_3 - t_2)$$
  $$\text{Clock Offset} = \frac{(t_2 - t_1) + (t_3 - t_4)}{2}$$
- The offset is filtered using a lowest-RTT selection window to eliminate network jitter noise.

### 3. Audio Decoding & UDP Streaming
- Host uses Android `MediaExtractor` and `MediaCodec` to decode local MP3/AAC/FLAC audio files into 48kHz 16-bit PCM fragments.
- Host packages PCM frames with presentation timestamps:
  $$T_{\text{presentation}} = T_{\text{start}} + \frac{\text{Frames} \times 10^9}{\text{SampleRate}}$$
- Audio packets are broadcast over UDP to all registered speaker endpoints (`8082`).

### 4. Jitter Buffer & Phase-Aligned Playback
- Speaker receives UDP packets into a thread-safe `JitterBuffer` sorted by sequence number and presentation timestamp.
- Speaker's `AudioTrackPlayer` translates target presentation times from Host time to local monotonic time (`localToHostTime()`).
- High-precision spinlock yielding ensures sub-millisecond synchronized audio playback across all devices simultaneously.

---

## 👤 About Developer

- **Name**: Afzal Ali
- **GitHub Profile**: [@afzalio](https://github.com/afzalio)
- **Repository**: [https://github.com/afzalio/sound-seeder](https://github.com/afzalio/sound-seeder)

---

## 💻 Local Development & Building

This project is built using **React Native 0.86** with Android **Kotlin** native modules.

### Prerequisites
- Node.js >= 22.11.0
- Android SDK (API 34 / 36)
- JDK 17+

### Step 1: Start Metro Bundler
```bash
npm start
```

### Step 2: Run on Connected Android Device
```bash
npm run android
```

### Step 3: Build Release APK
```bash
cd android
./gradlew assembleRelease
```
The compiled APK will be created at: `android/app/build/outputs/apk/release/app-release.apk`
