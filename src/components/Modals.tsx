import { useEffect, useRef, useState } from 'react';
import {
  getPhaseInfo,
  type MatchRecord,
  type MaxPoints,
  type TableTheme,
  type TeamId,
} from '../types';
import { shareMatchCard } from '../utils/shareCard';

function useEscapeToClose(onClose: () => void) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
}

function formatMatchDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

interface WinnerModalProps {
  winner: TeamId;
  names: Record<TeamId, string>;
  scores: Record<TeamId, number>;
  wins: Record<TeamId, number>;
  maxPoints: MaxPoints;
  theme: TableTheme;
  undoPoints: number;
  onRematch: () => void;
  onUndoWinningMove: () => void;
}

export function WinnerModal({
  winner,
  names,
  scores,
  wins,
  maxPoints,
  theme,
  undoPoints,
  onRematch,
  onUndoWinningMove,
}: WinnerModalProps) {
  const loser: TeamId = winner === 'nosotros' ? 'ellos' : 'nosotros';
  const loserPhase = getPhaseInfo(scores[loser], maxPoints);
  const displayedChicos: Record<TeamId, number> = {
    nosotros: wins.nosotros + (winner === 'nosotros' ? 1 : 0),
    ellos: wins.ellos + (winner === 'ellos' ? 1 : 0),
  };

  const [shareBusy, setShareBusy] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const noteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noteTimerRef.current !== null) window.clearTimeout(noteTimerRef.current);
    };
  }, []);

  const handleShare = async () => {
    if (shareBusy) return;
    setShareBusy(true);
    setShareNote(null);

    try {
      const result = await shareMatchCard({
        theme,
        winner,
        names,
        scores,
        chicos: displayedChicos,
        maxPoints,
      });

      if (result === 'shared') {
        setShareNote('¡Resultado compartido!');
      } else if (result === 'downloaded') {
        setShareNote('¡Imagen descargada en PNG!');
      }
    } catch {
      setShareNote('No se pudo generar la tarjeta.');
    } finally {
      setShareBusy(false);
      if (noteTimerRef.current !== null) window.clearTimeout(noteTimerRef.current);
      noteTimerRef.current = window.setTimeout(() => setShareNote(null), 2600);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="winner-title">
      <div className="modal-card modal-card--winner">
        <div className="winner-trophy" aria-hidden="true">
          ★
        </div>
        <p className="modal-kicker">¡PARTIDO GANADO!</p>
        <h2 id="winner-title" className="modal-title modal-title--winner">
          {names[winner]}
        </h2>
        <p className="winner-score-summary">
          <strong>{scores[winner]}</strong> a <strong>{scores[loser]}</strong> ({loserPhase.label})
        </p>

        <div className="winner-chicos">
          <span>
            {names.nosotros}: <strong>{displayedChicos.nosotros}</strong>
          </span>
          <span className="winner-chicos__sep">•</span>
          <span>
            {names.ellos}: <strong>{displayedChicos.ellos}</strong>
          </span>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onRematch}>
            Nueva partida (Revancha)
          </button>

          <button
            type="button"
            className="btn-share"
            disabled={shareBusy}
            onClick={() => void handleShare()}
          >
            <svg
              viewBox="0 0 24 24"
              width="17"
              height="17"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span>{shareBusy ? 'Generando tarjeta…' : 'Compartir resultado'}</span>
          </button>

          {shareNote ? (
            <p className="share-feedback-note" role="status">
              {shareNote}
            </p>
          ) : null}

          <button type="button" className="btn-secondary" onClick={onUndoWinningMove}>
            {undoPoints > 1
              ? `Corregir última jugada (−${undoPoints})`
              : 'Corregir último punto (−1)'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ResetModalProps {
  hasWins: boolean;
  onResetMatch: () => void;
  onResetAll: () => void;
  onClose: () => void;
}

export function ResetModal({ hasWins, onResetMatch, onResetAll, onClose }: ResetModalProps) {
  useEscapeToClose(onClose);
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <h2 id="reset-title" className="modal-title">
          ¿Reiniciar partida?
        </h2>
        <p className="modal-desc">Los fósforos volverán a 0 para ambos equipos.</p>
        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onResetMatch}>
            Reiniciar tantos (0 - 0)
          </button>
          {hasWins ? (
            <button type="button" className="btn-danger" onClick={onResetAll}>
              Reiniciar tantos y chicos
            </button>
          ) : null}
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

interface RenameModalProps {
  team: TeamId;
  currentName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

export function RenameModal({ team, currentName, onSave, onClose }: RenameModalProps) {
  const [value, setValue] = useState(currentName);
  const inputRef = useRef<HTMLInputElement | null>(null);
  useEscapeToClose(onClose);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const placeholder = team === 'nosotros' ? 'Nosotros' : 'Ellos';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="modal-card"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(value);
          onClose();
        }}
      >
        <h2 id="rename-title" className="modal-title">
          Nombre del equipo
        </h2>
        <input
          ref={inputRef}
          type="text"
          className="text-input"
          value={value}
          maxLength={18}
          placeholder={placeholder}
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="modal-actions modal-actions--row">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn-primary">
            Guardar
          </button>
        </div>
      </form>
    </div>
  );
}

