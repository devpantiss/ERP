import sample from "./demoAlerts.json" with { type: "json" };

export function demoAlerts(openProjectIds, centers, now = Date.now()) {
  const { projectId, centerId, alerts } = sample;
  if (!openProjectIds.has(projectId) || !centers.some((center) => center.id === centerId && center.projectId === projectId)) return [];

  const today = now + 330 * 60000;
  return alerts.map(({ id, days, resolutionNote, ...alert }) => ({
    ...alert, id: `demo-alert-${id}`, projectId, centerId, demo: true,
    date: new Date(today + days * 86400000).toISOString().slice(0, 10),
    resolution: resolutionNote ? { note: resolutionNote } : null,
  }));
}
