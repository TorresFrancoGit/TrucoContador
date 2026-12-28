import { memo } from 'react';
import type { MaxPoints } from '../types';

interface TopBarProps {
  maxPoints: MaxPoints;
  canUndo: boolean;
  canReset: boolean;
  historyCount: number;
  soundEnabled: boolean;
  canInstall: boolean;
  onChangeMaxPoints: (points: MaxPoints) => void;
  onUndo: () => void;
  onToggleSound: () => void;
  onOpenHistory: () => void;
  onOpenReset: () => void;
  onOpenSettings: () => void;
  onInstall: () => void;
}

export const TopBar = memo(function TopBar({
  maxPoints,
  canUndo,
  canReset,
  historyCount,
  soundEnabled,
  canInstall,
  onChangeMaxPoints,
  onUndo,
  onToggleSound,
  onOpenHistory,
  onOpenReset,
  onOpenSettings,
  onInstall,
}: TopBarProps) {
  return (
    <header className="top-bar">
      <div className="top-bar__brand">
        <svg
          className="brand-emblem"
          viewBox="0 0 28 28"
          width="24"
          height="24"
          aria-hidden="true"
        >
          <rect x="4" y="4" width="20" height="3.2" rx="1.6" fill="#e9c88a" />
          <circle cx="5.4" cy="5.6" r="2.6" fill="#dc3528" />
          <rect x="20.8" y="4" width="3.2" height="20" rx="1.6" fill="#e9c88a" />
          <circle cx="22.4" cy="5.4" r="2.6" fill="#dc3528" />
          <rect x="4" y="20.8" width="20" height="3.2" rx="1.6" fill="#e9c88a" />
          <circle cx="22.6" cy="22.4" r="2.6" fill="#dc3528" />
          <rect x="4" y="4" width="3.2" height="20" rx="1.6" fill="#e9c88a" />
          <circle cx="5.6" cy="22.6" r="2.6" fill="#dc3528" />
          <g transform="translate(14 14) rotate(-45)">
            <rect x="-11" y="-1.6" width="22" height="3.2" rx="1.6" fill="#fae2b4" />
            <circle cx="10.2" cy="0" r="2.7" fill="#ef4133" />
          </g>
        </svg>
        <span className="brand-title">TRUCO</span>
      </div>

      {/* Quick 15 / 30 match target selector */}
      <div className="mode-pill" role="radiogroup" aria-label="Puntaje máximo">
        <button
          type="button"
          role="radio"
          aria-checked={maxPoints === 15}
          className={`mode-pill__btn ${maxPoints === 15 ? 'is-active' : ''}`}
          onClick={() => onChangeMaxPoints(15)}
        >
          15
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={maxPoints === 30}
          className={`mode-pill__btn ${maxPoints === 30 ? 'is-active' : ''}`}
          onClick={() => onChangeMaxPoints(30)}
        >
          30
        </button>
      </div>

      {/* Action buttons */}
      <div className="top-bar__actions">
        {canInstall ? (
          <button
            type="button"
            className="icon-btn icon-btn--install"
            onClick={onInstall}
            title="Instalar aplicación"
            aria-label="Instalar aplicación"
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12" />
              <path d="m7 11 5 5 5-5" />
              <path d="M5 20h14" />
            </svg>
          </button>
        ) : null}

        <button
          type="button"
          className="icon-btn"
          disabled={!canUndo}
          onClick={onUndo}
          title="Deshacer última jugada"
          aria-label="Deshacer última jugada"
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
          </svg>
        </button>

        <button
          type="button"
          className="icon-btn icon-btn--history"
          onClick={onOpenHistory}
          title="Historial y estadísticas"
          aria-label="Historial y estadísticas"
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
          {historyCount > 0 ? <span className="icon-btn__dot" aria-hidden="true" /> : null}
        </button>

        <button
          type="button"
          className={`icon-btn ${soundEnabled ? '' : 'is-muted'}`}
          onClick={onToggleSound}
          title={soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
          aria-label={soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
        >
          {soundEnabled ? (
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              <path d="M19 5a9.5 9.5 0 0 1 0 14" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          )}
        </button>

        <button
          type="button"
          className="icon-btn"
          disabled={!canReset}
          onClick={onOpenReset}
          title="Reiniciar partida"
          aria-label="Reiniciar partida"
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="Ajustes de mesa"
          aria-label="Ajustes de mesa"
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </header>
  );
});
