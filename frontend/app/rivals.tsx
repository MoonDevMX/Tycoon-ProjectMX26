import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar } from '../src/ui/components';
import { getRel, relLabel } from '../src/game/data';

export default function Rivals() {
  const router = useRouter();
  const { state } = useGame();
  if (!state) return null;

  // Sort rivals: friends first, then neutrals, then rivals (most extreme last on each side)
  const sortedRivals = [...state.rivals].sort((a, b) => {
    const sa = getRel(state.relationships, state.player.id, a.id);
    const sb = getRel(state.relationships, state.player.id, b.id);
    return sb - sa;
  });

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title={`Rival Studios · ${state.rivals.length}`} onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <FlatList
        data={sortedRivals}
        keyExtractor={r => r.id}
        contentContainerStyle={{ padding: 12 }}
        initialNumToRender={8}
        renderItem={({ item: r }) => {
          const fr = state.franchises.filter(f => f.studioId === r.id);
          const score = getRel(state.relationships, state.player.id, r.id);
          const lbl = relLabel(score);
          return (
            <View style={s.card}>
              <TouchableOpacity style={s.row} onPress={() => router.push(`/studio/${r.id}`)} testID={`rival-${r.id}`}>
                <View style={[s.logo, { backgroundColor: r.logoBg }]}>
                  <MaterialCommunityIcons name={r.logoIcon as any} size={32} color={T.yellow} />
                </View>
                <View style={{ flex: 1, paddingHorizontal: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={s.title} numberOfLines={1}>{r.name}</Text>
                    <View style={[s.relPill, { backgroundColor: lbl.color + '22', borderColor: lbl.color }]}>
                      <View style={[s.relDot, { backgroundColor: lbl.color }]} />
                      <Text style={[s.relTxt, { color: lbl.color }]}>{lbl.descriptor}</Text>
                    </View>
                  </View>
                  <Text style={s.sub}>★ {r.rating} · {r.releases} releases · {r.totalBO.toFixed(0)}B career</Text>
                  <Text style={s.subDim}>{score >= 0 ? '+' : ''}{score} relationship · {fr.length} franchises</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={24} color={T.textMute} />
              </TouchableOpacity>
              {fr.length > 0 && (
                <View style={s.fr}>
                  <Text style={s.frHeader}>Franchises (tap to license a crossover)</Text>
                  {fr.map(f => (
                    <TouchableOpacity
                      key={f.id}
                      style={s.frRow}
                      onPress={() => router.push(`/franchise/${f.id}`)}
                      testID={`rival-fr-${f.id}`}
                    >
                      <View style={[s.miniIcon, { backgroundColor: f.iconBg }]}>
                        <MaterialCommunityIcons name={f.iconKey as any} size={18} color="#fff" />
                      </View>
                      <Text style={s.frName} numberOfLines={1}>{f.name}</Text>
                      <Text style={s.frPop}>pop {f.popularity}</Text>
                      <MaterialCommunityIcons name="chevron-right" size={18} color={T.textMute} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  card: { backgroundColor: T.cardDark, borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 2, borderColor: T.border },
  row: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 56, height: 56, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: T.border },
  title: { color: T.text, fontSize: 17, fontWeight: '900', flexShrink: 1 },
  sub: { color: T.textDim, fontSize: 12, marginTop: 4 },
  subDim: { color: T.textMute, fontSize: 11, marginTop: 2, fontWeight: '700' },
  relPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, borderWidth: 1, gap: 4 },
  relDot: { width: 6, height: 6, borderRadius: 3 },
  relTxt: { fontWeight: '900', fontSize: 10 },
  fr: { marginTop: 10, borderTopWidth: 1, borderTopColor: T.border, paddingTop: 8 },
  frHeader: { color: T.textMute, fontSize: 11, fontWeight: '800', marginBottom: 6 },
  frRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.card, padding: 8, borderRadius: 8, marginBottom: 4, gap: 8 },
  miniIcon: { width: 28, height: 28, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  frName: { color: T.text, fontWeight: '800', flex: 1 },
  frPop: { color: T.cyan, fontWeight: '700', fontSize: 12 },
});
