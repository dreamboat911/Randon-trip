import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/theme/colors';

interface Props {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export function Button({ label, onPress, variant = 'primary', disabled = false }: Props) {
  const secondary = variant === 'secondary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, secondary && styles.secondaryLabel]}>{label}</Text>
    </Pressable>
  );
}

/** 다른 앱이나 사이트를 여는 버튼. 웹에서는 진짜 링크여야 새 창이 막히지 않는다. */
export function LinkButton({ label, href }: { label: string; href: `https://${string}` }) {
  return (
    <Link href={href} target="_blank" asChild>
      <Pressable accessibilityRole="link" style={styles.button}>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  secondary: { backgroundColor: colors.surface },
  disabled: { backgroundColor: colors.disabled },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  label: { color: colors.onPrimary, fontSize: 17, fontWeight: '700' },
  secondaryLabel: { color: colors.text },
});
