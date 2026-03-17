import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  Image,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import { AuthStackParamList } from '@/types';
import { Colors, Typography, Spacing } from '@/constants/theme';
import Button from '@/components/common/Button';

const { width, height } = Dimensions.get('window');

type Nav = NativeStackNavigationProp<AuthStackParamList>;

const slides = [
  {
    id: '1',
    image: require('@/assets/images/onboarding_1.png'),
    title: 'Practice Real Conversations',
    subtitle: 'Choose from scenarios like job interviews, negotiations, dates, and more.',
    gradient: [Colors.bgDark, '#0F0A2E'] as string[],
    accent: Colors.primary,
  },
  {
    id: '2',
    image: require('@/assets/images/onboarding_2.png'),
    title: 'AI That Feels Human',
    subtitle: 'Powered by GPT-4o Realtime — natural voice, zero delay, just like a real call.',
    gradient: [Colors.bgDark, '#1A0A1A'] as string[],
    accent: '#9C27B0',
  },
  {
    id: '3',
    image: require('@/assets/images/onboarding_3.png'),
    title: 'Get Smarter Every Call',
    subtitle: 'Detailed feedback after every session. Track your growth over time.',
    gradient: [Colors.bgDark, '#0A1A0A'] as string[],
    accent: '#4CAF50',
  },
  {
    id: '4',
    image: require('@/assets/images/onboarding_4.png'),
    title: 'Schedule Your Practice',
    subtitle: 'Set reminders and the AI is always ready exactly when you are.',
    gradient: [Colors.bgDark, '#1A1000'] as string[],
    accent: '#FF9800',
  },
];

export default function OnboardingScreen() {
  const navigation  = useNavigation<Nav>();
  const [index, setIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const slideAnim   = useRef(new Animated.Value(1)).current;
  const imgScale    = useRef(new Animated.Value(0.88)).current;
  const imgOpacity  = useRef(new Animated.Value(0)).current;

  // Animate illustration in on first mount
  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(imgScale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
      Animated.timing(imgOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  const animateTransition = (callback: () => void) => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(slideAnim,  { toValue: 0.92, duration: 100, useNativeDriver: true }),
        Animated.timing(imgOpacity, { toValue: 0,    duration: 120, useNativeDriver: true }),
        Animated.timing(imgScale,   { toValue: 0.85, duration: 120, useNativeDriver: true }),
      ]),
    ]).start(() => {
      callback();
      Animated.parallel([
        Animated.spring(slideAnim,  { toValue: 1, tension: 55, friction: 7, useNativeDriver: true }),
        Animated.timing(imgOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.spring(imgScale,   { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
      ]).start();
    });
  };

  const goNext = () => {
    if (index < slides.length - 1) {
      const next = index + 1;
      animateTransition(() => {
        flatListRef.current?.scrollToOffset({ offset: next * width, animated: false });
        setIndex(next);
      });
    } else {
      navigation.replace('Login');
    }
  };

  const isLast = index === slides.length - 1;
  const slide  = slides[index];

  return (
    <LinearGradient colors={slide.gradient} style={styles.container}>
      <SafeAreaView style={styles.safe}>

        {/* Header: logo + skip */}
        <View style={styles.topBar}>
          <Image
            source={require('@/assets/images/logo.png')}
            style={styles.miniLogo}
            resizeMode="contain"
          />
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={() => navigation.replace('Login')}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>

        {/* Illustration */}
        <Animated.View
          style={[
            styles.illustrationWrap,
            {
              borderColor: slide.accent + '40',
              backgroundColor: slide.accent + '0D',
              transform: [{ scale: imgScale }],
              opacity: imgOpacity,
            },
          ]}>
          <Image
            source={slide.image}
            style={styles.illustration}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Slides (hidden carousel for page tracking) */}
        <FlatList
          ref={flatListRef}
          data={slides}
          keyExtractor={s => s.id}
          horizontal
          pagingEnabled
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          style={styles.flatList}
          renderItem={({ item }) => (
            <View style={styles.slide}>
              <Animated.View style={{ transform: [{ scale: slideAnim }] }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.subtitle}>{item.subtitle}</Text>
              </Animated.View>
            </View>
          )}
        />

        {/* Dots */}
        <View style={styles.dots}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === index
                  ? [styles.dotActive, { backgroundColor: slide.accent }]
                  : styles.dotInactive,
              ]}
            />
          ))}
        </View>

        {/* CTA */}
        <View style={styles.btnArea}>
          <Button
            label={isLast ? '🚀  Get Started' : 'Next  →'}
            onPress={goNext}
            size="lg"
            fullWidth
          />
          {isLast && (
            <TouchableOpacity
              style={styles.loginLink}
              onPress={() => navigation.replace('Login')}>
              <Text style={styles.loginLinkText}>
                Already have an account?{' '}
                <Text style={{ color: Colors.primary }}>Log in</Text>
              </Text>
            </TouchableOpacity>
          )}
        </View>

      </SafeAreaView>
    </LinearGradient>
  );
}

const ILLUS_SIZE = Math.min(width * 0.62, 260);

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1, alignItems: 'center' },

  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  miniLogo: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  skipBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  skipText: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
  },

  illustrationWrap: {
    width: ILLUS_SIZE + 24,
    height: ILLUS_SIZE + 24,
    borderRadius: (ILLUS_SIZE + 24) / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  illustration: {
    width: ILLUS_SIZE,
    height: ILLUS_SIZE,
  },

  flatList: {
    flexGrow: 0,
    width,
  },
  slide: {
    width,
    alignItems: 'center',
    paddingHorizontal: Spacing['3xl'],
    gap: Spacing.md,
  },
  title: {
    fontSize: Typography['2xl'],
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },

  dots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  dot: { height: 8, borderRadius: 4 },
  dotActive:   { width: 24 },
  dotInactive: { width: 8, backgroundColor: Colors.textTertiary },

  btnArea: {
    width: '100%',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.md,
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  loginLinkText: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
  },
});
