# SoundSeeder Sync 🎵

Stream audio in perfect sub-millisecond synchronization from one Android device (Host/Player) to multiple Android devices (Speakers) over your local Wi-Fi or mobile hotspot.

---

### 📲 [Download Pre-compiled Android APK (v1.0)](https://github.com/afzalio/sound-seeder/raw/main/releases/sound-seeder-v1.0.apk)

*Compatible with Android 8.0 (API level 26) and above. Just download the APK directly to your phone, install it, and start syncing!*

---

## Key Features

1. **Room Code Connection**: 
   * No need to copy or type complex local IP addresses! The Host automatically encodes its IP address into a simple 6-letter Room Code (e.g., `1NF8OPF`). Speakers can join instantly by simply entering this code.
2. **Individual Speaker Volume Control**: 
   * The Host has full authority to control the playback volume of each individual speaker device directly from the Host dashboard in real time.
3. **Manual Resynchronization Trigger**: 
   * Experiencing packet loss or network spikes? The Host can tap the **Force Resync** button to trigger a rapid round of NTP clock queries on all speakers, flushing jitter buffers and realigning the timeline instantly.
4. **Dynamic Light & Dark Themes**: 
   * Toggle between a sleek neon purple/dark theme and a clean, high-contrast light theme with a single tap in the header.
5. **Premium UI & Styled Visualizer**: 
   * Includes custom geometric vector playback buttons, visual progress sliders, and a pulsing concentric soundwave indicator that represents active streaming.
6. **Sub-Millisecond Clock Synchronization**: 
   * Uses low-latency UDP streams alongside a custom NTP algorithm on the TCP control channel to maintain sync alignment. Drift correction adjusts sample rates by $\pm 0.1\% - 0.3\%$.

---

## Developed By

* **Name**: Afzal Ali
* **GitHub**: [@afzalio](https://github.com/afzalio)

---

## Local Development & Setup

This is a React Native project built using Android Kotlin native modules.

### Step 1: Start Metro

To start the Metro dev server, run the following command from the root of your project:

```sh
npm start
# or
yarn start
```

### Step 2: Build & Run on Android

Ensure your Android device or emulator is connected:

```sh
npm run android
# or
yarn android
```

### Step 3: Compiling a Release APK

To package and compile your own production-optimized release build, run:

```powershell
cd android
./gradlew assembleRelease
```
The optimized APK will be built and output to:
`android/app/build/outputs/apk/release/app-release.apk`
