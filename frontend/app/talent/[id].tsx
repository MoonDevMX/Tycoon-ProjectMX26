import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useGame } from '../../src/game/state';
import { T } from '../../src/ui/theme';
import { TopBar, Avatar, NeonStat, SectionHeader } from '../../src/ui/components';

export default function TalentDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useGame();
  if (!state) return null;
  const t = state.talents.find(x => x.id === id);
  if (!t) return <View><Text>Not found</Text></View>;
  const movies = state.movies.filter(m => m.writerId === t.id || m.directorId === t.id || m.cast.some(c => c.talentId === t.id));

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Talent" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={s.header}>
          <Avatar skin={t.avatarColor} hair={t.hairColor} size={120} />
          <View style={{ flex: 1, paddingLeft: 12 }}>
            <Text style={s.title}>{t.name}</Text>
            <Text style={s.sub}>{prettyRole(t.role)}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <NeonStat label="SKILL" value={t.skill} color={T.cyan} />
              <NeonStat label="FAME" value={t.fame} color={T.pink} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <NeonStat label="SALARY" value={`${t.salary.toFixed(1)} M`} color={T.green} />
            </View>
          </View>
        </View>
        <SectionHeader title="Career" />
        <View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
          <NeonStat label="MOVIES" value={t.movies} color={T.cyan} />
          <NeonStat label="REVIEW AVG" value={t.reviewAvg ? t.reviewAvg.toFixed(0) : '-'} color={T.yellow} />
          <NeonStat label="B.O." value={`${t.totalBO.toFixed(2)} B`} color={T.magenta} />
        </View>
        <SectionHeader title="Filmography" />
        {movies.length === 0 ? (
          <Text style={s.empty}>No films yet.</Text>
        ) : movies.map(m => (
          <TouchableOpacity key={m.id} style={s.movieRow} onPress={() => router.push(`/movie/${m.id}`)}>
            <Text style={s.movieTitle}>{m.title}</Text>
            <Text style={s.sub}>{m.brand} · Y{m.releaseYear || '-'} · {m.criticScore || '-'}/100</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function prettyRole(r: string) {
  return r.replace('lead_', 'Leading ').replace('support_', 'Support ').replace('actor', 'Actor').replace('actress', 'Actress').replace('writer', 'Writer').replace('director', 'Director');
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  header: { flexDirection: 'row', backgroundColor: T.cardDark, padding: 12 },
  title: { color: T.text, fontSize: 22, fontWeight: '900' },
  sub: { color: T.textDim, fontSize: 13, marginTop: 2 },
  empty: { color: T.cardDark, padding: 16, fontStyle: 'italic' },
  movieRow: { backgroundColor: T.cardDark, padding: 10, borderBottomWidth: 1, borderBottomColor: T.border },
  movieTitle: { color: T.text, fontWeight: '800', fontSize: 14 },
});
