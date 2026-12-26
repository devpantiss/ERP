import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { usePerformanceSummary } from "./useOverview";
import { annualTier, bonusThreshold, levels, quarterlyScore, scoreOutcome, targetAchievement, targetWeight } from "./quarterlyScore";
import TierEmblem from "./TierEmblem";
import { percentage, truncate, QuarterlyBonus, ScoreSummary } from "./PerformanceCards";

function AnnualRanking({ achievement, year }) {
  const { level, next } = annualTier(achievement);
  const gap = next && Math.ceil((next.minimum - achievement) * 10) / 10;
  return <section>
    <h3>Annual tier ranking · {year}</h3>
    {level ? <div className="tier-current">
      <TierEmblem tier={level.name} />
      <div className="tier-status">
        <div><strong>{level.name}</strong><span>{percentage(achievement)}</span></div>
        <div className="quarter-track" aria-hidden="true">
          <span style={{ width: percentage(achievement) }} />
        </div>
        <small>{next ? `${gap} more ${gap === 1 ? "point" : "points"} to ${next.name}` : "Highest tier reached"}</small>
      </div>
    </div> : <small>Awaiting annual targets</small>}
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
