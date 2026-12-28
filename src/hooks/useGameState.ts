import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  HistoryEntry,
  MatchRecord,
  MaxPoints,
  PersistedState,
  ScoreDelta,
  TableTheme,
  TeamId,
} from '../types';
import {
  playAddSound,
  playBuenasMilestoneSound,
  playRemoveSound,
  playWinSound,
  triggerHaptic,
} from '../utils/sound';

const STORAGE_KEY = 'truco_contador_state_v1';
const MAX_UNDO_HISTORY = 40;
const MAX_MATCH_HISTORY = 50;

const DEFAULT_STATE: PersistedState = {
  v: 1,
  scores: { nosotros: 0, ellos: 0 },
  names: { nosotros: 'Nosotros', ellos: 'Ellos' },
  wins: { nosotros: 0, ellos: 0 },
  maxPoints: 30,
  theme: 'verde',
  soundEnabled: true,
  hapticsEnabled: true,
  wakeLockEnabled: true,
  picaPicaEnabled: false,
  hasInteracted: false,
  matchHistory: [],
};

interface FullGameState {
  persisted: PersistedState;
  history: HistoryEntry[];
  pendingWinner: TeamId | null;
}

function clampScore(value: number, max: MaxPoints): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.round(value)));
}

function sanitizeName(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim().slice(0, 18);
  return cleaned || fallback;
}

function sanitizeMatchHistory(raw: unknown): MatchRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: MatchRecord[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<MatchRecord>;
    const maxPoints: MaxPoints = rec.maxPoints === 15 ? 15 : 30;
    const winner: TeamId | null =
      rec.winner === 'nosotros' || rec.winner === 'ellos' ? rec.winner : null;
    if (!winner) continue;

    const playedAt =
      typeof rec.playedAt === 'string' && !Number.isNaN(Date.parse(rec.playedAt))
        ? rec.playedAt
        : new Date().toISOString();

    valid.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id : `${playedAt}-${valid.length}`,
      playedAt,
      maxPoints,
      winner,
      names: {
        nosotros: sanitizeName(rec.names?.nosotros, 'Nosotros'),
        ellos: sanitizeName(rec.names?.ellos, 'Ellos'),
      },
      scores: {
        nosotros: clampScore(rec.scores?.nosotros ?? 0, maxPoints),
        ellos: clampScore(rec.scores?.ellos ?? 0, maxPoints),
      },
    });

    if (valid.length >= MAX_MATCH_HISTORY) break;
  }

  return valid;
}

function createMatchId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadInitialFullState(): FullGameState {
  let persisted = DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.v === 1) {
        const maxPoints: MaxPoints = parsed.maxPoints === 15 ? 15 : 30;
        const theme: TableTheme =
          parsed.theme === 'azul' || parsed.theme === 'madera' ? parsed.theme : 'verde';

        persisted = {
          v: 1,
          maxPoints,
          theme,
          scores: {
            nosotros: clampScore(parsed.scores?.nosotros ?? 0, maxPoints),
            ellos: clampScore(parsed.scores?.ellos ?? 0, maxPoints),
          },
          names: {
            nosotros: sanitizeName(parsed.names?.nosotros, 'Nosotros'),
            ellos: sanitizeName(parsed.names?.ellos, 'Ellos'),
          },
          wins: {
            nosotros: Math.max(0, Math.floor(parsed.wins?.nosotros ?? 0)),
            ellos: Math.max(0, Math.floor(parsed.wins?.ellos ?? 0)),
          },
          soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
          hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
          wakeLockEnabled:
            typeof parsed.wakeLockEnabled === 'boolean' ? parsed.wakeLockEnabled : true,
          picaPicaEnabled:
            typeof parsed.picaPicaEnabled === 'boolean' ? parsed.picaPicaEnabled : false,
          hasInteracted: Boolean(parsed.hasInteracted),
          matchHistory: sanitizeMatchHistory(parsed.matchHistory),
        };
      }
    }
  } catch {
    persisted = DEFAULT_STATE;
  }

  let pendingWinner: TeamId | null = null;
  if (persisted.scores.nosotros >= persisted.maxPoints) {
    pendingWinner = 'nosotros';
  } else if (persisted.scores.ellos >= persisted.maxPoints) {
    pendingWinner = 'ellos';
  }

  return { persisted, history: [], pendingWinner };
}

