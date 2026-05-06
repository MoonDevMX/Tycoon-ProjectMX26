import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, NeonStat, SectionHeader } from '../src/ui/components';
import { monthOf } from '../src/game/data';

export default function StudioStats() {
  const router = useRouter();
  const { state } = useGame();
  if (!state) return null;
  const { player, movies, franchises } = state;
  const playerMovies = movies.filter(m => m.studioId === player.id);
  const released = playerMovies.filter(m => m.status === 'released');
  const inProd = playerMovies.filter(m => m.status === 'production');
  const ownedFranchises = franchises.filter(f => f.studioId === player.id);
  const sortedReleased = [...released].sort((a, b) => (b.releaseYear * 100 + b.releaseWeek) - (a.releaseYear * 100 + a.releaseWeek));
  const avgCritic = released.length ? +(released.reduce((a, b) => a + b.criticScore, 0) / released.length).toFixed(1) : 0;
  // Reputation = avg critic + awards (simple proxy)
  const reputation = Math.min(100, Math.round(avgCritic * 0.5 + Math.min(player.awards, 60) * 0.8));

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="My Studio" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={s.header}>
          <View style={[s.logo, { backgroundColor: player.logoBg }]}>
            <MaterialCommunityIcons name={player.logoIcon as any} size={48} color={T.yellow} />
          </View>
          <View style={{ flex: 1, paddingLeft: 12 }}>
            <Text style={s.name}>{player.name}</Text>
            <Text style={s.sub}>★ {player.rating} · Reputation {reputation}/100</Text>
          </View>
        </View>
        <SectionHeader title="Career" />
        <View style={s.row}>
          <NeonStat label="RELEASES" value={player.releases} color={T.cyan} />
          <NeonStat label="IN PROD" value={inProd.length} color={T.orange} />
          <NeonStat label="AWARDS" value={player.awards} color={T.yellow} />
        </View>
        <View style={s.row}>
          <NeonStat label="TOTAL B.O." value={`${player.totalBO.toFixed(2)} B`} color={T.magenta} />
          <NeonStat label="CASH" value={`${player.cash.toFixed(2)} B`} color={T.green} />
          <NeonStat label="AVG CRITIC" value={avgCritic || '-'} color={T.cyan} />
        </View>
        <View style={s.row}>
          <NeonStat label="FRANCHISES" value={ownedFranchises.length} color={T.pink} />
          <NeonStat label="REPUTATION" value={reputation} color={T.green} />
        </View>

        <SectionHeader title="Chronology" />
        {sortedReleased.length === 0 ? (
          <Text style={s.empty}>No releases yet.</Text>
        ) : sortedReleased.map(m => {
          const mt = monthOf(m.releaseWeek);
          return (
            <View key={m.id} style={s.movieRow}>
              <View style={[s.icon, { backgroundColor: m.iconBg }]}>
                <MaterialCommunityIcons name={m.iconKey as any} size={20} color="#fff" />
              </View>
              <View style={{ flex: 1, paddingHorizontal: 8 }}>
                <Text style={s.mTitle} numberOfLines={1}>{m.title}</Text>
                <Text style={s.mSub}>{mt.name} W{mt.weekInMonth}, Y{m.releaseYear} · {m.brand} · Critic {m.criticScore}</Text>
              </View>
              <Text style={[s.mSub, { color: T.green }]}>{(m.boxOffice * 1000).toFixed(0)}M</Text>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  header: { flexDirection: 'row', backgroundColor: T.cardDark, padding: 12, alignItems: 'center' },
  logo: { width: 80, height: 80, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: T.border },
  name: { color: T.text, fontSize: 22, fontWeight: '900' },
  sub: { color: T.textDim, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', gap: 6, padding: 8, justifyContent: 'space-around', flexWrap: 'wrap' },
  empty: { color: T.cardDark, padding: 16, fontStyle: 'italic' },
  movieRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 8, borderBottomWidth: 1, borderBottomColor: T.border },
  icon: { width: 32, height: 32, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  mTitle: { color: T.text, fontWeight: '800', fontSize: 14 },
  mSub: { color: T.textDim, fontSize: 11, marginTop: 1, fontWeight: '700' },
});
