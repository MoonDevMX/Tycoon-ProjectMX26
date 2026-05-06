import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, Avatar } from '../src/ui/components';
import { ColorTrait, Gender } from '../src/game/types';
import { COLORS, COLOR_HEX, COLOR_LABEL } from '../src/game/data';

type RoleFilter = 'all' | 'writer' | 'director' | 'leading' | 'supporting';
type AgeBand = 'any' | 'young' | 'mid' | 'veteran';
type StarBand = 'any' | 'top' | 'mid' | 'rising';
type SortKey = 'skill' | 'fame' | 'salary' | 'age';

const ROLE_OPTS: { key: RoleFilter; label: string }[] = [
  { key: 'all', label: 'All Roles' },
  { key: 'writer', label: 'Writers' },
  { key: 'director', label: 'Directors' },
  { key: 'leading', label: 'Leading' },
  { key: 'supporting', label: 'Supporting' },
];
const GENDER_OPTS: { key: 'any' | Gender; label: string }[] = [
  { key: 'any', label: 'Any Gender' },
  { key: 'male', label: 'Male' },
  { key: 'female', label: 'Female' },
];
const AGE_OPTS: { key: AgeBand; label: string }[] = [
  { key: 'any', label: 'Any Age' },
  { key: 'young', label: '22-35' },
  { key: 'mid', label: '36-55' },
  { key: 'veteran', label: '56+' },
];
const STAR_OPTS: { key: StarBand; label: string }[] = [
  { key: 'any', label: 'Any Star Power' },
  { key: 'top', label: 'A-List 70+' },
  { key: 'mid', label: 'Mid 40-69' },
  { key: 'rising', label: 'Rising <40' },
];
const SORT_OPTS: { key: SortKey; label: string }[] = [
  { key: 'skill', label: 'Skill ↓' },
  { key: 'fame', label: 'Fame ↓' },
  { key: 'salary', label: 'Salary ↓' },
  { key: 'age', label: 'Age ↑' },
];

function matchRole(t: { role: string }, key: RoleFilter): boolean {
  if (key === 'all') return true;
  if (key === 'writer') return t.role === 'writer';
  if (key === 'director') return t.role === 'director';
  if (key === 'leading') return t.role === 'lead_actor' || t.role === 'lead_actress';
  if (key === 'supporting') return t.role === 'support_actor' || t.role === 'support_actress';
  return true;
}

function prettyRole(r: string) {
  return r.replace('lead_', 'Leading ').replace('support_', 'Support ').replace('actor', 'Actor').replace('actress', 'Actress').replace('writer', 'Writer').replace('director', 'Director');
}

