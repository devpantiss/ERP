import { monthLabel, shiftMonth } from "./employeeReportModel.js";

export const periods = { Monthly: 1, Quarterly: 3, Annual: 12 };

export function periodRange(today, period, selectedMonth) {
  const current = selectedMonth ?? today.slice(0, 7);
  const size = periods[period];
  const offset = (Number(current.slice(5)) - 1) % size;
  const first = shiftMonth(current, -offset);
  const months = Array.from({ length: size }, (_, i) => shiftMonth(first, i));
  const year = current.slice(0, 4);
  const label = size === 1 ? monthLabel(current) : size === 12 ? year
    : `Q${Math.ceil(Number(current.slice(5)) / 3)} · ${monthLabel(first).slice(0, 3)} – ${monthLabel(months[2]).slice(0, 3)} ${year}`;
  return { months, label, elapsed: months.filter(month => month <= today.slice(0, 7)).length };
}

// Sample monthly volumes and thresholds for the demo dashboards.
const enrolled = { label: "Candidates Enrolled", target: 120, volume: 106 };
const placed = { label: "Candidates Placed", target: 80, volume: 67 };
const attendance = { label: "Attendance", target: 95, rate: 91 };
const meetings = { label: "Parent Teacher Meetings", target: 4, volume: 3 };
const visits = { label: "Exposure Visits", target: 3, volume: 2 };
export const metrics = {
  mobilizer: [
    { ...enrolled, source: "Enrolled" },
    { label: "Community Drives Conducted", source: "Community Drives", target: 10, volume: 8 },
    { label: "Mobilization to Enrollment", target: 40, rate: 35 },
    { label: "Revenue Generated", target: 180000, volume: 159000, currency: true },
  ],
  trainer: [
    { label: "Training Hours", source: "Training Hours", target: 120, volume: 104 },
    { ...visits, source: visits.label },
    { label: "Projects Completed", target: 5, volume: 4 },
    { label: "Cumulative Student Review", target: 4.5, rate: 4.3, stars: true },
    { label: "Students Certified", target: 50, volume: 42 },
  ],
  placement: [
    { label: "Placed Candidates", source: "Placed Candidates", target: 50, volume: 42 },
    { label: "Placement Drives", source: "Placement Drives Conducted", target: 5, volume: 4 },
    { label: "Placed to Joined Rate", target: 90, rate: 86 },
    { label: "Retention", target: 85, rate: 81 },
  ],
  center: [
    enrolled, { ...attendance, label: "Cumulative Center Student Attendance", source: "Center Attendance (%)" },
    placed, meetings, visits, { label: "Overall Documentation Completion Score", target: 100, rate: 92 },
  ],
  project: [
    { ...enrolled, target: 480, volume: 424 }, attendance,
    { label: "Candidates Certified", target: 400, volume: 362 },
    { ...placed, target: 320, volume: 268 },
    { label: "Client Visits", source: "Client Visits Completed", target: 6, volume: 5 },
    { label: "Events", target: 8, volume: 7 },
    { label: "Audits", source: "QC Audits Closed", target: 4, volume: 3 },
    { ...meetings, target: 16, volume: 12 },
  ],
};

// Distribute only illustrative volumes. Rotate the remainder so monthly counts
// sum to the same totals across centers, quarters and years.
function sampleShare(value, month, center) {
  if (!center) return value;
  const position = (center.index + Number(month.slice(5))) % center.count;
  return Math.floor(value / center.count) + Number(position < value % center.count);
}

export function overviewRows(role, range, reports, project, center) {
  const sample = reports.some(report => report.sample);
  const assigned = reports.flatMap((report, index) => report.assigned.map(row => ({
    ...row, elapsed: index < range.elapsed,
  })));
  const rows = metrics[role].map((metric, index) => {
    const matches = assigned.filter(row => row.label === (metric.source ?? metric.label) &&
      (!project || row.project === project));
    if (matches.length) {
      if (sample && center && !matches.some(row => row.projectId === center.projectId)) {
        return { ...metric, actual: null, target: null };
      }
      const measured = matches.filter(row => row.elapsed && row.actual != null);
      const weight = row => row.attendanceCount ?? 1;
      const units = measured.reduce((sum, row) => sum + weight(row), 0);
      const achieved = measured.reduce((sum, row) => sum + row.actual * weight(row), 0);
      const planned = matches.reduce((sum, row) => sum + row.target, 0);
      // Demo profiles contain historical months only. Extend their plan through period end.
      const plan = sample ? planned / matches.length * range.months.length : planned;
      return {
        ...metric,
        target: metric.rate ? planned / matches.length : plan,
        incomplete: matches.some(row => row.elapsed && row.actual == null),
        actual: !units ? null : metric.rate ? achieved / units : achieved,
      };
    }
    if (!sample) return { ...metric, target: null, actual: null };
    const { months, elapsed } = range;
    const data = project && placementSamples[project];
    const [volume, target] = data?.[index] ?? [metric.volume, metric.target];
    const values = months.slice(0, elapsed).map(month => {
      const variation = (Number(month.slice(5)) + index) % 5 - 2;
      if (metric.rate) return (data?.[index]?.[0] ?? metric.rate) + variation * (metric.stars ? 0.1 : 1);
      return sampleShare(Math.round(volume * (1 + variation * 0.06)), month, center);
    });
    const sum = values.reduce((a, b) => a + b, 0);
    return { ...metric, target: metric.rate ? target : months.reduce((total, month) => total + sampleShare(target, month, center), 0), actual: !elapsed ? null : metric.rate ? sum / elapsed : sum };
  });
  if (sample && role === "mobilizer") {
    const enrollment = rows[0];
    const revenue = rows.find(row => row.currency);
    revenue.actual = enrollment.actual == null ? null : enrollment.actual * 1500;
    revenue.target = enrollment.target * 1500;
  }
  return rows;
}

const placementSamples = {
  "Shaksham Sundargarh": [[42, 50], [4, 5], [86, 90], [81, 85]],
  "DMF Jajpur": [[28, 35], [2, 3], [86, 90], [75, 85]],
  "DMF Kalahandi": [[31, 40], [3, 4], [84, 90], [81, 85]],
  "DMF Keonjhar": [[35, 45], [3, 4], [86, 90], [83, 85]],
};
