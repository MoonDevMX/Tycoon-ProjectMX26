import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, Alert, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, Avatar, IconTile } from '../src/ui/components';
import { GENRES, PLOT_ARCS, RATINGS, COLOR_HEX, dealTerms, holidayFor, computeChemistryBonus, contractTerms, negotiationAcceptance, MONTH_NAMES, monthOf, WEEKS_PER_YEAR, effectiveSkillFor } from '../src/game/data';
import { Brand, ContractKind, DealType, Genre, MovieType, PlotArc, Rating, Role, Talent, ColorTrait } from '../src/game/types';
import { talentAvailability } from '../src/game/sim';

type CastSlot = { role: Role; talentId?: string; dealType: DealType; contractKind: ContractKind };
type PickerKind = 'writer' | 'director' | 'cast' | 'crossover';
type PickerState = { kind: PickerKind; idx?: number };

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
  const [brand, setBrand] = useState<Brand>((params.brand as Brand) || 'Original');
  const [franchiseId] = useState<string | undefined>(params.franchiseId || undefined);
  const [crossoverIds, setCrossoverIds] = useState<string[]>(params.crossover ? [params.crossover] : []);
  const [writerId, setWriterId] = useState<string | undefined>();
  const [directorId, setDirectorId] = useState<string | undefined>();
  const [customTitle, setCustomTitle] = useState('');
  const [customFranchiseName, setCustomFranchiseName] = useState('');
  // Target release date — defaults to "as soon as production wraps" (null)
  const [targetWeek, setTargetWeek] = useState<number | null>(null);
  const [targetYear, setTargetYear] = useState<number | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [cast, setCast] = useState<CastSlot[]>([
    { role: 'lead_actor', dealType: 'middle', contractKind: 'single' },
    { role: 'lead_actor', dealType: 'middle', contractKind: 'single' },
    { role: 'support_actor', dealType: 'middle', contractKind: 'single' },
    { role: 'support_actor', dealType: 'middle', contractKind: 'single' },
    { role: 'support_actor', dealType: 'middle', contractKind: 'single' },
    { role: 'support_actor', dealType: 'middle', contractKind: 'single' },
  ]);
  const [castRoleNames, setCastRoleNames] = useState<string[]>(['', '', '', '', '', '']);
  const [castDescriptions, setCastDescriptions] = useState<string[]>(['', '', '', '', '', '']);
  const [picker, setPicker] = useState<PickerState | null>(null);

  if (!state) return null;

  const writer = state.talents.find(t => t.id === writerId);
  const director = state.talents.find(t => t.id === directorId);
  const castFilled = cast.filter(c => c.talentId);
  const allCastTalents = castFilled.map(c => state.talents.find(t => t.id === c.talentId)!).filter(Boolean);

  // Compute cast deal salaries with contract multiplier
  const castDealSums = castFilled.reduce((acc, c) => {
    const t = state.talents.find(tt => tt.id === c.talentId);
    if (!t) return acc;
    const dt = dealTerms(t.salary, c.dealType);
    return acc + dt.salary * contractTerms(c.contractKind).multiplier;
  }, 0);
  const totalSalaries = (writer?.salary || 0) + (director?.salary || 0) + castDealSums;
  const productionCost = +(totalSalaries * (runtime / 120) + 8).toFixed(2);
  const totalCost = +(productionCost + marketing).toFixed(2);

  // CHEMISTRY — talent-to-talent color matching across writer + director + cast
  const chemColors = [writer?.colorTrait, director?.colorTrait, ...allCastTalents.map(t => t.colorTrait)].filter(Boolean) as ColorTrait[];
  const chemBonus = computeChemistryBonus(chemColors);
  const chemPct = Math.round(chemBonus * 100);

  // Compute earliest possible release based on filming weeks.
  const filmingWeeks = Math.max(2, Math.round(runtime / 30) + 2);
  // Effective release week — target if user picked, else earliest.
  let effW = state.week + filmingWeeks; let effY = state.year;
  while (effW > WEEKS_PER_YEAR) { effW -= WEEKS_PER_YEAR; effY += 1; }
  if (targetWeek && targetYear) {
    const tgtTotalWeeks = (targetYear - state.year) * WEEKS_PER_YEAR + targetWeek;
    const earliestTotal = state.week + filmingWeeks;
    if (tgtTotalWeeks >= earliestTotal) { effW = targetWeek; effY = targetYear; }
  }
  const releaseWk = effW;
  const releaseHol = holidayFor(releaseWk);

  const franchise = state.franchises.find(f => f.id === franchiseId);
  // Fatigue check
  let fatigueWeeks = 0;
  if (franchise && franchise.lastReleasedYear > 0) {
    fatigueWeeks = (state.year - franchise.lastReleasedYear) * 48 + (state.week - franchise.lastReleasedWeek);
  }
  const fatigueRisk = brand !== 'Original' && franchise && fatigueWeeks > 0 && fatigueWeeks < 48;

  // Filter cast picker — show only AVAILABLE talents (not retired, not in production, not in cooldown).
  // Talents under contract with another studio are also excluded; mine + free agents are shown.
  const filteredTalents = (kind: 'writer' | 'director' | 'cast', _role?: Role): Talent[] => {
    const isAvailable = (t: Talent) => {
      const av = talentAvailability(t, state.week, state.year);
      if (!av.available) return false;
      // Exclude talents under contract with OTHER studios; mine + free agents OK
      if (t.underContract && t.underContract.studioId !== state.player.id) return false;
      return true;
    };
    if (kind === 'writer') return state.talents.filter(t => t.role === 'writer' && isAvailable(t));
    if (kind === 'director') return state.talents.filter(t => t.role === 'director' && isAvailable(t));
    // cast: any actor/actress role
    return state.talents.filter(t => (t.role === 'lead_actor' || t.role === 'lead_actress' || t.role === 'support_actor' || t.role === 'support_actress') && isAvailable(t));
  };

  const submit = () => {
    if (!writerId || !directorId) { Alert.alert('Missing crew', 'Pick a writer and director.'); return; }
    if (castFilled.length < 2) { Alert.alert('Missing cast', 'Pick at least 2 cast members.'); return; }
    if (brand !== 'Original' && !franchiseId) { Alert.alert('Missing franchise', 'Choose a franchise for sequels/spinoffs.'); return; }
    const result = createMovie(state, {
      title: customTitle || undefined,
      franchiseName: customFranchiseName || undefined,
      type, genre, plotArc: arc, rating, runtime, brand,
      franchiseId, parentMovieId: params.parentId,
      crossoverFranchiseIds: crossoverIds.length ? crossoverIds : undefined,
      writerId, directorId,
      cast: castFilled.map((c, idx) => {
        const slotIdx = cast.findIndex(cc => cc.talentId === c.talentId && cc.role === c.role);
        return { talentId: c.talentId!, role: c.role, dealType: c.dealType, contractKind: c.contractKind, roleName: castRoleNames[slotIdx >= 0 ? slotIdx : idx], roleDescription: castDescriptions[slotIdx >= 0 ? slotIdx : idx] };
      }),
      marketingBudget: marketing,
      targetReleaseWeek: targetWeek || undefined,
      targetReleaseYear: targetYear || undefined,
    });
    if (result.error) { Alert.alert('Cannot start', result.error); return; }
    Alert.alert('Production started', `${result.movie?.title} is in production.`);
    router.replace('/dashboard');
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Create Movie" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 100 }} keyboardShouldPersistTaps="handled">
          <View style={s.brandPill}>
            <MaterialCommunityIcons name={brand === 'Original' ? 'lightbulb-on' : 'star-circle'} color={T.green} size={20} />
            <Text style={s.brandTxt}>{brand}{franchise ? ` · ${franchise.name}` : ''}</Text>
          </View>

          {/* Brand selector — switch between Sequel/Prequel/Spinoff/Crossover when a franchise is set */}
          {franchiseId ? (
            <View style={s.brandRow}>
              {(['Sequel', 'Prequel', 'Spinoff', 'Crossover'] as Brand[]).map(b => (
                <TouchableOpacity
                  key={b}
                  onPress={() => setBrand(b)}
                  style={[s.brandChip, brand === b && { backgroundColor: T.cyan, borderColor: T.cyan }]}
                  testID={`brand-${b}`}
                >
                  <Text style={[s.brandChipT, brand === b && { color: T.cardDark }]}>{b}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          <Text style={s.section}>Movie Title (optional)</Text>
          <TextInput
            value={customTitle} onChangeText={setCustomTitle}
            placeholder={brand === 'Original' ? 'Auto-generate from franchise' : `Auto: ${franchise?.name || ''} continuation`}
            placeholderTextColor={T.textMute} style={s.input} maxLength={48}
            testID="movie-title-input"
          />

          {brand === 'Original' ? (
            <>
              <Text style={s.section}>New Franchise Name (optional)</Text>
              <TextInput
                value={customFranchiseName} onChangeText={setCustomFranchiseName}
                placeholder="Auto-generate"
                placeholderTextColor={T.textMute} style={s.input} maxLength={36}
                testID="franchise-name-input"
              />
            </>
          ) : null}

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

          {/* Release Calendar — pick exact release week, with holidays highlighted */}
          <Text style={s.section}>Target Release Date</Text>
          <TouchableOpacity style={s.crewBtn} onPress={() => setShowCalendar(v => !v)} testID="open-calendar">
            <MaterialCommunityIcons name="calendar-month" size={22} color={T.yellow} />
            <View style={{ flex: 1, paddingHorizontal: 10 }}>
              <Text style={[s.crewLbl, { color: T.yellow }]}>RELEASE WEEK</Text>
              <Text style={s.crewName}>
                {targetWeek && targetYear
                  ? `Y${targetYear} · ${monthOf(targetWeek).name} W${monthOf(targetWeek).weekInMonth} (Week ${targetWeek})`
                  : `Auto: Y${effY} · ${monthOf(effW).name} W${monthOf(effW).weekInMonth}`}
              </Text>
              <Text style={s.crewSub}>
                Filming needs ≥ {filmingWeeks} weeks. {releaseHol ? `🎉 ${releaseHol.name} +${Math.round((releaseHol.mult - 1) * 100)}%` : 'No holiday boost'}
              </Text>
            </View>
            <MaterialCommunityIcons name={showCalendar ? 'chevron-up' : 'chevron-down'} size={24} color={T.textMute} />
          </TouchableOpacity>
          {showCalendar && (
            <View style={s.calendarPanel}>
              <Text style={s.calHint}>Tap a week to schedule the release. Earliest release is week {filmingWeeks} from now.</Text>
              {[0, 1].map(yearOffset => {
                const yr = state.year + yearOffset;
                return (
                  <View key={yr} style={s.calYear}>
                    <Text style={s.calYearLabel}>Year {yr}</Text>
                    <View style={s.calGrid}>
                      {Array.from({ length: WEEKS_PER_YEAR }, (_, i) => i + 1).map(wk => {
                        // Total weeks from now
                        const totalFromNow = (yr - state.year) * WEEKS_PER_YEAR + (wk - state.week);
                        const tooEarly = totalFromNow < filmingWeeks;
                        const isPast = totalFromNow < 1;
                        const hol = holidayFor(wk);
                        const isSelected = targetWeek === wk && targetYear === yr;
                        const isAuto = !targetWeek && wk === effW && yr === effY;
                        return (
                          <TouchableOpacity
                            key={wk}
                            disabled={tooEarly || isPast}
                            onPress={() => { setTargetWeek(wk); setTargetYear(yr); }}
                            style={[
                              s.calCell,
                              hol && s.calCellHoliday,
                              isSelected && s.calCellSelected,
                              isAuto && !isSelected && s.calCellAuto,
                              (tooEarly || isPast) && s.calCellDisabled,
                            ]}
                            testID={`cal-${yr}-${wk}`}
                          >
                            <Text style={[s.calCellTxt, hol && { color: T.yellow }, isSelected && { color: T.cardDark }]}>{wk}</Text>
                            {hol ? <Text style={s.calCellHol}>×{hol.mult}</Text> : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
              {targetWeek && (
                <TouchableOpacity style={s.calClear} onPress={() => { setTargetWeek(null); setTargetYear(null); }} testID="cal-clear">
                  <Text style={{ color: T.orange, fontWeight: '800' }}>Clear (auto-release)</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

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
          {cast.map((c, i) => {
            const t = c.talentId ? state.talents.find(tt => tt.id === c.talentId) : undefined;
            const baseTerms = t ? dealTerms(t.salary, c.dealType) : null;
            const negotiation = t && baseTerms ? negotiationAcceptance(t.salary, baseTerms, c.dealType, t.fame) : null;
            return (
              <View key={i} style={s.castWrap}>
                <View style={s.roleTypeRow}>
                  <TouchableOpacity
                    style={[s.miniBtn, c.role === 'lead_actor' && { backgroundColor: T.cyan }]}
                    onPress={() => { const next = [...cast]; next[i] = { ...next[i], role: 'lead_actor' }; setCast(next); }}
                    testID={`cast-${i}-lead`}
                  ><Text style={[s.miniBtnT, c.role === 'lead_actor' && { color: T.cardDark }]}>Leading</Text></TouchableOpacity>
                  <TouchableOpacity
                    style={[s.miniBtn, c.role === 'support_actor' && { backgroundColor: T.cyan }]}
                    onPress={() => { const next = [...cast]; next[i] = { ...next[i], role: 'support_actor' }; setCast(next); }}
                    testID={`cast-${i}-support`}
                  ><Text style={[s.miniBtnT, c.role === 'support_actor' && { color: T.cardDark }]}>Supporting</Text></TouchableOpacity>
                  <Text style={[s.crewLbl, { color: T.cyan, paddingHorizontal: 8 }]}>CAST {i + 1}</Text>
                </View>
                <CrewSlot
                  label={(c.role === 'lead_actor' ? 'LEADING' : 'SUPPORTING') + ` SLOT ${i + 1}`}
                  person={t} onPress={() => setPicker({ kind: 'cast', idx: i })}
                  testID={`pick-cast-${i}`}
                  rightExtra={t ? <Text style={[s.colorTag, { backgroundColor: COLOR_HEX[t.colorTrait] }]}>{t.colorTrait[0].toUpperCase()}</Text> : null}
                />
                {t ? (
                  <>
                    <TextInput
                      placeholder="Character / role name (optional)"
                      placeholderTextColor={T.textMute}
                      value={castRoleNames[i]}
                      onChangeText={(v) => { const next = [...castRoleNames]; next[i] = v; setCastRoleNames(next); }}
                      style={s.smallInput}
                      maxLength={40}
                      testID={`rolename-${i}`}
                    />
                    <TextInput
                      placeholder="Character description (optional)"
                      placeholderTextColor={T.textMute}
                      value={castDescriptions[i]}
                      onChangeText={(v) => { const next = [...castDescriptions]; next[i] = v; setCastDescriptions(next); }}
                      style={[s.smallInput, { minHeight: 40 }]}
                      multiline maxLength={120}
                      testID={`roledesc-${i}`}
                    />
                    <View style={s.dealRow}>
                      {(['actor_favored', 'middle', 'studio_favored'] as DealType[]).map(d => (
                        <TouchableOpacity
                          key={d}
                          onPress={() => { const next = [...cast]; next[i] = { ...next[i], dealType: d }; setCast(next); }}
                          style={[s.dealBtn, c.dealType === d && { backgroundColor: T.cyan, borderColor: T.cyan }]}
                          testID={`deal-${i}-${d}`}
                        >
                          <Text style={[s.dealLbl, c.dealType === d && { color: T.cardDark }]}>{d === 'actor_favored' ? 'Actor +' : d === 'studio_favored' ? 'Studio -' : 'Middle'}</Text>
                          <Text style={[s.dealSub, c.dealType === d && { color: T.cardDark }]}>{dealTerms(t.salary, d).salary.toFixed(1)}M · {dealTerms(t.salary, d).boPercent}%</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={s.dealRow}>
                      {(['single', 'pack3', 'hold5y'] as ContractKind[]).map(ck => (
                        <TouchableOpacity
                          key={ck}
                          onPress={() => { const next = [...cast]; next[i] = { ...next[i], contractKind: ck }; setCast(next); }}
                          style={[s.dealBtn, c.contractKind === ck && { backgroundColor: T.yellow, borderColor: T.yellow }]}
                          testID={`contract-${i}-${ck}`}
                        >
                          <Text style={[s.dealLbl, c.contractKind === ck && { color: T.cardDark }]}>{ck === 'single' ? 'Single' : ck === 'pack3' ? '3-Pack' : '5-Yr'}</Text>
                          <Text style={[s.dealSub, c.contractKind === ck && { color: T.cardDark }]}>×{contractTerms(ck).multiplier}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    {negotiation ? (
                      <View style={s.negRow}>
                        <Text style={[s.negTxt, { color: negotiation.chance >= 0.6 ? T.green : negotiation.chance >= 0.35 ? T.yellow : T.red }]}>
                          Negotiation: {negotiation.reason} ({Math.round(negotiation.chance * 100)}% chance)
                        </Text>
                      </View>
                    ) : null}
                  </>
                ) : null}
              </View>
            );
          })}

          {/* Compatibility & Risk panel */}
          <View style={s.compatPanel}>
            <View style={s.compatRow}>
              <MaterialCommunityIcons name="account-multiple-check" size={18} color={T.green} />
              <Text style={s.compatLbl}>Cast Chemistry (color match)</Text>
              <Text style={[s.compatVal, { color: chemPct >= 25 ? T.green : chemPct >= 10 ? T.yellow : T.orange }]}>+{chemPct}%</Text>
            </View>
            <View style={s.chemDots}>
              {chemColors.map((c, i) => (
                <View key={i} style={[s.chemDot, { backgroundColor: COLOR_HEX[c] }]} />
              ))}
            </View>
            {releaseHol ? (
              <View style={s.compatRow}>
                <MaterialCommunityIcons name="calendar-star" size={18} color={T.yellow} />
                <Text style={s.compatLbl}>Releases on {releaseHol.name}</Text>
                <Text style={[s.compatVal, { color: T.green }]}>+{Math.round((releaseHol.mult - 1) * 100)}%</Text>
              </View>
            ) : null}
            {fatigueRisk ? (
              <View style={s.compatRow}>
                <MaterialCommunityIcons name="alert" size={18} color={T.red} />
                <Text style={s.compatLbl}>Franchise Fatigue Risk ({fatigueWeeks}w since last)</Text>
                <Text style={[s.compatVal, { color: T.red }]}>-{Math.round(30 * (1 - fatigueWeeks / 48))}%</Text>
              </View>
            ) : null}
          </View>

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
      </KeyboardAvoidingView>

      {picker ? (
        <PickerModal
          picker={picker} state={state} genre={genre}
          cast={cast} crossoverIds={crossoverIds} franchiseId={franchiseId}
          onClose={() => setPicker(null)}
          onPickWriter={(id) => { setWriterId(id); setPicker(null); }}
          onPickDirector={(id) => { setDirectorId(id); setPicker(null); }}
          onPickCast={(idx, id) => { const next = [...cast]; next[idx] = { ...next[idx], talentId: id }; setCast(next); setPicker(null); }}
          onToggleCrossover={(id) => setCrossoverIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])}
          filteredTalents={filteredTalents}
        />
      ) : null}
    </SafeAreaView>
  );
}

// PickerModal — only mounts when picker is non-null, eliminating null-deref crash
function PickerModal({
  picker, state, genre, cast, crossoverIds, franchiseId, onClose, onPickWriter, onPickDirector, onPickCast, onToggleCrossover, filteredTalents,
}: any) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.pickerWrap}>
        <View style={s.pickerCard}>
          <View style={s.pickerHeader}>
            <Text style={s.pickerTitle}>
              {picker.kind === 'crossover' ? 'Pick Crossover Franchise' :
                picker.kind === 'cast' ? `Pick ${prettyRole(cast[picker.idx].role)}` :
                `Pick ${picker.kind}`}
            </Text>
            <TouchableOpacity onPress={onClose} testID="picker-close"><MaterialCommunityIcons name="close" size={28} color="#fff" /></TouchableOpacity>
          </View>
          {picker.kind === 'crossover' ? (
            <FlatList
              data={state.franchises.filter((f: any) => f.id !== franchiseId)}
              keyExtractor={(f: any) => f.id}
              renderItem={({ item }: any) => {
                const owner = item.studioId === state.player.id ? state.player : state.rivals.find((r: any) => r.id === item.studioId);
                const fee = item.studioId === state.player.id ? 0 : +(item.popularity * 0.5).toFixed(2);
                const selected = crossoverIds.includes(item.id);
                return (
                  <TouchableOpacity
                    style={[s.fRow, selected && { borderColor: T.cyan, borderWidth: 2 }]}
                    onPress={() => {
                      if (fee > state.player.cash * 1000) { Alert.alert('Not enough cash', `License fee is ${fee.toFixed(1)}M`); return; }
                      onToggleCrossover(item.id);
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
              data={filteredTalents(picker.kind, picker.kind === 'cast' ? cast[picker.idx].role : undefined)
                .map((t: Talent) => ({ ...t, _eff: effectiveSkillFor(t, genre) }))
                .sort((a: any, b: any) => b._eff - a._eff)}
              keyExtractor={(t: Talent) => t.id}
              renderItem={({ item }: any) => {
                const fit = item.genreSkills?.[genre] ?? item.skill;
                const fitColor = fit >= 80 ? T.green : fit >= 60 ? T.yellow : T.orange;
                return (
                  <TouchableOpacity
                    style={s.tRow}
                    onPress={() => {
                      if (picker.kind === 'writer') onPickWriter(item.id);
                      else if (picker.kind === 'director') onPickDirector(item.id);
                      else if (picker.kind === 'cast') onPickCast(picker.idx, item.id);
                    }}
                    testID={`talent-pick-${item.id}`}
                  >
                    <Avatar skin={item.avatarColor} hair={item.hairColor} hairStyle={item.hairStyle} facialHair={item.facialHair} size={50} />
                    <View style={{ flex: 1, paddingHorizontal: 8 }}>
                      <Text style={s.tName}>{item.name}{item.underContract?.studioId === state.player.id ? ' ⭐' : ''}</Text>
                      <Text style={s.tSub}>Age {Math.floor(item.age)} · Skill {item.skill} · Fame {item.fame}</Text>
                      <Text style={[s.tSub, { color: fitColor, fontWeight: '800' }]}>{genre} fit: {fit}/100 · Eff {item._eff}</Text>
                    </View>
                    <View style={[s.colorDot, { backgroundColor: COLOR_HEX[item.colorTrait as ColorTrait] }]} />
                    <Text style={s.tSal}>{item.salary.toFixed(1)}M</Text>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

function ChipRow({ items, value, onChange, testIDPrefix }: { items: string[]; value: string; onChange: (v: string) => void; testIDPrefix: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
      {items.map(it => (
        <TouchableOpacity key={it} onPress={() => onChange(it)} style={[s.chip, value === it && { backgroundColor: T.cyan, borderColor: T.cyan }]} testID={`${testIDPrefix}-${it}`}>
          <Text style={[s.chipT, value === it && { color: T.cardDark }]}>{it}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

function CrewSlot({ label, person, onPress, testID, rightExtra }: { label: string; person?: Talent; onPress: () => void; testID?: string; rightExtra?: any }) {
  return (
    <TouchableOpacity style={s.crewBtn} onPress={onPress} testID={testID}>
      {person ? <Avatar skin={person.avatarColor} hair={person.hairColor} hairStyle={person.hairStyle} facialHair={person.facialHair} size={48} /> : <MaterialCommunityIcons name="account-plus" size={32} color={T.cyan} />}
      <View style={{ flex: 1, paddingHorizontal: 10 }}>
        <Text style={[s.crewLbl, { color: T.cyan }]}>{label}</Text>
        <Text style={s.crewName} numberOfLines={1}>{person ? person.name : 'Tap to assign'}</Text>
        {person ? <Text style={s.crewSub}>Age {Math.floor(person.age)} · Skill {person.skill} · Fame {person.fame}</Text> : null}
      </View>
      {rightExtra}
      <MaterialCommunityIcons name="chevron-right" size={24} color={T.textMute} />
    </TouchableOpacity>
  );
}

function prettyRole(r: string) {
  return r.replace('lead_', 'Leading ').replace('support_', 'Supporting ').replace('actor', 'Actor').replace('actress', 'Actress');
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  smallInput: { backgroundColor: T.card, color: T.text, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6, fontSize: 13, borderWidth: 1, borderColor: T.border, marginTop: 2 },
  roleTypeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  brandRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  brandChip: { backgroundColor: T.cardDark, borderWidth: 2, borderColor: T.border, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 14, flex: 1, alignItems: 'center' },
  brandChipT: { color: T.text, fontWeight: '800', fontSize: 12 },
  negRow: { paddingVertical: 4, paddingHorizontal: 4 },
  negTxt: { fontSize: 11, fontWeight: '800' },
  chemDots: { flexDirection: 'row', gap: 4, paddingTop: 4 },
  chemDot: { width: 12, height: 12, borderRadius: 6 },
  brandPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: T.cardDark, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 6, borderWidth: 2, borderColor: T.green },
  brandTxt: { color: T.text, fontWeight: '800', fontSize: 14 },
  section: { color: T.cardDark, fontWeight: '900', fontSize: 14, letterSpacing: 1, marginTop: 16, marginBottom: 6 },
  input: { backgroundColor: T.cardDark, color: T.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 15, borderWidth: 2, borderColor: T.border },
  chip: { backgroundColor: T.cardDark, borderWidth: 2, borderColor: T.border, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20 },
  chipT: { color: T.text, fontWeight: '800', fontSize: 13 },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  miniBtn: { backgroundColor: T.cardDark, borderWidth: 2, borderColor: T.border, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  miniBtnT: { color: T.text, fontWeight: '800' },
  crewBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 10, borderRadius: 10, marginBottom: 6, borderWidth: 2, borderColor: T.border, gap: 4 },
  crewLbl: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  crewName: { color: T.text, fontWeight: '800', fontSize: 15 },
  crewSub: { color: T.textDim, fontSize: 12 },
  crewBtnT: { flex: 1, color: T.text, fontWeight: '800', paddingHorizontal: 8 },
  castWrap: { marginBottom: 8 },
  dealRow: { flexDirection: 'row', gap: 4, marginTop: -2, marginBottom: 4 },
  dealBtn: { flex: 1, backgroundColor: T.card, padding: 6, borderRadius: 6, borderWidth: 1, borderColor: T.border, alignItems: 'center' },
  dealLbl: { color: T.text, fontWeight: '800', fontSize: 11 },
  dealSub: { color: T.textDim, fontSize: 10, marginTop: 1 },
  colorTag: { color: '#fff', fontWeight: '900', fontSize: 12, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden', marginRight: 4 },
  colorDot: { width: 14, height: 14, borderRadius: 7, marginRight: 6 },
  compatPanel: { backgroundColor: T.cardDark, padding: 10, borderRadius: 10, marginTop: 12, borderWidth: 2, borderColor: T.border },
  compatRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  compatLbl: { color: T.text, fontWeight: '700', flex: 1, fontSize: 12 },
  compatVal: { fontWeight: '900', fontSize: 13 },
  summary: { backgroundColor: T.cardDark, borderRadius: 10, padding: 14, marginTop: 12, borderWidth: 2, borderColor: T.border },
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
  // Release calendar
  calendarPanel: { backgroundColor: T.cardDark, padding: 10, borderRadius: 10, marginTop: 6, borderWidth: 2, borderColor: T.border },
  calHint: { color: T.textDim, fontSize: 11, marginBottom: 8, fontWeight: '600' },
  calYear: { marginBottom: 8 },
  calYearLabel: { color: T.yellow, fontWeight: '900', fontSize: 12, marginBottom: 4 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  calCell: { width: 28, height: 32, borderRadius: 4, backgroundColor: T.card, borderWidth: 1, borderColor: T.border, alignItems: 'center', justifyContent: 'center' },
  calCellTxt: { color: T.text, fontWeight: '800', fontSize: 10 },
  calCellHol: { color: T.yellow, fontSize: 8, fontWeight: '900' },
  calCellHoliday: { borderColor: T.yellow, borderWidth: 1.5, backgroundColor: '#3a2f0a' },
  calCellSelected: { backgroundColor: T.green, borderColor: T.green },
  calCellAuto: { borderColor: T.cyan, borderStyle: 'dashed' as any },
  calCellDisabled: { opacity: 0.25 },
  calClear: { alignItems: 'center', paddingTop: 6 },
});
