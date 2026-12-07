import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SPEAKER_NAMES, type Speaker } from '@/court/types';
import { colors, speakerColors } from '@/theme';

type Props = { speaker: Speaker; text: string; finished: boolean };

/** Bir konuşma balonu. İddia solda, savunma sağda, hakim ortada. */
export function SpeechBubble({ speaker, text, finished }: Props) {
  const color = speakerColors[speaker];
  const align = speaker === 'iddia' ? 'flex-start' : speaker === 'savunma' ? 'flex-end' : 'center';

  return (
    <View style={[styles.row, { alignItems: align }]}>
      <Text style={[styles.name, { color }]}>
        {speaker === 'hakim' ? '⚖️ ' : ''}
        {SPEAKER_NAMES[speaker]}
      </Text>
      <View
        style={[
          styles.bubble,
          { borderColor: color },
          speaker === 'hakim' && styles.judgeBubble,
        ]}>
        {text.length === 0 ? (
          <TypingDots />
        ) : (
          <Text style={styles.text}>
            {text}
            {!finished && <Text style={{ color }}>▍</Text>}
          </Text>
        )}
      </View>
    </View>
  );
}

/** "yazıyor…" göstergesi: model ilk kelimeyi gönderene kadar görünür. */
function TypingDots() {
  const [count, setCount] = useState(1);
  useEffect(() => {
    const timer = setInterval(() => setCount((c) => (c % 3) + 1), 400);
    return () => clearInterval(timer);
  }, []);
  return <Text style={styles.typing}>yazıyor{'.'.repeat(count)}</Text>;
}

const styles = StyleSheet.create({
  row: { marginVertical: 8 },
  name: { fontSize: 12, fontWeight: '700', marginBottom: 4, letterSpacing: 0.5 },
  bubble: {
    maxWidth: '85%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  judgeBubble: { maxWidth: '95%', borderWidth: 2 },
  text: { color: colors.text, fontSize: 16, lineHeight: 23 },
  typing: { color: colors.muted, fontSize: 15, fontStyle: 'italic', minWidth: 70 },
});
