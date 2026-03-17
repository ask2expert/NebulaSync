import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Feather';
import { MainStackParamList, ScenarioConfig } from '@/types';
import { SCENARIOS, CUSTOM_SCENARIO_TEMPLATE } from '@/constants/scenarios';
import { useAuth } from '@/hooks/useAuth';
import { useCallStore } from '@/stores/callStore';
import { useSchedule } from '@/hooks/useSchedule';
import { useCreditsStore } from '@/stores/creditsStore';
import GradientBackground from '@/components/common/GradientBackground';
import ScenarioCard from '@/components/scenario/ScenarioCard';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';
import { formatScheduledTime } from '@/utils/formatters';
import { generateId } from '@/utils/generateId';
import { LOW_BALANCE_THRESHOLD_SECONDS } from '@/constants/creditPackages';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function ScenarioSelectionScreen() {
  const navigation = useNavigation<Nav>();
  const { displayName, profile } = useAuth();
  const { scheduledCalls } = useSchedule();
  const { pendingCall, setPendingCall } = useCallStore();
  const { credits } = useCreditsStore();
  const [search, setSearch] = useState('');

  const balanceMinutes = credits ? Math.floor(credits.balanceSeconds / 60) : null;
  const isLowBalance = credits ? credits.balanceSeconds < LOW_BALANCE_THRESHOLD_SECONDS : false;

  // Handle pending call from FCM background notification
  useEffect(() => {
    if (pendingCall) {
      Alert.alert(
        '📞 Your Scheduled Call',
        `Time to practice: ${pendingCall.settings.scenario.title}`,
        [
          { text: 'Later', onPress: () => setPendingCall(null) },
          {
            text: 'Start Now',
            onPress: () => {
              const sessionId = generateId('session');
              navigation.navigate('Call', {
                sessionId,
                settings: pendingCall.settings,
              });
              setPendingCall(null);
            },
          },
        ],
      );
    }
  }, [pendingCall]);

  const filtered = SCENARIOS.filter(s =>
    s.title.toLowerCase().includes(search.toLowerCase()) ||
    s.description.toLowerCase().includes(search.toLowerCase()),
  );

  const handleSelectScenario = (scenario: ScenarioConfig) => {
    navigation.navigate('ScenarioDetail', { scenario });
  };

  const handleCustom = () => {
    const custom: ScenarioConfig = {
      ...CUSTOM_SCENARIO_TEMPLATE,
      id: `custom_${Date.now()}`,
      defaultPrompt: '',
    };
    navigation.navigate('ScenarioDetail', { scenario: custom });
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>Hello, {displayName.split(' ')[0]} 👋</Text>
              <Text style={styles.subtitle}>What do you want to practice today?</Text>
            </View>
            <View style={styles.badges}>
              {/* Balance chip */}
              <TouchableOpacity
                style={[styles.statBadge, isLowBalance && styles.statBadgeLow]}
                onPress={() => navigation.navigate('Credits')}
                activeOpacity={0.75}>
                <Icon
                  name="clock"
                  size={12}
                  color={isLowBalance ? Colors.error : Colors.primary}
                />
                <Text style={[styles.statNum, isLowBalance && styles.statNumLow]}>
                  {balanceMinutes !== null ? `${balanceMinutes}m` : '…'}
                </Text>
                <Text style={[styles.statLabel, isLowBalance && styles.statLabelLow]}>
                  {isLowBalance ? 'low' : 'left'}
                </Text>
              </TouchableOpacity>
              {/* Calls chip */}
              <View style={styles.statBadge}>
                <Text style={styles.statNum}>{profile?.totalCalls ?? 0}</Text>
                <Text style={styles.statLabel}>calls</Text>
              </View>
            </View>
          </View>

          {/* Search */}
          <View style={styles.searchRow}>
            <Icon name="search" size={16} color={Colors.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search scenarios..."
              placeholderTextColor={Colors.textTertiary}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Icon name="x" size={14} color={Colors.textTertiary} />
              </TouchableOpacity>
            )}
          </View>

          {/* Upcoming scheduled calls */}
          {scheduledCalls.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>⏰ Upcoming</Text>
              {scheduledCalls.slice(0, 2).map(sc => (
                <TouchableOpacity
                  key={sc.id}
                  style={styles.scheduledCard}
                  onPress={() => navigation.navigate('ScenarioDetail', { scenario: sc.settings.scenario })}
                  activeOpacity={0.78}>
                  <Icon name="calendar" size={14} color={Colors.callYellow} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.scheduledTitle}>{sc.settings.scenario.title}</Text>
                    <Text style={styles.scheduledTime}>{formatScheduledTime(sc.scheduledAt)}</Text>
                  </View>
                  <Icon name="chevron-right" size={14} color={Colors.textTertiary} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Scenarios */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🎭 Scenarios</Text>
            {filtered.map(scenario => (
              <ScenarioCard
                key={scenario.id}
                scenario={scenario}
                onPress={() => handleSelectScenario(scenario)}
                style={{ marginBottom: Spacing.sm }}
              />
            ))}
            {filtered.length === 0 && (
              <Text style={styles.emptyText}>No scenarios match "{search}"</Text>
            )}
          </View>

          {/* Custom scenario */}
          {!search && (
            <TouchableOpacity style={styles.customCard} onPress={handleCustom} activeOpacity={0.78}>
              <View style={styles.customIcon}>
                <Icon name="edit-3" size={20} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.customTitle}>Custom Scenario</Text>
                <Text style={styles.customSub}>Write your own role-play prompt</Text>
              </View>
              <Icon name="chevron-right" size={16} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['3xl'] },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.base,
  },
  greeting: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  badges: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'flex-start',
  },
  statBadge: {
    backgroundColor: Colors.primaryGhost,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary + '40',
    flexDirection: 'row',
    gap: 4,
  },
  statBadgeLow: {
    backgroundColor: Colors.error + '15',
    borderColor: Colors.error + '40',
  },
  statNum: { fontSize: Typography.sm, fontWeight: Typography.bold, color: Colors.primary },
  statNumLow: { color: Colors.error },
  statLabel: { fontSize: Typography.xs, color: Colors.textSecondary },
  statLabelLow: { color: Colors.error },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgSurface,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing.md,
    height: 44,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: Typography.sm },
  section: { marginBottom: Spacing.lg },
  sectionTitle: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  scheduledCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.callYellow + '30',
    marginBottom: Spacing.xs,
  },
  scheduledTitle: { color: Colors.textPrimary, fontSize: Typography.sm, fontWeight: Typography.medium },
  scheduledTime: { color: Colors.callYellow, fontSize: Typography.xs, marginTop: 2 },
  emptyText: { color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing.lg },
  customCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
    borderStyle: 'dashed',
  },
  customIcon: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryGhost,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customTitle: { color: Colors.textPrimary, fontSize: Typography.base, fontWeight: Typography.semibold },
  customSub: { color: Colors.textSecondary, fontSize: Typography.sm, marginTop: 2 },
});
