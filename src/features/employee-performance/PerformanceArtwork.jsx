import { useId } from "react";

export function ScoreGauge({ score, children }) {
  const id = useId();
  const gradient = `url(#${id})`;
  return <div className="quarter-ring">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2=".25">
          <stop stopColor="var(--gauge-blue)" />
          <stop offset="1" stopColor="var(--gauge-mint)" />
        </linearGradient>
      </defs>
      <g transform="rotate(135 60 60)" fill="none">
        <circle cx="60" cy="60" r="53" pathLength="100" strokeDasharray="75 100"
          stroke="var(--role-line)" strokeWidth="8" strokeLinecap="round" />
        {score > 0 && <circle className="score-arc" cx="60" cy="60" r="53" pathLength="100"
          strokeDasharray={`${score * .75} 100`} stroke={gradient} strokeWidth="8" strokeLinecap="round" />}
        <circle cx="60" cy="60" r="43" stroke="var(--role-muted)" opacity=".65" pathLength="100" strokeDasharray=".45 2.05" strokeWidth="4" />
        {score > 0 && <circle cx="113" cy="60" r="3" fill="var(--metal-light)" transform={`rotate(${score * 2.7} 60 60)`} />}
      </g>
      <path fill={gradient} d="M64 26 50 42H59L56 51 71 35H62Z" />
      <path fill={gradient} d="M42 100 60 108 78 100 60 114Z" />
      <path fill={gradient} d="M47 94 60 99 73 94 60 104Z" />
    </svg>
    <strong>{children}</strong>
  </div>;
}

export function BonusCoins() {
  const id = useId();
  const gold = `url(#${id})`;
  return <svg className="bonus-coins" data-tier="Gold" viewBox="0 0 96 80" aria-hidden="true">
    <defs>
      <linearGradient id={id} x2=".9" y2=".4">
        <stop stopColor="var(--metal-deep)" />
        <stop offset=".3" stopColor="var(--metal)" />
        <stop offset=".48" stopColor="var(--metal-light)" />
        <stop offset=".7" stopColor="var(--metal)" />
        <stop offset="1" stopColor="var(--metal-deep)" />
      </linearGradient>
    </defs>
    {[0, 1, 2, 3].map(row => <g key={row} transform={`translate(${row % 2 * 2} ${-row * 9})`}>
      <path d="M39 59h49v8c0 10-49 10-49 0Z" fill={gold} stroke="var(--metal-deep)" />
      <ellipse cx="63.5" cy="59" rx="24.5" ry="7" fill="var(--metal)" stroke="var(--metal-light)" strokeWidth="2" />
    </g>)}
    <g transform="rotate(-12 34 45)">
      <circle cx="34" cy="45" r="29" fill={gold} stroke="var(--metal-deep)" strokeWidth="2" />
      <circle cx="34" cy="45" r="23" fill="var(--metal)" stroke="var(--metal-deep)" strokeWidth="2" />
      <path fill="var(--metal-light)" opacity=".55" d="M14 46A20 20 0 0 1 43 27L16 55Z" />
      <path d="M25 32H44M25 39H44M29 32C42 32 42 46 29 46H26L39 59" fill="none"
        stroke="var(--metal-deep)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
    </g>
    <path fill="var(--metal-light)" d="M69 1 72 10 81 13 72 16 69 25 66 16 57 13 66 10ZM87 15 89 20 94 22 89 24 87 29 85 24 80 22 85 20Z" />
  </svg>;
}
