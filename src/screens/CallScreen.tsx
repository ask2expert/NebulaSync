import React, { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Alert,
  BackHandler,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import { MainStackParamList } from '@/types';
import { useCallStore } from '@/stores/callStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useCall } from '@/hooks/useCall';
import Avatar from '@/components/common/Avatar';
import AudioWaveform from '@/components/call/AudioWaveform';
import CallControls from '@/components/call/CallControls';
import ConversationView from '@/components/call/ConversationView';
import { Colors, Typography, Spacing } from '@/constants/theme';
import { formatDuration } from '@/utils/formatters';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type RouteType = RouteProp<MainStackParamList, 'Call'>;

// Status label per call state
const STATUS_TEXT: Record<string, string> = {
  connecting: 'Connecting…',
  ringing: 'Ringing…',
  active: '',
  ended: 'Call ended',
  error: 'Connection failed',
};

export default function CallScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<RouteType>();
  const { settings } = params;

  const { status, currentView, isAISpeaking, isUserSpeaking, elapsedSeconds, setView } =
    useCallStore();
  const { activeSession } = useSessionStore();

  const {
    isMuted, isSpeakerOn, startCall, endCall, handleMute, toggleSpeaker,
  } = useCall(settings);

  // Pulse animation for the connecting state
  const pulse = useRef(new Animated.Value(1)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    startCall();
  }, []);

  // Pulse ring while connecting
  useEffect(() => {
    if (status === 'connecting' || status === 'ringing') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.12, duration: 900, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        ]),
      ).start();
    } else {
      pulse.stopAnimation();
      pulse.setValue(1);
    }
  }, [status]);

  // Block hardware back
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (status === 'active') {
        confirmEnd();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [status]);

  const confirmEnd = useCallback(() => {
    if (status !== 'active') { endCall(); return; }
    Alert.alert(
      'End Call?',
      'Your progress will be saved and you\'ll receive feedback.',
      [
        { text: 'Continue', style: 'cancel' },
        { text: 'End Call', style: 'destructive', onPress: endCall },
      ],
    );
  }, [status, endCall]);

  const aiName = settings.aiPersonaName || 'AI Assistant';
  const userName = settings.userDisplayName || 'You';

  // ─── Conversation view ──────────────────────────────────────────────────────
  if (currentView === 'conversation') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bgDark }}>
        <StatusBar barStyle="light-content" />
        <ConversationView
          transcript={activeSession?.transcript ?? []}
          aiName={aiName}
          userName={userName}
          elapsedSeconds={elapsedSeconds}
          onClose={() => setView('phone')}
        />
        {/* Floating end-call */}
        <View style={styles.floatEnd}>
          <CallControls
            isMuted={isMuted}
            isSpeakerOn={isSpeakerOn}
            onMute={handleMute}
            onSpeaker={toggleSpeaker}
            onEnd={confirmEnd}
            onSwitchView={() => setView('phone')}
            currentView="conversation"
          />
        </View>
      </SafeAreaView>
    );
  }

  // ─── Phone view (default WhatsApp style) ────────────────────────────────────
  return (
    <LinearGradient
      colors={[Colors.bgDark, '#0A0A2A', Colors.bgDark]}
      locations={[0, 0.5, 1]}
      style={styles.container}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.content, { opacity: fadeIn }]}>

          {/* Scenario badge */}
          <View style={styles.scenarioBadge}>
            <Text style={styles.scenarioBadgeText}>{settings.scenario.title}</Text>
          </View>

          {/* Main avatar area */}
          <View style={styles.avatarArea}>
            {/* Outer pulse ring */}
            <Animated.View
              style={[
                styles.pulseOuter,
                {
                  transform: [{ scale: pulse }],
                  borderColor:
                    isAISpeaking
                      ? Colors.callGreen + '55'
                      : Colors.primary + '30',
                },
              ]}
            />
            {/* Inner ring */}
            <View
              style={[
                styles.pulseInner,
                {
                  borderColor:
                    isAISpeaking
                      ? Colors.callGreen + '88'
                      : Colors.primary + '55',
                },
              ]}
            />

            <Avatar
              name={aiName}
              size={110}
              isSpeaking={isAISpeaking}
            />
          </View>

          {/* Name & status */}
          <View style={styles.nameArea}>
            <Text style={styles.callerName}>{aiName}</Text>
            <Text style={styles.roleLabel}>{settings.scenario.title}</Text>

            {status === 'active' ? (
              <Text style={styles.timer}>{formatDuration(elapsedSeconds)}</Text>
            ) : (
              <Text style={styles.statusText}>{STATUS_TEXT[status] ?? ''}</Text>
            )}
          </View>

          {/* Audio waveforms */}
          <View style={styles.waveformRow}>
            {/* User */}
            <View style={styles.waveformItem}>
              <AudioWaveform
                isActive={isUserSpeaking && !isMuted}
                color={Colors.primary}
                barCount={4}
                height={26}
              />
              <Text style={styles.waveformLabel}>{userName}</Text>
            </View>

            <View style={styles.waveformDivider} />

            {/* AI */}
            <View style={styles.waveformItem}>
              <AudioWaveform
                isActive={isAISpeaking}
                color={Colors.callGreen}
                barCount={4}
                height={26}
              />
              <Text style={styles.waveformLabel}>{aiName}</Text>
            </View>
          </View>

          {/* Controls */}
          <View style={styles.controls}>
            <CallControls
              isMuted={isMuted}
              isSpeakerOn={isSpeakerOn}
              onMute={handleMute}
              onSpeaker={toggleSpeaker}
              onEnd={confirmEnd}
              onSwitchView={() => setView('conversation')}
              currentView="phone"
            />
          </View>
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['2xl'],
  },
  scenarioBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.bgSurface,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scenarioBadgeText: {
    color: Colors.textSecondary,
    fontSize: Typography.xs,
    fontWeight: Typography.medium,
    letterSpacing: 0.5,
  },
  avatarArea: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseOuter: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 2,
  },
  pulseInner: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1.5,
  },
  nameArea: { alignItems: 'center', gap: 6 },
  callerName: {
    fontSize: Typography['3xl'],
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    letterSpacing: 0.3,
  },
  roleLabel: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
  },
  timer: {
    fontSize: Typography.lg,
    color: Colors.callGreen,
    fontWeight: Typography.medium,
    fontVariant: ['tabular-nums'],
  },
  statusText: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  waveformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: 99,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    gap: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waveformItem: { alignItems: 'center', gap: 4 },
  waveformLabel: { fontSize: Typography.xs, color: Colors.textTertiary },
  waveformDivider: { width: 1, height: 30, backgroundColor: Colors.border },
  controls: { width: '100%', alignItems: 'center' },
  floatEnd: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.bgDark,
  },
});
