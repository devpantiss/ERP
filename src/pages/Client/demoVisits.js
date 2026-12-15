const clients = { nsdc: "0001", "tata-steel-foundation": "0002", mord: "0003" };
const times = ["09:30", "11:00", "13:30", "14:00", "15:30"];

export function demoVisits(clientId) {
  const suffix = clients[clientId];
  if (!suffix) return [];
  return ["Scheduled", "Completed"].flatMap((status) => times.map((time, index) => ({
    id: `demo-visit-${suffix}-${status}-${index}`, source: "client", demo: true,
    projectId: `PRJ-${suffix}`, centerId: `CTR-${suffix}`, time, status,
    date: status === "Scheduled" ? `2027-01-${11 + index}` : `2026-11-${16 + index}`,
  })));
}
