import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme';

/** Turlar arasında hakimin tokmağı. */
export function GavelNotice({ text }: { text: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.line} />
      <Text style={styles.text}>🔨 {text}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 8 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  text: { color: colors.gold, fontSize: 13, fontWeight: '600' },
});
