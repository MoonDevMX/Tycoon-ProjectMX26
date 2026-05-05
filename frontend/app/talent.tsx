import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, Avatar } from '../src/ui/components';
import { Role } from '../src/game/types';

const TABS: { key: Role | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'writer', label: 'Writers' },
  { key: 'director', label: 'Directors' },
  { key: 'lead_actor', label: 'Leading Actors' },
  { key: 'lead_actress', label: 'Leading Actresses' },
  { key: 'support_actor', label: 'Support Actors' },
  { key: 'support_actress', label: 'Support Actresses' },
];

export default function TalentScreen() {
  const router = useRouter();
  const { state } = useGame();
  const [tab, setTab] = useState<Role | 'all'>('all');
  const data = useMemo(() => {
    if (!state) return [];
    const arr = tab === 'all' ? state.talents : state.talents.filter(t => t.role === tab);
    return [...arr].sort((a, b) => b.skill - a.skill);
  }, [state, tab]);
  if (!state) return null;

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Talent Database" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <View>
        <FlatList
          horizontal
          data={TABS}
          keyExtractor={t => t.key}
          contentContainerStyle={{ padding: 8, gap: 6 }}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setTab(item.key)}
              style={[s.tab, tab === item.key && { backgroundColor: T.cyan, borderColor: T.cyan }]}
              testID={`tab-${item.key}`}
            >
              <Text style={[s.tabT, tab === item.key && { color: T.cardDark }]}>{item.label}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
      <FlatList
        data={data}
        keyExtractor={t => t.id}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.row} onPress={() => router.push(`/talent/${item.id}`)} testID={`talent-${item.id}`}>
            <Avatar skin={item.avatarColor} hair={item.hairColor} size={56} />
            <View style={{ flex: 1, paddingHorizontal: 10 }}>
              <Text style={s.name}>{item.name}</Text>
              <Text style={s.sub}>{prettyRole(item.role)} · Skill {item.skill} · Fame {item.fame}</Text>
            </View>
            <Text style={s.salary}>{item.salary.toFixed(1)}M</Text>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

function prettyRole(r: string) {
  return r.replace('lead_', 'Leading ').replace('support_', 'Support ').replace('actor', 'Actor').replace('actress', 'Actress').replace('writer', 'Writer').replace('director', 'Director');
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  tab: { backgroundColor: T.cardDark, borderWidth: 2, borderColor: T.border, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16 },
  tabT: { color: T.text, fontWeight: '800', fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 10, borderRadius: 10, marginBottom: 8, borderWidth: 2, borderColor: T.border },
  name: { color: T.text, fontWeight: '800', fontSize: 15 },
  sub: { color: T.textDim, fontSize: 12, marginTop: 2 },
  salary: { color: T.green, fontWeight: '800' },
});
