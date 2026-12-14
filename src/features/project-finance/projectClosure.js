export function advanceProjectClosure(current, action, note, actorId, at = new Date().toISOString()) {
  const allowed =
    (action === "REQUESTED" && (!current || current.status === "RETURNED")) ||
    (["APPROVED", "RETURNED"].includes(action) && current?.status === "REQUESTED");
  if (!allowed) throw new Error("This closure action is no longer available.");
  const reason = note.trim();
  if (action !== "APPROVED" && !reason) throw new Error("Enter a reason for this action.");
  return { status: action, history: [...(current?.history || []), { action, note: reason, actorId, at }] };
}
