import { Alert, Platform } from 'react-native';

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void;
};

/**
 * Cross-platform confirmation dialog.
 *
 * React Native Web's Alert.alert does not render buttons or invoke their
 * callbacks, so on web we fall back to the browser's window.confirm.
 */
export function confirmAction({
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  destructive = false,
  onConfirm,
}: ConfirmOptions) {
  if (Platform.OS === 'web') {
    const browserConfirm = (globalThis as { confirm?: (text: string) => boolean }).confirm;
    const text = message ? `${title}\n\n${message}` : title;
    if (!browserConfirm || browserConfirm(text)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    {
      text: confirmText,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
}
