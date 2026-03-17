/**
 * ConsentScreen
 *
 * Shown once on first launch (and after policy updates) BEFORE the user creates
 * an account. Required by:
 *  - Apple App Store Review Guidelines §5.1.1 (Data Collection and Storage)
 *  - Google Play Data Safety requirements
 *  - COPPA (confirms user is 13+)
 *
 * The user must:
 *  1. Confirm they are 13 or older
 *  2. Accept the Privacy Policy and Terms of Service
 * before they can proceed.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { AuthStackParamList } from '@/types';
import { saveConsent } from '@/utils/consent';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';

type Nav = NativeStackNavigationProp<AuthStackParamList>;

interface DataPoint {
  icon: string;
  title: string;
  detail: string;
  color: string;
}

const DATA_POINTS: DataPoint[] = [
  {
    icon: 'mic',
    title: 'Voice Recording',
    detail: 'Your voice is recorded during calls and sent to OpenAI for real-time AI responses. Audio is processed immediately and not stored permanently.',
    color: '#6C63FF',
  },
  {
    icon: 'file-text',
    title: 'Conversation Transcripts',
    detail: 'Text transcripts of your practice calls are saved in your account so the AI can remember context across sessions. Kept for 90 days.',
    color: '#4CAF50',
  },
  {
    icon: 'user',
    title: 'Account Information',
    detail: 'Your name and email address are stored securely in Firebase to authenticate you and personalise your experience.',
    color: '#FF9800',
  },
  {
    icon: 'bell',
    title: 'Push Notifications',
    detail: 'If you schedule calls, we store your FCM token to send you a notification at the right time. You can revoke this at any time.',
    color: '#F44336',
  },
  {
    icon: 'trending-up',
    title: 'Usage Analytics',
    detail: 'Call counts, scores, and session durations are stored to show your progress. This data is never sold or shared with advertisers.',
    color: '#2196F3',
  },
];

export default function ConsentScreen() {
  const navigation = useNavigation<Nav>();
  const [ageConfirmed, setAgeConfirmed]     = useState(false);
  const [termsAccepted, setTermsAccepted]   = useState(false);
  const [isSubmitting, setIsSubmitting]     = useState(false);

  const canProceed = ageConfirmed && termsAccepted;

  const handleAccept = async () => {
    if (!canProceed) {
      Alert.alert(
        'Please confirm',
        'You need to confirm your age and accept the Terms before continuing.',
      );
      return;
    }
    setIsSubmitting(true);
    try {
      await saveConsent(true);
      navigation.replace('Onboarding');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDecline = () => {
    Alert.alert(
      'Unable to continue',
      'RoleCall requires your consent to record your voice during practice calls. Without this we cannot provide the service. You can delete the app or try again later.',
      [{ text: 'OK' }],
    );
  };

  return (
    <LinearGradient colors={[Colors.bgDark, '#0B0B1E']} style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.emoji}>🔐</Text>
            <Text style={styles.title}>Before You Begin</Text>
            <Text style={styles.subtitle}>
              RoleCall collects some personal data to deliver its service.
              Please review what we collect and why.
            </Text>
          </View>

          {/* Data cards */}
          <View style={styles.cardList}>
            {DATA_POINTS.map((dp, i) => (
              <View key={i} style={styles.card}>
                <View style={[styles.iconWrap, { backgroundColor: dp.color + '22' }]}>
                  <Icon name={dp.icon} size={18} color={dp.color} />
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{dp.title}</Text>
                  <Text style={styles.cardDetail}>{dp.detail}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Third-party notice */}
          <View style={styles.notice}>
            <Icon name="info" size={14} color={Colors.textTertiary} />
            <Text style={styles.noticeText}>
              Voice data is processed by OpenAI under their{' '}
              <Text style={styles.noticeLink}>Privacy Policy</Text>.{' '}
              Account data is stored by Firebase (Google).
              We do not sell your data to advertisers.
            </Text>
          </View>

          {/* Age gate */}
          <TouchableOpacity
            style={styles.checkRow}
            onPress={() => setAgeConfirmed(v => !v)}
            activeOpacity={0.8}>
            <View style={[styles.checkbox, ageConfirmed && styles.checkboxOn]}>
              {ageConfirmed && <Icon name="check" size={12} color="#fff" />}
            </View>
            <Text style={styles.checkLabel}>
              I confirm I am <Text style={styles.bold}>13 years of age or older</Text>
            </Text>
          </TouchableOpacity>

          {/* ToS + Privacy Policy acceptance */}
          <TouchableOpacity
            style={styles.checkRow}
            onPress={() => setTermsAccepted(v => !v)}
            activeOpacity={0.8}>
            <View style={[styles.checkbox, termsAccepted && styles.checkboxOn]}>
              {termsAccepted && <Icon name="check" size={12} color="#fff" />}
            </View>
            <Text style={styles.checkLabel}>
              I have read and agree to the{' '}
              <Text
                style={styles.link}
                onPress={() => navigation.navigate('Terms')}>
                Terms of Service
              </Text>
              {' '}and{' '}
              <Text
                style={styles.link}
                onPress={() => navigation.navigate('PrivacyPolicy')}>
                Privacy Policy
              </Text>
            </Text>
          </TouchableOpacity>

          {/* Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.acceptBtn, !canProceed && styles.acceptBtnDisabled]}
              onPress={handleAccept}
              activeOpacity={0.85}
              disabled={isSubmitting}>
              <Text style={styles.acceptBtnText}>
                {isSubmitting ? 'Please wait…' : 'Accept & Continue'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.declineBtn}
              onPress={handleDecline}
              activeOpacity={0.75}>
              <Text style={styles.declineBtnText}>Decline</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>
            You can request deletion of your data at any time from Settings → Delete Account.
          </Text>

        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['3xl'],
    gap: Spacing.base,
  },
  header: { alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  emoji: { fontSize: 48, marginBottom: Spacing.xs },
  title: {
    fontSize: Typography['2xl'],
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  cardList: { gap: Spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardText: { flex: 1, gap: 2 },
  cardTitle: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
  },
  cardDetail: {
    fontSize: Typography.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  notice: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.bgSurface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    alignItems: 'flex-start',
  },
  noticeText: {
    flex: 1,
    fontSize: Typography.xs,
    color: Colors.textTertiary,
    lineHeight: 18,
  },
  noticeLink: { color: Colors.primary },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkLabel: {
    flex: 1,
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  bold: { color: Colors.textPrimary, fontWeight: Typography.semibold },
  link: { color: Colors.primary, fontWeight: Typography.semibold },
  actions: { gap: Spacing.sm, marginTop: Spacing.sm },
  acceptBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.lg,
    paddingVertical: Spacing.base,
    alignItems: 'center',
  },
  acceptBtnDisabled: { opacity: 0.45 },
  acceptBtnText: {
    color: '#fff',
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
  },
  declineBtn: { alignItems: 'center', paddingVertical: Spacing.sm },
  declineBtnText: { color: Colors.textTertiary, fontSize: Typography.sm },
  footer: {
    color: Colors.textTertiary,
    fontSize: Typography.xs,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: Spacing.sm,
  },
});
