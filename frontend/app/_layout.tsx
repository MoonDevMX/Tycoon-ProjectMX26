import { Stack } from 'expo-router';
import { GameProvider } from '../src/game/state';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GameProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
      </GameProvider>
    </SafeAreaProvider>
  );
}
