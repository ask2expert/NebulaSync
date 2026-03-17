import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@/types';
import { useAuth } from '@/hooks/useAuth';
import GradientBackground from '@/components/common/GradientBackground';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Icon from 'react-native-vector-icons/Feather';
import { Colors, Typography, Spacing, Radii } from '@/constants/theme';

type Nav = NativeStackNavigationProp<AuthStackParamList>;

export default function SignupScreen() {
  const navigation = useNavigation<Nav>();
  const { signUp, isLoading, error, clearError } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed]   = useState(false);
  const [errors, setErrors]   = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Enter your full name';
    if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email address';
    if (password.length < 6) e.password = 'Password must be at least 6 characters';
    if (password !== confirm) e.confirm = 'Passwords do not match';
    if (!agreed) e.agreed = 'You must accept the Terms and Privacy Policy';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSignup = async () => {
    clearError();
    if (!validate()) return;
    try {
      await signUp(email.trim(), password, name.trim());
    } catch {}
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled">

            {/* Header */}
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backBtn}>
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.header}>
              <Text style={styles.title}>Create account</Text>
              <Text style={styles.subtitle}>Start your first AI practice call today</Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {error && (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Input
                label="Full Name"
                value={name}
                onChangeText={setName}
                placeholder="Jane Smith"
                autoCapitalize="words"
                autoComplete="name"
                leftIcon="user"
                error={errors.name}
              />

              <Input
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                leftIcon="mail"
                error={errors.email}
              />

              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                isPassword
                leftIcon="lock"
                error={errors.password}
              />

              <Input
                label="Confirm Password"
                value={confirm}
                onChangeText={setConfirm}
                placeholder="••••••••"
                isPassword
                leftIcon="lock"
                error={errors.confirm}
              />

              {errors.agreed && (
                <Text style={styles.fieldError}>{errors.agreed}</Text>
              )}
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setAgreed(v => !v)}
                activeOpacity={0.8}>
                <View style={[styles.checkbox, agreed && styles.checkboxOn]}>
                  {agreed && <Icon name="check" size={11} color="#fff" />}
                </View>
                <Text style={styles.checkLabel}>
                  I agree to the{' '}
                  <Text style={styles.termsLink} onPress={() => navigation.navigate('Terms')}>
                    Terms of Service
                  </Text>
                  {' '}and{' '}
                  <Text style={styles.termsLink} onPress={() => navigation.navigate('PrivacyPolicy')}>
                    Privacy Policy
                  </Text>
                </Text>
              </TouchableOpacity>

              <Button
                label="Create Account"
                onPress={handleSignup}
                loading={isLoading}
                size="lg"
                fullWidth
              />
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate('Login')}
              style={styles.footer}>
              <Text style={styles.footerText}>
                Already have an account?{' '}
                <Text style={styles.footerLink}>Sign in</Text>
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.lg,
  },
  backBtn: { paddingVertical: Spacing.sm, marginBottom: Spacing.sm },
  backText: { color: Colors.textSecondary, fontSize: Typography.base },
  header: { gap: Spacing.xs },
  title: { fontSize: Typography['2xl'], fontWeight: Typography.bold, color: Colors.textPrimary },
  subtitle: { fontSize: Typography.base, color: Colors.textSecondary },
  form: { gap: Spacing.xs },
  errorBanner: {
    backgroundColor: Colors.error + '22',
    borderWidth: 1,
    borderColor: Colors.error + '55',
    borderRadius: 10,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  errorText: { color: Colors.error, fontSize: Typography.sm },
  terms: {
    color: Colors.textTertiary,
    fontSize: Typography.xs,
    lineHeight: 18,
    textAlign: 'center',
    marginVertical: Spacing.sm,
  },
  termsLink: { color: Colors.primary },
  footer: { alignItems: 'center', paddingVertical: Spacing.sm },
  footerText: { color: Colors.textSecondary, fontSize: Typography.sm },
  footerLink: { color: Colors.primary, fontWeight: Typography.semibold },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkLabel: {
    flex: 1,
    fontSize: Typography.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  fieldError: { color: Colors.error, fontSize: Typography.xs },
});
