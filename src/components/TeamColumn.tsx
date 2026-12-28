import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { getPhaseInfo, type MaxPoints, type ScoreDelta, type TeamId } from '../types';
import { MatchSquare } from './MatchSquare';

interface TeamColumnProps {
  team: TeamId;
  name: string;
  score: number;
  wins: number;
  maxPoints: MaxPoints;
  showHint: boolean;
  onAdjust: (team: TeamId, delta: ScoreDelta) => void;
  onRenameClick: (team: TeamId) => void;
}

interface TouchFeedback {
  id: number;
  x: number;
  y: number;
  delta: ScoreDelta;
}

interface PointerTracker {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  handled: boolean;
}

const SWIPE_THRESHOLD_PX = 36;
const TAP_MAX_DIST_PX = 24;
const TAP_MAX_MS = 450;

export const TeamColumn = memo(function TeamColumn({
  team,
  name,
  score,
  wins,
  maxPoints,
  showHint,
  onAdjust,
  onRenameClick,
}: TeamColumnProps) {
  const phase = getPhaseInfo(score, maxPoints);
  const trackerRef = useRef<PointerTracker | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const feedbackIdRef = useRef(0);
  const timeoutsRef = useRef<number[]>([]);

  const [feedbacks, setFeedbacks] = useState<TouchFeedback[]>([]);
  const [scoreBump, setScoreBump] = useState<'up' | 'down' | null>(null);
  const prevScoreRef = useRef(score);

  useEffect(() => {
    if (score !== prevScoreRef.current) {
      setScoreBump(score > prevScoreRef.current ? 'up' : 'down');
      prevScoreRef.current = score;
      const timer = window.setTimeout(() => setScoreBump(null), 220);
      return () => window.clearTimeout(timer);
    }
  }, [score]);

  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const spawnFeedback = useCallback((x: number, y: number, delta: ScoreDelta) => {
    const id = ++feedbackIdRef.current;

    setFeedbacks((prev) => [...prev.slice(-3), { id, x, y, delta }]);
    const timer = window.setTimeout(() => {
      setFeedbacks((prev) => prev.filter((item) => item.id !== id));
    }, 560);
    timeoutsRef.current.push(timer);
  }, []);

  const triggerTouchAdjust = useCallback(
    (delta: 1 | -1, clientX: number, clientY: number) => {
      if (delta === 1 && score >= maxPoints) return;
      if (delta === -1 && score <= 0) return;
      const rect = zoneRef.current?.getBoundingClientRect();
      const x = rect ? clientX - rect.left : 60;
      const y = rect ? clientY - rect.top : 100;
      onAdjust(team, delta);
      spawnFeedback(x, y, delta);
    },
    [maxPoints, onAdjust, score, spawnFeedback, team],
  );

  const triggerQuickAdd = useCallback(
    (delta: 2 | 3) => {
      if (score >= maxPoints) return;
      const rect = zoneRef.current?.getBoundingClientRect();
      const x = rect ? rect.width / 2 : 70;
      const y = rect ? rect.height * 0.78 : 160;
      onAdjust(team, delta);
      spawnFeedback(x, y, delta);
    },
    [maxPoints, onAdjust, score, spawnFeedback, team],
  );

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (trackerRef.current !== null) return;
    trackerRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      handled: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const tracker = trackerRef.current;
      if (!tracker || tracker.pointerId !== e.pointerId || tracker.handled) return;

      const dx = e.clientX - tracker.startX;
      const dy = e.clientY - tracker.startY;

      // Require primarily vertical swipe so accidental side drags don't score
      if (Math.abs(dy) >= SWIPE_THRESHOLD_PX && Math.abs(dy) > Math.abs(dx) * 1.25) {
        tracker.handled = true;
        const delta: 1 | -1 = dy < 0 ? 1 : -1;
        triggerTouchAdjust(delta, e.clientX, e.clientY);
      }
    },
    [triggerTouchAdjust],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const tracker = trackerRef.current;
      if (!tracker || tracker.pointerId !== e.pointerId) return;
      trackerRef.current = null;

      if (tracker.handled) return;

      const dx = e.clientX - tracker.startX;
      const dy = e.clientY - tracker.startY;
      const dist = Math.hypot(dx, dy);
      const elapsed = performance.now() - tracker.startTime;

      if (dist <= TAP_MAX_DIST_PX && elapsed <= TAP_MAX_MS) {
        triggerTouchAdjust(1, e.clientX, e.clientY);
      }
    },
    [triggerTouchAdjust],
  );

  const handlePointerCancel = useCallback(() => {
    trackerRef.current = null;
  }, []);

  const isThirtyMode = maxPoints === 30;
  const isInBuenas = isThirtyMode ? score > 15 : score > 0;
  const isMatchPoint = score === maxPoints - 1;
  const malasGroups = [0, 1, 2].map((g) => Math.max(0, Math.min(5, score - g * 5)));
  const buenasGroups = [0, 1, 2].map((g) => Math.max(0, Math.min(5, score - 15 - g * 5)));

  return (
    <section
      className={`team-col team-col--${team} ${isInBuenas ? 'team-col--in-buenas' : ''} ${
        isMatchPoint ? 'team-col--match-point' : ''
      }`}
      aria-label={`Equipo ${name}`}
    >
      {/* Team header: editable name + score + Malas/Buenas badge */}
      <header className="team-header">
        <div className="team-name-row">
          <button
            type="button"
            className="team-name-btn"
            onClick={() => onRenameClick(team)}
            title="Tocá para cambiar el nombre"
          >
            <span className="team-name-text">{name}</span>
          </button>
          {wins > 0 ? (
            <span className="team-wins-pill" title="Partidas ganadas">
              ★ {wins}
            </span>
          ) : null}
        </div>

        <div className="team-score-row">
          <span
            className={`team-score-num ${scoreBump === 'up' ? 'score-bump-up' : ''} ${
              scoreBump === 'down' ? 'score-bump-down' : ''
            }`}
            aria-live="polite"
          >
            {score}
          </span>
          <span className={`phase-badge phase-badge--${phase.phase}`}>{phase.label}</span>
        </div>
      </header>

      {/* Main tactile felt zone: tap to +1, swipe up +1, swipe down -1 */}
      <div
        ref={zoneRef}
        className="tactile-zone"
        role="button"
        tabIndex={0}
        aria-label={`Zona táctil de ${name}. ${score} puntos (${phase.label}). Tocá para sumar 1 o deslizá arriba/abajo.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp') {
            e.preventDefault();
            onAdjust(team, 1);
          } else if (e.key === 'ArrowDown' || e.key === 'Backspace') {
            e.preventDefault();
            onAdjust(team, -1);
          }
        }}
      >
        {isThirtyMode ? (
          <>
            {/* Top half: 15 MALAS */}
            <div className="board-half board-half--malas">
              {malasGroups.map((count, idx) => (
                <MatchSquare
                  key={`m-${idx}`}
                  count={count}
                  groupIndex={idx}
                  isBuenas={false}
                  compact
                />
              ))}
            </div>

            {/* Horizontal divider between 15 Malas and 15 Buenas */}
            <div className="board-midline" aria-hidden="true" />

            {/* Bottom half: 15 BUENAS */}
            <div className="board-half board-half--buenas">
              {buenasGroups.map((count, idx) => (
                <MatchSquare
                  key={`b-${idx}`}
                  count={count}
                  groupIndex={idx + 3}
                  isBuenas
                  compact
                />
              ))}
            </div>
          </>
        ) : (
          <div className="board-half board-half--single">
            {malasGroups.map((count, idx) => (
              <MatchSquare
                key={`s-${idx}`}
                count={count}
                groupIndex={idx}
                isBuenas
                compact={false}
              />
            ))}
          </div>
        )}

        {/* First-time subtle tactile hint */}
        {showHint && score === 0 ? (
          <div className="tactile-hint" aria-hidden="true">
            <span>Tocá para +1</span>
            <small>Deslizá ↑ / ↓</small>
          </div>
        ) : null}

        {/* Tactile ripple & floating +1 / +2 / +3 / -1 feedback */}
        {feedbacks.map((fb) => (
          <div
            key={fb.id}
            className="touch-fx-anchor"
            style={{ left: `${fb.x}px`, top: `${fb.y}px` }}
            aria-hidden="true"
          >
            <span
              className={`touch-ripple ${fb.delta > 0 ? 'touch-ripple--plus' : 'touch-ripple--minus'}`}
            />
            <span
              className={`touch-feedback ${fb.delta > 0 ? 'touch-feedback--plus' : 'touch-feedback--minus'}`}
            >
              {fb.delta > 0 ? `+${fb.delta}` : '−1'}
            </span>
          </div>
        ))}
      </div>

      {/* Static bottom controls: discreet +2/+3 strip + fixed - and + buttons */}
      <div className="static-controls" role="group" aria-label={`Controles de ${name}`}>
        <div className="quick-add-row">
          <button
            type="button"
            className="quick-btn"
            disabled={score >= maxPoints}
            onClick={() => triggerQuickAdd(2)}
            aria-label={`Sumar 2 puntos a ${name}`}
          >
            +2
          </button>
          <button
            type="button"
            className="quick-btn"
            disabled={score >= maxPoints}
            onClick={() => triggerQuickAdd(3)}
            aria-label={`Sumar 3 puntos a ${name}`}
          >
            +3
          </button>
        </div>

        <div className="main-ctrl-row">
          <button
            type="button"
            className="ctrl-btn ctrl-btn--minus"
            disabled={score <= 0}
            onClick={() => onAdjust(team, -1)}
            aria-label={`Restar 1 punto a ${name}`}
          >
            <span className="ctrl-btn__glyph" aria-hidden="true">
              −
            </span>
          </button>

          <button
            type="button"
            className="ctrl-btn ctrl-btn--plus"
            disabled={score >= maxPoints}
            onClick={() => onAdjust(team, 1)}
            aria-label={`Sumar 1 punto a ${name}`}
          >
            <span className="ctrl-btn__glyph" aria-hidden="true">
              +
            </span>
          </button>
        </div>
      </div>
    </section>
  );
});
