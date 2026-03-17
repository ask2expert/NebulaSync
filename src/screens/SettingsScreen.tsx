import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { MainStackParamList } from '@/types';
import {
  usePreferencesStore,
  AI_VOICE_LABELS,
  COACHING_STYLE_LABELS,
  DIFFICULTY_LABELS,
  SESSION_LENGTH_OPTIONS,
  AIVoice,
  CoachingStyle,
  DefaultDifficulty,
  SessionLength,
} from '@/stores/preferencesStore';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';
import { Haptics } from '@/utils/haptics';
import { APP_NAME } from '@/constants/appInfo';

type Nav = NativeStackNavigationProp<MainStackParamList>;

// ─── Section component ────────────────────────────────────────────────────────
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

// ─── Row types ────────────────────────────────────────────────────────────────
function ToggleRow({
  icon, label, sub, value, onChange,
}: { icon: string; label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Icon name={icon} size={17} color={Colors.textSecondary} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub && <Text style={styles.rowSub}>{sub}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={v => { Haptics.selection(); onChange(v); }}
        trackColor={{ true: Colors.primary, false: Colors.bgSurface }}
        thumbColor={Colors.textPrimary}
        ios_backgroundColor={Colors.bgSurface}
      />
    </View>
  );
}

function SelectRow<T extends string | number>({
  icon, label, sub, options, labels, value, onChange,
}: {
  icon: string; label: string; sub?: string;
  options: T[]; labels: Record<string, string>;
  value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Icon name={icon} size={17} color={Colors.textSecondary} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub && <Text style={styles.rowSub}>{sub}</Text>}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}>
        {options.map(opt => (
          <TouchableOpacity
            key={String(opt)}
            style={[styles.chip, value === opt && styles.chipActive]}
            onPress={() => { Haptics.selection(); onChange(opt); }}
            activeOpacity={0.75}>
            <Text style={[styles.chipText, value === opt && styles.chipTextActive]}>
              {labels[String(opt)]}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function NavRow({
  icon, label, sub, onPress, danger,
}: { icon: string; label: string; sub?: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={styles.row} onPress={() => { Haptics.light(); onPress(); }} activeOpacity={0.75}>
      <View style={styles.rowIcon}>
        <Icon name={icon} size={17} color={danger ? Colors.error : Colors.textSecondary} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, danger && { color: Colors.error }]}>{label}</Text>
        {sub && <Text style={styles.rowSub}>{sub}</Text>}
      </View>
      <Icon name="chevron-right" size={14} color={Colors.textTertiary} />
    </TouchableOpacity>
  );
}

// ─── Slider row ───────────────────────────────────────────────────────────────
function SliderRow({
  icon, label, value, min, max, step, format, onChange,
}: {
  icon: string; label: string; value: number; min: number; max: number;
  step: number; format: (v: number) => string; onChange: (v: number) => void;
}) {
  const steps = Math.round((max - min) / step);
  const currentStep = Math.round((value - min) / step);

  const inc = () => {
    const next = Math.min(value + step, max);
    if (next !== value) { Haptics.selection(); onChange(parseFloat(next.toFixed(2))); }
  };
  const dec = () => {
    const next = Math.max(value - step, min);
    if (next !== value) { Haptics.selection(); onChange(parseFloat(next.toFixed(2))); }
  };

  return (
    <View style={[styles.row, { flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
        <View style={styles.rowIcon}>
          <Icon name={icon} size={17} color={Colors.textSecondary} />
        </View>
        <Text style={[styles.rowLabel, { flex: 1 }]}>{label}</Text>
        <Text style={styles.sliderValue}>{format(value)}</Text>
      </View>
      <View style={styles.sliderTrack}>
        <TouchableOpacity onPress={dec} style={styles.sliderBtn}>
          <Icon name="minus" size={14} color={Colors.textSecondary} />
        </TouchableOpacity>
        <View style={styles.sliderBar}>
          <View style={[styles.sliderFill, { width: `${(currentStep / steps) * 100}%` }]} />
        </View>
        <TouchableOpacity onPress={inc} style={styles.sliderBtn}>
          <Icon name="plus" size={14} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const { prefs, update, reset } = usePreferencesStore();

  const handleReset = () => {
    Alert.alert(
      'Reset All Settings',
      'This will restore all preferences to their defaults.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset', style: 'destructive',
          onPress: () => { Haptics.heavy(); reset(); },
        },
      ],
    );
  };

  return (
    <LinearGradient colors={[Colors.bgDark, Colors.bgCard]} style={styles.container}>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Icon name="arrow-left" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* ── AI Assistant ───────────────────────────────────────────────── */}
          <Section title="AI Assistant">
            {/* Voice picker */}
            <View style={[styles.row, { flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                <View style={styles.rowIcon}>
                  <Icon name="mic" size={17} color={Colors.textSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>AI Voice</Text>
                  <Text style={styles.rowSub}>The voice the AI speaks with</Text>
                </View>
              </View>
              <View style={styles.voiceGrid}>
                {(Object.entries(AI_VOICE_LABELS) as [AIVoice, string][]).map(([key, lbl]) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.voiceChip, prefs.aiVoice === key && styles.voiceChipActive]}
                    onPress={() => { Haptics.selection(); update('aiVoice', key); }}
                    activeOpacity={0.75}>
                    <Text style={[styles.voiceChipText, prefs.aiVoice === key && styles.voiceChipTextActive]}>
                      {lbl.split(' ')[0]}
                    </Text>
                    <Text style={[styles.voiceChipSub, prefs.aiVoice === key && { color: Colors.primary + 'CC' }]}>
                      {lbl.split(' ').slice(1).join(' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.divider} />

            {/* Coaching style */}
            <View style={[styles.row, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                <View style={styles.rowIcon}>
                  <Icon name="heart" size={17} color={Colors.textSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>Coaching Style</Text>
                  <Text style={styles.rowSub}>How the AI delivers feedback</Text>
                </View>
              </View>
              {(Object.entries(COACHING_STYLE_LABELS) as [CoachingStyle, { label: string; description: string }][]).map(([key, info]) => (
                <TouchableOpacity
                  key={key}
                  style={[styles.coachingOption, prefs.coachingStyle === key && styles.coachingOptionActive]}
                  onPress={() => { Haptics.selection(); update('coachingStyle', key); }}
                  activeOpacity={0.78}>
                  <View style={styles.coachingRadio}>
                    {prefs.coachingStyle === key && <View style={styles.coachingRadioFill} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.coachingLabel, prefs.coachingStyle === key && { color: Colors.primary }]}>
                      {info.label}
                    </Text>
                    <Text style={styles.coachingDesc}>{info.description}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.divider} />

            <SliderRow
              icon="zap"
              label="AI Speech Speed"
              value={prefs.aiSpeechSpeed}
              min={0.8}
              max={1.2}
              step={0.1}
              format={v => `${v.toFixed(1)}×`}
              onChange={v => update('aiSpeechSpeed', v)}
            />
          </Section>

          {/* ── Practice Defaults ──────────────────────────────────────────── */}
          <Section title="Practice Defaults">
            <View style={[styles.row, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                <View style={styles.rowIcon}>
                  <Icon name="bar-chart-2" size={17} color={Colors.textSecondary} />
                </View>
                <Text style={[styles.rowLabel, { flex: 1 }]}>Default Difficulty</Text>
              </View>
              <View style={styles.chipRow}>
                {(['beginner', 'intermediate', 'advanced'] as DefaultDifficulty[]).map(d => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.chip, prefs.defaultDifficulty === d && styles.chipActive]}
                    onPress={() => { Haptics.selection(); update('defaultDifficulty', d); }}
                    activeOpacity={0.75}>
                    <Text style={[styles.chipText, prefs.defaultDifficulty === d && styles.chipTextActive]}>
                      {DIFFICULTY_LABELS[d]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={[styles.row, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                <View style={styles.rowIcon}>
                  <Icon name="clock" size={17} color={Colors.textSecondary} />
                </View>
                <Text style={[styles.rowLabel, { flex: 1 }]}>Default Session Length</Text>
              </View>
              <View style={styles.chipRow}>
                {SESSION_LENGTH_OPTIONS.map(len => (
                  <TouchableOpacity
                    key={len}
                    style={[styles.chip, prefs.defaultSessionLength === len && styles.chipActive]}
                    onPress={() => { Haptics.selection(); update('defaultSessionLength', len); }}
                    activeOpacity={0.75}>
                    <Text style={[styles.chipText, prefs.defaultSessionLength === len && styles.chipTextActive]}>
                      {len}m
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.divider} />

            <ToggleRow
              icon="message-square"
              label="Show Transcript During Call"
              sub="See text in real-time as you speak"
              value={prefs.showTranscriptDuringCall}
              onChange={v => update('showTranscriptDuringCall', v)}
            />
          </Section>

          {/* ── Notifications ──────────────────────────────────────────────── */}
          <Section title="Notifications">
            <ToggleRow
              icon="bell"
              label="Practice Reminders"
              sub="Daily nudge to keep your streak"
              value={prefs.practiceRemindersEnabled}
              onChange={v => update('practiceRemindersEnabled', v)}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="alert-triangle"
              label="Low Balance Alerts"
              sub="Warn when minutes are running low"
              value={prefs.lowBalanceAlertEnabled}
              onChange={v => update('lowBalanceAlertEnabled', v)}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="award"
              label="Session Summary Push"
              sub="Get your score notification after each call"
              value={prefs.sessionSummaryPushEnabled}
              onChange={v => update('sessionSummaryPushEnabled', v)}
            />
          </Section>

          {/* ── App Experience ─────────────────────────────────────────────── */}
          <Section title="App Experience">
            <ToggleRow
              icon="smartphone"
              label="Haptic Feedback"
              sub="Vibration on taps and actions"
              value={prefs.hapticFeedbackEnabled}
              onChange={v => update('hapticFeedbackEnabled', v)}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="star"
              label="Show Score After Call"
              sub="Auto-open your result when a call ends"
              value={prefs.showScoreAfterCall}
              onChange={v => update('showScoreAfterCall', v)}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="save"
              label="Auto-Save Transcripts"
              sub="Keep full conversation logs for review"
              value={prefs.autoSaveTranscripts}
              onChange={v => update('autoSaveTranscripts', v)}
            />
          </Section>

          {/* ── About & Legal ──────────────────────────────────────────────── */}
          <Section title="About & Legal">
            <NavRow
              icon="shield"
              label="Privacy Policy"
              onPress={() => navigation.navigate('PrivacyPolicy')}
            />
            <View style={styles.divider} />
            <NavRow
              icon="file-text"
              label="Terms of Service"
              onPress={() => navigation.navigate('Terms')}
            />
            <View style={styles.divider} />
            <NavRow
              icon="help-circle"
              label="Help & Support"
              sub="Get answers and contact us"
              onPress={() => Alert.alert('Support', 'Email support@rolecall.app for help.')}
            />
          </Section>

          {/* ── Danger ─────────────────────────────────────────────────────── */}
          <Section title="Advanced">
            <NavRow
              icon="rotate-ccw"
              label="Reset All Settings"
              sub="Restore defaults without deleting account"
              onPress={handleReset}
              danger
            />
          </Section>

          <Text style={styles.version}>{APP_NAME} v1.0.0</Text>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.lg,
    fontWeight: Typography.semibold,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['3xl'] },

  section: { marginBottom: Spacing.xl },
  sectionTitle: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  sectionCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { color: Colors.textPrimary, fontSize: Typography.base },
  rowSub: { color: Colors.textTertiary, fontSize: Typography.xs },
  divider: { height: 1, backgroundColor: Colors.border, marginHorizontal: Spacing.base },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary + '20',
    borderColor: Colors.primary,
  },
  chipText: { color: Colors.textSecondary, fontSize: Typography.sm },
  chipTextActive: { color: Colors.primary, fontWeight: Typography.semibold },

  voiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.md,
  },
  voiceChip: {
    width: '47%',
    padding: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  voiceChipActive: {
    backgroundColor: Colors.primary + '18',
    borderColor: Colors.primary,
  },
  voiceChipText: {
    color: Colors.textPrimary,
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
  },
  voiceChipTextActive: { color: Colors.primary },
  voiceChipSub: { color: Colors.textTertiary, fontSize: Typography.xs, marginTop: 2 },

  coachingOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
  },
  coachingOptionActive: { backgroundColor: Colors.primary + '08' },
  coachingRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coachingRadioFill: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.primary,
  },
  coachingLabel: { color: Colors.textPrimary, fontSize: Typography.sm, fontWeight: Typography.medium },
  coachingDesc: { color: Colors.textTertiary, fontSize: Typography.xs, marginTop: 2 },

  sliderValue: {
    color: Colors.primary,
    fontSize: Typography.sm,
    fontWeight: Typography.bold,
    minWidth: 36,
    textAlign: 'right',
  },
  sliderTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.md,
  },
  sliderBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.bgSurface,
    overflow: 'hidden',
  },
  sliderFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },

  version: {
    color: Colors.textTertiary,
    fontSize: Typography.xs,
    textAlign: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
});
