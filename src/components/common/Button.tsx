import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

const GRADIENT: Record<Variant, string[]> = {
  primary: [Colors.primaryLight, Colors.primary, Colors.primaryDark],
  secondary: [Colors.bgSurface, Colors.bgElevated],
  ghost: ['transparent', 'transparent'],
  danger: ['#FF5252', Colors.callRed],
};

const SIZES: Record<Size, { height: number; px: number; fontSize: number }> = {
  sm: { height: 38, px: Spacing.md, fontSize: Typography.sm },
  md: { height: 50, px: Spacing.xl, fontSize: Typography.base },
  lg: { height: 58, px: Spacing['2xl'], fontSize: Typography.md },
};

export default function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  fullWidth = false,
}: ButtonProps) {
  const sz = SIZES[size];
  const isDisabled = disabled || loading;
  const isBordered = variant === 'secondary' || variant === 'ghost';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.82}
      style={[fullWidth && styles.fullWidth, style]}>
      <LinearGradient
        colors={GRADIENT[variant]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.btn,
          { height: sz.height, paddingHorizontal: sz.px },
          isBordered && styles.bordered,
          isDisabled && styles.disabled,
          fullWidth && styles.fullWidth,
        ]}>
        {loading ? (
          <ActivityIndicator size="small" color={Colors.textPrimary} />
        ) : (
          <Text style={[styles.label, { fontSize: sz.fontSize }, textStyle]}>
            {label}
          </Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.lg,
  },
  bordered: {
    borderWidth: 1,
    borderColor: Colors.border,
  },
  disabled: { opacity: 0.45 },
  fullWidth: { width: '100%' },
  label: {
    color: Colors.textPrimary,
    fontWeight: Typography.semibold,
    letterSpacing: 0.3,
  },
});
