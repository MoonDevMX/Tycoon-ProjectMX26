import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../../src/game/state';
import { T } from '../../src/ui/theme';
import { TopBar, IconTile, NeonStat, SectionHeader } from '../../src/ui/components';

export default function FranchiseDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useGame();
  if (!state) return null;
  const franchise = state.franchises.find(f => f.id === id);
  if (!franchise) return <View><Text>Not found</Text></View>;
  const movies = state.movies.filter(m => m.franchiseId === id).sort((a, b) => (a.releaseYear * 100 + a.releaseWeek) - (b.releaseYear * 100 + b.releaseWeek));
  const totalBO = movies.reduce((a, b) => a + b.boxOffice, 0);
  const own = franchise.studioId === state.player.id;
  const owner = own ? state.player : state.rivals.find(r => r.id === franchise.studioId);

  const make = (brand: 'Sequel' | 'Prequel' | 'Spinoff' | 'Crossover') => {
    if (!own) return;
    router.push({ pathname: '/create-movie', params: { brand, franchiseId: franchise.id } });
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Franchise" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={s.header}>
          <IconTile icon={franchise.iconKey} color={franchise.iconBg} size={120} />
          <View style={{ flex: 1, paddingLeft: 12 }}>
            <Text style={s.title}>{franchise.name}</Text>
            <Text style={s.sub}>{owner?.name}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <NeonStat label="POP" value={franchise.popularity} color={T.cyan} />
              <NeonStat label="FILMS" value={movies.length} color={T.yellow} />
            </View>
            <View style={{ flexDirection: 'row', marginTop: 8 }}>
              <NeonStat label="CAREER BO" value={`${totalBO.toFixed(2)} B`} color={T.magenta} />
            </View>
          </View>
        </View>

        {own ? (
          <>
            <SectionHeader title="Expand Franchise" />
            <View style={s.btns}>
              {(['Sequel', 'Prequel', 'Spinoff', 'Crossover'] as const).map(b => (
                <TouchableOpacity key={b} style={s.btn} onPress={() => make(b)} testID={`make-${b}`}>
                  <MaterialCommunityIcons
                    name={b === 'Sequel' ? 'plus-circle' : b === 'Prequel' ? 'history' : b === 'Spinoff' ? 'source-branch' : 'link-variant'}
                    size={24} color={T.cyan}
                  />
                  <Text style={s.btnT}>{b}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        ) : (
          <View style={[s.btns, { padding: 12 }]}>
            <TouchableOpacity
              style={[s.btn, { backgroundColor: T.cardDark, borderColor: T.magenta }]}
              onPress={() => router.push({ pathname: '/create-movie', params: { brand: 'Crossover', crossover: franchise.id } })}
              testID="license-crossover-btn"
            >
              <MaterialCommunityIcons name="handshake" size={24} color={T.magenta} />
              <Text style={[s.btnT, { color: T.text }]}>License Crossover</Text>
              <Text style={s.btnSub}>Use this franchise in a crossover with one of yours.</Text>
            </TouchableOpacity>
          </View>
        )}

        <SectionHeader title="Films" />
        {movies.map(m => (
          <TouchableOpacity key={m.id} style={s.movieRow} onPress={() => router.push(`/movie/${m.id}`)} testID={`f-movie-${m.id}`}>
            <IconTile icon={m.iconKey} color={m.iconBg} size={56} />
            <View style={{ flex: 1, paddingHorizontal: 10 }}>
              <Text style={s.movieTitle}>{m.title}</Text>
              <Text style={s.sub}>{m.brand} · Y{m.releaseYear || '-'} · {m.criticScore || '-'}/100</Text>
            </View>
            <Text style={[s.sub, { color: T.green }]}>{m.boxOffice.toFixed(2)}B</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  header: { flexDirection: 'row', backgroundColor: T.cardDark, padding: 12 },
  title: { color: T.text, fontSize: 22, fontWeight: '900' },
  sub: { color: T.textDim, fontSize: 13, marginTop: 2 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 },
  btn: { flexBasis: '47%', backgroundColor: T.card, borderRadius: 10, padding: 12, alignItems: 'center', borderWidth: 2, borderColor: T.border, gap: 4 },
  btnT: { color: T.text, fontWeight: '900', fontSize: 14 },
  btnSub: { color: T.textDim, fontSize: 11, textAlign: 'center' },
  movieRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 10, borderBottomWidth: 1, borderBottomColor: T.border },
  movieTitle: { color: T.text, fontWeight: '800', fontSize: 15 },
});
