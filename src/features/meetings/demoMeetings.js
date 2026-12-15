const topics = [
  ["Enrollment review", "Review applications, pending documents and the next intake."],
  ["Training progress", "Check attendance, module completion and support needs."],
  ["Assessment planning", "Confirm assessment dates, assessors and venue readiness."],
  ["Employer outreach", "Review open positions and shortlist candidates for interviews."],
  ["Project outcomes", "Compare placements against targets and agree on follow-up actions."],
];

const clients = { "PRJ-0001": ["nsdc", "NSDC"], "PRJ-0002": ["tata-steel-foundation", "Tata Steel Foundation"], "PRJ-0003": ["mord", "MoRD"] };

// Preview rows never enter the notification queue or provide a live call link.
export function demoMeetings(projects) {
  return projects.flatMap((project) => {
    const client = clients[project.id];
    if (!client) return [];
    return ["internal", "client"].flatMap((kind) => topics.flatMap(([title, agenda], index) =>
      ["2026-11", "2027-01"].map((month) => {
        const start = Date.parse(`${month}-${11 + index}T${kind === "internal" ? "10" : "14"}:30:00+05:30`);
        return {
          id: `demo-${project.id}-${kind}-${start}`, demo: true, kind, title, agenda, start, end: start + 1800000,
          organizerId: "USR-0001", projectId: project.id, projectName: project.name,
          ...(kind === "client" ? { clientId: client[0], clientName: client[1] } : {}),
        };
      })));
  });
}
