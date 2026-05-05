import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, IconTile } from '../src/ui/components';

export default function Movies() {
  const router = useRouter();
  const { state } = useGame();
  const [q, setQ] = useState('');

  const playerMovies = useMemo(() => {
    if (!state) return [];
    let arr = state.movies.filter(m => m.studioId === state.player.id);
    if (q) arr = arr.filter(m => m.title.toLowerCase().includes(q.toLowerCase()));
    return arr.sort((a, b) => b.releaseYear * 100 + b.releaseWeek - (a.releaseYear * 100 + a.releaseWeek));
  }, [state, q]);

  if (!state) return null;

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Movie Database" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <View style={s.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={20} color={T.textMute} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search your movies"
          placeholderTextColor={T.textMute}
          style={s.searchInput}
          testID="movies-search"
        />
      </View>
      {playerMovies.length === 0 ? (
        <View style={s.empty}>
          <MaterialCommunityIcons name="filmstrip-off" size={64} color={T.textMute} />
          <Text style={s.emptyTxt}>No movies yet. Create your first.</Text>
          <TouchableOpacity style={s.cta} onPress={() => router.push('/create-movie')} testID="empty-create-btn">
            <Text style={s.ctaTxt}>Create Movie</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={playerMovies}
          keyExtractor={m => m.id}
          contentContainerStyle={{ padding: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={s.row} onPress={() => router.push(`/movie/${item.id}`)} testID={`movie-${item.id}`}>
              <IconTile icon={item.iconKey} color={item.iconBg} size={64} />
              <View style={{ flex: 1, paddingHorizontal: 12 }}>
                <Text style={s.title} numberOfLines={1}>{item.title}</Text>
                <Text style={s.sub}>{item.brand} · {item.genre} · {item.runtime}m</Text>
                {item.status === 'production' ? (
                  <Text style={[s.tag, { color: T.orange }]}>In production · {item.weeksToRelease}w</Text>
                ) : (
                  <Text style={[s.tag, { color: T.green }]}>Released · {item.criticScore}/100 · {(item.boxOffice * 1000).toFixed(0)}M</Text>
                )}
              </View>
              <MaterialCommunityIcons name="chevron-right" size={28} color={T.textMute} />
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, paddingHorizontal: 14, paddingVertical: 10, gap: 8, borderBottomWidth: 2, borderBottomColor: T.border },
  searchInput: { flex: 1, color: T.text, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 10, borderRadius: 10, marginBottom: 8, borderWidth: 2, borderColor: T.border },
  title: { color: T.text, fontSize: 16, fontWeight: '800' },
  sub: { color: T.textDim, fontSize: 12, marginTop: 2 },
  tag: { fontSize: 12, fontWeight: '800', marginTop: 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTxt: { color: T.cardDark, fontSize: 16, marginTop: 12, fontWeight: '700' },
  cta: { marginTop: 16, backgroundColor: T.green, paddingVertical: 12, paddingHorizontal: 28, borderRadius: 10, borderWidth: 2, borderColor: T.border },
  ctaTxt: { color: T.cardDark, fontWeight: '900', fontSize: 16 },
});
