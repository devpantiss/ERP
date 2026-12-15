import { useState } from "react";
import { DayPicker } from "react-day-picker";
import { BriefcaseBusiness, CalendarDays, ChevronDown, Clock, Users, Video, X } from "lucide-react";
import { validMeetLink } from "./meetingModel";
import "./meetings.css";

const timeZone = "Asia/Kolkata";
const day = new Intl.DateTimeFormat("en-IN", { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const time = new Intl.DateTimeFormat("en-IN", { timeZone, hour: "numeric", minute: "2-digit" });

function MeetingRow({ meeting, now }) {
  const { start, end, kind, title, agenda, projectName, clientName, link, demo } = meeting;
  const client = kind === "client";
  const live = start <= now && end > now;
  const Icon = client ? BriefcaseBusiness : Users;
  return (
    <article className="meeting-row" data-kind={kind}>
      <div className="meeting-time">
        <time dateTime={new Date(start).toISOString()}>{time.format(start)}</time>
        <span><Clock size={13} />{(end - start) / 60000} min</span>
      </div>
      <div className="meeting-copy">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold">{title}</h3>
          {live && <span className="text-xs font-medium text-[var(--workspace-success)]">In progress</span>}
          {demo && <span className="meeting-demo">Demo</span>}
        </div>
        <div className="meeting-context">
          <span><Icon size={14} />{client ? clientName : "Internal team"}</span>
          <span>{projectName || "Unassigned"}</span>
        </div>
        <p className="meeting-agenda"><span className="sr-only">Agenda </span>{agenda}</p>
        <details>
          <summary>Details <ChevronDown size={14} /><span className="sr-only"> for {title}</span></summary>
          <p>Hosted by Super Admin · {client ? "Super Admin, Project Head and client" : projectName ? "Project team" : "Organizer only"}</p>
          <p>Ends {day.format(start) !== day.format(end) && day.format(end)} {time.format(end)} IST</p>
        </details>
      </div>
      {end > now && validMeetLink(link) && (
        <a className="meeting-join" href={link} target="_blank" rel="noopener noreferrer">
          <Video size={17} />Join Meet
          <span className="sr-only"> for {title} · {projectName} (opens in a new tab)</span>
        </a>
      )}
    </article>
  );
}

export default function MeetingAgenda({ items, now, history }) {
  const [selected, setSelected] = useState();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const groups = new Map();
  for (const meeting of items) {
    const date = day.format(meeting.start);
    if (!groups.has(date)) groups.set(date, []);
    groups.get(date).push(meeting);
  }
  const dateFilter = selected && day.format(selected);
  const dates = [...groups.values()].map(([first]) => new Date(first.start));
  const clear = () => setSelected(undefined);

  return (
    <div className="meeting-layout">
      <button type="button" className="meeting-calendar-toggle" aria-expanded={calendarOpen}
        onClick={() => setCalendarOpen(!calendarOpen)}>
        <CalendarDays size={17} />Filter by date <ChevronDown size={16} />
      </button>
      <aside aria-label="Filter meetings by date" className="meeting-calendar" data-open={calendarOpen}>
        <DayPicker mode="single" timeZone={timeZone} weekStartsOn={1} defaultMonth={dates[0]}
          selected={selected} onSelect={(date) => { setSelected(date); setCalendarOpen(false); }}
          disabled={(date) => !groups.has(day.format(date))}
          modifiers={{ scheduled: dates }} modifiersClassNames={{ scheduled: "meeting-scheduled" }} />
        <div className="meeting-key"><span />{history ? "Past meetings" : "Upcoming meetings"}</div>
      </aside>
      <div className="min-w-0">
        {selected && <button type="button" className="meeting-clear" onClick={clear}>Show all dates <X size={15} /></button>}
        {[...groups].map(([date, meetings]) => {
          if (dateFilter && date !== dateFilter) return null;
          const relative = date === day.format(now) ? "Today" : date === day.format(now + 86400000) ? "Tomorrow" : null;
          return (
            <section className="meeting-day" key={date}>
              <h2>{relative && <span>{relative}</span>}{date}</h2>
              <div className="meeting-list">
                {meetings.map((meeting) => <MeetingRow key={meeting.id} meeting={meeting} now={now} />)}
              </div>
            </section>
          );
        })}
        {dateFilter && !groups.has(dateFilter) && <p role="status">No meetings on {dateFilter}.</p>}
      </div>
    </div>
  );
}
