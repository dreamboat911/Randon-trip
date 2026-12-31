import { Alert, Platform } from 'react-native';

/** Alert는 웹에서 동작하지 않아서 브라우저 대화상자로 대신한다. */
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') window.alert([title, message].filter(Boolean).join('\n'));
  else Alert.alert(title, message);
}

export function confirmDestructive(options: {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}) {
  const { message, confirmLabel, cancelLabel, onConfirm } = options;
  if (Platform.OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(message, undefined, [
    { text: cancelLabel, style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
