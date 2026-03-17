import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Colors } from '@/constants/theme';

interface AudioWaveformProps {
  isActive: boolean;
  color?: string;
  barCount?: number;
  height?: number;
}

export default function AudioWaveform({
  isActive,
  color = Colors.callGreen,
  barCount = 5,
  height = 32,
}: AudioWaveformProps) {
  const animations = useRef(
    Array.from({ length: barCount }, () => new Animated.Value(0.3)),
  ).current;

  useEffect(() => {
    if (!isActive) {
      animations.forEach(anim => Animated.spring(anim, { toValue: 0.3, useNativeDriver: false }).start());
      return;
    }

    const animateBar = (anim: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 0.2 + Math.random() * 0.8, duration: 180 + Math.random() * 140, useNativeDriver: false }),
          Animated.timing(anim, { toValue: 0.2 + Math.random() * 0.4, duration: 180 + Math.random() * 140, useNativeDriver: false }),
        ]),
      ).start();
    };

    animations.forEach((anim, i) => animateBar(anim, i * 60));

    return () => animations.forEach(anim => anim.stopAnimation());
  }, [isActive]);

  return (
    <View style={[styles.container, { height }]}>
      {animations.map((anim, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              backgroundColor: color,
              height: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [4, height],
              }),
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bar: {
    width: 4,
    borderRadius: 2,
    opacity: 0.85,
  },
});
