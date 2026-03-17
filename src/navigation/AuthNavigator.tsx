import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@/types';
import ConsentScreen       from '@/screens/legal/ConsentScreen';
import OnboardingScreen    from '@/screens/onboarding/OnboardingScreen';
import LoginScreen         from '@/screens/auth/LoginScreen';
import SignupScreen        from '@/screens/auth/SignupScreen';
import PrivacyPolicyScreen from '@/screens/legal/PrivacyPolicyScreen';
import TermsScreen         from '@/screens/legal/TermsScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

interface Props {
  startWithConsent: boolean;
}

export default function AuthNavigator({ startWithConsent }: Props) {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
      initialRouteName={startWithConsent ? 'Consent' : 'Onboarding'}>
      <Stack.Screen name="Consent"       component={ConsentScreen} />
      <Stack.Screen name="Onboarding"    component={OnboardingScreen} />
      <Stack.Screen name="Login"         component={LoginScreen} />
      <Stack.Screen name="Signup"        component={SignupScreen} />
      <Stack.Screen
        name="PrivacyPolicy"
        component={PrivacyPolicyScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="Terms"
        component={TermsScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
}
