import { useEffect, useState } from "react";
import Loader from "./Loader";
import ProductLaunch from "./ProductLaunch";

const INTRO_MS = 4000;
const EXIT_MS = 500;

export default function AppStartup({ children }) {
  const [phase, setPhase] = useState(() => {
    try {
      return window.location.pathname === "/" && !sessionStorage.getItem("skillaxis-launch-complete") ? "launch" : "intro";
    } catch { return window.location.pathname === "/" ? "launch" : "intro"; }
  });

  useEffect(() => {
    if (phase !== "intro") return;
    const reveal = setTimeout(() => setPhase("leaving"), INTRO_MS);
    return () => clearTimeout(reveal);
  }, [phase]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const finish = setTimeout(() => setPhase("ready"), EXIT_MS);
    return () => clearTimeout(finish);
  }, [phase]);

  const proceed = () => {
    try { sessionStorage.setItem("skillaxis-launch-complete", "true"); } catch { /* Continue when storage is unavailable. */ }
    setPhase("intro");
  };

  const starting = phase !== "ready";
  return (
    <>
      {phase !== "launch" && <div inert={starting} aria-hidden={starting || undefined}>{children}</div>}
      {phase === "launch" && <ProductLaunch onProceed={proceed} />}
      {starting && phase !== "launch" && (
        <div className={`application-loading-screen skillaxis-startup${phase === "leaving" ? " is-leaving" : ""}`} style={{ "--skillaxis-intro-duration": `${INTRO_MS}ms`, "--skillaxis-exit-duration": `${EXIT_MS}ms` }}>
          <Loader intro />
        </div>
      )}
    </>
  );
}
