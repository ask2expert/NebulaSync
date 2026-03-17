import React, { useEffect, useCallback, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, RefreshControl,
  TouchableOpacity, ActivityIndicator, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Feather';
import { MainStackParamList } from '@/types';
import { useSessionStore } from '@/stores/sessionStore';
import { useAuthStore } from '@/stores/authStore';
import { useSchedule } from '@/hooks/useSchedule';
import GradientBackground from '@/components/common/GradientBackground';
import CallHistoryItem from '@/components/history/CallHistoryItem';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';
import { formatScheduledTime } from '@/utils/formatters';
import { Haptics } from '@/utils/haptics';

type Nav = NativeStackNavigationProp<MainStackParamList>;

type FilterType = 'all' | 'high' | 'low';

export default function HistoryScreen() {
  const navigation = useNavigation<Nav>();
  const { firebaseUser } = useAuthStore();
  const { history, isLoadingHistory, loadHistory } = useSessionStore();
  const { scheduledCalls, cancel } = useSchedule();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [showSearch, setShowSearch] = useState(false);

  const load = useCallback(() => {
    if (firebaseUser?.uid) loadHistory(firebaseUser.uid);
  }, [firebaseUser?.uid]);

  useEffect(() => { load(); }, []);

  const completedSessions = history.filter(s => s.status === 'ended');

  // Stats
  const avgScore = useMemo(() => {
    const scored = completedSessions.filter(s => s.feedback);
    if (scored.length === 0) return 0;
    return Math.round(scored.reduce((sum, s) => sum + (s.feedback?.overallScore ?? 0), 0) / scored.length);
  }, [completedSessions]);

  const totalPracticeMinutes = useMemo(() =>
    Math.round(completedSessions.reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0) / 60),
    [completedSessions],
  );

  // Filters & search
  const filteredSessions = useMemo(() => {
    let sessions = completedSessions;

    if (activeFilter === 'high') {
      sessions = sessions.filter(s => (s.feedback?.overallScore ?? 0) >= 75);
    } else if (activeFilter === 'low') {
      sessions = sessions.filter(s => (s.feedback?.overallScore ?? 100) < 60);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      sessions = sessions.filter(s =>
        s.settings.scenario.title.toLowerCase().includes(q) ||
        s.settings.scenario.category.toLowerCase().includes(q),
      );
    }

    return sessions;
  }, [completedSessions, activeFilter, searchQuery]);

  const FILTERS: { key: FilterType; label: string }[] = [
    { key: 'all',  label: 'All' },
    { key: 'high', label: '⭐ High Score' },
    { key: 'low',  label: '📉 Needs Work' },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>History</Text>
            <TouchableOpacity
              style={styles.searchToggle}
              onPress={() => { Haptics.light(); setShowSearch(v => !v); setSearchQuery(''); }}
              activeOpacity={0.75}>
              <Icon name={showSearch ? 'x' : 'search'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {showSearch && (
            <View style={styles.searchRow}>
              <Icon name="search" size={14} color={Colors.textTertiary} style={{ marginLeft: Spacing.md }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search scenarios…"
                placeholderTextColor={Colors.textTertiary}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
                returnKeyType="search"
              />
            </View>
          )}

          {/* Filter chips */}
          {!showSearch && completedSessions.length > 0 && (
            <View style={styles.filterRow}>
              {FILTERS.map(f => (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.filterChip, activeFilter === f.key && styles.filterChipActive]}
                  onPress={() => { Haptics.selection(); setActiveFilter(f.key); }}
                  activeOpacity={0.75}>
                  <Text style={[styles.filterText, activeFilter === f.key && styles.filterTextActive]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <FlatList
          data={filteredSessions}
          keyExtractor={s => s.id}
          refreshControl={
            <RefreshControl refreshing={isLoadingHistory} onRefresh={load} tintColor={Colors.primary} />
          }
          ListHeaderComponent={() => (
            <>
              {/* Stats summary */}
              {completedSessions.length > 0 && (
                <View style={styles.statsRow}>
                  <View style={styles.statCard}>
                    <Icon name="phone" size={14} color={Colors.primary} />
                    <Text style={styles.statNum}>{completedSessions.length}</Text>
                    <Text style={styles.statLabel}>Total Calls</Text>
                  </View>
                  <View style={[styles.statCard, styles.statBorder]}>
                    <Icon name="star" size={14} color={Colors.callYellow} />
                    <Text style={styles.statNum}>{avgScore}</Text>
                    <Text style={styles.statLabel}>Avg Score</Text>
                  </View>
                  <View style={[styles.statCard, styles.statBorder]}>
                    <Icon name="clock" size={14} color={Colors.callGreen} />
                    <Text style={styles.statNum}>{totalPracticeMinutes}</Text>
                    <Text style={styles.statLabel}>Minutes</Text>
                  </View>
                </View>
              )}

              {/* Scheduled calls section */}
              {scheduledCalls.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>⏰ Scheduled</Text>
                  {scheduledCalls.map(sc => (
                    <View key={sc.id} style={styles.scheduledCard}>
                      <View style={styles.scheduledLeft}>
                        <Icon name="calendar" size={16} color={Colors.callYellow} />
                        <View>
                          <Text style={styles.scheduledTitle}>{sc.settings.scenario.title}</Text>
                          <Text style={styles.scheduledTime}>{formatScheduledTime(sc.scheduledAt)}</Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => cancel(sc.id)}
                        style={styles.cancelBtn}>
                        <Text style={styles.cancelText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {filteredSessions.length > 0 && (
                <Text style={[styles.sectionTitle, { marginBottom: Spacing.sm }]}>
                  📋 {searchQuery || activeFilter !== 'all' ? `${filteredSessions.length} results` : `Past Calls (${filteredSessions.length})`}
                </Text>
              )}
            </>
          )}
          ListEmptyComponent={() => (
            isLoadingHistory ? (
              <View style={styles.emptyState}>
                <ActivityIndicator color={Colors.primary} />
              </View>
            ) : (
              <View style={styles.emptyState}>
                {searchQuery || activeFilter !== 'all' ? (
                  <>
                    <Text style={styles.emptyEmoji}>🔍</Text>
                    <Text style={styles.emptyTitle}>No matches</Text>
                    <Text style={styles.emptyBody}>
                      Try a different search or filter.
                    </Text>
                    <TouchableOpacity
                      style={styles.emptyBtn}
                      onPress={() => { setSearchQuery(''); setActiveFilter('all'); setShowSearch(false); }}>
                      <Text style={styles.emptyBtnText}>Clear Filters</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={styles.emptyEmoji}>🎭</Text>
                    <Text style={styles.emptyTitle}>No calls yet</Text>
                    <Text style={styles.emptyBody}>
                      Complete your first practice call to see your history and feedback here.
                    </Text>
                    <TouchableOpacity
                      style={styles.emptyBtn}
                      onPress={() => navigation.navigate('MainTabs')}>
                      <Text style={styles.emptyBtnText}>Start Practicing</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )
          )}
          renderItem={({ item }) => (
            <CallHistoryItem
              session={item}
              onPress={() => {
                Haptics.medium();
                navigation.navigate('CallSummary', { sessionId: item.id });
              }}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  searchToggle: {
    width: 36, height: 36,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: Typography.sm,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.md,
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bgCard,
  },
  filterChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryGhost,
  },
  filterText: { color: Colors.textSecondary, fontSize: Typography.xs },
  filterTextActive: { color: Colors.primary, fontWeight: Typography.medium },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.base,
    overflow: 'hidden',
  },
  statCard: {
    flex: 1, alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: 4,
  },
  statBorder: { borderLeftWidth: 1, borderLeftColor: Colors.border },
  statNum: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary },
  statLabel: { fontSize: Typography.xs, color: Colors.textSecondary },

  list: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['3xl'] },
  section: { marginBottom: Spacing.base },
  sectionTitle: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  scheduledCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.callYellow + '30',
    marginBottom: Spacing.xs,
  },
  scheduledLeft: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  scheduledTitle: { color: Colors.textPrimary, fontSize: Typography.sm, fontWeight: Typography.medium },
  scheduledTime: { color: Colors.callYellow, fontSize: Typography.xs, marginTop: 2 },
  cancelBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    backgroundColor: Colors.error + '22',
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.error + '44',
  },
  cancelText: { color: Colors.error, fontSize: Typography.xs },
  emptyState: {
    alignItems: 'center',
    paddingTop: Spacing['5xl'],
    paddingHorizontal: Spacing['2xl'],
    gap: Spacing.md,
  },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary },
  emptyBody: {
    color: Colors.textSecondary,
    fontSize: Typography.base,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyBtn: {
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.primaryGhost,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  emptyBtnText: { color: Colors.primary, fontWeight: Typography.semibold },
});
