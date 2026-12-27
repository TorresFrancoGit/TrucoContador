import { useCallback, useEffect, useState } from 'react';
import {
  ModeChangeModal,
  RenameModal,
  ResetModal,
  SettingsModal,
  WinnerModal,
} from './components/Modals';
import { TeamColumn } from './components/TeamColumn';
import { TopBar } from './components/TopBar';
import { useGameState } from './hooks/useGameState';
import { usePwaInstall, useWakeLock } from './hooks/usePwa';
import type { MaxPoints, TeamId } from './types';

export function App() {
  const {
    state,
    history,
    pendingWinner,
    adjustScore,
    undo,
    setMaxPoints,
    startRematch,
    resetAll,
    renameTeam,
    setTheme,
    toggleSound,
    toggleHaptics,
    toggleWakeLock,
  } = useGameState();

  const { canInstall, isInstalled, isIos, promptInstall } = usePwaInstall();
  const wakeLock = useWakeLock(state.wakeLockEnabled);

  const [showReset, setShowReset] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showModeConfirm, setShowModeConfirm] = useState(false);
  const [renamingTeam, setRenamingTeam] = useState<TeamId | null>(null);

  const canReset =
    state.scores.nosotros > 0 ||
    state.scores.ellos > 0 ||
    state.wins.nosotros > 0 ||
    state.wins.ellos > 0;
  const hasOpenModal = Boolean(
    pendingWinner || showReset || showSettings || showModeConfirm || renamingTeam,
  );

  // Desktop Ctrl+Z shortcut for quick undo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hasOpenModal) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasOpenModal, undo]);

  const handleOpenReset = useCallback(() => {
    if (!canReset) return;
    setShowReset(true);
  }, [canReset]);

  const handleChangeMaxPoints = useCallback(
    (nextMax: MaxPoints) => {
      if (nextMax === state.maxPoints) return;
      if (nextMax === 15 && (state.scores.nosotros >= 15 || state.scores.ellos >= 15)) {
        setShowModeConfirm(true);
        return;
      }
      setMaxPoints(nextMax);
    },
    [setMaxPoints, state.maxPoints, state.scores.ellos, state.scores.nosotros],
  );

  const handleInstall = useCallback(() => {
    void promptInstall();
  }, [promptInstall]);

  return (
    <div className="app-viewport" data-theme={state.theme}>
      {/* Shared SVG gradient definitions for all matchsticks (never display:none) */}
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: 'absolute', overflow: 'hidden', pointerEvents: 'none' }}
      >
        <defs>
          <linearGradient id="matchWoodGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fbe9c4" />
            <stop offset="52%" stopColor="#dfb978" />
            <stop offset="100%" stopColor="#b08141" />
          </linearGradient>
          <radialGradient id="matchHeadGrad" cx="35%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#ff6f5c" />
            <stop offset="48%" stopColor="#d93224" />
            <stop offset="100%" stopColor="#86150e" />
          </radialGradient>
        </defs>
      </svg>

      <div className="table-shell">
        <TopBar
          maxPoints={state.maxPoints}
          canUndo={history.length > 0}
          canReset={canReset}
          soundEnabled={state.soundEnabled}
          canInstall={canInstall}
          onChangeMaxPoints={handleChangeMaxPoints}
          onUndo={undo}
          onToggleSound={toggleSound}
          onOpenReset={handleOpenReset}
          onOpenSettings={() => setShowSettings(true)}
          onInstall={handleInstall}
        />

        <main className="board-arena">
          <TeamColumn
            team="nosotros"
            name={state.names.nosotros}
            score={state.scores.nosotros}
            wins={state.wins.nosotros}
            maxPoints={state.maxPoints}
            showHint={!state.hasInteracted}
            onAdjust={adjustScore}
            onRenameClick={setRenamingTeam}
          />

          {/* Center carved wooden divider */}
          <div className="center-divider" aria-hidden="true">
            {state.maxPoints === 30 ? (
              <div className="mid-phase-emblem">
                <span className="mid-phase-emblem__top">MALAS</span>
                <span className="mid-phase-emblem__dot">15</span>
                <span className="mid-phase-emblem__bottom">BUENAS</span>
              </div>
            ) : null}
          </div>

          <TeamColumn
            team="ellos"
            name={state.names.ellos}
            score={state.scores.ellos}
            wins={state.wins.ellos}
            maxPoints={state.maxPoints}
            showHint={!state.hasInteracted}
            onAdjust={adjustScore}
            onRenameClick={setRenamingTeam}
          />
        </main>
      </div>

      {pendingWinner ? (
        <WinnerModal
          winner={pendingWinner}
          names={state.names}
          scores={state.scores}
          wins={state.wins}
          maxPoints={state.maxPoints}
          onRematch={() => startRematch(pendingWinner)}
          onUndoWinningPoint={() => adjustScore(pendingWinner, -1)}
        />
      ) : null}

      {showReset ? (
        <ResetModal
          hasWins={state.wins.nosotros > 0 || state.wins.ellos > 0}
          onResetMatch={() => {
            resetAll(false);
            setShowReset(false);
          }}
          onResetAll={() => {
            resetAll(true);
            setShowReset(false);
          }}
          onClose={() => setShowReset(false)}
        />
      ) : null}

      {renamingTeam ? (
        <RenameModal
          team={renamingTeam}
          currentName={state.names[renamingTeam]}
          onSave={(nextName) => renameTeam(renamingTeam, nextName)}
          onClose={() => setRenamingTeam(null)}
        />
      ) : null}

      {showModeConfirm ? (
        <ModeChangeModal
          onConfirm={() => {
            resetAll(false);
            setMaxPoints(15);
            setShowModeConfirm(false);
          }}
          onClose={() => setShowModeConfirm(false)}
        />
      ) : null}

      {showSettings ? (
        <SettingsModal
          theme={state.theme}
          soundEnabled={state.soundEnabled}
          hapticsEnabled={state.hapticsEnabled}
          wakeLockEnabled={state.wakeLockEnabled}
          wakeLockSupported={wakeLock.isSupported}
          wakeLockActive={wakeLock.active}
          canInstall={canInstall}
          isInstalled={isInstalled}
          isIos={isIos}
          onSelectTheme={setTheme}
          onToggleSound={toggleSound}
          onToggleHaptics={toggleHaptics}
          onToggleWakeLock={toggleWakeLock}
          onInstall={handleInstall}
          onClose={() => setShowSettings(false)}
        />
      ) : null}
    </div>
  );
}

export default App;
