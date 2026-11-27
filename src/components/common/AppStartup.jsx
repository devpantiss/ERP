import { useEffect, useState } from "react";
import Loader from "./Loader";

const INTRO_MS = 4000;
const EXIT_MS = 500;

export default function AppStartup({ children }) {
  const [phase, setPhase] = useState("intro");

  useEffect(() => {
    const reveal = setTimeout(() => setPhase("leaving"), INTRO_MS);
    const finish = setTimeout(() => setPhase("ready"), INTRO_MS + EXIT_MS);
    return () => { clearTimeout(reveal); clearTimeout(finish); };
  }, []);

  const starting = phase !== "ready";
  return (
    <>
      <div inert={starting} aria-hidden={starting || undefined}>{children}</div>
      {starting && (
        <div className={`application-loading-screen skillaxis-startup${phase === "leaving" ? " is-leaving" : ""}`} style={{ "--skillaxis-intro-duration": `${INTRO_MS}ms`, "--skillaxis-exit-duration": `${EXIT_MS}ms` }}>
          <Loader intro />
        </div>
      )}
    </>
  );
}
