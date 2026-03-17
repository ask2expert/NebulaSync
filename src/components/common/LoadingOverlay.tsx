import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
  Easing,
} from 'react-native';
import { Colors, Typography, Spacing } from '@/constants/theme';

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
  /** Translucent dark backdrop (default) vs. fully opaque (use for full-screen loads) */
  opaque?: boolean;
}

export default function LoadingOverlay({
  visible,
  message,
  opaque = false,
}: LoadingOverlayProps) {
  const rotation = useRef(new Animated.Value(0)).current;
  const opacity  = useRef(new Animated.Value(0)).current;

  // Spin animation
  useEffect(() => {
    if (visible) {
      Animated.loop(
        Animated.timing(rotation, {
          toValue: 1,
          duration: 900,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ).start();

      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
    } else {
      rotation.stopAnimation();
      rotation.setValue(0);
      opacity.setValue(0);
    }
  }, [visible, rotation, opacity]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent>
      <Animated.View
        style={[
          styles.backdrop,
          opaque && styles.opaque,
          { opacity },
        ]}>
        <View style={styles.card}>
          {/* Spinner rings */}
          <View style={styles.spinnerContainer}>
            {/* Outer static ring */}
            <View style={styles.ringOuter} />
            {/* Inner spinning arc */}
            <Animated.View
              style={[styles.ringInner, { transform: [{ rotate: spin }] }]}
            />
          </View>
          {message ? (
            <Text style={styles.message}>{message}</Text>
          ) : null}
        </View>
      </Animated.View>
    </Modal>
  );
}

const SPINNER_SIZE = 52;
const RING_WIDTH   = 4;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  opaque: {
    backgroundColor: Colors.bgDark,
  },
  card: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: Spacing['2xl'],
    gap: Spacing.lg,
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  spinnerContainer: {
    width: SPINNER_SIZE,
    height: SPINNER_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOuter: {
    position: 'absolute',
    width: SPINNER_SIZE,
    height: SPINNER_SIZE,
    borderRadius: SPINNER_SIZE / 2,
    borderWidth: RING_WIDTH,
    borderColor: Colors.border,
  },
  ringInner: {
    position: 'absolute',
    width: SPINNER_SIZE,
    height: SPINNER_SIZE,
    borderRadius: SPINNER_SIZE / 2,
    borderWidth: RING_WIDTH,
    borderColor: 'transparent',
    borderTopColor: Colors.primary,
  },
  message: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
    textAlign: 'center',
    maxWidth: 180,
    lineHeight: 20,
  },
});
