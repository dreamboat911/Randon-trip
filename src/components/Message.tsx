import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

export function Message({ text }: { text: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { color: colors.textMuted, fontSize: 16, textAlign: 'center' },
});