interface HistoryModalProps {
  matchHistory: MatchRecord[];
  currentNames: Record<TeamId, string>;
  onClearHistory: () => void;
  onClose: () => void;
}

export function HistoryModal({
  matchHistory,
  currentNames,
  onClearHistory,
  onClose,
}: HistoryModalProps) {
  useEscapeToClose(onClose);
  const [confirmClear, setConfirmClear] = useState(false);

  let nosotrosWins = 0;
  let ellosWins = 0;
  for (const m of matchHistory) {
    if (m.winner === 'nosotros') nosotrosWins += 1;
    else ellosWins += 1;
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--history">
        <div className="modal-header-row">
          <h2 id="history-title" className="modal-title">
            Historial y Estadísticas
          </h2>
          <button type="button" className="close-x" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>

        {/* Accumulated stats summary */}
        <div className="history-stats">
          <div className="stat-box">
            <span className="stat-box__val">{matchHistory.length}</span>
            <span className="stat-box__lbl">Partidas</span>
          </div>
          <div className="stat-box">
            <span className="stat-box__val stat-box__val--gold">{nosotrosWins}</span>
            <span className="stat-box__lbl">{currentNames.nosotros}</span>
          </div>
          <div className="stat-box">
            <span className="stat-box__val stat-box__val--gold">{ellosWins}</span>
            <span className="stat-box__lbl">{currentNames.ellos}</span>
          </div>
        </div>

        {matchHistory.length === 0 ? (
          <div className="history-empty">
            <p>Todavía no hay partidas registradas.</p>
            <small>Al confirmar una revancha, el resultado se guarda automáticamente acá.</small>
          </div>
        ) : (
          <div className="history-list" role="list">
            {matchHistory.map((item) => {
              const nosotrosWon = item.winner === 'nosotros';
              return (
                <article key={item.id} className="history-item" role="listitem">
                  <div className="history-item__meta">
                    <span className="history-item__date">{formatMatchDate(item.playedAt)}</span>
                    <span className="history-item__mode">a {item.maxPoints}</span>
                  </div>
                  <div className="history-item__scoreline">
                    <span className={`history-team ${nosotrosWon ? 'is-winner' : ''}`}>
                      {nosotrosWon ? '★ ' : ''}
                      {item.names.nosotros}
                    </span>
                    <span className="history-score">
                      <strong className={nosotrosWon ? 'is-winner' : ''}>
                        {item.scores.nosotros}
                      </strong>
                      <span className="history-score__dash">–</span>
                      <strong className={!nosotrosWon ? 'is-winner' : ''}>
                        {item.scores.ellos}
                      </strong>
                    </span>
                    <span className={`history-team history-team--right ${!nosotrosWon ? 'is-winner' : ''}`}>
                      {item.names.ellos}
                      {!nosotrosWon ? ' ★' : ''}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {matchHistory.length > 0 ? (
          confirmClear ? (
            <div className="history-confirm-box">
              <p className="history-confirm-text">¿Borrar todo el historial guardado?</p>
              <div className="modal-actions modal-actions--row">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                >
                  Sí, borrar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setConfirmClear(true)}
            >
              Limpiar historial
            </button>
          )
        ) : null}
      </div>
    </div>
  );
}

interface SettingsModalProps {
  theme: TableTheme;
  maxPoints: MaxPoints;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  wakeLockEnabled: boolean;
  picaPicaEnabled: boolean;
  historyCount: number;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  canInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  onSelectTheme: (theme: TableTheme) => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onToggleWakeLock: () => void;
  onTogglePicaPica: () => void;
  onOpenHistory: () => void;
  onInstall: () => void;
  onClose: () => void;
}

const THEMES: { id: TableTheme; label: string; swatch: string }[] = [
  { id: 'verde', label: 'Paño Verde', swatch: '#134e31' },
  { id: 'azul', label: 'Paño Azul', swatch: '#143558' },
  { id: 'madera', label: 'Madera', swatch: '#4a2b16' },
];

export function SettingsModal({
  theme,
  maxPoints,
  soundEnabled,
  hapticsEnabled,
  wakeLockEnabled,
  picaPicaEnabled,
  historyCount,
  wakeLockSupported,
  wakeLockActive,
  canInstall,
  isInstalled,
  isIos,
  onSelectTheme,
  onToggleSound,
  onToggleHaptics,
  onToggleWakeLock,
  onTogglePicaPica,
  onOpenHistory,
  onInstall,
  onClose,
}: SettingsModalProps) {
  useEscapeToClose(onClose);
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--settings">
        <div className="modal-header-row">
          <h2 id="settings-title" className="modal-title">
            Mesa y Ajustes
          </h2>
          <button type="button" className="close-x" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>

        <div className="settings-section">
          <span className="settings-label">Paño de mesa</span>
          <div className="theme-grid">
            {THEMES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`theme-chip ${theme === item.id ? 'is-selected' : ''}`}
                onClick={() => onSelectTheme(item.id)}
              >
                <span className="theme-chip__dot" style={{ background: item.swatch }} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="settings-section settings-list">
          <button type="button" className="toggle-row" onClick={onTogglePicaPica}>
            <span className="toggle-row__stack">
              <span>Modo Pica-Pica (6 jugadores)</span>
              <small className="toggle-row__sub">
                {maxPoints === 30
                  ? 'Aviso en mesa entre 5 y 25 puntos'
                  : 'Activo solo en partidas a 30 puntos'}
              </small>
            </span>
            <span className={`switch-pill ${picaPicaEnabled ? 'is-on' : ''}`}>
              {picaPicaEnabled ? 'Sí' : 'No'}
            </span>
          </button>

          <button type="button" className="toggle-row" onClick={onToggleSound}>
            <span>Sonido de fósforos</span>
            <span className={`switch-pill ${soundEnabled ? 'is-on' : ''}`}>
              {soundEnabled ? 'Sí' : 'No'}
            </span>
          </button>

          <button type="button" className="toggle-row" onClick={onToggleHaptics}>
            <span>Vibración táctil</span>
            <span className={`switch-pill ${hapticsEnabled ? 'is-on' : ''}`}>
              {hapticsEnabled ? 'Sí' : 'No'}
            </span>
          </button>

          {wakeLockSupported ? (
            <button type="button" className="toggle-row" onClick={onToggleWakeLock}>
              <span>
                Pantalla siempre activa
                {wakeLockActive ? <small className="inline-ok"> · Activa</small> : null}
              </span>
              <span className={`switch-pill ${wakeLockEnabled ? 'is-on' : ''}`}>
                {wakeLockEnabled ? 'Sí' : 'No'}
              </span>
            </button>
          ) : null}

          <button
            type="button"
            className="toggle-row"
            onClick={() => {
              onClose();
              onOpenHistory();
            }}
          >
            <span>Historial y estadísticas</span>
            <span className="switch-pill">
              {historyCount === 1 ? '1 partida' : `${historyCount} partidas`}
            </span>
          </button>
        </div>

        <div className="settings-section guide-box">
          <span className="settings-label">Cómo anotar</span>
          <ul>
            <li>
              <strong>Tocá el paño</strong> para sumar <strong>+1</strong> o{' '}
              <strong>deslizá ↑ / ↓</strong> para <strong>+1 / −1</strong>.
            </li>
            <li>
              Usá los accesos rápidos <strong>+2 / +3</strong> (truco, envido, flor) o los botones
              fijos <strong>− / +</strong>.
            </li>
            <li>
              <strong>Deshacer (↩)</strong> revierte la última jugada completa en un toque.
            </li>
            <li>
              Tocá <strong>Nosotros / Ellos</strong> para renombrar el equipo.
            </li>
          </ul>
        </div>

        {canInstall ? (
          <button type="button" className="btn-primary" onClick={onInstall}>
            Instalar app en el dispositivo
          </button>
        ) : isInstalled ? (
          <p className="pwa-status">App instalada y lista para usar sin conexión.</p>
        ) : isIos ? (
          <p className="pwa-status">
            En iPhone/iPad: tocá <strong>Compartir</strong> y luego{' '}
            <strong>Agregar a inicio</strong>.
          </p>
        ) : null}
      </div>
    </div>
  );
}

interface ModeChangeModalProps {
  onConfirm: () => void;
  onClose: () => void;
}

export function ModeChangeModal({ onConfirm, onClose }: ModeChangeModalProps) {
  useEscapeToClose(onClose);
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mode-change-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <h2 id="mode-change-title" className="modal-title">
          ¿Cambiar a partida a 15?
        </h2>
        <p className="modal-desc">
          El puntaje actual ya llegó o superó los 15 tantos. Cambiar a 15 reiniciará la partida a 0
          - 0.
        </p>
        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onConfirm}>
            Cambiar a 15 y reiniciar
          </button>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Seguir jugando a 30
          </button>
        </div>
      </div>
    </div>
  );
}
