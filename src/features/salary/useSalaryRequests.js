import { useEffect, useState } from "react";
import { transition } from "./salaryRequestModel.js";

const key = "skillaxis:salary-requests:v1";

function read() {
  const value = JSON.parse(localStorage.getItem(key) || "{}");
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid salary request data.");
  return value;
}

export function useSalaryRequests(user) {
  const [requests, setRequests] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    function refresh() {
      try {
        setRequests(read());
        setError("");
      } catch {
        setError("Cannot load requests. Check browser storage and reload.");
      }
    }
    refresh();
    const sync = event => { if (!event.key || event.key === key) refresh(); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  async function act(id, action) {
    setError("");
    setBusy(true);
    function commit() {
      const latest = read();
      const previous = latest[id];
      if (previous?.history.length !== requests[id]?.history.length) {
        setRequests(latest);
        throw new Error("The request changed. Review its latest status.");
      }
      const next = { ...latest, [id]: transition(previous, action, user) };
      localStorage.setItem(key, JSON.stringify(next));
      setRequests(next);
    }
    try {
      if (navigator.locks) await navigator.locks.request(key, commit);
      else commit();
      return true;
    } catch (err) {
      setError(err instanceof DOMException ? "Cannot save this request. Check browser storage and retry." : err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { requests, act, busy, error };
}
