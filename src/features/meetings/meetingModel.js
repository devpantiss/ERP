export const staffRoles = ["SUPER_ADMIN", "PROJECT_HEAD", "CENTER_INCHARGE", "TRAINER", "MOBILIZER", "PLACEMENT_OFFICER"];
export const meetingKey = "skillaxis:meetings:v1";

export function validMeetLink(value) {
  try {
    const url = new URL(value);
    return url.origin === "https://meet.google.com" && !url.username && !url.password &&
      /^\/(?:[a-z]{3}-[a-z]{4}-[a-z]{3}|lookup\/[\w-]+)\/?$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function canAttend(meeting, viewer) {
  if (!viewer?.id) return false;
  if (meeting.kind === "internal") {
    // Old invitations have no project. Only the organizer can review those.
    if (!meeting.projectId) return viewer.role === "SUPER_ADMIN" && viewer.id === meeting.organizerId;
    return staffRoles.includes(viewer.role) && viewer.projectIds.includes(meeting.projectId);
  }
  if (meeting.kind !== "client" || !meeting.projectId || !meeting.clientId) return false;
  if (viewer.role === "SUPER_ADMIN") return viewer.id === meeting.organizerId;
  if (!viewer.projectIds.includes(meeting.projectId)) return false;
  return viewer.role === "PROJECT_HEAD" || (viewer.role === "CLIENT" && viewer.id === meeting.clientId);
}

export function readMeetings(raw) {
  const records = JSON.parse(raw ?? "[]");
  if (!Array.isArray(records) || records.some((item) => !item?.id || !Number.isFinite(item.start) ||
    !Number.isFinite(item.end) || typeof item.title !== "string" || typeof item.agenda !== "string" ||
    !validMeetLink(item.link))) throw new Error("Unable to read saved meetings.");
  return records;
}

export function scheduleMeeting(fields, viewer, options, storage = localStorage, now = Date.now()) {
  if (viewer?.role !== "SUPER_ADMIN" || !viewer.id) throw new Error("Only a Super Admin can schedule meetings.");
  const { kind, date, time } = fields;
  const title = fields.title.trim(), agenda = fields.agenda.trim(), link = fields.link.trim();
  if (!title || !agenda) throw new Error("Enter a meeting title and agenda.");
  if (!validMeetLink(link)) throw new Error("Enter a Google Meet link such as https://meet.google.com/abc-defg-hij.");
  const start = Date.parse(`${date}T${time}:00+05:30`);
  const duration = Number(fields.duration);
  if (!Number.isFinite(start) || start <= now || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
      new Date(start + 330 * 60000).toISOString().slice(0, 10) !== date) throw new Error("Choose a future date and time in IST.");
  if (!Number.isInteger(duration) || duration < 1 || duration > 1440) throw new Error("Enter a duration between 1 and 1,440 minutes.");
  const invite = options.find((item) => item.projectId === fields.projectId && item.clientId === fields.clientId);
  const project = viewer.projects?.find((item) => item.id === fields.projectId);
  if (kind === "internal" && (!project || !viewer.projectIds.includes(project.id))) {
    throw new Error("Choose an assigned project for the internal meeting.");
  }
  if (kind !== "internal" && !(kind === "client" && invite && viewer.projectIds.includes(invite.projectId))) {
    throw new Error("Choose a client and project in your workspace.");
  }
  const meeting = {
    id: crypto.randomUUID(), organizerId: viewer.id, kind, title, agenda, link, start,
    end: start + duration * 60000, ...(kind === "client" ? invite : { projectId: project.id, projectName: project.name }),
  };
  try {
    const records = readMeetings(storage.getItem(meetingKey));
    storage.setItem(meetingKey, JSON.stringify([...records, meeting]));
  } catch {
    throw new Error("Could not save the meeting. Check your browser storage and try again.");
  }
  return meeting;
}
