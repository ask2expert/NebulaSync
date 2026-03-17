import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar, Linking } from 'react-native';
import RootNavigator from '@/navigation/RootNavigator';
import { usePreferencesStore } from '@/stores/preferencesStore';

export default function App() {
  useEffect(() => {
    // Bootstrap user preferences from AsyncStorage on app start
    usePreferencesStore.getState().load();

    const handleDeepLink = async (url: string) => {
      if (url.includes('roleplayai://payment/success')) {
        const sessionId = new URL(url).searchParams.get('session_id');
        if (sessionId) {
          // Navigation will be handled by RootNavigator's linking config
          Linking.openURL(`roleplayai://payment/success?session_id=${sessionId}`);
        }
      }
    };

    // Handle initial URL
    Linking.getInitialURL().then((url) => {
      if (url != null) {
        handleDeepLink(url);
      }
    });

    // Handle URL changes
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <RootNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
