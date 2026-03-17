import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { CallSession } from '@/types';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';
import { formatRelativeTime, formatDuration, scoreToColor } from '@/utils/formatters';
import ScoreRing from '@/components/common/ScoreRing';

interface CallHistoryItemProps {
  session: CallSession;
  onPress: () => void;
}

export default function CallHistoryItem({ session, onPress }: CallHistoryItemProps) {
  const score = session.feedback?.overallScore ?? null;
  const color = session.settings.scenario.color;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.78} style={styles.card}>
      {/* Color accent */}
      <View style={[styles.accent, { backgroundColor: color }]} />

      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.scenarioTitle}>{session.settings.scenario.title}</Text>
          {session.durationSeconds != null && (
            <Text style={styles.duration}>{formatDuration(session.durationSeconds)}</Text>
          )}
        </View>

        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Icon name="clock" size={12} color={Colors.textTertiary} />
            <Text style={styles.metaText}>
              {session.startedAt ? formatRelativeTime(session.startedAt) : '—'}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Icon name="target" size={12} color={Colors.textTertiary} />
            <Text style={styles.metaText}>
              {session.settings.difficulty}
            </Text>
          </View>
        </View>
      </View>

      {score != null ? (
        <ScoreRing score={score} size={52} strokeWidth={5} />
      ) : (
        <View style={styles.noScore}>
          <Icon name="loader" size={16} color={Colors.textTertiary} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  accent: { width: 4, alignSelf: 'stretch' },
  body: { flex: 1, padding: Spacing.md, gap: Spacing.xs },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scenarioTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    flex: 1,
  },
  duration: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
    fontWeight: Typography.medium,
    marginLeft: Spacing.sm,
  },
  meta: { flexDirection: 'row', gap: Spacing.md },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: Colors.textTertiary, fontSize: Typography.xs },
  noScore: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
});
