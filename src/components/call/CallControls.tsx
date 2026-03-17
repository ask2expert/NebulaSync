import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { Colors, Spacing, Typography, Radii } from '@/constants/theme';

interface ControlButtonProps {
  icon: string;
  label: string;
  onPress: () => void;
  active?: boolean;
  danger?: boolean;
  size?: number;
}

function ControlButton({ icon, label, onPress, active = false, danger = false, size = 56 }: ControlButtonProps) {
  const bg = danger
    ? Colors.callRed
    : active
    ? Colors.primaryGhost
    : Colors.bgSurface;

  return (
    <TouchableOpacity style={styles.controlItem} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.controlBtn, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
        <Icon
          name={icon}
          size={size * 0.38}
          color={danger ? Colors.textPrimary : active ? Colors.primary : Colors.textSecondary}
        />
      </View>
      <Text style={styles.controlLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

interface CallControlsProps {
  isMuted: boolean;
  isSpeakerOn: boolean;
  onMute: () => void;
  onSpeaker: () => void;
  onEnd: () => void;
  onSwitchView: () => void;
  currentView: 'phone' | 'conversation';
}

export default function CallControls({
  isMuted, isSpeakerOn, onMute, onSpeaker, onEnd, onSwitchView, currentView,
}: CallControlsProps) {
  return (
    <View style={styles.container}>
      {/* Row 1 */}
      <View style={styles.row}>
        <ControlButton
          icon={isMuted ? 'mic-off' : 'mic'}
          label={isMuted ? 'Unmute' : 'Mute'}
          onPress={onMute}
          active={isMuted}
        />
        <ControlButton
          icon={isSpeakerOn ? 'volume-2' : 'volume-x'}
          label="Speaker"
          onPress={onSpeaker}
          active={isSpeakerOn}
        />
        <ControlButton
          icon={currentView === 'phone' ? 'message-circle' : 'phone'}
          label={currentView === 'phone' ? 'Script' : 'Call View'}
          onPress={onSwitchView}
        />
      </View>

      {/* End Call */}
      <TouchableOpacity style={styles.endBtn} onPress={onEnd} activeOpacity={0.8}>
        <Icon name="phone-off" size={28} color={Colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: Spacing.xl },
  row: {
    flexDirection: 'row',
    gap: Spacing['2xl'],
    alignItems: 'center',
  },
  controlItem: { alignItems: 'center', gap: Spacing.xs },
  controlBtn: { alignItems: 'center', justifyContent: 'center' },
  controlLabel: {
    color: Colors.textSecondary,
    fontSize: Typography.xs,
    marginTop: Spacing.xs,
  },
  endBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.callRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
