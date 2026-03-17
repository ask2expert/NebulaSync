import React from 'react';
import { View, Text, Image, StyleSheet, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Colors, Typography } from '@/constants/theme';

interface AvatarProps {
  name?: string;
  imageUrl?: string;
  size?: number;
  style?: ViewStyle;
  isActive?: boolean;
  isSpeaking?: boolean;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

function getGradient(name: string): string[] {
  const gradients = [
    [Colors.primary, Colors.primaryDark],
    ['#FF6B6B', '#E53935'],
    ['#4CAF50', '#2E7D32'],
    ['#FF9800', '#E65100'],
    ['#00BCD4', '#006064'],
    ['#9C27B0', '#4A148C'],
  ];
  const idx = (name.charCodeAt(0) ?? 0) % gradients.length;
  return gradients[idx];
}

export default function Avatar({
  name = 'User',
  imageUrl,
  size = 56,
  style,
  isActive = false,
  isSpeaking = false,
}: AvatarProps) {
  const fontSize = size * 0.38;
  const ringSize = size + (isSpeaking ? 16 : isActive ? 8 : 0);

  return (
    <View style={[styles.wrapper, { width: ringSize, height: ringSize }, style]}>
      {isSpeaking && (
        <View
          style={[
            styles.speakingRing,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              borderColor: Colors.callGreen,
            },
          ]}
        />
      )}
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
        />
      ) : (
        <LinearGradient
          colors={getGradient(name)}
          style={[styles.initials, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[styles.initialsText, { fontSize }]}>
            {getInitials(name)}
          </Text>
        </LinearGradient>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakingRing: {
    position: 'absolute',
    borderWidth: 2.5,
    opacity: 0.7,
  },
  image: { resizeMode: 'cover' },
  initials: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    color: Colors.textPrimary,
    fontWeight: Typography.bold,
    letterSpacing: 1,
  },
});
