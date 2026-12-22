import { attendanceTotals, exportAttendance, localDay, sessions } from "../../lms/services/attendance.ts";

const names = [
  "Ananya Patra", "Rohit Sahu", "Sneha Das", "Aditya Nayak", "Priya Mishra", "Arjun Behera",
  "Kavya Pradhan", "Amit Jena", "Nisha Singh", "Sourav Rout", "Meera Panda", "Vivek Mohanty",
];

export function sampleStart(today) {
  const start = new Date(today + "T12:00");
  start.setDate(start.getDate() - 29);
  return localDay(start);
}

// Generate a read-only preview. No LMS student IDs, photos or stored punches are used.
export function sampleAttendance(batch, through, cumulative, today = localDay()) {
  const students = names.map((name, i) => ({
    name, id: `preview-${batch.id}-${i}`, code: `DEMO-${String(i + 1).padStart(3, "0")}`,
  }));
  const totals = attendanceTotals(students, batch.id, through);
  const start = new Date(sampleStart(today) + "T12:00");
  const dates = [];
  for (let i = 0; i < 30; i++) {
    const day = localDay(start);
    if (day > through) break;
    if (cumulative || day === through) dates.push({ day, i });
    start.setDate(start.getDate() + 1);
  }
  return students.map((student, index) => {
    let record = null;
    for (const { day, i } of dates) {
      const variation = (index * 7 + i * 5) % 17;
      const count = index === 0 ? 3 : i === 29 ? [3, 3, 2, 0, 3, 1, 3, 3, 2, 3, 0, 3][index]
        : variation < index / 3 ? 0 : variation < index / 2 + 2 ? 2 : 3;
      const inProgress = i === 29 && index === 2;
      if (!count) continue;
      const entry = { studentId: student.id, batchId: batch.id, day, sessions: {} };
      for (const [n, session] of sessions.entries()) {
        if (n >= count && !(inProgress && n === count)) break;
        const [from, to] = session.hours.split("–");
        const punch = (hour, minutes) => ({ timestamp: Date.parse(day + "T" + hour) + minutes * 60000 });
        entry.sessions[session.key] = { punchIn: punch(from, (variation + n) % 9 - 6) };
        if (n < count) entry.sessions[session.key].punchOut = punch(to, (index + i + n) % 6);
      }
      if (cumulative) totals.add(entry);
      else record = exportAttendance(entry);
    }
    return { ...student, record };
  }).map(row => cumulative ? { ...row, score: totals.score(row.id) } : row);
}
