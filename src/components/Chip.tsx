import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/theme/colors';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** 여러 개를 고를 수 있는 항목이면 checkbox */
  role?: 'radio' | 'checkbox';
}

export function Chip({ label, selected, onPress, role = 'radio' }: Props) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  selectedLabel: { color: colors.primary, fontWeight: '700' },
});
