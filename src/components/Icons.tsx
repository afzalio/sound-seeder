import React from 'react';
import { View, StyleSheet } from 'react-native';

interface IconProps {
  color?: string;
  size?: number;
}

export const PlayIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 16 }) => {
  return (
    <View
      style={{
        width: 0,
        height: 0,
        backgroundColor: 'transparent',
        borderStyle: 'solid',
        borderLeftWidth: size * 1.1,
        borderRightWidth: 0,
        borderTopWidth: size / 1.5,
        borderBottomWidth: size / 1.5,
        borderLeftColor: color,
        borderRightColor: 'transparent',
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        marginLeft: size * 0.15, // Optical center adjustment
      }}
    />
  );
};

export const PauseIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 16 }) => {
  return (
    <View style={{ flexDirection: 'row', gap: size / 3.5, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ width: size / 3, height: size, backgroundColor: color, borderRadius: 2 }} />
      <View style={{ width: size / 3, height: size, backgroundColor: color, borderRadius: 2 }} />
    </View>
  );
};

export const NextIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 16 }) => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      {/* Triangle 1 */}
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderLeftWidth: size / 1.8,
          borderTopWidth: size / 2.2,
          borderBottomWidth: size / 2.2,
          borderLeftColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
        }}
      />
      {/* Triangle 2 */}
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderLeftWidth: size / 1.8,
          borderTopWidth: size / 2.2,
          borderBottomWidth: size / 2.2,
          borderLeftColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          marginLeft: -1,
        }}
      />
      {/* Bar */}
      <View
        style={{
          width: size / 5,
          height: size * 0.9,
          backgroundColor: color,
          borderRadius: 1,
          marginLeft: 1,
        }}
      />
    </View>
  );
};

export const PreviousIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 16 }) => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      {/* Bar */}
      <View
        style={{
          width: size / 5,
          height: size * 0.9,
          backgroundColor: color,
          borderRadius: 1,
          marginRight: 1,
        }}
      />
      {/* Triangle 1 */}
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderRightWidth: size / 1.8,
          borderTopWidth: size / 2.2,
          borderBottomWidth: size / 2.2,
          borderRightColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
        }}
      />
      {/* Triangle 2 */}
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderRightWidth: size / 1.8,
          borderTopWidth: size / 2.2,
          borderBottomWidth: size / 2.2,
          borderRightColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          marginLeft: -1,
        }}
      />
    </View>
  );
};

export const QueueIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 20 }) => {
  return (
    <View
      style={{
        width: size,
        height: size * 0.8,
        justifyContent: 'space-between',
        alignItems: 'flex-start',
      }}
    >
      <View style={{ height: 2.2, backgroundColor: color, borderRadius: 1.1, width: '100%' }} />
      <View style={{ height: 2.2, backgroundColor: color, borderRadius: 1.1, width: '80%' }} />
      <View style={{ height: 2.2, backgroundColor: color, borderRadius: 1.1, width: '55%' }} />
    </View>
  );
};

export const SettingsIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 20 }) => {
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      {/* Outer circle frame */}
      <View
        style={{
          width: size * 0.8,
          height: size * 0.8,
          borderRadius: (size * 0.8) / 2,
          borderWidth: 2.2,
          borderColor: color,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'transparent',
          zIndex: 2,
        }}
      >
        {/* Inner hole */}
        <View
          style={{
            width: size * 0.22,
            height: size * 0.22,
            borderRadius: (size * 0.22) / 2,
            backgroundColor: color,
          }}
        />
      </View>
      {/* Gear teeth */}
      <View style={[styles.tooth, { width: 2.2, height: size, backgroundColor: color }]} />
      <View style={[styles.tooth, { width: size, height: 2.2, backgroundColor: color }]} />
      <View
        style={[
          styles.tooth,
          {
            width: 2.2,
            height: size,
            backgroundColor: color,
            transform: [{ rotate: '45deg' }],
          },
        ]}
      />
      <View
        style={[
          styles.tooth,
          {
            width: size,
            height: 2.2,
            backgroundColor: color,
            transform: [{ rotate: '45deg' }],
          },
        ]}
      />
    </View>
  );
};

export const DiagnosticsIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 20 }) => {
  return (
    <View
      style={{
        width: size,
        height: size,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        paddingHorizontal: size * 0.05,
      }}
    >
      <View style={{ width: size * 0.22, height: size * 0.45, backgroundColor: color, borderRadius: 1.5 }} />
      <View style={{ width: size * 0.22, height: size * 0.95, backgroundColor: color, borderRadius: 1.5 }} />
      <View style={{ width: size * 0.22, height: size * 0.65, backgroundColor: color, borderRadius: 1.5 }} />
    </View>
  );
};

export const BackIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 16 }) => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderRightWidth: size * 0.55,
          borderTopWidth: size * 0.35,
          borderBottomWidth: size * 0.35,
          borderRightColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
        }}
      />
      <View
        style={{
          width: size * 0.5,
          height: 2.2,
          backgroundColor: color,
          marginLeft: -1.5,
          borderRadius: 1,
        }}
      />
    </View>
  );
};
export const RewindIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 16 }) => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderRightWidth: size * 0.5,
          borderTopWidth: size * 0.35,
          borderBottomWidth: size * 0.35,
          borderRightColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
        }}
      />
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderRightWidth: size * 0.5,
          borderTopWidth: size * 0.35,
          borderBottomWidth: size * 0.35,
          borderRightColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          marginLeft: -2,
        }}
      />
    </View>
  );
};

