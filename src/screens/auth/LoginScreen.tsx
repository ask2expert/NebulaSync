import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@/types';
import { useAuth } from '@/hooks/useAuth';
import GradientBackground from '@/components/common/GradientBackground';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { Colors, Typography, Spacing } from '@/constants/theme';

type Nav = NativeStackNavigationProp<AuthStackParamList>;

export default function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const { signIn, resetPassword, isLoading, error, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailErr, setEmailErr] = useState('');
  const [passErr, setPassErr] = useState('');

  const validate = (): boolean => {
    let valid = true;
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setEmailErr('Enter a valid email address');
      valid = false;
    } else setEmailErr('');
    if (password.length < 6) {
      setPassErr('Password must be at least 6 characters');
      valid = false;
    } else setPassErr('');
    return valid;
  };

  const handleLogin = async () => {
    clearError();
    if (!validate()) return;
    try {
      await signIn(email.trim(), password);
    } catch {}
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setEmailErr('Enter your email first');
      return;
    }
    try {
      await resetPassword(email.trim());
      Alert.alert('Email sent', 'Check your inbox for a password reset link.');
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
            <View style={styles.header}>
              <Text style={styles.logo}>🎭</Text>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>Sign in to continue practicing</Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {error && (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <Input
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                leftIcon="mail"
                error={emailErr}
              />

              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                isPassword
                autoComplete="password"
                leftIcon="lock"
                error={passErr}
              />

              <TouchableOpacity
                onPress={handleForgotPassword}
                style={styles.forgotBtn}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>

              <Button
                label="Sign In"
                onPress={handleLogin}
                loading={isLoading}
                size="lg"
                fullWidth
              />
            </View>

            {/* Footer */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Signup')}
              style={styles.footer}>
              <Text style={styles.footerText}>
                Don't have an account?{' '}
                <Text style={styles.footerLink}>Create one</Text>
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
    paddingTop: Spacing['4xl'],
    paddingBottom: Spacing['2xl'],
    gap: Spacing['2xl'],
  },
  header: { alignItems: 'center', gap: Spacing.sm },
  logo: { fontSize: 52 },
  title: {
    fontSize: Typography['3xl'],
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
  },
  subtitle: { fontSize: Typography.base, color: Colors.textSecondary },
  form: { gap: Spacing.sm },
  errorBanner: {
    backgroundColor: Colors.error + '22',
    borderWidth: 1,
    borderColor: Colors.error + '55',
    borderRadius: 10,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  errorText: { color: Colors.error, fontSize: Typography.sm },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: Spacing.md },
  forgotText: { color: Colors.primary, fontSize: Typography.sm },
  footer: { alignItems: 'center', paddingVertical: Spacing.sm },
  footerText: { color: Colors.textSecondary, fontSize: Typography.sm },
  footerLink: { color: Colors.primary, fontWeight: Typography.semibold },
});
