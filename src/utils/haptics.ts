import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export function tick() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
}

export function success() {
  if (Platform.OS !== 'web') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }
}
