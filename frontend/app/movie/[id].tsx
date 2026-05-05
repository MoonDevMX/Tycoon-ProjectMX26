import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../../src/game/state';
import { T } from '../../src/ui/theme';
import { TopBar, NeonStat, SectionHeader, Avatar, IconTile } from '../../src/ui/components';
import { Talent } from '../../src/game/types';

export default function MovieDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useGame();
  if (!state) return null;
  const m = state.movies.find(x => x.id === id);
  if (!m) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text>Not found</Text></View>;
  }
  const writer = state.talents.find(t => t.id === m.writerId);
  const director = state.talents.find(t => t.id === m.directorId);
  const castWithTalent = m.cast.map(c => ({ ...c, t: state.talents.find(t => t.id === c.talentId)! })).filter(x => x.t);
  const franchise = state.franchises.find(f => f.id === m.franchiseId);

  const createSequel = () => {
    if (m.status !== 'released') {
      Alert.alert('Not yet released', 'Wait until this movie is released.');
      return;
    }
    router.push({ pathname: '/create-movie', params: { brand: 'Sequel', franchiseId: m.franchiseId || '', parentId: m.id } });
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Movie Database" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={s.headerRow}>
          <IconTile icon={m.iconKey} color={m.iconBg} size={120} />
          <View style={{ flex: 1, paddingLeft: 12 }}>
            <Text style={s.title} numberOfLines={2}>{m.title}</Text>
            <Text style={s.sub}>Week {m.releaseWeek || '-'}, Year {m.releaseYear || '-'}</Text>
            <View style={s.statRow}>
              <NeonStat label="CRITIC" value={m.criticScore || '-'} color={T.cyan} testID="movie-critic" />
              <NeonStat label="BOX OFFICE" value={m.boxOffice >= 1 ? `${m.boxOffice.toFixed(2)} B` : `${(m.boxOffice * 1000).toFixed(0)} M`} color={T.green} testID="movie-bo" />
            </View>
            <View style={[s.statRow, { marginTop: 8 }]}>
              <View style={[s.studioPill, { borderColor: T.magenta }]}>
                <Text style={[s.studioPillLabel, { color: T.magenta }]}>STUDIO</Text>
                <Text style={s.studioPillVal} numberOfLines={1}>{state.player.name}</Text>
              </View>
            </View>
          </View>
        </View>

        <SectionHeader title="Information" />
        <View style={s.infoGrid}>
          <View style={s.infoBtn}><Text style={s.infoLabel}>PLOT</Text></View>
          <View style={s.infoBtn}><Text style={s.infoLabel}>TYPE</Text><Text style={s.infoVal}>{m.type}</Text></View>
          <View style={s.infoBtn}><Text style={s.infoLabel}>GENRE</Text><Text style={s.infoVal}>{m.genre}</Text></View>
        </View>
        <View style={[s.infoBtn, { margin: 8 }]}>
          <Text style={s.infoLabel}>PLOT ARC</Text><Text style={s.infoVal}>{m.plotArc}</Text>
        </View>
        <View style={s.infoGrid}>
          <View style={[s.infoBtn, { width: 120 }]}><Text style={s.infoLabel}>GENERAL</Text></View>
          <View style={s.infoBtn}><Text style={s.infoLabel}>RATING</Text><Text style={s.infoVal}>{m.rating}</Text></View>
          <View style={s.infoBtn}><Text style={s.infoLabel}>RUNTIME</Text><Text style={s.infoVal}>{m.runtime} Minutes</Text></View>
        </View>
        <View style={s.infoGrid}>
          <View style={[s.infoBtn, { width: 120 }]}><Text style={s.infoLabel}>BRAND</Text></View>
          <View style={[s.infoBtn, { flex: 1 }]}>
            <Text style={[s.infoLabel, { color: T.green }]}>{m.brand === 'Original' ? 'NEW IP' : 'FRANCHISE'}</Text>
            <Text style={s.infoVal}>{franchise?.name || '—'}</Text>
          </View>
        </View>
        {m.crossoverFranchiseIds?.length ? (
          <View style={[s.infoBtn, { margin: 8 }]}>
            <Text style={[s.infoLabel, { color: T.magenta }]}>CROSSOVER</Text>
            <Text style={s.infoVal}>{m.crossoverFranchiseIds.map(fid => state.franchises.find(f => f.id === fid)?.name || '').filter(Boolean).join(', ')}</Text>
          </View>
        ) : null}
        <View style={{ paddingHorizontal: 8 }}>
          <Text style={s.plot}>{m.plot}</Text>
        </View>

        {m.status === 'released' ? (
          <TouchableOpacity style={s.sequelBtn} onPress={createSequel} testID="create-sequel-btn">
            <Text style={s.sequelTxt}>CREATE SEQUEL</Text>
          </TouchableOpacity>
        ) : (
          <View style={[s.sequelBtn, { backgroundColor: T.orange }]}>
            <Text style={s.sequelTxt}>IN PRODUCTION · {m.weeksToRelease}w</Text>
          </View>
        )}

        {writer ? <><SectionHeader title="Writer" /><PersonRow t={writer} role="Writer" onPress={() => router.push(`/talent/${writer.id}`)} /></> : null}
        {director ? <><SectionHeader title="Director" /><PersonRow t={director} role="Director" onPress={() => router.push(`/talent/${director.id}`)} /></> : null}
        {castWithTalent.length > 0 ? <SectionHeader title="Cast" /> : null}
        {castWithTalent.map(c => (
          <PersonRow key={c.t.id} t={c.t} role={prettyRole(c.role)} onPress={() => router.push(`/talent/${c.t.id}`)} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function prettyRole(r: string) {
  return r.replace('lead_', 'Leading ').replace('support_', 'Supporting ').replace(/^\w/, c => c.toUpperCase()).replace('actor', 'Actor').replace('actress', 'Actress');
}

function PersonRow({ t, role, onPress }: { t: Talent; role: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={s.personRow} onPress={onPress} testID={`person-${t.id}`}>
      <Avatar skin={t.avatarColor} hair={t.hairColor} size={64} />
      <View style={{ flex: 1, paddingHorizontal: 10 }}>
        <Text style={s.personName} numberOfLines={1}>{t.name}</Text>
        <Text style={s.personRole}>{role}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <View style={s.miniRow}>
          <View style={s.miniBox}><Text style={s.miniLabel}>SALARY</Text><Text style={s.miniVal}>{t.salary.toFixed(2)} M</Text></View>
        </View>
        <View style={s.miniRow}>
          <View style={s.miniBox}><Text style={s.miniLabel}>MOVIES</Text><Text style={s.miniVal}>{t.movies}</Text></View>
          <View style={s.miniBox}><Text style={s.miniLabel}>REVIEW</Text><Text style={s.miniVal}>{t.reviewAvg ? t.reviewAvg.toFixed(0) : '-'}</Text></View>
          <View style={s.miniBox}><Text style={s.miniLabel}>B.O.</Text><Text style={s.miniVal}>{t.totalBO.toFixed(2)} B</Text></View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  headerRow: { flexDirection: 'row', backgroundColor: T.cardDark, padding: 12 },
  title: { color: T.text, fontSize: 20, fontWeight: '900' },
  sub: { color: T.textDim, fontSize: 13, marginTop: 4 },
  statRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  studioPill: {
    borderWidth: 2, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6,
    backgroundColor: T.cardDark, alignItems: 'center', flex: 1,
  },
  studioPillLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  studioPillVal: { color: T.text, fontSize: 16, fontWeight: '800' },
  infoGrid: { flexDirection: 'row', gap: 8, padding: 8 },
  infoBtn: { backgroundColor: T.card, borderRadius: 8, padding: 10, flex: 1, borderWidth: 2, borderColor: T.border, alignItems: 'center' },
  infoLabel: { color: T.text, fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  infoVal: { color: T.textDim, fontSize: 13, marginTop: 2 },
  plot: { color: T.cardDark, fontSize: 13, fontStyle: 'italic', padding: 12, lineHeight: 18 },
  sequelBtn: { backgroundColor: T.cyan, marginHorizontal: 12, paddingVertical: 14, borderRadius: 8, alignItems: 'center', borderWidth: 2, borderColor: T.border },
  sequelTxt: { color: T.cardDark, fontWeight: '900', letterSpacing: 1 },
  personRow: { flexDirection: 'row', backgroundColor: T.cardDark, padding: 10, borderBottomWidth: 1, borderBottomColor: T.border, alignItems: 'center' },
  personName: { color: T.text, fontSize: 16, fontWeight: '800' },
  personRole: { color: T.textDim, fontSize: 12, fontStyle: 'italic' },
  miniRow: { flexDirection: 'row', gap: 4, marginTop: 2 },
  miniBox: { backgroundColor: T.card, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, borderWidth: 1, borderColor: T.border, alignItems: 'center' },
  miniLabel: { color: T.textMute, fontSize: 9, fontWeight: '700' },
  miniVal: { color: T.text, fontSize: 11, fontWeight: '800' },
});
