const examples = [
  { kind: "community", title: "Community career awareness camp", date: "2026-05-12", participants: 28, status: "Completed", owner: "Mobilization team", location: "Community hall", notes: "Introduced available training programs and answered questions about enrollment and eligibility." },
  { kind: "placement", title: "Entry-level recruitment drive", date: "2026-06-18", participants: 14, status: "Completed", owner: "Placement team", location: "Training center", notes: "Candidates completed employer interviews. Placement staff planned follow-up with shortlisted candidates." },
  { kind: "exposure", title: "Industry workplace orientation", date: "2026-05-23", participants: 18, status: "Completed", owner: "Training team", location: "Partner workshop", notes: "Candidates observed workstations and joined a safety briefing and equipment demonstration." },
  { kind: "parents", title: "Batch progress meeting", date: "2026-06-08", participants: 12, status: "Completed", owner: "Center team", location: "Training center", notes: "The center shared attendance, learning progress, and the upcoming assessment schedule with families." },
  { kind: "other", title: "Workplace readiness workshop", date: "2026-06-12", participants: 20, status: "Completed", owner: "Training team", location: "Training center", notes: "Candidates practiced workplace communication and reviewed onboarding expectations." },
];

export function demoProjectEvents(db, projectId, centers) {
  if (!db.projects?.byId[projectId]?.demo && !/^PRJ-000[123]$/.test(projectId)) return [];
  return centers.flatMap((center) => {
    const batch = Object.values(db.batches.byId).find((row) => row.projectId === projectId && row.centerId === center.id);
    return examples.map((example) => ({
      ...example,
      id: `sample-${center.id}-${example.kind}`,
      projectId,
      centerId: center.id,
      batchId: example.kind === "community" ? undefined : batch?.id,
      documents: [],
      demo: true,
    }));
  });
}
