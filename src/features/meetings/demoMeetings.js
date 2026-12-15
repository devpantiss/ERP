import fixtures from "./demoMeetings.json" with { type: "json" };

// Keep both tabs populated with sample sessions around today's IST date.
export function demoMeetings(projects, now = Date.now()) {
  const today = new Date(now + 330 * 60000).toISOString().slice(0, 10);
  return projects.flatMap((project) => {
    const client = fixtures.clients[project.id];
    if (!client) return [];
    const projectIndex = Object.keys(fixtures.clients).indexOf(project.id);
    return ["internal", "client"].flatMap((kind) => {
      // Stagger sample calls so different teams have distinct time slots and topics.
      const time = `${(kind === "internal" ? 10 : 14) + projectIndex}:30`;
      const offset = projectIndex + (kind === "internal" ? 0 : 2);
      const base = Date.parse(`${today}T${time}:00+05:30`);
      return fixtures.sessions.flatMap((session, index) =>
        [-1, 1].map((direction) => {
          const days = direction * (1 + (index + offset) % fixtures.sessions.length);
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
