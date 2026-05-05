import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, NeonStat } from '../src/ui/components';

export default function Rivals() {
  const router = useRouter();
  const { state } = useGame();
  if (!state) return null;

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Rival Studios" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <FlatList
        data={state.rivals}
        keyExtractor={r => r.id}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item: r }) => {
          const fr = state.franchises.filter(f => f.studioId === r.id);
          return (
            <View style={s.card}>
              <View style={s.row}>
                <View style={[s.logo, { backgroundColor: r.logoBg }]}>
                  <MaterialCommunityIcons name={r.logoIcon as any} size={32} color={T.yellow} />
                </View>
                <View style={{ flex: 1, paddingHorizontal: 10 }}>
                  <Text style={s.title}>{r.name}</Text>
                  <Text style={s.sub}>{r.releases} releases · {r.totalBO.toFixed(0)}B career</Text>
                </View>
              </View>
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
                    <Text style={s.frName}>{f.name}</Text>
                    <Text style={s.frPop}>pop {f.popularity}</Text>
                    <MaterialCommunityIcons name="chevron-right" size={18} color={T.textMute} />
                  </TouchableOpacity>
                ))}
              </View>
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
  title: { color: T.text, fontSize: 18, fontWeight: '900' },
  sub: { color: T.textDim, fontSize: 12, marginTop: 2 },
  fr: { marginTop: 10, borderTopWidth: 1, borderTopColor: T.border, paddingTop: 8 },
  frHeader: { color: T.textMute, fontSize: 11, fontWeight: '800', marginBottom: 6 },
  frRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.card, padding: 8, borderRadius: 8, marginBottom: 4, gap: 8 },
  miniIcon: { width: 28, height: 28, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  frName: { color: T.text, fontWeight: '800', flex: 1 },
  frPop: { color: T.cyan, fontWeight: '700', fontSize: 12 },
});
