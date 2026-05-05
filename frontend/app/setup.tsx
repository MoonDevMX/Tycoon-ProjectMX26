import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar } from '../src/ui/components';
import { STUDIO_LOGOS } from '../src/game/data';

export default function Setup() {
  const [name, setName] = useState('Luna Productions');
  const [logoIdx, setLogoIdx] = useState(0);
  const router = useRouter();
  const { startNewGame } = useGame();

  const start = async () => {
    await startNewGame(name.trim() || 'Luna Productions', logoIdx);
    router.replace('/dashboard');
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="New Studio" onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <Text style={s.label}>Studio Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            style={s.input}
            placeholder="Studio Name"
            placeholderTextColor={T.textMute}
            maxLength={28}
            testID="studio-name-input"
          />

          <Text style={s.label}>Studio Logo</Text>
          <View style={s.logoGrid}>
            {STUDIO_LOGOS.map((l, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => setLogoIdx(i)}
                style={[s.logoTile, { backgroundColor: l.bg }, logoIdx === i && { borderColor: T.cyan, borderWidth: 4 }]}
                testID={`logo-${i}`}
              >
                <MaterialCommunityIcons name={l.icon as any} size={48} color="#fff" />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={s.start} onPress={start} testID="start-game-btn">
            <Text style={s.startTxt}>START STUDIO</Text>
          </TouchableOpacity>

          <Text style={s.tip}>You start with 500M cash. Make hits, build franchises, and dominate the box office.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  label: { color: T.cardDark, fontSize: 14, fontWeight: '800', marginTop: 16, marginBottom: 8, letterSpacing: 0.5 },
  input: {
    backgroundColor: T.cardDark, color: T.text, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 14, fontSize: 16, borderWidth: 2, borderColor: T.border,
  },
  logoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  logoTile: { width: 80, height: 80, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: T.border },
  start: { marginTop: 28, backgroundColor: T.green, paddingVertical: 18, borderRadius: 12, alignItems: 'center', borderWidth: 3, borderColor: T.border },
  startTxt: { color: T.cardDark, fontSize: 18, fontWeight: '900', letterSpacing: 2 },
  tip: { color: T.cardDark, fontSize: 12, marginTop: 16, textAlign: 'center', opacity: 0.7 },
});
