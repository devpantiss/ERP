import { Award, Gem, Medal, Trophy } from "lucide-react";
import { bonusThreshold, targetWeight } from "./quarterlyScore";
import { ScoreGauge, BonusCoins } from "./PerformanceArtwork";
import "./quarterlyPerformance.css";

export const badges = { Silver: Medal, Gold: Award, Platinum: Trophy, Diamond: Gem };
export const truncate = value => Math.floor(value * 10) / 10;
export const percentage = value => value == null ? "—" : truncate(value) + "%";

export function ScoreSummary({ result, team = false }) {
  const { attendance, present, days, fulfillment, score } = result;
  return <section>
    <h3>{team ? "Average cumulative score" : "Cumulative score"}</h3>
    <div className="quarter-summary">
      <ScoreGauge score={score}>{percentage(score)}</ScoreGauge>
      <div>
        <small>Targets · {targetWeight}% weight</small>
        <b>{percentage(fulfillment)}</b>
        <small>Attendance · {100 - targetWeight}% weight</small>
        <b>{percentage(attendance)}</b>
      </div>
    </div>
    <small>{team ? `${result.scored} of ${result.count} employees scored` : days ? `${present} of ${days} days attended this quarter` : "Awaiting employee attendance"}</small>
  </section>;
}

export function QuarterlyBonus({ result, team = false }) {
  const { fulfillment, bonus } = result;
  return <section>
    <h3>Quarterly target achievement</h3>
    <div className="quarter-achievement">
      <strong className="quarter-number">{percentage(fulfillment)}</strong>
      <small>{bonusThreshold}% threshold</small>
    </div>
    <div className="quarter-track" aria-hidden="true">
      <span style={{ width: percentage(fulfillment ?? 0) }} />
      <i style={{ left: bonusThreshold + "%" }} />
    </div>
    <div className="quarter-bonus">
      <BonusCoins />
      <div><b>{team ? "Average bonus" : "Performance bonus"}</b>
        <small>{team ? `${result.eligible} of ${result.measured} eligible` : bonus == null ? "Awaiting target measurements" : bonus === 0
          ? `Unlocks at ${bonusThreshold}% achievement` : "of planned bonus"}</small>
      </div>
      <strong>{percentage(bonus)}</strong>
    </div>
  </section>;
}
