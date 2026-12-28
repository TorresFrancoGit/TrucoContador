export type TeamId = 'nosotros' | 'ellos';
export type MaxPoints = 15 | 30;
export type TableTheme = 'verde' | 'azul' | 'madera';
export type ScoreDelta = -1 | 1 | 2 | 3;

export interface HistoryEntry {
  team: TeamId;
  delta: ScoreDelta;
  prevScore: number;
  nextScore: number;
}

export interface MatchRecord {
  id: string;
  playedAt: string;
  names: Record<TeamId, string>;
  scores: Record<TeamId, number>;
  winner: TeamId;
  maxPoints: MaxPoints;
}

export interface PersistedState {
  v: 1;
  scores: Record<TeamId, number>;
  names: Record<TeamId, string>;
  wins: Record<TeamId, number>;
  maxPoints: MaxPoints;
  theme: TableTheme;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  wakeLockEnabled: boolean;
  picaPicaEnabled: boolean;
  hasInteracted: boolean;
  matchHistory: MatchRecord[];
}

export interface PhaseInfo {
  phase: 'malas' | 'buenas';
  phasePoints: number;
  label: string;
}

export function getPhaseInfo(score: number, maxPoints: MaxPoints): PhaseInfo {
  if (maxPoints === 15) {
    return {
      phase: 'buenas',
      phasePoints: score,
      label: score === 1 ? '1 buena' : `${score} buenas`,
    };
  }

  if (score <= 15) {
    return {
      phase: 'malas',
      phasePoints: score,
      label: score === 1 ? '1 mala' : `${score} malas`,
    };
  }

  const buenas = score - 15;
  return {
    phase: 'buenas',
    phasePoints: buenas,
    label: buenas === 1 ? '1 buena' : `${buenas} buenas`,
  };
}
