import { useAppStore } from "../../lms/store/useAppStore";
import { batchLoginIds, generateCredential } from "../../lms/services/credentials";
import { batches } from "../../lms/data/training";
import { accessibleBatches, enrolledStudents } from "./accessModel.js";

// Recheck scope after hashing and commit the whole selection together.
export async function issueAccess({ rows, credentials, batch: requested, reset, currentAdmin }) {
  const batch = accessibleBatches(currentAdmin()).find(item => item.id === requested.id);
  if (!batch) throw new Error("Batch access is required.");
  const nextId = batchLoginIds(batch.code, credentials);
  const generated = [];
  for (const student of rows) {
    const prior = credentials[student.id];
    if (Boolean(prior) !== reset) throw new Error();
    generated.push({ student, ...await generateCredential(prior?.loginId ?? nextId()) });
  }
  const valid = enrolledStudents(currentAdmin(), batch.id);
  const courseId = batches.find(item => item.id === batch.id && item.centerId === batch.centerId)?.courseId;
  if (courseId === undefined) throw new Error("Batch is missing from the LMS.");
  const state = useAppStore.getState();
  if (state.credentials !== credentials) throw new Error("Credentials changed. Try again.");
  const next = { ...state.credentials };
  const training = { ...state.training };
  const trainees = [...state.trainees];
  for (const { student, credential } of generated) {
    const { id, name } = student;
    if (!valid.some(s => s.id === id)) throw new Error();
    if (!reset) {
      trainees.push({ id, name, email: "", department: batch.trade, role: "student", status: "Active",
        progress: 0, lastActive: "Never", avatar: name.split(" ").map(n => n[0]).join("").slice(0, 2) });
      training[id] = { projectId: batch.projectId, centerId: batch.centerId, batchId: batch.id, courseId };
    }
    next[id] = credential;
  }
  useAppStore.setState({ credentials: next, training, trainees });
  return generated;
}
