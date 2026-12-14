import { create } from "zustand";

const storageKey = "skillaxis:project-events";

function readEvents() {
  try {
    const events = JSON.parse(globalThis.localStorage?.getItem(storageKey) || "[]");
    return Array.isArray(events) ? events : [];
  } catch {
    return [];
  }
}

export const useProjectEventStore = create((set, get) => ({
  events: readEvents(),
  save(event) {
    const current = get().events;
    const events = current.some((item) => item.id === event.id)
      ? current.map((item) => item.id === event.id ? event : item)
      : [...current, event];
    localStorage.setItem(storageKey, JSON.stringify(events));
    set({ events });
  },
  refresh: () => set({ events: readEvents() }),
}));

if (typeof window !== "undefined") {
  const sync = (event) => {
    if (event.key === storageKey) useProjectEventStore.getState().refresh();
  };
  window.addEventListener("storage", sync);
  if (import.meta.hot) import.meta.hot.dispose(() => window.removeEventListener("storage", sync));
}
