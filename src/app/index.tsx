import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SPEAKER_NAMES, type Side } from '@/court/types';
import { colors, speakerColors } from '@/theme';

const MIN_LENGTH = 10;
const MAX_LENGTH = 140;
const EXAMPLES = [
  'Kediler köpeklerden daha iyi evcil hayvandır',
  'Uzaktan çalışma ofisten verimlidir',
  'Pizzaya ananas konur',
];

/** Dava kurulumu: iddiayı yaz, kazanacak tarafa bahis yap. */
export default function NewCaseScreen() {
  const [claim, setClaim] = useState('');
  const [bet, setBet] = useState<Side | null>(null);

  const trimmed = claim.trim();
  const canStart = trimmed.length >= MIN_LENGTH && bet !== null;

  function start() {
    if (!canStart) return;
    router.push({ pathname: '/durusma', params: { iddia: trimmed, bahis: bet } });
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>⚖️ Yapay Zeka Mahkemesi</Text>
        <Text style={styles.subtitle}>
          Bir iddia yaz. Yapay zekâ avukatları tartışsın, hakim karar versin.
        </Text>

        <Text style={styles.label}>İddia</Text>
        <TextInput
          style={styles.input}
          value={claim}
          onChangeText={setClaim}
          placeholder="Örn. Çay kahveden daha iyidir"
          placeholderTextColor={colors.muted}
          maxLength={MAX_LENGTH}
          multiline
        />
        <Text style={styles.counter}>
          {trimmed.length}/{MAX_LENGTH}
        </Text>

        <View style={styles.examples}>
          {EXAMPLES.map((example) => (
            <Pressable key={example} style={styles.chip} onPress={() => setClaim(example)}>
              <Text style={styles.chipText}>{example}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Bahsin: kim kazanır?</Text>
        <View style={styles.betRow}>
          {(['iddia', 'savunma'] as const).map((side) => {
            const selected = bet === side;
            return (
              <Pressable
                key={side}
                onPress={() => setBet(side)}
                style={[
                  styles.betButton,
                  { borderColor: speakerColors[side] },
                  selected && { backgroundColor: speakerColors[side] },
                ]}>
                <Text style={styles.betText}>{SPEAKER_NAMES[side]}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={start}
          disabled={!canStart}
          style={[styles.startButton, !canStart && styles.disabled]}>
          <Text style={styles.startText}>Duruşmayı başlat 🔨</Text>
        </Pressable>
        {!canStart && (
          <Text style={styles.hint}>
            {trimmed.length < MIN_LENGTH
              ? `İddia en az ${MIN_LENGTH} karakter olmalı.`
              : 'Başlamak için bir tarafa bahis yap.'}
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: 20, paddingBottom: 40 },
  title: { color: colors.gold, fontSize: 26, fontWeight: '800', marginBottom: 6 },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 21, marginBottom: 24 },
  label: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 8 },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    color: colors.text,
    fontSize: 16,
    minHeight: 80,
    padding: 12,
    textAlignVertical: 'top',
  },
  counter: { color: colors.muted, fontSize: 12, alignSelf: 'flex-end', marginTop: 4 },
  examples: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 24 },
  chip: {
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: { color: colors.muted, fontSize: 13 },
  betRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  betButton: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  betText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  startButton: {
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  disabled: { opacity: 0.4 },
  startText: { color: colors.background, fontSize: 17, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: 13, textAlign: 'center', marginTop: 10 },
});
