import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Share, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { MainStackParamList } from '@/types';
import { useSessionStore } from '@/stores/sessionStore';
import ScoreRing from '@/components/common/ScoreRing';
import Button from '@/components/common/Button';
import { Colors, Typography, Spacing, Radii, Shadows } from '@/constants/theme';
import { formatDuration, scoreToColor, formatScore } from '@/utils/formatters';
import { Haptics } from '@/utils/haptics';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type RouteType = RouteProp<MainStackParamList, 'CallSummary'>;

const HIGH_SCORE_THRESHOLD = 80;

export default function CallSummaryScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<RouteType>();
  const { activeSession, isSavingFeedback, loadSession } = useSessionStore();
  const [expandTranscript, setExpandTranscript] = useState(false);

  // Celebration animation for high scores
  const celebrateScale = useRef(new Animated.Value(0.6)).current;
  const celebrateOpacity = useRef(new Animated.Value(0)).current;
  const [celebrationTriggered, setCelebrationTriggered] = useState(false);

  useEffect(() => {
    if (!activeSession || activeSession.id !== params.sessionId) {
      loadSession(params.sessionId);
    }
  }, [params.sessionId]);

  const feedback = activeSession?.feedback;
  const settings = activeSession?.settings;
  const isHighScore = (feedback?.overallScore ?? 0) >= HIGH_SCORE_THRESHOLD;

  // Trigger celebration when feedback arrives with a high score
  useEffect(() => {
    if (feedback && isHighScore && !celebrationTriggered) {
      setCelebrationTriggered(true);
      Haptics.success();
      Animated.parallel([
        Animated.spring(celebrateScale, { toValue: 1, tension: 50, friction: 6, useNativeDriver: true }),
        Animated.timing(celebrateOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]).start();
    }
  }, [feedback, isHighScore]);

  const handleShare = async () => {
    if (!feedback || !settings) return;
    Haptics.light();

    const emoji = feedback.overallScore >= 90 ? '🏆' : feedback.overallScore >= 75 ? '⭐' : '📈';
    const lines = [
      `${emoji} RoleCall Practice Summary`,
      ``,
      `Scenario: ${settings.scenario.title}`,
      `Score: ${feedback.overallScore}/100 — ${formatScore(feedback.overallScore)}`,
      activeSession?.durationSeconds
        ? `Duration: ${formatDuration(activeSession.durationSeconds)}`
        : null,
      ``,
      feedback.strengths.length > 0 ? `💪 Strengths: ${feedback.strengths[0]}` : null,
      feedback.improvements.length > 0 ? `🎯 Focus: ${feedback.improvements[0]}` : null,
      ``,
      `Master every conversation with RoleCall 🎤`,
    ].filter(Boolean).join('\n');

    try {
      await Share.share({ message: lines, title: 'My RoleCall Summary' });
    } catch {}
  };

  return (
    <LinearGradient colors={[Colors.bgDark, Colors.bgCard]} style={styles.container}>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs')}
            style={styles.closeBtn}>
            <Icon name="x" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Call Summary</Text>
          <TouchableOpacity
            style={styles.shareBtn}
            onPress={handleShare}
            disabled={!feedback}
            activeOpacity={0.75}>
            <Icon name="share-2" size={18} color={feedback ? Colors.primary : Colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* High score celebration banner */}
          {isHighScore && celebrationTriggered && (
            <Animated.View
              style={[
                styles.celebrationBanner,
                { transform: [{ scale: celebrateScale }], opacity: celebrateOpacity },
              ]}>
              <Text style={styles.celebrationEmoji}>🎉</Text>
              <View>
                <Text style={styles.celebrationTitle}>Outstanding performance!</Text>
                <Text style={styles.celebrationSub}>You scored {feedback?.overallScore}/100 — keep it up!</Text>
              </View>
            </Animated.View>
          )}

          {/* Scenario + Duration */}
          <View style={styles.heroRow}>
            <View style={[styles.iconBadge, { backgroundColor: (settings?.scenario.color ?? Colors.primary) + '22' }]}>
              <Icon name={settings?.scenario.icon ?? 'phone'} size={28} color={settings?.scenario.color ?? Colors.primary} />
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.heroTitle}>{settings?.scenario.title ?? 'Call'}</Text>
              <Text style={styles.heroDuration}>
                {activeSession?.durationSeconds != null
                  ? `${formatDuration(activeSession.durationSeconds)} · ${settings?.difficulty ?? ''}`
                  : 'Duration unavailable'}
              </Text>
            </View>
          </View>

          {/* Loading feedback */}
          {isSavingFeedback && !feedback && (
            <View style={styles.loadingCard}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.loadingText}>Generating your feedback…</Text>
            </View>
          )}

          {/* Overall Score */}
          {feedback && (
            <>
              <View style={[styles.card, styles.scoreCard]}>
                <ScoreRing score={feedback.overallScore} size={100} strokeWidth={8} />
                <View style={styles.scoreInfo}>
                  <Text style={[styles.scoreLabel, { color: scoreToColor(feedback.overallScore) }]}>
                    {formatScore(feedback.overallScore)}
                  </Text>
                  <Text style={styles.scoreSummary}>{feedback.summary}</Text>
                </View>
              </View>

              {/* Metrics */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Performance Breakdown</Text>
                {feedback.metrics.map((m, i) => (
                  <View key={i} style={styles.metricRow}>
                    <View style={styles.metricHeader}>
                      <Text style={styles.metricLabel}>{m.label}</Text>
                      <Text style={[styles.metricScore, { color: scoreToColor(m.score) }]}>
                        {m.score}
                      </Text>
                    </View>
                    <View style={styles.barBg}>
                      <View style={[styles.barFill, { width: `${m.score}%`, backgroundColor: scoreToColor(m.score) }]} />
                    </View>
                    <Text style={styles.metricInsight}>{m.insight}</Text>
                  </View>
                ))}
              </View>

              {/* Strengths */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>💪 Strengths</Text>
                {feedback.strengths.map((s, i) => (
                  <View key={i} style={styles.listRow}>
                    <View style={[styles.listDot, { backgroundColor: Colors.success }]} />
                    <Text style={styles.listText}>{s}</Text>
                  </View>
                ))}
              </View>

              {/* Improvements */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>🎯 Areas to Improve</Text>
                {feedback.improvements.map((imp, i) => (
                  <View key={i} style={styles.listRow}>
                    <View style={[styles.listDot, { backgroundColor: Colors.warning }]} />
                    <Text style={styles.listText}>{imp}</Text>
                  </View>
                ))}
              </View>

              {/* Next suggested scenario */}
              {feedback.suggestedNextScenario && (
                <View style={[styles.card, { borderColor: Colors.primary + '40' }]}>
                  <Text style={styles.cardTitle}>🚀 Try Next</Text>
                  <Text style={styles.nextScenario}>{feedback.suggestedNextScenario}</Text>
                </View>
              )}
            </>
          )}

          {/* Transcript toggle */}
          {activeSession && activeSession.transcript.length > 0 && (
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.transcriptToggle}
                onPress={() => { Haptics.light(); setExpandTranscript(v => !v); }}>
                <Text style={styles.cardTitle}>📝 Transcript</Text>
                <Icon
                  name={expandTranscript ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={Colors.textTertiary}
                />
              </TouchableOpacity>
              {expandTranscript &&
                activeSession.transcript.map(entry => (
                  <View key={entry.id} style={styles.transcriptEntry}>
                    <Text style={[styles.transcriptRole, entry.role === 'user' ? styles.transcriptUser : styles.transcriptAI]}>
                      {entry.role === 'user' ? settings?.userDisplayName ?? 'You' : settings?.aiPersonaName ?? 'AI'}
                    </Text>
                    <Text style={styles.transcriptText}>{entry.text}</Text>
                  </View>
                ))}
            </View>
          )}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <Button
            label="Practice Again"
            onPress={() => navigation.navigate('CallSetup', { scenario: settings!.scenario })}
            size="lg"
            fullWidth
          />
          <Button
            label="Back to Home"
            onPress={() => navigation.navigate('MainTabs')}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  headerTitle: { color: Colors.textPrimary, fontSize: Typography.base, fontWeight: Typography.semibold },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  shareBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingHorizontal: Spacing.base, paddingBottom: 120, gap: Spacing.md },

  celebrationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.callGreen + '18',
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.callGreen + '44',
  },
  celebrationEmoji: { fontSize: 36 },
  celebrationTitle: {
    color: Colors.callGreen,
    fontSize: Typography.base,
    fontWeight: Typography.bold,
  },
  celebrationSub: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
    marginTop: 2,
  },

  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconBadge: { width: 56, height: 56, borderRadius: Radii.lg, alignItems: 'center', justifyContent: 'center' },
  heroInfo: { flex: 1 },
  heroTitle: { fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.textPrimary },
  heroDuration: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 3, textTransform: 'capitalize' },
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  loadingText: { color: Colors.textSecondary, fontSize: Typography.base },
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  scoreCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.base },
  scoreInfo: { flex: 1, gap: 6 },
  scoreLabel: { fontSize: Typography.xl, fontWeight: Typography.bold },
  scoreSummary: { color: Colors.textSecondary, fontSize: Typography.sm, lineHeight: 19 },
  cardTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  metricRow: { gap: 4 },
  metricHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  metricLabel: { color: Colors.textSecondary, fontSize: Typography.sm },
  metricScore: { fontSize: Typography.sm, fontWeight: Typography.bold },
  barBg: { height: 6, backgroundColor: Colors.bgSurface, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  metricInsight: { color: Colors.textTertiary, fontSize: Typography.xs, lineHeight: 16 },
  listRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  listDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  listText: { flex: 1, color: Colors.textSecondary, fontSize: Typography.sm, lineHeight: 20 },
  nextScenario: { color: Colors.primary, fontSize: Typography.base, fontWeight: Typography.medium },
  transcriptToggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  transcriptEntry: { borderLeftWidth: 2, borderLeftColor: Colors.border, paddingLeft: Spacing.sm, marginTop: Spacing.sm, gap: 3 },
  transcriptRole: { fontSize: Typography.xs, fontWeight: Typography.bold, textTransform: 'capitalize' },
  transcriptUser: { color: Colors.primary },
  transcriptAI: { color: Colors.callGreen },
  transcriptText: { color: Colors.textSecondary, fontSize: Typography.sm, lineHeight: 19 },
  footer: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
});