export const FastForwardIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 16 }) => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderLeftWidth: size * 0.5,
          borderTopWidth: size * 0.35,
          borderBottomWidth: size * 0.35,
          borderLeftColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
        }}
      />
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderLeftWidth: size * 0.5,
          borderTopWidth: size * 0.35,
          borderBottomWidth: size * 0.35,
          borderLeftColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          marginLeft: -2,
        }}
      />
    </View>
  );
};

export const ThemeToggleIcon: React.FC<{ isLight: boolean; color?: string; size?: number }> = ({ isLight, color = '#ffffff', size = 20 }) => {
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      {isLight ? (
        // Crescent Moon Icon (shown in Light Mode to switch to Dark)
        <View style={{ width: size * 0.8, height: size * 0.8, justifyContent: 'center', alignItems: 'center' }}>
          <View
            style={{
              width: size * 0.75,
              height: size * 0.75,
              borderRadius: (size * 0.75) / 2,
              backgroundColor: color,
              overflow: 'hidden',
            }}
          >
            {/* Cutout to form crescent curve */}
            <View
              style={{
                position: 'absolute',
                top: -size * 0.12,
                right: -size * 0.12,
                width: size * 0.65,
                height: size * 0.65,
                borderRadius: (size * 0.65) / 2,
                backgroundColor: isLight ? '#f5f5f7' : '#0a0a0c', // Matches card background cutout
              }}
            />
          </View>
        </View>
      ) : (
        // Sun Icon (shown in Dark Mode to switch to Light)
        <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
          {/* Central sun core */}
          <View
            style={{
              width: size * 0.42,
              height: size * 0.42,
              borderRadius: (size * 0.42) / 2,
              backgroundColor: color,
            }}
          />
          {/* Sun rays (8 directions around perimeter) */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <View
              key={angle}
              style={{
                position: 'absolute',
                width: 2,
                height: size * 0.2,
                backgroundColor: color,
                borderRadius: 1,
                transform: [
                  { rotate: `${angle}deg` },
                  { translateY: -size * 0.38 },
                ],
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
};

export const QrCodeIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 20 }) => {
  const blockSize = size * 0.42;
  return (
    <View style={{ width: size, height: size, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ width: blockSize, height: blockSize, borderWidth: 2, borderColor: color, borderRadius: 3, justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: blockSize * 0.4, height: blockSize * 0.4, backgroundColor: color, borderRadius: 1 }} />
        </View>
        <View style={{ width: blockSize, height: blockSize, borderWidth: 2, borderColor: color, borderRadius: 3, justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: blockSize * 0.4, height: blockSize * 0.4, backgroundColor: color, borderRadius: 1 }} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ width: blockSize, height: blockSize, borderWidth: 2, borderColor: color, borderRadius: 3, justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: blockSize * 0.4, height: blockSize * 0.4, backgroundColor: color, borderRadius: 1 }} />
        </View>
        <View style={{ width: blockSize, height: blockSize, backgroundColor: color, borderRadius: 3 }} />
      </View>
    </View>
  );
};

export const SyncIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 16 }) => {
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <View
        style={{
          width: size * 0.75,
          height: size * 0.75,
          borderRadius: (size * 0.75) / 2,
          borderWidth: 1.8,
          borderColor: color,
          borderRightColor: 'transparent',
          transform: [{ rotate: '-45deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.05,
          right: size * 0.05,
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderLeftWidth: size * 0.22,
          borderTopWidth: size * 0.18,
          borderBottomWidth: size * 0.18,
          borderLeftColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
};

export const LargeSpeakerIcon: React.FC<IconProps> = ({ color = '#ffffff', size = 48 }) => {
  const scale = size / 48;
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 * scale }}>
      {/* Speaker Base body */}
      <View style={{ width: 10 * scale, height: 16 * scale, backgroundColor: color, borderRadius: 2 * scale }} />
      {/* Speaker Cone shape */}
      <View
        style={{
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderRightWidth: 14 * scale,
          borderTopWidth: 14 * scale,
          borderBottomWidth: 14 * scale,
          borderRightColor: color,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
        }}
      />
      {/* Concentric sound wave lines */}
      <View style={{ width: 3 * scale, height: 16 * scale, backgroundColor: color, borderRadius: 1.5 * scale, opacity: 0.8 }} />
      <View style={{ width: 3 * scale, height: 26 * scale, backgroundColor: color, borderRadius: 1.5 * scale, opacity: 0.5 }} />
      <View style={{ width: 3 * scale, height: 36 * scale, backgroundColor: color, borderRadius: 1.5 * scale, opacity: 0.2 }} />
    </View>
  );
};

const styles = StyleSheet.create({
  tooth: {
    position: 'absolute',
    borderRadius: 1,
  },
});
