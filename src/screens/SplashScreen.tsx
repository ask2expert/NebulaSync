import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Image, Dimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Colors } from '@/constants/theme';

const { width } = Dimensions.get('window');

export default function SplashScreen() {
  const scale   = useRef(new Animated.Value(0.72)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          tension: 55,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 480,
          useNativeDriver: true,
        }),
      ]),
      // Subtle shimmer pulse after appearing
      Animated.loop(
        Animated.sequence([
          Animated.timing(shimmer, { toValue: 1, duration: 1600, useNativeDriver: true }),
          Animated.timing(shimmer, { toValue: 0, duration: 1600, useNativeDriver: true }),
        ]),
        { iterations: 3 },
      ),
    ]).start();
  }, []);

  const shimmerOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });

  return (
    <LinearGradient
      colors={['#0A0A1A', '#100A2E', '#0A0A1A']}
      locations={[0, 0.5, 1]}
      style={styles.container}>

      {/* Background glow */}
      <View style={styles.glowBg} />

      {/* Logo + Wordmark */}
      <Animated.View
        style={[styles.logoWrap, { transform: [{ scale }], opacity }]}>

        {/* App Icon */}
        <Animated.View style={[styles.iconWrap, { opacity: shimmerOpacity }]}>
          <Image
            source={require('@/assets/images/icon.png')}
            style={styles.icon}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Wordmark */}
        <Image
          source={require('@/assets/images/wordmark.png')}
          style={styles.wordmark}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Bottom dot loader */}
      <Animated.View style={[styles.loader, { opacity }]}>
        {[0, 1, 2].map(i => (
          <BounceDot key={i} delay={i * 160} />
        ))}
      </Animated.View>
    </LinearGradient>
  );
}

function BounceDot({ delay }: { delay: number }) {
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(y, { toValue: -8, duration: 280, useNativeDriver: true }),
        Animated.timing(y, { toValue: 0,  duration: 280, useNativeDriver: true }),
        Animated.delay(480),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View style={[styles.dot, { transform: [{ translateY: y }] }]} />
  );
}

const ICON_SIZE = Math.min(width * 0.32, 130);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowBg: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: Colors.primary,
    opacity: 0.07,
    // RN doesn't support CSS box-shadow on View — the glow is a tinted circle
  },
  logoWrap: {
    alignItems: 'center',
    gap: 20,
  },
  iconWrap: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 12,
  },
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE * 0.22,
  },
  wordmark: {
    width: width * 0.72,
    height: 60,
  },
  loader: {
    position: 'absolute',
    bottom: 60,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.primary,
    opacity: 0.7,
  },
});