export function useGameState() {
  const [full, setFull] = useState<FullGameState>(loadInitialFullState);
  const fullRef = useRef(full);
  fullRef.current = full;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(full.persisted));
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }, [full.persisted]);

  const adjustScore = useCallback((team: TeamId, delta: ScoreDelta) => {
    const snap = fullRef.current.persisted;
    const current = snap.scores[team];
    const next = clampScore(current + delta, snap.maxPoints);
    if (next === current) return;

    const crossedIntoBuenas = delta > 0 && snap.maxPoints === 30 && current <= 15 && next > 15;
    const reachedVictory = next >= snap.maxPoints;

    // Trigger audio & haptic feedback once inside the event handler (StrictMode-safe)
    if (snap.hapticsEnabled) {
      if (reachedVictory) {
        triggerHaptic([28, 45, 38]);
      } else if (crossedIntoBuenas) {
        triggerHaptic([16, 35, 22]);
      } else if (delta > 1) {
        triggerHaptic([14, 24, 14]);
      } else {
        triggerHaptic(delta > 0 ? 14 : 10);
      }
    }

    if (snap.soundEnabled) {
      if (reachedVictory) {
        playWinSound();
      } else if (crossedIntoBuenas) {
        playBuenasMilestoneSound();
      } else if (delta > 0) {
        playAddSound();
      } else {
        playRemoveSound();
      }
    }

    setFull((prev) => {
      const prevScore = prev.persisted.scores[team];
      const nextScore = clampScore(prevScore + delta, prev.persisted.maxPoints);
      if (nextScore === prevScore) return prev;

      const entry: HistoryEntry = { team, delta, prevScore, nextScore };
      const nextWinner: TeamId | null =
        nextScore >= prev.persisted.maxPoints
          ? team
          : prev.pendingWinner === team
            ? null
            : prev.pendingWinner;

      return {
        persisted: {
          ...prev.persisted,
          hasInteracted: true,
          scores: {
            ...prev.persisted.scores,
            [team]: nextScore,
          },
        },
        history: [...prev.history.slice(-(MAX_UNDO_HISTORY - 1)), entry],
        pendingWinner: nextWinner,
      };
    });
  }, []);

  const undo = useCallback(() => {
    const snap = fullRef.current;
    if (snap.history.length === 0) return;

    if (snap.persisted.hapticsEnabled) triggerHaptic(10);
    if (snap.persisted.soundEnabled) playRemoveSound();

    setFull((prev) => {
      if (prev.history.length === 0) return prev;
      const last = prev.history[prev.history.length - 1];
      const restored = clampScore(last.prevScore, prev.persisted.maxPoints);
      const nextWinner =
        restored < prev.persisted.maxPoints && prev.pendingWinner === last.team
          ? null
          : prev.pendingWinner;

      return {
        persisted: {
          ...prev.persisted,
          scores: {
            ...prev.persisted.scores,
            [last.team]: restored,
          },
        },
        history: prev.history.slice(0, -1),
        pendingWinner: nextWinner,
      };
    });
  }, []);

  const setMaxPoints = useCallback((maxPoints: MaxPoints) => {
    setFull((prev) => {
      if (prev.persisted.maxPoints === maxPoints) return prev;
      const nextNosotros = clampScore(prev.persisted.scores.nosotros, maxPoints);
      const nextEllos = clampScore(prev.persisted.scores.ellos, maxPoints);

      let pendingWinner: TeamId | null = null;
      if (nextNosotros >= maxPoints) pendingWinner = 'nosotros';
      else if (nextEllos >= maxPoints) pendingWinner = 'ellos';

      return {
        persisted: {
          ...prev.persisted,
          maxPoints,
          scores: {
            nosotros: nextNosotros,
            ellos: nextEllos,
          },
        },
        history: [],
        pendingWinner,
      };
    });
  }, []);

  const startRematch = useCallback((recordWinner: TeamId | null) => {
    setFull((prev) => {
      const nextHistory = recordWinner
        ? [
            {
              id: createMatchId(),
              playedAt: new Date().toISOString(),
              names: { ...prev.persisted.names },
              scores: { ...prev.persisted.scores },
              winner: recordWinner,
              maxPoints: prev.persisted.maxPoints,
            },
            ...prev.persisted.matchHistory,
          ].slice(0, MAX_MATCH_HISTORY)
        : prev.persisted.matchHistory;

      return {
        persisted: {
          ...prev.persisted,
          scores: { nosotros: 0, ellos: 0 },
          wins: recordWinner
            ? {
                ...prev.persisted.wins,
                [recordWinner]: prev.persisted.wins[recordWinner] + 1,
              }
            : prev.persisted.wins,
          matchHistory: nextHistory,
        },
        history: [],
        pendingWinner: null,
      };
    });
  }, []);

  const resetAll = useCallback((includeWins: boolean) => {
    setFull((prev) => ({
      persisted: {
        ...prev.persisted,
        scores: { nosotros: 0, ellos: 0 },
        wins: includeWins ? { nosotros: 0, ellos: 0 } : prev.persisted.wins,
      },
      history: [],
      pendingWinner: null,
    }));
  }, []);

  const clearMatchHistory = useCallback(() => {
    setFull((prev) => ({
      ...prev,
      persisted: {
        ...prev.persisted,
        matchHistory: [],
      },
    }));
  }, []);

  const renameTeam = useCallback((team: TeamId, rawName: string) => {
    const fallback = team === 'nosotros' ? 'Nosotros' : 'Ellos';
    const cleaned = sanitizeName(rawName, fallback);
    setFull((prev) => ({
      ...prev,
      persisted: {
        ...prev.persisted,
        names: {
          ...prev.persisted.names,
          [team]: cleaned,
        },
      },
    }));
  }, []);

  const setTheme = useCallback((theme: TableTheme) => {
    setFull((prev) =>
      prev.persisted.theme === theme
        ? prev
        : { ...prev, persisted: { ...prev.persisted, theme } },
    );
  }, []);

  const toggleSound = useCallback(() => {
    setFull((prev) => ({
      ...prev,
      persisted: { ...prev.persisted, soundEnabled: !prev.persisted.soundEnabled },
    }));
  }, []);

  const toggleHaptics = useCallback(() => {
    setFull((prev) => ({
      ...prev,
      persisted: { ...prev.persisted, hapticsEnabled: !prev.persisted.hapticsEnabled },
    }));
  }, []);

  const toggleWakeLock = useCallback(() => {
    setFull((prev) => ({
      ...prev,
      persisted: { ...prev.persisted, wakeLockEnabled: !prev.persisted.wakeLockEnabled },
    }));
  }, []);

  const togglePicaPica = useCallback(() => {
    setFull((prev) => ({
      ...prev,
      persisted: { ...prev.persisted, picaPicaEnabled: !prev.persisted.picaPicaEnabled },
    }));
  }, []);

  return {
    state: full.persisted,
    history: full.history,
    pendingWinner: full.pendingWinner,
    adjustScore,
    undo,
    setMaxPoints,
    startRematch,
    resetAll,
    clearMatchHistory,
    renameTeam,
    setTheme,
    toggleSound,
    toggleHaptics,
    toggleWakeLock,
    togglePicaPica,
  };
}
