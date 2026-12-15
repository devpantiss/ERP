import fixtures from "./demoMeetings.json" with { type: "json" };

// Keep both tabs populated with sample sessions around today's IST date.
export function demoMeetings(projects, now = Date.now()) {
  const today = new Date(now + 330 * 60000).toISOString().slice(0, 10);
  return projects.flatMap((project) => {
    const client = fixtures.clients[project.id];
    if (!client) return [];
    return ["internal", "client"].flatMap((kind) => {
      const time = kind === "internal" ? "10:30" : "14:30";
      const base = Date.parse(`${today}T${time}:00+05:30`);
      return fixtures.sessions.flatMap((session, index) =>
        [-(index + 1), index + 1].map((days) => {
          const start = base + days * 86400000;
          return {
            ...session, id: `demo-${project.id}-${kind}-${start}`, demo: true, kind, start, end: start + 1800000,
            organizerId: "USR-0001", projectId: project.id, projectName: project.name,
            ...(kind === "client" ? client : {}),
          };
        }));
    });
  });
}
