import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, ViewStyle } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { ScenarioConfig } from '@/types';
import { Colors, Typography, Spacing, Radii, Shadows } from '@/constants/theme';

interface ScenarioCardProps {
  scenario: ScenarioConfig;
  onPress: () => void;
  style?: ViewStyle;
  compact?: boolean;
}

export default function ScenarioCard({ scenario, onPress, style, compact = false }: ScenarioCardProps) {
  const colorAlpha = scenario.color + '22';

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.card, compact && styles.compact, Shadows.sm, style]}>
      <LinearGradient
        colors={[Colors.bgCard, Colors.bgSurface]}
        style={styles.inner}>
        {/* Icon badge */}
        <View style={[styles.iconBadge, { backgroundColor: colorAlpha }]}>
          <Icon name={scenario.icon} size={compact ? 18 : 22} color={scenario.color} />
        </View>

        <View style={styles.content}>
          <Text style={[styles.title, compact && styles.titleCompact]}>{scenario.title}</Text>
          {!compact && (
            <Text style={styles.description} numberOfLines={2}>
              {scenario.description}
            </Text>
          )}
        </View>

        <View style={[styles.arrow, { backgroundColor: colorAlpha }]}>
          <Icon name="chevron-right" size={14} color={scenario.color} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    gap: Spacing.md,
  },
  compact: { borderRadius: Radii.lg },
  iconBadge: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flex: 1, gap: 4 },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
  },
  titleCompact: { fontSize: Typography.sm },
  description: {
    color: Colors.textSecondary,
    fontSize: Typography.sm,
    lineHeight: 18,
  },
  arrow: {
    width: 26,
    height: 26,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
