import { useEffect } from "react";
import { useAppStore } from "../lms/store/useAppStore";
import { demoAccounts } from "../lms/data/auth";
import Home2 from "./Home2";

const roles = { Student: "student", "LMS Admin": "admin" };

function openWorkspace(role) {
  const { hash } = window.location;
  const results = role === "student" && hash.startsWith("#certificate=");
  window.location.replace(results ? `/lms/student/results${hash}` : `/lms/${role}`);
}

const training = {
  roles,
  async signIn(id, password, role) {
    const matched = await useAppStore.getState().login(id, password, role);
    if (matched) openWorkspace(matched);
    return Boolean(matched);
  },
  demo(label) {
    const account = demoAccounts.find(item => item.role === roles[label]);
    return <p>Email: <code>{account.email}</code> · Password: <code>{account.password}</code></p>;
  },
};

export default function LmsLogin() {
  useEffect(() => {
    const session = useAppStore.getState();
    if (session.isAuthenticated) openWorkspace(session.role);
  }, []);
  return <Home2 training={training} />;
}
