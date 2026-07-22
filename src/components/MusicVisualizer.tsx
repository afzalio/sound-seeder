import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { LargeSpeakerIcon } from './Icons';

interface MusicVisualizerProps {
  isPlaying: boolean;
  accentColor?: string;
  textColor?: string;
  size?: number;
}

/**
 * High-performance, animated Music Equalizer & Pulsing Aura Visualizer.
 * Displays 9 dynamic bouncing audio frequency bars and concentric sound wave aura rings.
 */
export const MusicVisualizer: React.FC<MusicVisualizerProps> = ({
  isPlaying,
  accentColor = '#8A2BE2',
  textColor = '#ffffff',
  size = 160,
}) => {
  // 9 equalizer bar heights (values from 0.15 to 1.0)
  const [barHeights, setBarHeights] = useState<number[]>([
    0.2, 0.45, 0.8, 0.6, 0.95, 0.7, 0.85, 0.4, 0.25,
  ]);

  // Pulse ring animation value
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let interval: any = null;

    if (isPlaying) {
      // Dynamic frequency bars animation timer
      interval = setInterval(() => {
        setBarHeights([
          0.2 + Math.random() * 0.75,
          0.3 + Math.random() * 0.7,
          0.4 + Math.random() * 0.6,
          0.5 + Math.random() * 0.5,
          0.6 + Math.random() * 0.4,
          0.4 + Math.random() * 0.6,
          0.3 + Math.random() * 0.7,
          0.2 + Math.random() * 0.75,
          0.15 + Math.random() * 0.65,
        ]);
      }, 120);

      // Pulsing aura ring loop animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.12,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      // Rest state when paused
      setBarHeights([0.15, 0.15, 0.2, 0.2, 0.25, 0.2, 0.2, 0.15, 0.15]);
      pulseAnim.setValue(1);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying]);

  const ring1Size = size * 0.62;
  const ring2Size = size * 0.52;
  const ring3Size = size * 0.42;

  return (
    <View style={[styles.container, { width: size * 1.5, height: size }]}>
      {/* Outer Pulsing Aura Rings */}
      <Animated.View
        style={[
          styles.ringBase,
          {
            width: ring1Size,
            height: ring1Size,
            borderRadius: ring1Size / 2,
            borderColor: isPlaying ? accentColor + '35' : 'rgba(255, 255, 255, 0.08)',
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <View
          style={[
            styles.ringBase,
            {
              width: ring2Size,
              height: ring2Size,
              borderRadius: ring2Size / 2,
              borderColor: isPlaying ? accentColor + '60' : 'rgba(255, 255, 255, 0.12)',
            },
          ]}
        >
          <View
            style={[
              styles.centerCore,
              {
                width: ring3Size,
                height: ring3Size,
                borderRadius: ring3Size / 2,
                backgroundColor: isPlaying ? accentColor + '20' : 'rgba(0, 0, 0, 0.04)',
                borderColor: isPlaying ? accentColor : 'rgba(255, 255, 255, 0.2)',
              },
            ]}
          >
            <LargeSpeakerIcon
              color={isPlaying ? accentColor : textColor}
              size={Math.round(size * 0.26)}
            />
          </View>
        </View>
      </Animated.View>

      {/* 9-Bar Equalizer Visualizer Row */}
      <View style={styles.equalizerRow}>
        {barHeights.map((h, i) => (
          <View
            key={`bar-${i}`}
            style={[
              styles.eqBar,
              {
                height: Math.max(4, Math.round(36 * h)),
                backgroundColor: isPlaying ? accentColor : textColor + '40',
                opacity: isPlaying ? 0.7 + (i % 3) * 0.15 : 0.4,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringBase: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  centerCore: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  equalizerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 4,
    marginTop: 14,
    height: 36,
  },
  eqBar: {
    width: 4,
    borderRadius: 2,
  },
});
