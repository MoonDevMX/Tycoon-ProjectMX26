import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../../src/game/state';
import { T } from '../../src/ui/theme';
import { TopBar, NeonStat, SectionHeader, Avatar, IconTile } from '../../src/ui/components';
import { Talent } from '../../src/game/types';
import { COLOR_HEX, monthOf } from '../../src/game/data';

export default function MovieDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useGame();
  if (!state) return null;
  const m = state.movies.find(x => x.id === id);
  if (!m) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text>Not found</Text></View>;
  const writer = state.talents.find(t => t.id === m.writerId);
  const director = state.talents.find(t => t.id === m.directorId);
  const castWithTalent = m.cast.map(c => ({ ...c, t: state.talents.find(t => t.id === c.talentId)! })).filter(x => x.t);
  const franchise = state.franchises.find(f => f.id === m.franchiseId);
  const studio = m.studioId === state.player.id ? state.player : state.rivals.find(r => r.id === m.studioId);

  const totalBOM = m.boxOffice * 1000;
  const profit = totalBOM - m.budget - m.marketingBudget;
  const profitPct = ((profit / Math.max(1, m.budget + m.marketingBudget)) * 100);

  const createSequel = () => {
    if (m.status !== 'released') { Alert.alert('Not yet released', 'Wait until this movie is released.'); return; }
    if (m.studioId !== state.player.id) { Alert.alert('Not your movie', 'You can only sequelize your own films.'); return; }
    router.push({ pathname: '/create-movie', params: { brand: 'Sequel', franchiseId: m.franchiseId || '', parentId: m.id } });
  };

  const releaseMonth = m.releaseWeek > 0 ? monthOf(m.releaseWeek) : null;

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Movie Database" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={s.headerRow}>
          <IconTile icon={m.iconKey} color={m.iconBg} size={120} />
          <View style={{ flex: 1, paddingLeft: 12 }}>
            <Text style={s.title} numberOfLines={2}>{m.title}</Text>
            <Text style={s.sub}>{releaseMonth ? `${releaseMonth.name} W${releaseMonth.weekInMonth}, Y${m.releaseYear}` : 'Pre-release'}</Text>
            <View style={s.statRow}>
              <NeonStat label="CRITIC" value={m.criticScore || '-'} color={T.cyan} testID="movie-critic" />
              <NeonStat label="BOX OFFICE" value={m.boxOffice >= 1 ? `${m.boxOffice.toFixed(2)} B` : `${(m.boxOffice * 1000).toFixed(0)} M`} color={T.green} testID="movie-bo" />
            </View>
            <View style={[s.statRow, { marginTop: 8 }]}>
              <View style={[s.studioPill, { borderColor: T.magenta }]}>
                <Text style={[s.studioPillLabel, { color: T.magenta }]}>STUDIO</Text>
                <Text style={s.studioPillVal} numberOfLines={1}>{studio?.name || '—'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Modifier badges */}
        {(m.chemistryBonus > 0 || m.holidayBonus > 0 || m.fatiguePenalty > 0) ? (
          <View style={s.badgeRow}>
      {(m.colorBonus || 0) > 0 ? null : null}
            {(m.chemistryBonus || 0) > 0 ? <View style={[s.badge, { borderColor: T.green }]}><MaterialCommunityIcons name="account-multiple-check" size={14} color={T.green} /><Text style={[s.badgeT, { color: T.green }]}>+{(m.chemistryBonus || 0).toFixed(0)}% Cast Chemistry</Text></View> : null}
            {m.holidayBonus > 0 ? <View style={[s.badge, { borderColor: T.yellow }]}><MaterialCommunityIcons name="calendar-star" size={14} color={T.yellow} /><Text style={[s.badgeT, { color: T.yellow }]}>+{m.holidayBonus.toFixed(0)}% Holiday</Text></View> : null}
            {m.fatiguePenalty > 0 ? <View style={[s.badge, { borderColor: T.red }]}><MaterialCommunityIcons name="alert" size={14} color={T.red} /><Text style={[s.badgeT, { color: T.red }]}>-{m.fatiguePenalty.toFixed(0)}% Fatigue</Text></View> : null}
          </View>
        ) : null}

        <SectionHeader title="Information" />
        <View style={s.infoGrid}>
          <View style={s.infoBtn}><Text style={s.infoLabel}>PLOT</Text></View>
          <View style={s.infoBtn}><Text style={s.infoLabel}>TYPE</Text><Text style={s.infoVal}>{m.type}</Text></View>
          <View style={s.infoBtn}><Text style={s.infoLabel}>GENRE</Text><Text style={s.infoVal}>{m.genre}</Text></View>
        </View>
        <View style={[s.infoBtn, { margin: 8 }]}><Text style={s.infoLabel}>PLOT ARC</Text><Text style={s.infoVal}>{m.plotArc}</Text></View>
        <View style={s.infoGrid}>
          <View style={[s.infoBtn, { width: 110 }]}><Text style={s.infoLabel}>GENERAL</Text></View>
          <View style={s.infoBtn}><Text style={s.infoLabel}>RATING</Text><Text style={s.infoVal}>{m.rating}</Text></View>
          <View style={s.infoBtn}><Text style={s.infoLabel}>RUNTIME</Text><Text style={s.infoVal}>{m.runtime} min</Text></View>
        </View>
        <View style={s.infoGrid}>
          <View style={[s.infoBtn, { width: 110 }]}><Text style={s.infoLabel}>BRAND</Text></View>
          <View style={[s.infoBtn, { flex: 1 }]}>
            <Text style={[s.infoLabel, { color: T.green }]}>{m.brand === 'Original' ? 'NEW IP' : m.brand.toUpperCase()}</Text>
            <Text style={s.infoVal}>{franchise?.name || '—'}</Text>
          </View>
        </View>
        {m.crossoverFranchiseIds?.length ? (
          <View style={[s.infoBtn, { margin: 8 }]}>
            <Text style={[s.infoLabel, { color: T.magenta }]}>CROSSOVER</Text>
            <Text style={s.infoVal}>{m.crossoverFranchiseIds.map(fid => state.franchises.find(f => f.id === fid)?.name || '').filter(Boolean).join(', ')}</Text>
          </View>
        ) : null}
        <View style={{ paddingHorizontal: 8 }}><Text style={s.plot}>{m.plot}</Text></View>

        {m.status === 'released' && m.studioId === state.player.id ? (
          <TouchableOpacity style={s.sequelBtn} onPress={createSequel} testID="create-sequel-btn">
            <Text style={s.sequelTxt}>CREATE SEQUEL</Text>
          </TouchableOpacity>
        ) : m.status === 'production' ? (
          <View style={[s.sequelBtn, { backgroundColor: T.orange }]}>
            <Text style={s.sequelTxt}>IN PRODUCTION · {m.weeksToRelease}w</Text>
          </View>
        ) : null}

        {/* Budget vs Profit */}
        {m.status === 'released' ? (
          <>
            <SectionHeader title="Box Office Performance" />
            <View style={s.bopanel}>
              <View style={s.bopRow}>
                <Text style={s.bopLbl}>Budget</Text>
                <Text style={s.bopVal}>{m.budget.toFixed(1)} M</Text>
              </View>
              <View style={s.bopRow}>
                <Text style={s.bopLbl}>Marketing</Text>
                <Text style={s.bopVal}>{m.marketingBudget.toFixed(1)} M</Text>
              </View>
              <View style={s.bopRow}>
                <Text style={s.bopLbl}>Total Box Office</Text>
                <Text style={[s.bopVal, { color: T.green }]}>{totalBOM.toFixed(1)} M</Text>
              </View>
              <View style={[s.bopRow, { borderTopWidth: 1, borderTopColor: T.border, paddingTop: 8, marginTop: 4 }]}>
                <Text style={[s.bopLbl, { fontSize: 14 }]}>Profit</Text>
                <Text style={[s.bopVal, { color: profit >= 0 ? T.green : T.red, fontSize: 16 }]}>
                  {profit >= 0 ? '+' : ''}{profit.toFixed(1)} M ({profitPct >= 0 ? '+' : ''}{profitPct.toFixed(0)}%)
                </Text>
              </View>
            </View>

            <SectionHeader title="Weekly Run" />
            <View style={s.weekChart}>
              {m.weeklyBO.map((wbo, i) => {
                const max = Math.max(...m.weeklyBO);
                const heightPct = max > 0 ? (wbo / max) * 100 : 0;
                return (
                  <View key={i} style={s.barCol}>
                    <View style={s.barWrap}>
                      <View style={[s.bar, { height: `${heightPct}%`, backgroundColor: i === 0 ? T.green : T.cyan }]} />
                    </View>
                    <Text style={s.barLbl}>W{i + 1}</Text>
                    <Text style={s.barVal}>{(wbo * 1000).toFixed(0)}M</Text>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        {m.status === 'released' && m.reviews ? (
          <>
            <SectionHeader title="Reviews" />
            <View style={s.reviewsPanel}>
              {m.reviews.map((r, i) => (
                <View key={i} style={s.reviewRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.revSrc}>{r.source} <Text style={[s.revType, { color: r.type === 'critic' ? T.magenta : T.cyan }]}>· {r.type}</Text></Text>
                    <Text style={s.revQuote} numberOfLines={2}>"{r.quote}"</Text>
                  </View>
                  <Text style={s.revStars}>{'★'.repeat(Math.round(r.score))}{'☆'.repeat(5 - Math.round(r.score))}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {writer ? <><SectionHeader title="Writer" /><PersonRow t={writer} role="Writer" onPress={() => router.push(`/talent/${writer.id}`)} /></> : null}
        {director ? <><SectionHeader title="Director" /><PersonRow t={director} role="Director" onPress={() => router.push(`/talent/${director.id}`)} /></> : null}
        {castWithTalent.length > 0 ? <SectionHeader title="Cast" /> : null}
        {castWithTalent.map(c => (
          <PersonRow key={c.t.id} t={c.t} role={`${c.roleName ? '"' + c.roleName + '" · ' : ''}${prettyRole(c.role)} · ${c.dealType.replace('_', ' ')}`} onPress={() => router.push(`/talent/${c.t.id}`)} />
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
      <Avatar skin={t.avatarColor} hair={t.hairColor} hairStyle={t.hairStyle} facialHair={t.facialHair} size={64} />
      <View style={{ flex: 1, paddingHorizontal: 10 }}>
        <Text style={s.personName} numberOfLines={1}>{t.name} <View style={[s.colorDot, { backgroundColor: COLOR_HEX[t.colorTrait] }]} /></Text>
        <Text style={s.personRole}>{role} · Age {Math.floor(t.age)}{t.retired ? ' · Retired' : ''}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <View style={s.miniRow}>
          <View style={s.miniBox}><Text style={s.miniLabel}>SKILL</Text><Text style={s.miniVal}>{t.skill}</Text></View>
          <View style={s.miniBox}><Text style={s.miniLabel}>FAME</Text><Text style={s.miniVal}>{t.fame}</Text></View>
        </View>
        <View style={s.miniRow}>
          <View style={s.miniBox}><Text style={s.miniLabel}>FILMS</Text><Text style={s.miniVal}>{t.movies}</Text></View>
          <View style={s.miniBox}><Text style={s.miniLabel}>B.O.</Text><Text style={s.miniVal}>{t.totalBO.toFixed(1)}B</Text></View>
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
  studioPill: { borderWidth: 2, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: T.cardDark, alignItems: 'center', flex: 1 },
  studioPillLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  studioPillVal: { color: T.text, fontSize: 16, fontWeight: '800' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: T.cardDark, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 14, borderWidth: 1.5 },
  badgeT: { fontSize: 11, fontWeight: '800' },
  infoGrid: { flexDirection: 'row', gap: 8, padding: 8 },
  infoBtn: { backgroundColor: T.card, borderRadius: 8, padding: 10, flex: 1, borderWidth: 2, borderColor: T.border, alignItems: 'center' },
  infoLabel: { color: T.text, fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  infoVal: { color: T.textDim, fontSize: 13, marginTop: 2 },
  plot: { color: T.cardDark, fontSize: 13, fontStyle: 'italic', padding: 12, lineHeight: 18 },
  sequelBtn: { backgroundColor: T.cyan, marginHorizontal: 12, paddingVertical: 14, borderRadius: 8, alignItems: 'center', borderWidth: 2, borderColor: T.border },
  sequelTxt: { color: T.cardDark, fontWeight: '900', letterSpacing: 1 },
  bopanel: { backgroundColor: T.cardDark, marginHorizontal: 12, padding: 12, borderRadius: 10, borderWidth: 2, borderColor: T.border },
  bopRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  bopLbl: { color: T.textDim, fontSize: 13 },
  bopVal: { color: T.text, fontWeight: '800', fontSize: 13 },
  weekChart: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: T.cardDark, marginHorizontal: 12, marginTop: 6, padding: 10, borderRadius: 10, borderWidth: 2, borderColor: T.border, height: 160 },
  barCol: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  barWrap: { flex: 1, width: '70%', justifyContent: 'flex-end', marginBottom: 2 },
  bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3, minHeight: 2 },
  barLbl: { color: T.textMute, fontSize: 9, marginTop: 2 },
  barVal: { color: T.text, fontSize: 9, fontWeight: '800' },
  reviewsPanel: { backgroundColor: T.cardDark, marginHorizontal: 12, marginTop: 6, padding: 8, borderRadius: 10, borderWidth: 2, borderColor: T.border },
  reviewRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: T.border, gap: 8 },
  revSrc: { color: T.text, fontWeight: '800', fontSize: 12 },
  revType: { fontSize: 11, fontWeight: '700' },
  revQuote: { color: T.textDim, fontSize: 11, fontStyle: 'italic', marginTop: 2 },
  revStars: { color: T.yellow, fontSize: 14, letterSpacing: 1 },
  personRow: { flexDirection: 'row', backgroundColor: T.cardDark, padding: 10, borderBottomWidth: 1, borderBottomColor: T.border, alignItems: 'center' },
  personName: { color: T.text, fontSize: 16, fontWeight: '800' },
  personRole: { color: T.textDim, fontSize: 12, fontStyle: 'italic' },
  colorDot: { width: 10, height: 10, borderRadius: 5 },
  miniRow: { flexDirection: 'row', gap: 4, marginTop: 2 },
  miniBox: { backgroundColor: T.card, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, borderWidth: 1, borderColor: T.border, alignItems: 'center' },
  miniLabel: { color: T.textMute, fontSize: 9, fontWeight: '700' },
  miniVal: { color: T.text, fontSize: 11, fontWeight: '800' },
});
