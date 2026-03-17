import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Animated } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import { MainStackParamList } from '@/types';
import { Colors, Typography, Spacing } from '@/constants/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'PaymentSuccess'>;

const PaymentSuccessScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const scaleAnim = new Animated.Value(0);
  const opacityAnim = new Animated.Value(0);

  useEffect(() => {
    // Animate checkmark
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();

    // Animate text
    Animated.timing(opacityAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Navigate after 2 seconds
    const timer = setTimeout(() => {
      navigation.navigate('Credits');
    }, 2000);

    return () => clearTimeout(timer);
  }, [navigation, scaleAnim, opacityAnim]);

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        <Animated.View style={[styles.checkmarkContainer, { transform: [{ scale: scaleAnim }] }]}>
          <Icon name="check-circle" size={80} color={Colors.success} />
        </Animated.View>

        <Animated.View style={[styles.textContainer, { opacity: opacityAnim }]}>
          <Text style={styles.title}>Payment Successful!</Text>
          <Text style={styles.subtitle}>Your minutes are being added to your account.</Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgDark,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
  },
  checkmarkContainer: {
    marginBottom: Spacing.xl,
  },
  textContainer: {
    alignItems: 'center',
  },
  title: {
    fontSize: Typography['2xl'],
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});

export default PaymentSuccessScreen;
