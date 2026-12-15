import { Bell } from "lucide-react";
import { Link } from "react-router-dom";
import { useMeetings } from "./useMeetings";

export default function MeetingBell({ basePath }) {
  const { unread = [] } = useMeetings(basePath);
  const label = unread.length ? `${unread.length} new meeting invitation${unread.length === 1 ? "" : "s"} · ${unread[0].title}` : "Meetings";
  return <Link to={`${basePath}/meetings`} aria-label={label} title={label}
    className="relative ml-auto grid size-10 shrink-0 place-items-center rounded-full text-[var(--role-text)] hover:bg-[var(--role-soft)]">
    <Bell size={19} aria-hidden="true" />
    <span className="sr-only" role="status">{label}</span>
    {unread.length > 0 && <span aria-hidden="true" className="absolute top-0 right-0 min-w-4 rounded-full bg-[var(--role-primary)] px-1 text-center text-[10px] leading-4 text-[var(--role-on-primary)]">{unread.length}</span>}
  </Link>;
}
