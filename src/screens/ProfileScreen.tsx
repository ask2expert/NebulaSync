import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList, CallSession } from '@/types';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import storage from '@react-native-firebase/storage';
import { clearConsent } from '@/utils/consent';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { useAuth } from '@/hooks/useAuth';
import { useSessionStore } from '@/stores/sessionStore';
import { useCreditsStore } from '@/stores/creditsStore';
import Avatar from '@/components/common/Avatar';
import ScoreRing from '@/components/common/ScoreRing';
import { Colors, Typography, Spacing, Radii, Shadows } from '@/constants/theme';
import { Haptics } from '@/utils/haptics';

type Nav = NativeStackNavigationProp<MainStackParamList>;

// Compute current daily practice streak
function computeStreak(history: CallSession[]): number {
  const dayStrings = new Set(
    history
      .filter((s: CallSession) => s.status === 'ended' && s.startedAt)
      .map((s: CallSession) => new Date(s.startedAt!).toDateString()),
  );
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if (dayStrings.has(d.toDateString())) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

export default function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const { profile, displayName, email, signOut } = useAuth();
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const { history } = useSessionStore();
  const { credits } = useCreditsStore();

  const completedCalls = history.filter(s => s.status === 'ended');
  const scoredCalls = completedCalls.filter(s => s.feedback);
  const avgScore = scoredCalls.length > 0
    ? Math.round(scoredCalls.reduce((sum, s) => sum + (s.feedback?.overallScore ?? 0), 0) / scoredCalls.length)
    : 0;
  const totalMinutes = Math.round(
    completedCalls.reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0) / 60,
  );
  const streak = computeStreak(history);
  const balanceMinutes = Math.floor(credits.balanceSeconds / 60);
  const isLowBalance = credits.balanceSeconds < 300; // < 5 min

  const handleDeleteAccount = () => {
    Haptics.heavy();
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account, all call transcripts, feedback, and history. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete My Account', style: 'destructive', onPress: confirmDeleteAccount },
      ],
    );
  };

  const confirmDeleteAccount = async () => {
    const currentUser = auth().currentUser;
    if (!currentUser) return;

    Alert.prompt(
      'Confirm Password',
      'Enter your password to confirm account deletion.',
      async (password: string) => {
        if (!password) return;
        setIsDeletingAccount(true);
        try {
          const credential = auth.EmailAuthProvider.credential(
            currentUser.email ?? '',
            password,
          );
          await currentUser.reauthenticateWithCredential(credential);

          const uid = currentUser.uid;

          const batch = firestore().batch();
          const sessions = await firestore()
            .collection('users').doc(uid).collection('sessions').get();
          sessions.docs.forEach(d => batch.delete(d.ref));
          batch.delete(firestore().collection('users').doc(uid));
          await batch.commit();

          try {
            const bucket = storage();
            const audioRef = bucket.ref(`audio/${uid}`);
            const list = await audioRef.list();
            await Promise.all(list.items.map(item => item.delete()));
          } catch {}

          await currentUser.delete();
          await clearConsent();
        } catch (err: any) {
          setIsDeletingAccount(false);
          const msg = err?.code === 'auth/wrong-password'
            ? 'Incorrect password. Please try again.'
            : 'Failed to delete account. Please try again or contact support.';
          Alert.alert('Error', msg);
        }
      },
      'secure-text',
    );
  };

  const handleSignOut = () => {
    Haptics.light();
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <LinearGradient colors={[Colors.bgDark, Colors.bgCard]} style={styles.container}>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.topBar}>
          <Text style={styles.topTitle}>Profile</Text>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => { Haptics.light(); navigation.navigate('Settings'); }}
            activeOpacity={0.75}>
            <Icon name="settings" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Profile hero */}
          <View style={styles.profileHero}>
            <Avatar name={displayName} size={80} />
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.email}>{email}</Text>
            {streak > 1 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakFire}>🔥</Text>
                <Text style={styles.streakText}>{streak}-day streak</Text>
              </View>
            )}
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{completedCalls.length}</Text>
              <Text style={styles.statLabel}>Calls</Text>
            </View>
            <View style={[styles.statCard, styles.statCardCenter]}>
              <ScoreRing score={avgScore} size={60} strokeWidth={5} />
              <Text style={styles.statLabel}>Avg Score</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{totalMinutes}</Text>
              <Text style={styles.statLabel}>Minutes</Text>
            </View>
          </View>

          {/* Credits balance card */}
          <TouchableOpacity
            style={[styles.creditsCard, isLowBalance && styles.creditsCardLow]}
            onPress={() => { Haptics.light(); navigation.navigate('Credits'); }}
            activeOpacity={0.8}>
            <View style={styles.creditsLeft}>
              <View style={[styles.creditsIcon, { backgroundColor: isLowBalance ? Colors.error + '22' : Colors.primary + '22' }]}>
                <Icon name="clock" size={18} color={isLowBalance ? Colors.error : Colors.primary} />
              </View>
              <View>
                <Text style={styles.creditsLabel}>Practice Minutes</Text>
                <Text style={[styles.creditsValue, isLowBalance && { color: Colors.error }]}>
                  {balanceMinutes} min remaining
                </Text>
              </View>
            </View>
            <View style={styles.creditsRight}>
              {isLowBalance && (
                <View style={styles.lowBadge}>
                  <Text style={styles.lowBadgeText}>Low</Text>
                </View>
              )}
              <View style={styles.topUpBtn}>
                <Text style={styles.topUpText}>Top Up</Text>
                <Icon name="plus" size={12} color={Colors.primary} />
              </View>
            </View>
          </TouchableOpacity>

          {/* Quick access */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Access</Text>
            {[
              {
                icon: 'settings',
                label: 'App Settings',
                subtitle: 'Voice, coaching style & more',
                color: Colors.primary,
                onPress: () => { Haptics.selection(); navigation.navigate('Settings'); },
              },
              {
                icon: 'credit-card',
                label: 'Credits & Billing',
                subtitle: `${balanceMinutes} minutes available`,
                color: '#4CAF50',
                onPress: () => { Haptics.selection(); navigation.navigate('Credits'); },
              },
            ].map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.menuRow, i === 0 && styles.menuRowFirst]}
                onPress={item.onPress}
                activeOpacity={0.75}>
                <View style={[styles.menuIconWrap, { backgroundColor: item.color + '20' }]}>
                  <Icon name={item.icon} size={16} color={item.color} />
                </View>
                <View style={styles.menuTextWrap}>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  <Text style={styles.menuSub}>{item.subtitle}</Text>
                </View>
                <Icon name="chevron-right" size={14} color={Colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Legal */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Account</Text>
            {[
              { icon: 'help-circle', label: 'Help & FAQ', onPress: () => {} },
              { icon: 'shield', label: 'Privacy Policy', onPress: () => { Haptics.selection(); navigation.navigate('PrivacyPolicy'); } },
              { icon: 'file-text', label: 'Terms of Service', onPress: () => { Haptics.selection(); navigation.navigate('Terms'); } },
            ].map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.menuRow, i === 0 && styles.menuRowFirst]}
                onPress={item.onPress}
                activeOpacity={0.75}>
                <View style={[styles.menuIconWrap, { backgroundColor: Colors.textTertiary + '20' }]}>
                  <Icon name={item.icon} size={16} color={Colors.textSecondary} />
                </View>
                <Text style={[styles.menuLabel, { flex: 1 }]}>{item.label}</Text>
                <Icon name="chevron-right" size={14} color={Colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Danger zone */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Danger Zone</Text>
            <TouchableOpacity
              style={[styles.menuRow, styles.menuRowFirst]}
              onPress={handleDeleteAccount}
              disabled={isDeletingAccount}
              activeOpacity={0.75}>
              <View style={[styles.menuIconWrap, { backgroundColor: Colors.error + '20' }]}>
                <Icon name="trash-2" size={16} color={Colors.error} />
              </View>
              <Text style={[styles.menuLabel, { flex: 1, color: Colors.error }]}>
                {isDeletingAccount ? 'Deleting…' : 'Delete Account'}
              </Text>
              <Icon name="chevron-right" size={14} color={Colors.error + '80'} />
            </TouchableOpacity>
          </View>

          {/* Sign out */}
          <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.78}>
            <Icon name="log-out" size={18} color={Colors.error} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>

          <Text style={styles.version}>RoleCall v1.0.0</Text>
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  topTitle: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  settingsBtn: {
    width: 38, height: 38,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.full,
    borderWidth: 1, borderColor: Colors.border,
  },
  scroll: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['3xl'], gap: Spacing.base },
  profileHero: {
    alignItems: 'center',
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  name: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary },
  email: { fontSize: Typography.sm, color: Colors.textSecondary },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.callYellow + '22',
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.callYellow + '44',
  },
  streakFire: { fontSize: 14 },
  streakText: { color: Colors.callYellow, fontSize: Typography.xs, fontWeight: Typography.semibold },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.base,
    gap: Spacing.xs,
  },
  statCardCenter: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.border,
  },
  statNum: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  statLabel: { fontSize: Typography.xs, color: Colors.textSecondary },

  creditsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.primary + '33',
    ...Shadows.sm,
  },
  creditsCardLow: { borderColor: Colors.error + '55' },
  creditsLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  creditsIcon: { width: 40, height: 40, borderRadius: Radii.lg, alignItems: 'center', justifyContent: 'center' },
  creditsLabel: { color: Colors.textSecondary, fontSize: Typography.xs, marginBottom: 2 },
  creditsValue: { color: Colors.textPrimary, fontSize: Typography.base, fontWeight: Typography.semibold },
  creditsRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  lowBadge: {
    backgroundColor: Colors.error + '22',
    borderRadius: Radii.sm,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  lowBadgeText: { color: Colors.error, fontSize: Typography.xs, fontWeight: Typography.bold },
  topUpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryGhost,
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.primary + '44',
  },
  topUpText: { color: Colors.primary, fontSize: Typography.xs, fontWeight: Typography.semibold },

  section: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  menuRowFirst: { borderTopWidth: 0 },
  menuIconWrap: {
    width: 32, height: 32,
    borderRadius: Radii.md,
    alignItems: 'center', justifyContent: 'center',
  },
  menuTextWrap: { flex: 1 },
  menuLabel: { color: Colors.textPrimary, fontSize: Typography.base },
  menuSub: { color: Colors.textTertiary, fontSize: Typography.xs, marginTop: 1 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.error + '14',
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.error + '33',
  },
  signOutText: { color: Colors.error, fontSize: Typography.base, fontWeight: Typography.semibold },
  version: { color: Colors.textTertiary, fontSize: Typography.xs, textAlign: 'center' },
});
