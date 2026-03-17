import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Switch, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Feather';
import {
  MainStackParamList, CallSettings, DifficultyLevel, CallGoal,
} from '@/types';
import {
  CALL_GOAL_LABELS, DIFFICULTY_LABELS, AI_VOICES,
} from '@/constants/scenarios';
import { useAuth } from '@/hooks/useAuth';
import { useSchedule } from '@/hooks/useSchedule';
import { usePreferencesStore } from '@/stores/preferencesStore';
import GradientBackground from '@/components/common/GradientBackground';
import Button from '@/components/common/Button';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';
import { formatScheduledTime } from '@/utils/formatters';
import { generateId } from '@/utils/generateId';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type RouteType = RouteProp<MainStackParamList, 'CallSetup'>;

const DIFFICULTIES: DifficultyLevel[] = ['beginner', 'intermediate', 'advanced'];

export default function CallSetupScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<RouteType>();
  const { scenario } = params;
  const { displayName } = useAuth();
  const { schedule } = useSchedule();
  const { prefs } = usePreferencesStore();

  const [selectedGoals, setSelectedGoals] = useState<CallGoal[]>(
    scenario.suggestedGoals.slice(0, 2),
  );
  // Initialise from saved preferences so settings feel personal from the start
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(prefs.defaultDifficulty);
  const [freeFlow, setFreeFlow] = useState(false);
  const [aiName, setAiName] = useState('');
  const [userDisplayName, setUserDisplayName] = useState(displayName);
  const [customPrompt, setCustomPrompt] = useState('');
  const [selectedVoice, setSelectedVoice] = useState(
    AI_VOICES.some(v => v.id === prefs.aiVoice) ? prefs.aiVoice : AI_VOICES[0].id,
  );
  const [maxMinutes, setMaxMinutes] = useState<number>(prefs.defaultSessionLength);

  // Scheduling
  const [isScheduling, setIsScheduling] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(new Date(Date.now() + 60 * 60 * 1000));
  const [showDatePicker, setShowDatePicker] = useState(false);

  const toggleGoal = (goal: CallGoal) => {
    setSelectedGoals(prev =>
      prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal],
    );
  };

  const buildSettings = (): CallSettings => ({
    scenario,
    customPrompt: customPrompt || undefined,
    goals: freeFlow ? ['free_flow'] : selectedGoals.length > 0 ? selectedGoals : ['free_flow'],
    difficulty,
    aiPersonaName: aiName || undefined,
    userDisplayName: userDisplayName || displayName,
    freeFlow,
    maxDurationMinutes: maxMinutes,
    voiceId: selectedVoice,
    language: 'en',
  });

  const handleStartNow = () => {
    const settings = buildSettings();
    const sessionId = generateId('session');
    navigation.navigate('Call', { sessionId, settings });
  };

  const handleSchedule = async () => {
    const settings = buildSettings();
    const call = await schedule(settings, scheduledDate);
    if (call) {
      navigation.goBack();
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        {/* Nav */}
        <View style={styles.navbar}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.navTitle}>{scenario.title}</Text>
          <View style={{ width: 30 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Custom prompt (for custom category) */}
          {scenario.category === 'custom' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Scenario Prompt</Text>
              <TextInput
                style={styles.textArea}
                placeholder="Describe who the AI should play and the situation…"
                placeholderTextColor={Colors.textTertiary}
                value={customPrompt}
                onChangeText={setCustomPrompt}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
            </View>
          )}

          {/* AI Persona Name */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AI Name</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Random realistic name"
              placeholderTextColor={Colors.textTertiary}
              value={aiName}
              onChangeText={setAiName}
            />
            <Text style={styles.hint}>Leave empty for a randomly assigned name</Text>
          </View>

          {/* Your display name */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Name in Call</Text>
            <TextInput
              style={styles.textInput}
              placeholder={displayName}
              placeholderTextColor={Colors.textTertiary}
              value={userDisplayName}
              onChangeText={setUserDisplayName}
            />
          </View>

          {/* Difficulty */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Difficulty</Text>
            {DIFFICULTIES.map(d => (
              <TouchableOpacity
                key={d}
                style={[styles.radioRow, difficulty === d && styles.radioActive]}
                onPress={() => setDifficulty(d)}
                activeOpacity={0.75}>
                <View style={[styles.radioCircle, difficulty === d && styles.radioCircleFilled]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.radioLabel}>{DIFFICULTY_LABELS[d].split(' — ')[0]}</Text>
                  <Text style={styles.radioSub}>{DIFFICULTY_LABELS[d].split(' — ')[1]}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Goals */}
          <View style={styles.section}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Goals</Text>
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Free Flow</Text>
                <Switch
                  value={freeFlow}
                  onValueChange={setFreeFlow}
                  trackColor={{ true: Colors.primary, false: Colors.bgSurface }}
                  thumbColor={Colors.textPrimary}
                />
              </View>
            </View>
            {!freeFlow && (
              <View style={styles.goalGrid}>
                {(Object.entries(CALL_GOAL_LABELS) as [CallGoal, string][])
                  .filter(([g]) => g !== 'free_flow')
                  .map(([goal, label]) => (
                    <TouchableOpacity
                      key={goal}
                      style={[
                        styles.goalChip,
                        selectedGoals.includes(goal) && styles.goalChipActive,
                      ]}
                      onPress={() => toggleGoal(goal)}
                      activeOpacity={0.75}>
                      <Text
                        style={[
                          styles.goalChipText,
                          selectedGoals.includes(goal) && styles.goalChipTextActive,
                        ]}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </View>
            )}
          </View>

          {/* AI Voice */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AI Voice</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -Spacing.base }}>
              <View style={styles.voiceRow}>
                {AI_VOICES.map(v => (
                  <TouchableOpacity
                    key={v.id}
                    style={[styles.voiceChip, selectedVoice === v.id && styles.voiceChipActive]}
                    onPress={() => setSelectedVoice(v.id)}
                    activeOpacity={0.75}>
                    <Text style={styles.voiceEmoji}>{v.gender === 'female' ? '👩' : v.gender === 'male' ? '👨' : '🤖'}</Text>
                    <Text style={[styles.voiceLabel, selectedVoice === v.id && styles.voiceLabelActive]}>
                      {v.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Duration */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Max Duration</Text>
            <View style={styles.durationRow}>
              {[5, 10, 15, 20, 30].map(m => (
                <TouchableOpacity
                  key={m}
                  style={[styles.durationChip, maxMinutes === m && styles.durationChipActive]}
                  onPress={() => setMaxMinutes(m)}>
                  <Text style={[styles.durationText, maxMinutes === m && styles.durationTextActive]}>
                    {m}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Schedule toggle */}
          <View style={styles.section}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Schedule for Later</Text>
              <Switch
                value={isScheduling}
                onValueChange={setIsScheduling}
                trackColor={{ true: Colors.primary, false: Colors.bgSurface }}
                thumbColor={Colors.textPrimary}
              />
            </View>
            {isScheduling && (
              <>
                <TouchableOpacity
                  style={styles.dateBtn}
                  onPress={() => setShowDatePicker(true)}>
                  <Icon name="calendar" size={16} color={Colors.primary} />
                  <Text style={styles.dateBtnText}>{formatScheduledTime(scheduledDate.getTime())}</Text>
                  <Icon name="chevron-right" size={14} color={Colors.textTertiary} />
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    value={scheduledDate}
                    mode="datetime"
                    minimumDate={new Date()}
                    onChange={(_, date) => {
                      setShowDatePicker(false);
                      if (date) setScheduledDate(date);
                    }}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  />
                )}
              </>
            )}
          </View>
        </ScrollView>

        {/* Footer CTAs */}
        <View style={styles.footer}>
          {isScheduling ? (
            <Button label={`Schedule for ${formatScheduledTime(scheduledDate.getTime())}`} onPress={handleSchedule} size="lg" fullWidth />
          ) : (
            <Button label="Start Call Now" onPress={handleStartNow} size="lg" fullWidth />
          )}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  navTitle: { color: Colors.textPrimary, fontSize: Typography.base, fontWeight: Typography.semibold },
  scroll: { paddingHorizontal: Spacing.base, paddingBottom: 100, gap: Spacing.xs },
  section: { backgroundColor: Colors.bgCard, borderRadius: Radii.xl, padding: Spacing.base, borderWidth: 1, borderColor: Colors.border },
  sectionTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: Spacing.sm },
  textArea: { color: Colors.textPrimary, fontSize: Typography.sm, backgroundColor: Colors.bgSurface, borderRadius: Radii.md, padding: Spacing.md, minHeight: 100, borderWidth: 1, borderColor: Colors.border },
  textInput: { color: Colors.textPrimary, fontSize: Typography.sm, backgroundColor: Colors.bgSurface, borderRadius: Radii.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  hint: { color: Colors.textTertiary, fontSize: Typography.xs, marginTop: Spacing.xs },
  radioRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.sm, borderRadius: Radii.md, marginBottom: Spacing.xs },
  radioActive: { backgroundColor: Colors.primaryGhost },
  radioCircle: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: Colors.textTertiary },
  radioCircleFilled: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  radioLabel: { color: Colors.textPrimary, fontSize: Typography.sm, fontWeight: Typography.medium },
  radioSub: { color: Colors.textTertiary, fontSize: Typography.xs, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  toggleLabel: { color: Colors.textSecondary, fontSize: Typography.sm },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  goalChip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.bgSurface },
  goalChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryGhost },
  goalChipText: { color: Colors.textSecondary, fontSize: Typography.xs },
  goalChipTextActive: { color: Colors.primary },
  voiceRow: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.base },
  voiceChip: { alignItems: 'center', gap: 4, padding: Spacing.sm, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.bgSurface, minWidth: 64 },
  voiceChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryGhost },
  voiceEmoji: { fontSize: 22 },
  voiceLabel: { color: Colors.textSecondary, fontSize: Typography.xs },
  voiceLabelActive: { color: Colors.primary, fontWeight: Typography.medium },
  durationRow: { flexDirection: 'row', gap: Spacing.sm },
  durationChip: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.bgSurface },
  durationChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryGhost },
  durationText: { color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: Typography.medium },
  durationTextActive: { color: Colors.primary },
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.bgSurface, borderRadius: Radii.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.primary + '40' },
  dateBtnText: { flex: 1, color: Colors.primary, fontSize: Typography.sm },
  footer: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['2xl'], paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.bgDark },
});
