import { demoMeetings } from "./demoMeetings";
import { useEffect, useState } from "react";
import { mockDb, getRoleScopes } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { applyRoleScope } from "../../services/mockApiClient";
import { CLIENT_ACCOUNTS } from "../../pages/Client/clientPortalData";
import { canAttend, meetingKey, readMeetings } from "./meetingModel";

const changeEvent = "skillaxis-meetings-changed";

export function notifyMeetings() {
  window.dispatchEvent(new Event(changeEvent));
}

function clientOptions(projects) {
  const generated = JSON.parse(localStorage.getItem("generatedClientAccounts") || "[]");
  const accounts = [...CLIENT_ACCOUNTS, ...generated];
  return projects.flatMap((project) => {
    const agency = mockDb.fundingAgencies.byId[project.fundingAgencyId];
    return accounts.filter((client) => client.projectIds ? client.projectIds.includes(project.id)
      : [agency?.shortName, agency?.name].includes(client.name)).map((client) => ({
      projectId: project.id, projectName: project.name, clientId: client.id, clientName: client.name,
    }));
  });
}

function workspace(basePath, session) {
  const projects = Object.values(mockDb.projects.byId);
  if (basePath === "/client") {
    const client = JSON.parse(localStorage.getItem("clientSession") || "null");
    if (!client?.id || !client.email) return {};
    const projectIds = clientOptions(projects).filter((option) => option.clientId === client.id).map((item) => item.projectId);
    return { viewer: { role: "CLIENT", id: client.id, projectIds } };
  }
  const slug = basePath.slice(1);
  const role = slug.toUpperCase().replaceAll("-", "_");
  const user = session || (sessionStorage.getItem("staffWorkspace") === slug &&
    Object.values(mockDb.users.byId).find((person) => getRoleScopes(person, mockDb).roleCodes.includes(role)));
  if (!user || !getRoleScopes(user, mockDb).roleCodes.includes(role)) return {};
  const scoped = applyRoleScope("projects", projects, user);
  return {
    viewer: { role, id: user.id, projects: scoped, projectIds: scoped.map((item) => item.id) },
    options: role === "SUPER_ADMIN" ? clientOptions(scoped) : [],
  };
}

export function useMeetings(basePath) {
  const session = useAuthStore((state) => state.currentUser);
  const [{ now }, refresh] = useState(() => ({ now: Date.now() }));
  useEffect(() => {
    const update = () => refresh({ now: Date.now() });
    window.addEventListener("storage", update);
    window.addEventListener(changeEvent, update);
    const timer = setInterval(update, 30000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", update);
      window.removeEventListener(changeEvent, update);
    };
  }, []);
  try {
    const { viewer, options } = workspace(basePath, session);
    if (!viewer) return {};
    const saved = readMeetings(localStorage.getItem(meetingKey));
    const samples = demoMeetings(viewer.projectIds.map((id) => mockDb.projects.byId[id]).filter(Boolean), now);
    const visible = (items) => items.filter((item) => canAttend(item, viewer));
    const byStart = (a, b) => a.start - b.start;
    const meetings = visible(saved);
    const examples = visible(samples).sort(byStart);
    const upcoming = [...meetings.filter((item) => item.end > now), ...examples.filter((item) => item.end > now).slice(0, 5)].sort(byStart);
    const past = [...meetings.filter((item) => item.end <= now), ...examples.filter((item) => item.end <= now).slice(-5)].sort((a, b) => b.start - a.start);
    const seenKey = `${meetingKey}:seen:${viewer.role}:${viewer.id}`;
    const seen = new Set(JSON.parse(localStorage.getItem(seenKey) || "[]"));
    const unread = upcoming.filter((item) => !item.demo && !seen.has(item.id));
    return { viewer, options, upcoming, past, unread, seenKey, now };
  } catch {
    return { error: "Meetings could not be loaded. Check browser storage and reload." };
  }
}
