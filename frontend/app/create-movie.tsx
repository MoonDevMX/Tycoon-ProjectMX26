import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, Avatar, IconTile } from '../src/ui/components';
import { GENRES, GENRE_ICON, PLOT_ARCS, RATINGS } from '../src/game/data';
import { Brand, Genre, MovieType, PlotArc, Rating, Role, Talent } from '../src/game/types';

type CastSlot = { role: Role; talentId?: string };

export default function CreateMovie() {
  const router = useRouter();
  const params = useLocalSearchParams<{ brand?: string; franchiseId?: string; parentId?: string; crossover?: string }>();
  const { state, createMovie } = useGame();
  const [type, setType] = useState<MovieType>('Action');
  const [genre, setGenre] = useState<Genre>('Action');
  const [arc, setArc] = useState<PlotArc>('Man in a Hole');
  const [rating, setRating] = useState<Rating>('PG-13');
  const [runtime, setRuntime] = useState<number>(120);
  const [marketing, setMarketing] = useState<number>(20);
  const [brand] = useState<Brand>((params.brand as Brand) || 'Original');
  const [franchiseId] = useState<string | undefined>(params.franchiseId || undefined);
  const [crossoverIds, setCrossoverIds] = useState<string[]>(params.crossover ? [params.crossover] : []);
  const [writerId, setWriterId] = useState<string | undefined>();
  const [directorId, setDirectorId] = useState<string | undefined>();
  const [cast, setCast] = useState<CastSlot[]>([
    { role: 'lead_actor' }, { role: 'lead_actress' }, { role: 'support_actor' }, { role: 'support_actress' },
  ]);
  const [picker, setPicker] = useState<{ kind: 'writer' | 'director' | 'cast' | 'crossover'; idx?: number } | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  if (!state) return null;

  const writer = state.talents.find(t => t.id === writerId);
  const director = state.talents.find(t => t.id === directorId);
  const castFilled = cast.filter(c => c.talentId);
  const allCastTalents = castFilled.map(c => state.talents.find(t => t.id === c.talentId)!).filter(Boolean);
  const totalSalaries = (writer?.salary || 0) + (director?.salary || 0) + allCastTalents.reduce((a, b) => a + b.salary, 0);
  const productionCost = +(totalSalaries * (runtime / 120) + 8).toFixed(2);
  const totalCost = +(productionCost + marketing).toFixed(2);

  const franchise = state.franchises.find(f => f.id === franchiseId);
  const playerOwnsFranchise = franchise?.studioId === state.player.id;

  const filteredTalents = (kind: 'writer' | 'director' | 'cast', role?: Role): Talent[] => {
    if (kind === 'writer') return state.talents.filter(t => t.role === 'writer');
    if (kind === 'director') return state.talents.filter(t => t.role === 'director');
    return state.talents.filter(t => t.role === role);
  };

  const submit = () => {
    if (!writerId || !directorId) { Alert.alert('Missing crew', 'Pick a writer and director.'); return; }
    if (castFilled.length < 2) { Alert.alert('Missing cast', 'Pick at least 2 cast members.'); return; }
    if (brand !== 'Original' && !franchiseId) { Alert.alert('Missing franchise', 'Choose a franchise for sequels/spinoffs.'); return; }
    const result = createMovie(state, {
      type, genre, plotArc: arc, rating, runtime, brand,
      franchiseId, parentMovieId: params.parentId,
      crossoverFranchiseIds: crossoverIds.length ? crossoverIds : undefined,
      writerId, directorId, cast: castFilled as { talentId: string; role: Role }[],
      marketingBudget: marketing,
    });
    if (result.error) { Alert.alert('Cannot start', result.error); return; }
    setShowSummary(false);
    Alert.alert('Production started', `${result.movie?.title} is in production.`);
    router.replace('/dashboard');
  };

  const Picker = (
    <Modal visible={!!picker} transparent animationType="slide" onRequestClose={() => setPicker(null)}>
      {picker ? (
      <View style={s.pickerWrap}>
        <View style={s.pickerCard}>
          <View style={s.pickerHeader}>
            <Text style={s.pickerTitle}>
              {picker?.kind === 'crossover' ? 'Pick Crossover Franchise' : `Pick ${picker?.kind === 'cast' ? prettyRole(cast[picker.idx!].role) : picker?.kind}`}
            </Text>
            <TouchableOpacity onPress={() => setPicker(null)}><MaterialCommunityIcons name="close" size={28} color="#fff" /></TouchableOpacity>
          </View>
          {picker?.kind === 'crossover' ? (
            <FlatList
              data={state.franchises.filter(f => f.studioId !== state.player.id || f.id !== franchiseId)}
              keyExtractor={f => f.id}
              renderItem={({ item }) => {
                const owner = item.studioId === state.player.id ? state.player : state.rivals.find(r => r.id === item.studioId)!;
                const fee = item.studioId === state.player.id ? 0 : +(item.popularity * 0.5).toFixed(2);
                const selected = crossoverIds.includes(item.id);
                return (
                  <TouchableOpacity
                    style={[s.fRow, selected && { borderColor: T.cyan, borderWidth: 2 }]}
                    onPress={() => {
                      if (fee > state.player.cash * 1000) { Alert.alert('Not enough cash', `License fee is ${fee.toFixed(1)}M`); return; }
                      setCrossoverIds(prev => selected ? prev.filter(x => x !== item.id) : [...prev, item.id]);
                    }}
                    testID={`crossover-${item.id}`}
                  >
                    <IconTile icon={item.iconKey} color={item.iconBg} size={48} />
                    <View style={{ flex: 1, paddingHorizontal: 10 }}>
                      <Text style={s.fName}>{item.name}</Text>
                      <Text style={s.fSub}>{owner?.name || '—'} · pop {item.popularity}</Text>
                      {fee > 0 ? <Text style={[s.fSub, { color: T.yellow }]}>License fee: {fee.toFixed(1)}M</Text> : <Text style={[s.fSub, { color: T.green }]}>Owned</Text>}
                    </View>
                    {selected ? <MaterialCommunityIcons name="check-circle" size={24} color={T.cyan} /> : null}
                  </TouchableOpacity>
                );
              }}
            />
          ) : (
            <FlatList
              data={filteredTalents(picker!.kind as any, picker?.kind === 'cast' ? cast[picker!.idx!].role : undefined).sort((a, b) => b.skill - a.skill)}
              keyExtractor={t => t.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={s.tRow}
                  onPress={() => {
                    if (picker!.kind === 'writer') setWriterId(item.id);
                    else if (picker!.kind === 'director') setDirectorId(item.id);
                    else if (picker!.kind === 'cast') {
                      const next = [...cast]; next[picker!.idx!] = { ...next[picker!.idx!], talentId: item.id }; setCast(next);
                    }
                    setPicker(null);
                  }}
                  testID={`talent-pick-${item.id}`}
                >
                  <Avatar skin={item.avatarColor} hair={item.hairColor} size={50} />
                  <View style={{ flex: 1, paddingHorizontal: 8 }}>
                    <Text style={s.tName}>{item.name}</Text>
                    <Text style={s.tSub}>Skill {item.skill} · Fame {item.fame}</Text>
                  </View>
                  <Text style={s.tSal}>{item.salary.toFixed(1)}M</Text>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </View>
      ) : null}
    </Modal>
  );

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Create Movie" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 100 }}>
        {/* Brand + franchise badge */}
        <View style={s.brandPill}>
          <MaterialCommunityIcons name={brand === 'Original' ? 'lightbulb-on' : 'star-circle'} color={T.green} size={20} />
          <Text style={s.brandTxt}>{brand}{franchise ? ` · ${franchise.name}` : ''}</Text>
        </View>

        <Text style={s.section}>Type</Text>
        <ChipRow items={GENRES} value={type} onChange={(v) => setType(v as MovieType)} testIDPrefix="type" />

        <Text style={s.section}>Genre</Text>
        <ChipRow items={GENRES} value={genre} onChange={(v) => setGenre(v as Genre)} testIDPrefix="genre" />

        <Text style={s.section}>Plot Arc</Text>
        <ChipRow items={PLOT_ARCS} value={arc} onChange={(v) => setArc(v as PlotArc)} testIDPrefix="arc" />

        <Text style={s.section}>Rating</Text>
        <ChipRow items={RATINGS} value={rating} onChange={(v) => setRating(v as Rating)} testIDPrefix="rating" />

        <Text style={s.section}>Runtime: {runtime} min</Text>
        <View style={s.btnRow}>
          {[90, 105, 120, 140, 160, 180].map(r => (
            <TouchableOpacity key={r} onPress={() => setRuntime(r)} style={[s.miniBtn, runtime === r && { backgroundColor: T.cyan }]} testID={`runtime-${r}`}>
              <Text style={[s.miniBtnT, runtime === r && { color: T.cardDark }]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.section}>Marketing Budget: {marketing}M</Text>
        <View style={s.btnRow}>
          {[5, 15, 25, 40, 60, 100].map(r => (
            <TouchableOpacity key={r} onPress={() => setMarketing(r)} style={[s.miniBtn, marketing === r && { backgroundColor: T.green }]} testID={`marketing-${r}`}>
              <Text style={[s.miniBtnT, marketing === r && { color: T.cardDark }]}>{r}M</Text>
            </TouchableOpacity>
          ))}
        </View>

        {brand !== 'Original' ? (
          <>
            <Text style={s.section}>Crossover Franchises (optional)</Text>
            <TouchableOpacity style={s.crewBtn} onPress={() => setPicker({ kind: 'crossover' })} testID="crossover-pick">
              <MaterialCommunityIcons name="link-variant" size={22} color={T.magenta} />
              <Text style={s.crewBtnT}>{crossoverIds.length ? `${crossoverIds.length} selected` : 'Add crossover franchise'}</Text>
            </TouchableOpacity>
          </>
        ) : null}

        <Text style={s.section}>Crew</Text>
        <CrewSlot label="WRITER" person={writer} onPress={() => setPicker({ kind: 'writer' })} testID="pick-writer" />
        <CrewSlot label="DIRECTOR" person={director} onPress={() => setPicker({ kind: 'director' })} testID="pick-director" />

        <Text style={s.section}>Cast</Text>
        {cast.map((c, i) => (
          <CrewSlot
            key={i}
            label={prettyRole(c.role).toUpperCase()}
            person={c.talentId ? state.talents.find(t => t.id === c.talentId) : undefined}
            onPress={() => setPicker({ kind: 'cast', idx: i })}
            testID={`pick-cast-${i}`}
          />
        ))}

        <View style={s.summary}>
          <Text style={s.sumLabel}>Production: {productionCost.toFixed(1)}M</Text>
          <Text style={s.sumLabel}>Marketing: {marketing.toFixed(1)}M</Text>
          <Text style={[s.sumLabel, { color: T.green, fontSize: 18 }]}>TOTAL: {totalCost.toFixed(1)}M</Text>
          <Text style={s.cash}>Cash on hand: {(state.player.cash * 1000).toFixed(0)}M</Text>
        </View>

        <TouchableOpacity style={s.go} onPress={submit} testID="confirm-create-btn">
          <Text style={s.goTxt}>START PRODUCTION</Text>
        </TouchableOpacity>
      </ScrollView>
      {Picker}
    </SafeAreaView>
  );
}

function ChipRow({ items, value, onChange, testIDPrefix }: { items: string[]; value: string; onChange: (v: string) => void; testIDPrefix: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
      {items.map(it => (
        <TouchableOpacity
          key={it}
          onPress={() => onChange(it)}
          style={[s.chip, value === it && { backgroundColor: T.cyan, borderColor: T.cyan }]}
          testID={`${testIDPrefix}-${it}`}
        >
          <Text style={[s.chipT, value === it && { color: T.cardDark }]}>{it}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

function CrewSlot({ label, person, onPress, testID }: { label: string; person?: Talent; onPress: () => void; testID?: string }) {
  return (
    <TouchableOpacity style={s.crewBtn} onPress={onPress} testID={testID}>
      {person ? <Avatar skin={person.avatarColor} hair={person.hairColor} size={48} /> : <MaterialCommunityIcons name="account-plus" size={32} color={T.cyan} />}
      <View style={{ flex: 1, paddingHorizontal: 10 }}>
        <Text style={[s.crewLbl, { color: T.cyan }]}>{label}</Text>
        <Text style={s.crewName} numberOfLines={1}>{person ? person.name : 'Tap to assign'}</Text>
        {person ? <Text style={s.crewSub}>Skill {person.skill} · {person.salary.toFixed(1)}M</Text> : null}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={T.textMute} />
    </TouchableOpacity>
  );
}

function prettyRole(r: string) {
  return r.replace('lead_', 'Leading ').replace('support_', 'Supporting ').replace('actor', 'Actor').replace('actress', 'Actress');
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  brandPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: T.cardDark, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 6, borderWidth: 2, borderColor: T.green },
  brandTxt: { color: T.text, fontWeight: '800', fontSize: 14 },
  section: { color: T.cardDark, fontWeight: '900', fontSize: 14, letterSpacing: 1, marginTop: 16, marginBottom: 6 },
  chip: { backgroundColor: T.cardDark, borderWidth: 2, borderColor: T.border, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20 },
  chipT: { color: T.text, fontWeight: '800', fontSize: 13 },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  miniBtn: { backgroundColor: T.cardDark, borderWidth: 2, borderColor: T.border, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  miniBtnT: { color: T.text, fontWeight: '800' },
  crewBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 10, borderRadius: 10, marginBottom: 8, borderWidth: 2, borderColor: T.border, gap: 4 },
  crewLbl: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  crewName: { color: T.text, fontWeight: '800', fontSize: 15 },
  crewSub: { color: T.textDim, fontSize: 12 },
  crewBtnT: { flex: 1, color: T.text, fontWeight: '800', paddingHorizontal: 8 },
  summary: { backgroundColor: T.cardDark, borderRadius: 10, padding: 14, marginTop: 16, borderWidth: 2, borderColor: T.border },
  sumLabel: { color: T.text, fontWeight: '800', fontSize: 14, marginVertical: 2 },
  cash: { color: T.green, fontSize: 12, marginTop: 6 },
  go: { backgroundColor: T.green, marginTop: 14, padding: 16, borderRadius: 10, alignItems: 'center', borderWidth: 3, borderColor: T.border },
  goTxt: { color: T.cardDark, fontWeight: '900', letterSpacing: 2, fontSize: 16 },
  pickerWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  pickerCard: { backgroundColor: T.bg, height: '80%', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 12 },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8 },
  pickerTitle: { color: T.cardDark, fontSize: 18, fontWeight: '900' },
  tRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 8, borderRadius: 8, marginBottom: 6 },
  tName: { color: T.text, fontWeight: '800' },
  tSub: { color: T.textDim, fontSize: 12 },
  tSal: { color: T.green, fontWeight: '800' },
  fRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 8, borderRadius: 8, marginBottom: 6, borderWidth: 1, borderColor: T.border },
  fName: { color: T.text, fontWeight: '800', fontSize: 15 },
  fSub: { color: T.textDim, fontSize: 12, marginTop: 2 },
});
