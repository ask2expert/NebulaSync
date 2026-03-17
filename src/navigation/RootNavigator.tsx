import React, { useEffect, useState } from 'react';
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '@/stores/authStore';
import { useCallStore } from '@/stores/callStore';
import { setupFCMForegroundHandler, setupFCMBackgroundHandler } from '@/api/firebase/schedulingService';
import { RootStackParamList, CallSettings } from '@/types';
import { hasValidConsent } from '@/utils/consent';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import SplashScreen  from '@/screens/SplashScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['roleplayai://', 'https://rolecall.app'],
  config: {
    screens: {
      Main: {
        screens: {
          PaymentSuccess: 'payment/success',
          Credits: 'credits',
        },
      },
    },
  },
};

export default function RootNavigator() {
  const { firebaseUser, isInitialized, initialize } = useAuthStore();
  const { setPendingCall } = useCallStore();

  // null = not yet checked, true/false = result
  const [consentChecked, setConsentChecked] = useState(false);
  const [needsConsent,   setNeedsConsent]   = useState(false);

  useEffect(() => {
    const unsubscribeAuth = initialize();
    setupFCMBackgroundHandler();

    const unsubscribeFCM = setupFCMForegroundHandler(
      (scheduledCallId: string, settings: CallSettings) => {
        setPendingCall({ scheduledCallId, settings });
      },
    );

    // Check consent state in parallel with auth init
    hasValidConsent().then(valid => {
      setNeedsConsent(!valid);
      setConsentChecked(true);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeFCM();
    };
  }, []);

  // Show splash until both auth AND consent check are done
  if (!isInitialized || !consentChecked) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer linking={linking} fallback={<SplashScreen />}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {firebaseUser ? (
          <Stack.Screen name="Main" component={MainNavigator} />
        ) : (
          <Stack.Screen name="Auth">
            {() => <AuthNavigator startWithConsent={needsConsent} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
