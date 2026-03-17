import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';

const LAST_UPDATED = 'March 2025';
const CONTACT_EMAIL = 'privacy@rolecall.app';   // ← replace with your real email

const sections = [
  {
    heading: '1. Who We Are',
    body: 'RoleCall ("we", "our", "us") is the developer of the RoleCall mobile application. We are the data controller for personal data collected through this app. For privacy-related questions, contact us at ' + CONTACT_EMAIL + '.',
  },
  {
    heading: '2. Age Requirement',
    body: 'This app is intended for users 13 years of age or older. Users between 13 and 18 must have parental or guardian consent where required by local law. We do not knowingly collect personal data from children under 13. If we learn we have done so, we will promptly delete it.',
  },
  {
    heading: '3. Data We Collect',
    body: 'We collect:\n\n• Account data: email address and display name when you create an account.\n\n• Voice audio: your voice is recorded during AI practice calls and streamed in real time to OpenAI for AI response generation. Audio chunks are not stored on our servers; they are processed transiently by OpenAI.\n\n• Call transcripts: text transcripts of your practice conversations are stored in your account to enable the AI to remember context across sessions.\n\n• Call metadata: scenario type, difficulty, duration, scores, and feedback.\n\n• Device identifiers: an FCM push notification token if you enable scheduled call reminders.\n\n• Usage data: call counts and session statistics to display your progress.',
  },
  {
    heading: '4. How We Use Your Data',
    body: 'We use your data to:\n\n• Provide and personalise the AI practice call service.\n• Generate AI feedback on your communication performance.\n• Maintain conversational context across sessions (AI memory).\n• Send push notifications for scheduled calls (if enabled).\n• Track your improvement over time.\n• Maintain the security and integrity of our service.',
  },
  {
    heading: '5. Third-Party Services',
    body: 'We share data with the following third parties to operate the service:\n\n• OpenAI (openai.com): Voice audio and text are processed by OpenAI\'s Realtime API and GPT-4o for AI responses and feedback. OpenAI processes this data under its own Privacy Policy (openai.com/privacy).\n\n• Google Firebase: We use Firebase Authentication (account management), Firestore (transcript and session storage), Firebase Storage (audio files), and Firebase Cloud Messaging (push notifications). Your data is stored in Google\'s cloud infrastructure under Google\'s Privacy Policy.\n\n• Google Cloud Tasks: Used to schedule call notification delivery.\n\nWe do not sell your data to any third party. We do not use your data for advertising.',
  },
  {
    heading: '6. Data Retention',
    body: 'We retain your data as follows:\n\n• Account data: retained until you delete your account.\n• Call transcripts and session data: retained for 90 days, then automatically deleted.\n• Audio recordings (if stored): retained for 30 days, then deleted.\n• FCM tokens: updated with each app session, deleted when you delete your account.\n\nYou can delete your account and all associated data at any time from Settings → Delete Account.',
  },
  {
    heading: '7. Data Security',
    body: 'All data is transmitted over encrypted connections (TLS/HTTPS and WSS). Data stored in Firebase is protected by Firebase security rules that restrict access to the authenticated account owner. We use industry-standard security practices, but no method of transmission over the internet is 100% secure.',
  },
  {
    heading: '8. Your Rights',
    body: 'Depending on your jurisdiction you may have the right to:\n\n• Access the personal data we hold about you.\n• Correct inaccurate data.\n• Delete your data (right to erasure).\n• Receive a copy of your data (data portability).\n• Withdraw consent at any time.\n\nTo exercise these rights, use the "Delete Account" option in the app, or contact us at ' + CONTACT_EMAIL + '. We will respond within 30 days.',
  },
  {
    heading: '9. GDPR (EEA Residents)',
    body: 'If you are in the European Economic Area, our lawful basis for processing your data is your explicit consent (Article 6(1)(a) GDPR), which you provided on the consent screen. You may withdraw consent at any time by deleting your account. For data protection concerns, you may also lodge a complaint with your local supervisory authority.',
  },
  {
    heading: '10. CCPA (California Residents)',
    body: 'If you are a California resident, you have the right to know what personal data we collect, request deletion of your data, and opt out of the "sale" of personal data. We do not sell personal data. To exercise your rights, contact ' + CONTACT_EMAIL + '.',
  },
  {
    heading: '11. Push Notifications',
    body: 'If you grant notification permission, we use your FCM device token solely to send you reminders for calls you have scheduled within the app. You can revoke notification permission at any time in your device Settings.',
  },
  {
    heading: '12. Changes to This Policy',
    body: 'We may update this Privacy Policy. When we do, we will update the "Last updated" date and, for material changes, prompt you to review and re-accept the updated policy before continuing to use the app.',
  },
  {
    heading: '13. Contact',
    body: 'For any privacy questions or data requests, email us at ' + CONTACT_EMAIL + '.',
  },
];

export default function PrivacyPolicyScreen() {
  const navigation = useNavigation();

  return (
    <LinearGradient colors={[Colors.bgDark, Colors.bgCard]} style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Icon name="arrow-left" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Privacy Policy</Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>

          <Text style={styles.updated}>Last updated: {LAST_UPDATED}</Text>
          <Text style={styles.intro}>
            This Privacy Policy describes how RoleCall collects, uses, and protects
            your personal information when you use our mobile application.
          </Text>

          {sections.map((s, i) => (
            <View key={i} style={styles.section}>
              <Text style={styles.heading}>{s.heading}</Text>
              <Text style={styles.body}>{s.body}</Text>
            </View>
          ))}

          <View style={styles.contactCard}>
            <Icon name="mail" size={16} color={Colors.primary} />
            <Text style={styles.contactText}>{CONTACT_EMAIL}</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: 40, alignItems: 'flex-start' },
  topTitle: {
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['3xl'],
    gap: Spacing.xl,
  },
  updated: {
    fontSize: Typography.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  intro: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  section: { gap: Spacing.xs },
  heading: {
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
  },
  body: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.base,
    marginTop: Spacing.sm,
  },
  contactText: { color: Colors.primary, fontSize: Typography.sm },
});
