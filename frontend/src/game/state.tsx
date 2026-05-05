import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { GameState } from './types';
import { newGame, simulateWeek as simWeek, simulateMultiple as simMulti, createMovie as createMov } from './sim';

const STORAGE_KEY = 'tinseltown_save_v1';

type Ctx = {
  state: GameState | null;
  loading: boolean;
  startNewGame: (name: string, logoIdx: number) => Promise<void>;
  resetGame: () => Promise<void>;
  save: () => Promise<void>;
  setState: (s: GameState) => void;
  simulateWeek: () => void;
  simulateMultiple: (weeks: number) => void;
  createMovie: typeof createMov;
};

const GameCtx = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setStateInner] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          setStateInner(JSON.parse(raw));
        }
      } catch (e) {
        console.warn('load failed', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = useCallback(async (s: GameState) => {
    try { await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) { console.warn('save failed', e); }
  }, []);

  const setState = useCallback((s: GameState) => {
    setStateInner(s);
    persist(s);
  }, [persist]);

  const startNewGame = useCallback(async (name: string, logoIdx: number) => {
    const fresh = newGame(name, logoIdx);
    setStateInner(fresh);
    await persist(fresh);
  }, [persist]);

  const resetGame = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setStateInner(null);
  }, []);

  const save = useCallback(async () => { if (state) await persist(state); }, [state, persist]);

  const simulateWeek = useCallback(() => {
    if (!state) return;
    const next = simWeek(state);
    setStateInner(next);
    persist(next);
  }, [state, persist]);

  const simulateMultiple = useCallback((weeks: number) => {
    if (!state) return;
    const next = simMulti(state, weeks);
    setStateInner(next);
    persist(next);
  }, [state, persist]);

  const createMovie: typeof createMov = useCallback((s, args) => {
    const result = createMov(s, args);
    if (!result.error) {
      setStateInner(result.state);
      persist(result.state);
    }
    return result;
  }, [persist]);

  return (
    <GameCtx.Provider value={{ state, loading, startNewGame, resetGame, save, setState, simulateWeek, simulateMultiple, createMovie }}>
      {children}
    </GameCtx.Provider>
  );
}

export function useGame(): Ctx {
  const ctx = useContext(GameCtx);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