export default function TalentScreen() {
  const router = useRouter();
  const { state } = useGame();

  const [role, setRole] = useState<RoleFilter>('all');
  const [gender, setGender] = useState<'any' | Gender>('any');
  const [color, setColor] = useState<'any' | ColorTrait>('any');
  const [ageBand, setAgeBand] = useState<AgeBand>('any');
  const [starBand, setStarBand] = useState<StarBand>('any');
  const [sortKey, setSortKey] = useState<SortKey>('skill');
  const [search, setSearch] = useState('');

  const data = useMemo(() => {
    if (!state) return [];
    let arr = state.talents.filter(t => !t.retired);
    arr = arr.filter(t => matchRole(t, role));
    if (gender !== 'any') arr = arr.filter(t => t.gender === gender);
    if (color !== 'any') arr = arr.filter(t => t.colorTrait === color);
    if (ageBand !== 'any') {
      if (ageBand === 'young') arr = arr.filter(t => t.age >= 22 && t.age <= 35);
      else if (ageBand === 'mid') arr = arr.filter(t => t.age >= 36 && t.age <= 55);
      else arr = arr.filter(t => t.age >= 56);
    }
    if (starBand !== 'any') {
      if (starBand === 'top') arr = arr.filter(t => t.fame >= 70);
      else if (starBand === 'mid') arr = arr.filter(t => t.fame >= 40 && t.fame < 70);
      else arr = arr.filter(t => t.fame < 40);
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      arr = arr.filter(t => t.name.toLowerCase().includes(q));
    }
    arr = [...arr].sort((a, b) => {
      if (sortKey === 'skill') return b.skill - a.skill;
      if (sortKey === 'fame') return b.fame - a.fame;
      if (sortKey === 'salary') return b.salary - a.salary;
      return a.age - b.age;
    });
    return arr;
  }, [state, role, gender, color, ageBand, starBand, sortKey, search]);

  if (!state) return null;

  const totalCount = state.talents.filter(t => !t.retired).length;

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Talent Database" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <View style={s.searchWrap}>
        <TextInput
          style={s.search}
          placeholder="Search by name…"
          placeholderTextColor={T.textDim}
          value={search}
          onChangeText={setSearch}
          testID="talent-search"
        />
        <Text style={s.count}>{data.length} / {totalCount}</Text>
      </View>

      <ScrollView style={s.filterStrip} contentContainerStyle={{ paddingVertical: 4 }} showsVerticalScrollIndicator={false}>
        <FilterRow opts={ROLE_OPTS} value={role} onChange={setRole} testIdPrefix="role" />
        <FilterRow opts={GENDER_OPTS} value={gender} onChange={setGender} testIdPrefix="gender" />
        <ColorRow color={color} onChange={setColor} />
        <FilterRow opts={AGE_OPTS} value={ageBand} onChange={setAgeBand} testIdPrefix="age" />
        <FilterRow opts={STAR_OPTS} value={starBand} onChange={setStarBand} testIdPrefix="star" />
        <FilterRow opts={SORT_OPTS} value={sortKey} onChange={setSortKey} testIdPrefix="sort" accent={T.cyan} />
      </ScrollView>

      <FlatList
        data={data}
        keyExtractor={t => t.id}
        contentContainerStyle={{ padding: 12 }}
        initialNumToRender={20}
        windowSize={12}
        removeClippedSubviews
        renderItem={({ item }) => (
          <TouchableOpacity style={s.row} onPress={() => router.push(`/talent/${item.id}`)} testID={`talent-${item.id}`}>
            <Avatar skin={item.avatarColor} hair={item.hairColor} size={56} />
            <View style={{ flex: 1, paddingHorizontal: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={s.name} numberOfLines={1}>{item.name}</Text>
                <View style={[s.dot, { backgroundColor: COLOR_HEX[item.colorTrait] }]} />
              </View>
              <Text style={s.sub}>{prettyRole(item.role)} · {item.gender === 'female' ? 'F' : 'M'} · Age {item.age}</Text>
              <Text style={s.sub2}>Skill {item.skill} · Fame {item.fame}</Text>
            </View>
            <Text style={s.salary}>{item.salary.toFixed(1)}M</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={(
          <View style={{ padding: 24 }}>
            <Text style={{ color: T.textDim, textAlign: 'center' }}>No talents match these filters.</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function FilterRow<K extends string>({ opts, value, onChange, testIdPrefix, accent }: { opts: { key: K; label: string }[]; value: K; onChange: (k: K) => void; testIdPrefix: string; accent?: string }) {
  const hi = accent || T.yellow;
  return (
    <FlatList
      horizontal
      data={opts}
      keyExtractor={o => o.key}
      contentContainerStyle={{ paddingHorizontal: 8, gap: 6, paddingVertical: 4 }}
      showsHorizontalScrollIndicator={false}
      renderItem={({ item }) => (
        <TouchableOpacity
          onPress={() => onChange(item.key)}
          style={[s.chip, value === item.key && { backgroundColor: hi, borderColor: hi }]}
          testID={`${testIdPrefix}-${item.key}`}
        >
          <Text style={[s.chipT, value === item.key && { color: T.cardDark }]}>{item.label}</Text>
        </TouchableOpacity>
      )}
    />
  );
}

function ColorRow({ color, onChange }: { color: 'any' | ColorTrait; onChange: (c: 'any' | ColorTrait) => void }) {
  const items: ('any' | ColorTrait)[] = ['any', ...COLORS];
  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={c => c}
      contentContainerStyle={{ paddingHorizontal: 8, gap: 6, paddingVertical: 4 }}
      showsHorizontalScrollIndicator={false}
      renderItem={({ item }) => {
        const active = color === item;
        const isAny = item === 'any';
        const bg = active ? (isAny ? T.yellow : COLOR_HEX[item as ColorTrait]) : T.cardDark;
        const border = active ? bg : T.border;
        return (
          <TouchableOpacity
            onPress={() => onChange(item)}
            style={[s.chip, { backgroundColor: bg, borderColor: border, flexDirection: 'row', alignItems: 'center', gap: 6 }]}
            testID={`color-${item}`}
          >
            {!isAny && <View style={[s.dot, { backgroundColor: active ? T.cardDark : COLOR_HEX[item as ColorTrait] }]} />}
            <Text style={[s.chipT, active && { color: T.cardDark }]}>{isAny ? 'Any Color' : COLOR_LABEL[item as ColorTrait]}</Text>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  searchWrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, gap: 8 },
  search: { flex: 1, backgroundColor: T.cardDark, borderWidth: 2, borderColor: T.border, color: T.text, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, fontSize: 14 },
  count: { color: T.textDim, fontWeight: '700', fontSize: 12, minWidth: 56, textAlign: 'right' },
  filterStrip: { maxHeight: 220 },
  chip: { backgroundColor: T.cardDark, borderWidth: 2, borderColor: T.border, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16 },
  chipT: { color: T.text, fontWeight: '800', fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 10, borderRadius: 10, marginBottom: 8, borderWidth: 2, borderColor: T.border },
  name: { color: T.text, fontWeight: '800', fontSize: 15, flexShrink: 1 },
  sub: { color: T.textDim, fontSize: 12, marginTop: 2 },
  sub2: { color: T.textDim, fontSize: 11, marginTop: 1 },
  salary: { color: T.green, fontWeight: '800' },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
