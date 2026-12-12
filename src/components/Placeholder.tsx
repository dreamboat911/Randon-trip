import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

/** 아직 구현 전인 화면에 임시로 쓰는 안내 */
export function Placeholder({ message }: { message: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { color: colors.textMuted, fontSize: 16, textAlign: 'center' },
});
