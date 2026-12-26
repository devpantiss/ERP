import { Activity, BookOpenCheck, Clock, MapPin, UserCheck, Users } from "lucide-react";

const activities = {
  mobilizer: [
    ["mobilized", "Mobilized", Users, "sky"],
    ["enrolled", "Enrolled", UserCheck, "emerald"],
    ["workingHours", "Working hours", Clock, "amber"],
  ],
  trainer: [
    ["hours", "Training hours", Clock, "sky"],
    ["activities", "Activities", Activity, "violet"],
    ["projects", "Projects completed", BookOpenCheck, "emerald"],
    ["visits", "Exposure visits", MapPin, "amber"],
  ],
};

export default function DashboardActivity({ role, date, days = {}, selectedDay }) {
  const month = date.toLocaleDateString("en-IN", { month: "short" });
  const selected = days[String(selectedDay).padStart(2, "0")];
  return <div className="dashboard-activity">
    <h3>Activity summary</h3>
    <table>
      <thead><tr>
        <th scope="col">Activity</th>
        <th scope="col">{month} total</th>
        <th scope="col">{selectedDay ? selectedDay + " " + month : "Day"}</th>
      </tr></thead>
      <tbody>
        {activities[role].map(([key, label, Icon, tone]) => {
          const total = Object.values(days).reduce((sum, day) => sum + day[key], 0);
          return <tr key={key} data-tone={tone}>
            <th scope="row"><div><span className="workspace-metric-icon" aria-hidden="true"><Icon size={16} /></span>{label}</div></th>
            <td>{Number(total.toFixed(1))}</td>
            <td>{selectedDay ? selected?.[key] ?? 0 : "—"}</td>
          </tr>;
        })}
      </tbody>
    </table>
    <p aria-live="polite">{!selectedDay ? "Select a calendar date to compare daily activity." :
      selected ? `Showing activity for ${selectedDay} ${month}.` : `No activity recorded on ${selectedDay} ${month}.`}</p>
  </div>;
}
