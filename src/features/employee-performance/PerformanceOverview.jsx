import { useState } from "react";
import {
  ArrowRightLeft, BookOpenCheck, BriefcaseBusiness, Building2, CalendarCheck,
  ClipboardCheck, Clock, FileCheck2, GraduationCap, Handshake, IndianRupee,
  MapPin, Megaphone, Star, UserCheck, Users,
} from "lucide-react";
import MetricCard from "../../components/common/MetricCard";
import { useOverview } from "./useOverview";
import { periodRange, periods } from "./overview";
import { percent } from "./goalProgress";
import "./overview.css";

const icons = {
  mobilizer: [Users, Megaphone, ArrowRightLeft, IndianRupee],
  trainer: [Clock, MapPin, BookOpenCheck, Star, GraduationCap],
  placement: [BriefcaseBusiness, Megaphone, ArrowRightLeft, UserCheck],
  center: [Users, CalendarCheck, BriefcaseBusiness, Handshake, MapPin, FileCheck2],
  project: [Users, CalendarCheck, GraduationCap, BriefcaseBusiness, Building2, Megaphone, ClipboardCheck, Handshake],
};

const tones = new Map([
  [Users, "sky"], [Clock, "sky"], [Building2, "sky"], [BriefcaseBusiness, "sky"],
  [CalendarCheck, "emerald"], [ArrowRightLeft, "emerald"], [BookOpenCheck, "emerald"],
  [UserCheck, "amber"], [GraduationCap, "amber"], [Star, "amber"], [IndianRupee, "amber"],
  [Handshake, "amber"], [ClipboardCheck, "emerald"], [FileCheck2, "violet"],
]);

function format(value, metric) {
  if (value == null) return "—";
  const number = value.toLocaleString("en-IN", { maximumFractionDigits: 1 });
  if (metric.stars) return number + " ★";
  if (metric.currency) return "₹" + number;
  return metric.rate ? number + "%" : number;
}

function PerformanceCard({ metric, icon: Icon, onBankDetails }) {
  const { actual, target, label } = metric;
  const progress = target && actual != null ? actual / target * 100 : null;
  return <MetricCard title={label} tone={tones.get(Icon) ?? "violet"} icon={<Icon size={19} />} value={
      <span className="performance-ratio">
        <span>{format(actual, metric)}</span>{" "}
        <span className="performance-target">/ {format(target, metric)}</span>
      </span>
    }
    detail={<>
      <div className="performance-comparison">
        <span>{!target ? "No target assigned" : actual == null ? "No measurement yet" : progress >= 100 ? "Target reached" : "Progress"}</span>
        {progress != null && <strong>{percent(progress)}</strong>}
      </div>
      {progress != null && <progress aria-label={label + " target achieved"} max="100"
        value={Math.min(100, progress)} aria-valuetext={percent(progress)} />}
      {metric.currency && onBankDetails && <button type="button" className="workspace-metric-action" onClick={onBankDetails}>View bank details</button>}
    </>} />;
}

export default function PerformanceOverview({ role, fallbackUserId, project, onBankDetails, center, centerControl, children }) {
  const [period, setPeriod] = useState("Monthly");
  const [selections, setSelections] = useState({});
  const overview = useOverview(role, fallbackUserId, period, project, selections[period], center);
  return <PerformanceOverviewView {...overview} centerControl={centerControl} role={role} period={period} setPeriod={setPeriod}
    onSelect={month => setSelections({ ...selections, [period]: month })} onBankDetails={onBankDetails}>
    {children}
  </PerformanceOverviewView>;
}

export function PerformanceOverviewView({ role, range, rows, scope, sample, today, period, setPeriod, onSelect, onBankDetails, centerControl, historyMonths = [], children }) {
  const starts = periodRange(today, "Annual").months.filter((_, index) => index % periods[period] === 0);
  if (period === "Monthly") {
    const previous = new Set([range.months[0], ...historyMonths]);
    starts.push(...[...previous].filter(month => month < starts[0]).sort().reverse());
  }
  return <section aria-label="Performance Overview" className="workspace-overview performance-overview">
    <div className="performance-heading">
      <div>
        <h2>Performance Overview</h2>
        <p aria-live="polite">{range.label} · Achievement / Target{scope && " · " + scope}{sample && " · Sample data"}</p>
      </div>
      <div className="performance-controls">
        {centerControl}
        <div className="performance-period" role="group" aria-label="Performance period">
          {Object.keys(periods).map(name => <button type="button" key={name}
            aria-pressed={period === name} onClick={() => setPeriod(name)}>{name}</button>)}
        </div>
        {period !== "Annual" && (
          <select aria-label={period === "Monthly" ? "Performance month" : "Performance quarter"}
            value={range.months[0]} onChange={event => onSelect(event.target.value)}>
            {starts.map(start => <option key={start} value={start}>{periodRange(today, period, start).label}</option>)}
          </select>
        )}
      </div>
    </div>
    <div className={`performance-grid performance-${role}`}>
      {rows.map((metric, index) => <PerformanceCard key={metric.label}
        metric={metric} icon={icons[role][index]} onBankDetails={onBankDetails} />)}
    </div>
    {children}
  </section>;
}
