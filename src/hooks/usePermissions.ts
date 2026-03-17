import { useState, useCallback } from 'react';
import { Platform, Alert, Linking } from 'react-native';
import { check, request, PERMISSIONS, RESULTS, Permission } from 'react-native-permissions';

type PermissionStatus = 'granted' | 'denied' | 'blocked' | 'unavailable' | 'limited';

/**
 * Rationale shown before the OS permission dialog.
 * Required by Google Play (RECORD_AUDIO) and best practice for iOS.
 */
function showMicRationale(): Promise<boolean> {
  return new Promise(resolve => {
    Alert.alert(
      'Microphone Access',
      'RoleCall needs your microphone to hear you during AI practice calls.\n\n' +
      'Your voice is streamed in real time to OpenAI for AI processing. ' +
      'Audio is not stored permanently on our servers.\n\n' +
      'You can revoke this permission at any time in your device Settings.',
      [
        { text: 'Not Now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Continue', onPress: () => resolve(true) },
      ],
    );
  });
}

function openAppSettings(): void {
  Linking.openSettings().catch(() => {});
}

export function usePermissions() {
  const [microphoneStatus, setMicrophoneStatus] = useState<PermissionStatus>('denied');

  const micPermission: Permission =
    Platform.OS === 'ios'
      ? PERMISSIONS.IOS.MICROPHONE
      : PERMISSIONS.ANDROID.RECORD_AUDIO;

  const checkMicrophone = useCallback(async (): Promise<PermissionStatus> => {
    const result = await check(micPermission);
    const status = result as PermissionStatus;
    setMicrophoneStatus(status);
    return status;
  }, [micPermission]);

  const requestMicrophone = useCallback(async (): Promise<boolean> => {
    const current = await check(micPermission);

    // Already granted
    if (current === RESULTS.GRANTED || current === RESULTS.LIMITED) {
      setMicrophoneStatus('granted');
      return true;
    }

    // Permanently blocked — direct user to Settings
    if (current === RESULTS.BLOCKED) {
      Alert.alert(
        'Microphone Blocked',
        'Microphone access has been blocked. Please enable it in Settings to use voice calls.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: openAppSettings },
        ],
      );
      setMicrophoneStatus('blocked');
      return false;
    }

    // Not yet asked — show rationale first, then system dialog
    const userConfirmed = await showMicRationale();
    if (!userConfirmed) {
      setMicrophoneStatus('denied');
      return false;
    }

    const result = await request(micPermission);
    const granted = result === RESULTS.GRANTED || result === RESULTS.LIMITED;
    setMicrophoneStatus(granted ? 'granted' : 'denied');

    if (!granted && result === RESULTS.BLOCKED) {
      // User tapped "Don't Allow" → now blocked
      Alert.alert(
        'Microphone Access Denied',
        'You can re-enable microphone access in Settings → RoleCall → Microphone.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: openAppSettings },
        ],
      );
    }

    return granted;
  }, [micPermission]);

  return {
    microphoneStatus,
    checkMicrophone,
    requestMicrophone,
    isMicGranted: microphoneStatus === 'granted',
  };
}
