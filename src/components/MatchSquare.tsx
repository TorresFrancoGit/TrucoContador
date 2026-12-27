import { memo } from 'react';

interface MatchSquareProps {
  /** Number of points in this 5-point group (0 to 5) */
  count: number;
  /** Group index (0..5) used for subtle deterministic handcrafted angles */
  groupIndex: number;
  /** Whether this group belongs to the Buenas half */
  isBuenas: boolean;
  /** Compact sizing when displaying 6 squares (30 pts) vs 3 squares (15 pts) */
  compact?: boolean;
}

interface StickSpec {
  id: number;
  x: number;
  y: number;
  baseAngle: number;
  length: number;
  headAtStart: boolean;
  isDiagonal?: boolean;
}

// 5-matchstick classic Argentine Truco square layout (100x100 viewBox)
// Spaced so all 5 phosphorus heads stay clearly visible without overlap
const BASE_STICKS: readonly StickSpec[] = [
  // 1: Top horizontal
  { id: 1, x: 50, y: 16, baseAngle: 0, length: 56, headAtStart: true },
  // 2: Right vertical
  { id: 2, x: 84, y: 50, baseAngle: 90, length: 56, headAtStart: true },
  // 3: Bottom horizontal
  { id: 3, x: 50, y: 84, baseAngle: 180, length: 56, headAtStart: true },
  // 4: Left vertical
  { id: 4, x: 16, y: 50, baseAngle: 270, length: 56, headAtStart: true },
  // 5: Diagonal crossing over the center
  { id: 5, x: 50, y: 50, baseAngle: -45, length: 62, headAtStart: false, isDiagonal: true },
];

// Subtle organic angle offsets (degrees) so matchsticks feel hand-placed
const ANGLE_JITTER = [
  [-1.3, 1.0, -0.9, 1.2, -1.1],
  [1.1, -1.2, 1.0, -0.8, 1.3],
  [-0.8, 1.4, -1.1, 0.9, -0.9],
  [1.2, -0.9, 1.3, -1.2, 0.8],
  [-1.0, 0.8, -1.3, 1.1, 1.2],
  [0.9, -1.1, 0.8, -1.0, -1.3],
];

export const MatchSquare = memo(function MatchSquare({
  count,
  groupIndex,
  isBuenas,
  compact = true,
}: MatchSquareProps) {
  const safeCount = Math.max(0, Math.min(5, count));
  const jitterRow = ANGLE_JITTER[groupIndex % ANGLE_JITTER.length];
  const isComplete = safeCount === 5;

  return (
    <div
      className={`match-square ${compact ? 'match-square--compact' : 'match-square--large'} ${
        isBuenas ? 'match-square--buenas' : 'match-square--malas'
      } ${isComplete ? 'match-square--complete' : ''} ${safeCount === 0 ? 'match-square--empty' : ''}`}
      aria-hidden="true"
    >
      {/* Faint table guide for empty/partial square */}
      <div className="match-square__guide" />

      {BASE_STICKS.map((stick, idx) => {
        const visible = idx < safeCount;
        if (!visible) return null;

        const angle = stick.baseAngle + jitterRow[idx];
        const headX = stick.headAtStart ? 50 - stick.length / 2 + 1 : 50 + stick.length / 2 - 1;
        const shaftX = 50 - stick.length / 2;

        return (
          <div
            key={stick.id}
            className={`match-stick-wrap ${stick.isDiagonal ? 'match-stick-wrap--diag' : ''}`}
          >
            <svg
              className="match-stick-svg"
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g transform={`translate(${stick.x} ${stick.y}) rotate(${angle}) translate(-50 -50)`}>
                {/* Drop shadow on felt */}
                <rect
                  x={shaftX + 1.4}
                  y={47.2}
                  width={stick.length}
                  height={8.2}
                  rx={3.6}
                  fill="rgba(0, 0, 0, 0.44)"
                />
                <ellipse
                  cx={headX + 1.4}
                  cy={51.4}
                  rx={7.6}
                  ry={5.8}
                  fill="rgba(0, 0, 0, 0.44)"
                />

                {/* Wooden match shaft */}
                <rect
                  x={shaftX}
                  y={46}
                  width={stick.length}
                  height={8}
                  rx={3.4}
                  fill="url(#matchWoodGrad)"
                />
                {/* Top specular edge on wood */}
                <rect
                  x={shaftX + 2}
                  y={46.7}
                  width={stick.length - 4}
                  height={2.1}
                  rx={1}
                  fill="rgba(255, 248, 226, 0.45)"
                />

                {/* Crimson phosphorus match head */}
                <ellipse cx={headX} cy={50} rx={7.4} ry={5.7} fill="url(#matchHeadGrad)" />
                {/* Specular glint on match head */}
                <ellipse
                  cx={headX - 1.8}
                  cy={48.2}
                  rx={2.5}
                  ry={1.5}
                  fill="rgba(255, 224, 214, 0.68)"
                />
              </g>
            </svg>
          </div>
        );
      })}
    </div>
  );
});
