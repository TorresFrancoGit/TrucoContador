import { useEffect, useRef, useState } from 'react';
import { getPhaseInfo, type MaxPoints, type TableTheme, type TeamId } from '../types';

interface WinnerModalProps {
  winner: TeamId;
  names: Record<TeamId, string>;
  scores: Record<TeamId, number>;
  wins: Record<TeamId, number>;
  maxPoints: MaxPoints;
  onRematch: () => void;
  onUndoWinningPoint: () => void;
}

export function WinnerModal({
  winner,
  names,
  scores,
  wins,
  maxPoints,
  onRematch,
  onUndoWinningPoint,
}: WinnerModalProps) {
  const loser: TeamId = winner === 'nosotros' ? 'ellos' : 'nosotros';
  const loserPhase = getPhaseInfo(scores[loser], maxPoints);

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
            {names.nosotros}: <strong>{wins.nosotros + (winner === 'nosotros' ? 1 : 0)}</strong>
          </span>
          <span className="winner-chicos__sep">•</span>
          <span>
            {names.ellos}: <strong>{wins.ellos + (winner === 'ellos' ? 1 : 0)}</strong>
          </span>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onRematch}>
            Nueva partida (Revancha)
          </button>
          <button type="button" className="btn-secondary" onClick={onUndoWinningPoint}>
            Corregir último punto (−1)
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

interface SettingsModalProps {
  theme: TableTheme;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  wakeLockEnabled: boolean;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  canInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  onSelectTheme: (theme: TableTheme) => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onToggleWakeLock: () => void;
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
  soundEnabled,
  hapticsEnabled,
  wakeLockEnabled,
  wakeLockSupported,
  wakeLockActive,
  canInstall,
  isInstalled,
  isIos,
  onSelectTheme,
  onToggleSound,
  onToggleHaptics,
  onToggleWakeLock,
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
        </div>

        <div className="settings-section guide-box">
          <span className="settings-label">Cómo anotar</span>
          <ul>
            <li>
              <strong>Tocá el paño</strong> de un equipo para sumar <strong>+1</strong>.
            </li>
            <li>
              <strong>Deslizá arriba (↑)</strong> para <strong>+1</strong> o{' '}
              <strong>abajo (↓)</strong> para <strong>−1</strong>.
            </li>
            <li>
              Usá los <strong>botones fijos − y +</strong> abajo en cualquier momento.
            </li>
            <li>
              Tocá <strong>Nosotros / Ellos</strong> para cambiar el nombre del equipo.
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
          El puntaje actual ya llegó o superó los 15 tantos. Cambiar a 15 reiniciará la partida a 0 - 0.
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
