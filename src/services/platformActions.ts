import { Alert, Platform, Share } from 'react-native';

export interface ConfirmActionParams {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}

/**
 * Cross-platform confirmation dialog:
 * - Native iOS/Android: uses React Native Alert.alert
 * - Web: uses window.confirm (since react-native-web's Alert.alert is a no-op)
 */
export function confirmAction({
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
}: ConfirmActionParams): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      const accepted = window.confirm(`${title}\n\n${message}`);
      if (accepted) {
        onConfirm();
      }
      return;
    }
    onConfirm();
    return;
  }

  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    {
      text: confirmLabel,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
}

/**
 * Cross-platform informational alert.
 */
export function notifyUser(title: string, message: string): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(`${title}\n\n${message}`);
    }
    return;
  }
  Alert.alert(title, message);
}

/**
 * Cross-platform text sharing:
 * - Native iOS/Android: opens OS Share Sheet
 * - Web: tries Web Share API, falling back to Clipboard copy so the button always works
 */
export async function shareText(params: {
  title: string;
  message: string;
}): Promise<'shared' | 'copied' | 'dismissed'> {
  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: params.title, text: params.message });
        return 'shared';
      } catch {
        // Fall through to clipboard copy if user or browser blocks Web Share
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(params.message);
        return 'copied';
      } catch {
        // Fall through to legacy textarea copy
      }
    }

    if (typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = params.message;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        return 'copied';
      } catch {
        return 'dismissed';
      }
    }

    return 'dismissed';
  }

  try {
    const result = await Share.share({
      title: params.title,
      message: params.message,
    });
    return result.action === Share.sharedAction ? 'shared' : 'dismissed';
  } catch {
    return 'dismissed';
  }
}

