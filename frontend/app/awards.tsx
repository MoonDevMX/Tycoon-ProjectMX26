import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, SectionHeader } from '../src/ui/components';

const AWARD_DEFS = [
  { key: 'ricardos', label: "Ricardo's Awards", filter: (m: any) => true, desc: 'Oscars-style — every released movie qualifies', color: '#F1C40F' },
  { key: 'bigpic', label: 'Big Picture Awards', filter: (m: any) => m.budget >= 200, desc: 'Movies with budgets ≥ 200M', color: '#E74C3C' },
  { key: 'indie', label: 'Independent Awards', filter: (m: any) => m.budget < 200, desc: 'Movies with budgets < 200M', color: '#3498DB' },
  { key: 'guild', label: 'Creative Guild Awards', filter: (m: any) => m.cast.some((c: any) => c.boPercent >= 6), desc: 'Films financed mostly via box office %', color: '#9B59B6' },
];

export default function Awards() {
  const router = useRouter();
  const { state } = useGame();
  if (!state) return null;

  const lastYearMovies = state.movies.filter(m => m.status === 'released' && m.releaseYear === state.year - 1);
  const thisYearMovies = state.movies.filter(m => m.status === 'released' && m.releaseYear === state.year);
  const showYear = state.week >= 46 ? state.year : state.year - 1;
  const yearMovies = state.week >= 46 ? thisYearMovies : lastYearMovies;

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Awards" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Text style={s.year}>YEAR {showYear} BALLOT</Text>
        {yearMovies.length === 0 ? (
          <Text style={s.empty}>No films eligible yet for this year.</Text>
        ) : null}
        {AWARD_DEFS.map(award => {
          const eligible = yearMovies.filter(m => award.filter(m));
          const top5 = [...eligible].sort((a, b) => b.criticScore - a.criticScore).slice(0, 5);
          return (
            <View key={award.key} style={[s.card, { borderColor: award.color }]}>
              <View style={s.cardHeader}>
                <MaterialCommunityIcons name="trophy" size={26} color={award.color} />
                <Text style={[s.title, { color: award.color }]}>{award.label}</Text>
              </View>
              <Text style={s.desc}>{award.desc}</Text>
              {top5.length === 0 ? (
                <Text style={[s.empty, { padding: 8 }]}>No eligible movies.</Text>
              ) : top5.map((m, idx) => (
                <View key={m.id} style={[s.nominee, idx === 0 && { backgroundColor: T.card, borderLeftWidth: 4, borderLeftColor: award.color }]}>
                  <Text style={s.rank}>{idx === 0 ? '🏆' : `#${idx + 1}`}</Text>
                  <Text style={s.nName} numberOfLines={1}>{m.title}</Text>
                  <Text style={s.nScore}>{m.criticScore}</Text>
                </View>
              ))}
            </View>
          );
        })}
        <Text style={s.note}>Winners announced Year-End (Week 46). Award wins boost studio reputation, sequel BO, and contract terms.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  year: { color: T.cardDark, fontWeight: '900', fontSize: 18, textAlign: 'center', padding: 12, letterSpacing: 2 },
  card: { backgroundColor: T.cardDark, borderWidth: 3, borderRadius: 12, marginHorizontal: 12, marginBottom: 12, padding: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  title: { fontWeight: '900', fontSize: 18 },
  desc: { color: T.textDim, fontSize: 12, fontStyle: 'italic', marginBottom: 8 },
  nominee: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 8, borderRadius: 4 },
  rank: { color: T.yellow, fontWeight: '900', fontSize: 14, width: 36 },
  nName: { flex: 1, color: T.text, fontWeight: '700' },
  nScore: { color: T.cyan, fontWeight: '900' },
  empty: { color: T.cardDark, fontStyle: 'italic', textAlign: 'center', padding: 12 },
  note: { color: T.cardDark, fontSize: 12, textAlign: 'center', padding: 16, fontStyle: 'italic' },
});
