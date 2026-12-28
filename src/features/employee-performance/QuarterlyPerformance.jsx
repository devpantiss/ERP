import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { usePerformanceSummary } from "./useOverview";
import { annualTier, bonusThreshold, levels, quarterlyScore, scoreOutcome, targetAchievement, targetWeight, tierProgress } from "./quarterlyScore";
import TierEmblem from "./TierEmblem";
import { percentage, truncate, QuarterlyBonus, ScoreSummary } from "./PerformanceCards";

function ScoreArc({ radius, fraction, tone }) {
  const path = `M ${110 - radius} 110 A ${radius} ${radius} 0 0 1 ${110 + radius} 110`;
  return <g strokeWidth="9" strokeLinecap="round" fill="none">
    <path d={path} stroke="var(--role-line)" />
    {fraction > 0 && <path d={path} pathLength="100" stroke={tone} strokeDasharray={`${fraction * 100} 100`} />}
    <circle cx={110 - radius} cy="110" r="6" stroke="var(--role-panel)" strokeWidth="2"
      fill={tone} transform={`rotate(${fraction * 180} 110 110)`} />
  </g>;
}

function AnnualRanking({ achievement, year }) {
  const progress = tierProgress(achievement);
  const heading = <h3>Annual tier ranking · {year}</h3>;
  if (!progress) return <section>{heading}<small>Awaiting annual targets and measurements</small></section>;
  const { level, next, score, earned, required, remaining } = progress;
  return <section>
    {heading}
    <div className="tier-current">
      <div className="tier-meter">
        <svg viewBox="0 0 220 120" aria-hidden="true">
          <ScoreArc radius={101} fraction={score / 100} tone="var(--gauge-mint)" />
          <ScoreArc radius={83} fraction={earned / required} tone="var(--gauge-blue)" />
        </svg>
        <TierEmblem tier={level.name} />
        <strong>{level.name}</strong>
      </div>
      <dl className="tier-scores">
        <div><dt>Annual score</dt><dd><b>{score}</b> / 100</dd></div>
        <div><dt>{next ? `To ${next.name}` : "To full score"}</dt><dd><b>{earned}</b> / {required} pts</dd></div>
      </dl>
      <small>{next ? <><b>{remaining} more {remaining === 1 ? "point" : "points"}</b> to reach {next.name} by 31 Dec {year}</>
        : score === 100 ? "Highest tier reached · Perfect score" : "Diamond unlocked · Highest tier reached"}</small>
    </div>
  </section>;
}

export default function QuarterlyPerformance({ role, fallbackUserId, project }) {
  const summary = usePerformanceSummary(role, fallbackUserId, project);
  return <PerformanceSummary {...summary} />;
}

export function PerformanceSummary({ quarterly, annual, title = "My performance" }) {
  const result = quarterlyScore(quarterly);
  const achievement = targetAchievement(annual.rows);
  const [trial, setTrial] = useState(null);
  function explore() {
    setTrial({
      quarterly: truncate(result.fulfillment ?? 0),
      attendance: truncate(result.attendance ?? 0),
      annual: truncate(achievement ?? 0),
    });
  }

  return <section className="quarter-performance" aria-label={title}>
    <header>
      <h2>{title}</h2>
      {quarterly.sample && <span>Sample data</span>}
      <small>{quarterly.scope && quarterly.scope + " · "}{quarterly.range.label}</small>
      <button type="button" aria-expanded={Boolean(trial)} onClick={() => trial ? setTrial(null) : explore()}>
        {trial ? <X size={15} /> : <SlidersHorizontal size={15} />}
        {trial ? "Close simulator" : "What if?"}
      </button>
    </header>
    <div className="quarter-body">
      <ScoreSummary result={result} />
      <QuarterlyBonus result={result} />
      <AnnualRanking year={annual.range.label} achievement={achievement} />
    </div>
    {trial && <Simulator trial={trial} setTrial={setTrial} />}
    <details>
      <summary>How your score, bonus and tier work</summary>
      <p>Your score combines {targetWeight}% quarterly target achievement and {100 - targetWeight}% employee attendance. Present and late days count as attended. Each assigned target has equal weight and counts up to 100%.</p>
      <p>At {bonusThreshold}% quarterly achievement, your bonus starts at {bonusThreshold}% of the planned amount. It then matches achievement up to 100%. This preview does not change payroll.</p>
      <p>Your tier uses achievement against the full calendar year’s targets. {levels.map(item => item.name + " " + item.minimum + "%+").join(" · ")}</p>
    </details>
  </section>;
}

function Simulator({ trial, setTrial }) {
  const { score, bonus } = scoreOutcome(trial.quarterly, trial.attendance);
  const { level } = annualTier(trial.annual);
  const inputs = { quarterly: "Quarterly achievement", attendance: "Attendance", annual: "Annual achievement" };
  return <div className="level-simulator">
    <div>
      {Object.entries(inputs).map(([key, label]) => <label key={key}>{label} <b>{trial[key]}%</b>
        <input type="range" min="0" max="100" step="0.1" value={trial[key]} aria-valuetext={trial[key] + "%"}
          onChange={event => setTrial({ ...trial, [key]: event.target.valueAsNumber })} />
      </label>)}
    </div>
    <div className="level-projection" aria-live="polite">
      <small>Simulated result · No changes saved</small>
      <strong>{percentage(score)} cumulative score</strong>
      <span>{percentage(bonus)} of planned quarterly bonus</span>
      <span className="simulated-tier"><TierEmblem tier={level.name} />{level.name} annual tier</span>
    </div>
  </div>;
}
