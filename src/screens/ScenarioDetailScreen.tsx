import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { MainStackParamList, CallSettings } from '@/types';
import { Colors, Typography, Spacing, Radii, Shadows } from '@/constants/theme';
import { CALL_GOAL_LABELS } from '@/constants/scenarios';
import Button from '@/components/common/Button';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { useAuth } from '@/hooks/useAuth';
import { generateId } from '@/utils/generateId';
import { Haptics } from '@/utils/haptics';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type RouteType = RouteProp<MainStackParamList, 'ScenarioDetail'>;

export default function ScenarioDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<RouteType>();
  const { scenario } = params;
  const { displayName } = useAuth();
  const { prefs } = usePreferencesStore();

  const colorAlpha = scenario.color + '22';
  const colorMed = scenario.color + '55';

  // Quick Start: uses saved preferences, bypasses CallSetup screen entirely
  const handleQuickStart = () => {
    Haptics.medium();
    const settings: CallSettings = {
      scenario,
      goals: scenario.suggestedGoals.length > 0
        ? scenario.suggestedGoals.slice(0, 2)
        : ['free_flow'],
      difficulty: prefs.defaultDifficulty,
      freeFlow: false,
      maxDurationMinutes: prefs.defaultSessionLength,
      voiceId: prefs.aiVoice,
      userDisplayName: displayName,
      language: 'en',
    };
    const sessionId = generateId('session');
    navigation.navigate('Call', { sessionId, settings });
  };

  const handleConfigure = () => {
    Haptics.light();
    navigation.navigate('CallSetup', { scenario });
  };

  return (
    <LinearGradient colors={[Colors.bgDark, Colors.bgCard]} style={styles.container}>
      <SafeAreaView style={styles.safe}>
        {/* Nav bar */}
        <View style={styles.navbar}>
          <TouchableOpacity
            onPress={() => { Haptics.light(); navigation.goBack(); }}
            style={styles.backBtn}>
            <Icon name="arrow-left" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.navTitle}>Scenario</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Hero */}
          <View style={[styles.hero, { backgroundColor: colorAlpha, borderColor: colorMed }]}>
            <View style={[styles.heroIcon, { backgroundColor: scenario.color + '33' }]}>
              <Icon name={scenario.icon} size={36} color={scenario.color} />
            </View>
            <Text style={styles.heroTitle}>{scenario.title}</Text>
            <Text style={styles.heroDesc}>{scenario.description}</Text>
          </View>

          {/* What to expect */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>What to Expect</Text>
            <Text style={styles.cardBody}>
              The AI will play its assigned role realistically. It will adapt to your responses, ask follow-up questions, and react naturally. You can practice at your own pace.
            </Text>
          </View>

          {/* Goals */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Suggested Goals</Text>
            <View style={styles.goalWrap}>
              {scenario.suggestedGoals.map(goal => (
                <View key={goal} style={[styles.goalChip, { borderColor: scenario.color + '50' }]}>
                  <Text style={[styles.goalText, { color: scenario.color }]}>
                    {CALL_GOAL_LABELS[goal] ?? goal}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Quick Start defaults preview */}
          <View style={[styles.card, { borderColor: Colors.primary + '40' }]}>
            <View style={styles.quickStartHeaderRow}>
              <Icon name="zap" size={15} color={Colors.primary} />
              <Text style={styles.cardTitle}>Quick Start Settings</Text>
            </View>
            {[
              { icon: 'layers',  label: 'Difficulty', value: prefs.defaultDifficulty.charAt(0).toUpperCase() + prefs.defaultDifficulty.slice(1) },
              { icon: 'clock',   label: 'Duration',   value: `${prefs.defaultSessionLength} minutes` },
              { icon: 'mic',     label: 'AI Voice',   value: prefs.aiVoice.charAt(0).toUpperCase() + prefs.aiVoice.slice(1) },
            ].map((row, i) => (
              <View key={i} style={styles.previewRow}>
                <Icon name={row.icon} size={13} color={Colors.textTertiary} />
                <Text style={styles.previewLabel}>{row.label}</Text>
                <Text style={styles.previewValue}>{row.value}</Text>
              </View>
            ))}
            <Text style={styles.previewHint}>Change defaults in Profile → App Settings</Text>
          </View>

          {/* Tips */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💡 Tips</Text>
            {[
              'Speak clearly and at a natural pace',
              'Listen carefully to what the AI says',
              "Don't be afraid to pause and think",
              'Stay in character throughout',
            ].map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <View style={[styles.tipDot, { backgroundColor: scenario.color }]} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* CTA */}
        <View style={styles.footer}>
          <Button
            label="⚡  Quick Start"
            onPress={handleQuickStart}
            size="lg"
            fullWidth
          />
          <Button
            label="Configure & Start"
            onPress={handleConfigure}
            variant="ghost"
            size="md"
            fullWidth
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  navTitle: { color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: Typography.medium },
  scroll: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['2xl'], gap: Spacing.md },
  hero: {
    alignItems: 'center',
    borderRadius: Radii['2xl'],
    padding: Spacing['2xl'],
    borderWidth: 1,
    gap: Spacing.md,
    ...Shadows.md,
  },
  heroIcon: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: 'center', justifyContent: 'center',
  },
  heroTitle: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  heroDesc: { fontSize: Typography.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  cardTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  cardBody: { fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 20 },
  goalWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  goalChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  goalText: { fontSize: Typography.sm, fontWeight: Typography.medium },
  quickStartHeaderRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
  },
  previewRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 3,
  },
  previewLabel: { flex: 1, color: Colors.textSecondary, fontSize: Typography.sm },
  previewValue: { color: Colors.primary, fontSize: Typography.sm, fontWeight: Typography.medium },
  previewHint: { color: Colors.textTertiary, fontSize: Typography.xs, marginTop: Spacing.xs },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  tipDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  tipText: { flex: 1, color: Colors.textSecondary, fontSize: Typography.sm, lineHeight: 20 },
  footer: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
    paddingTop: Spacing.md,
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
});
