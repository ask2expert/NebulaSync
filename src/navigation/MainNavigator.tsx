import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Feather';
import { MainStackParamList, MainTabParamList } from '@/types';
import { Colors } from '@/constants/theme';

// Screens
import ScenarioSelectionScreen from '@/screens/ScenarioSelectionScreen';
import HistoryScreen           from '@/screens/HistoryScreen';
import ProfileScreen           from '@/screens/ProfileScreen';
import ScenarioDetailScreen    from '@/screens/ScenarioDetailScreen';
import CallSetupScreen         from '@/screens/CallSetupScreen';
import CallScreen              from '@/screens/CallScreen';
import CallSummaryScreen       from '@/screens/CallSummaryScreen';
import PrivacyPolicyScreen     from '@/screens/legal/PrivacyPolicyScreen';
import TermsScreen             from '@/screens/legal/TermsScreen';
import CreditsScreen           from '@/screens/CreditsScreen';
import PaymentSuccessScreen    from '@/screens/PaymentSuccessScreen';
import SettingsScreen          from '@/screens/SettingsScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<MainStackParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.bgCard,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          paddingBottom: 6,
          paddingTop: 6,
          height: 62,
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: { fontSize: 11, marginTop: 2 },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, string> = {
            Scenarios: 'grid',
            History: 'clock',
            Profile: 'user',
          };
          return <Icon name={icons[route.name] ?? 'circle'} size={size - 2} color={color} />;
        },
      })}>
      <Tab.Screen name="Scenarios" component={ScenarioSelectionScreen} options={{ tabBarLabel: 'Practice' }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ tabBarLabel: 'History' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function MainNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_bottom' }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="ScenarioDetail" component={ScenarioDetailScreen} />
      <Stack.Screen name="CallSetup" component={CallSetupScreen} />
      <Stack.Screen
        name="Call"
        component={CallScreen}
        options={{ animation: 'fade', gestureEnabled: false }}
      />
      <Stack.Screen
        name="CallSummary"
        component={CallSummaryScreen}
        options={{ animation: 'slide_from_right', gestureEnabled: false }}
      />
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
      <Stack.Screen
        name="Credits"
        component={CreditsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="PaymentSuccess"
        component={PaymentSuccessScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </Stack.Navigator>
  );
}
