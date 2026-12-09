import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GavelNotice } from '@/components/GavelNotice';
import { SpeechBubble } from '@/components/SpeechBubble';
import { courtProvider } from '@/court/provider';
import { SPEAKER_NAMES, type Side } from '@/court/types';
import { TOTAL_ROUNDS, useTrial } from '@/court/useTrial';
import { colors, speakerColors } from '@/theme';

export default function TrialScreen() {
  const params = useLocalSearchParams<{ iddia: string; bahis: Side }>();
  const claim = params.iddia ?? '';
  const bet: Side = params.bahis === 'savunma' ? 'savunma' : 'iddia';

  const { state, retry } = useTrial(claim, courtProvider);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const roundLabel =
    state.status === 'finished'
      ? 'Karar verildi'
      : state.status === 'rejected'
        ? 'Dava reddedildi'
        : state.status === 'error'
          ? 'Duruşma kesildi'
          : state.round > TOTAL_ROUNDS
        ? 'Karar aşaması'
        : `Tur ${state.round}/${TOTAL_ROUNDS}`;

  return (
    <SafeAreaView style={styles.flex} edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.claim} numberOfLines={3}>
          “{claim}”
        </Text>
        <View style={styles.headerRow}>
          <Text style={styles.round}>{roundLabel}</Text>
          <Text style={styles.bet}>
            Bahsin: <Text style={{ color: speakerColors[bet] }}>{SPEAKER_NAMES[bet]}</Text>
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
        {state.items.map((item) =>
          item.kind === 'speech' ? (
            <SpeechBubble
              key={item.id}
              speaker={item.speaker}
              text={item.text}
              finished={item.finished}
            />
          ) : (
            <GavelNotice key={item.id} text={item.text} />
          ),
        )}

        {state.status === 'finished' && state.winner && (
          <ResultCard winner={state.winner} bet={bet} />
        )}

        {state.status === 'rejected' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>🔨 Dava reddedildi</Text>
            <Text style={styles.cardMessage}>{state.message}</Text>
            <Pressable style={styles.button} onPress={() => router.back()}>
              <Text style={styles.buttonText}>Başka bir dava aç</Text>
            </Pressable>
          </View>
        )}

        {state.status === 'error' && (
          <View style={styles.card}>
            <Text style={styles.errorText}>Duruşma yarıda kesildi.</Text>
            <Text style={styles.cardMessage}>{state.message}</Text>
            <Pressable style={styles.button} onPress={retry}>
              <Text style={styles.buttonText}>Duruşmayı yeniden başlat</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Geçici sonuç kartı. Faz 3'te ayrı bir karar ekranına dönüşecek. */
function ResultCard({ winner, bet }: { winner: Side; bet: Side }) {
  const won = winner === bet;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🔨 Kazanan: {SPEAKER_NAMES[winner]}</Text>
      <Text style={[styles.cardResult, { color: won ? colors.gold : colors.danger }]}>
        {won ? 'Bahsin tuttu! 🎉' : 'Bahsin tutmadı.'}
      </Text>
      <Pressable style={styles.button} onPress={() => router.back()}>
        <Text style={styles.buttonText}>Yeni dava aç</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  claim: { color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 8 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  round: { color: colors.gold, fontSize: 13, fontWeight: '700' },
  bet: { color: colors.muted, fontSize: 13 },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    marginTop: 20,
    padding: 18,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 10,
  },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  cardResult: { fontSize: 16, fontWeight: '700' },
  errorText: { color: colors.danger, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  cardMessage: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  button: {
    marginTop: 6,
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  buttonText: { color: colors.background, fontWeight: '800', fontSize: 15 },
});
