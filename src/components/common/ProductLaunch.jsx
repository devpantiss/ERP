import { useEffect, useRef, useState } from "react";
import LaunchBackdrop from "./LaunchBackdrop";
import "./productLaunch.css";

const REVEAL_MS = 2400;
const SNIP_MS = 420;
const CUT_DISTANCE = 80;

export default function ProductLaunch({ onProceed }) {
  const [phase, setPhase] = useState("closed");
  const dragStart = useRef(null);
  const scissors = useRef(null);
  const proceed = useRef(null);

  useEffect(() => {
    if (phase !== "cutting") return;
    const timer = setTimeout(() => setPhase("opening"), SNIP_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "opening") return;
    const timer = setTimeout(() => setPhase("revealed"), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "revealed") proceed.current?.focus();
  }, [phase]);

  const cut = () => {
    if (phase !== "closed") return;
    dragStart.current = null;
    scissors.current?.style.setProperty("--blade-angle", "0deg");
    setPhase("cutting");
  };

  const resetDrag = () => {
    dragStart.current = null;
    scissors.current?.style.setProperty("--cut-distance", "0px");
    scissors.current?.style.setProperty("--blade-angle", "22deg");
  };

  return (
    <main className={`product-launch is-${phase}`} aria-label="SkillAxis product launch">
      <LaunchBackdrop revealed={phase === "revealed"} onProceed={onProceed} proceedRef={proceed} />

      <div className="launch-curtain launch-curtain-left" aria-hidden="true"><span /></div>
      <div className="launch-curtain launch-curtain-right" aria-hidden="true"><span /></div>
      <div className="launch-valance" aria-hidden="true" />

      {phase !== "revealed" && <div className="launch-ceremony" inert={phase !== "closed"} aria-hidden={phase !== "closed" || undefined}>
        <header className="launch-invitation">
          <span className="launch-overline">A Pantiss Skill Universe initiative</span>
          <h1 id="launch-title">The next chapter<br /><span>begins here.</span></h1>
          <p>SKILLAXIS · THE UNVEILING</p>
        </header>
        <div className="launch-ribbon" aria-hidden="true"><span /><span /></div>
        <div className="launch-cut-guide" aria-hidden="true"><span /></div>
        <button
          ref={scissors}
          className="launch-scissors"
          aria-label="Cut the ribbon to launch SkillAxis"
          aria-describedby="launch-instructions"
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              cut();
            }
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            dragStart.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (dragStart.current === null) return;
            const distance = Math.max(0, Math.min(CUT_DISTANCE, event.clientY - dragStart.current));
            event.currentTarget.style.setProperty("--cut-distance", `${distance}px`);
            event.currentTarget.style.setProperty("--blade-angle", `${22 * (1 - distance / CUT_DISTANCE)}deg`);
            if (distance >= CUT_DISTANCE) cut();
          }}
          onPointerUp={resetDrag}
          onPointerCancel={resetDrag}
          onLostPointerCapture={resetDrag}
          onClick={(event) => { if (event.detail === 0) cut(); }}
        >
          <svg viewBox="0 0 100 120" className="launch-scissors-tool" aria-hidden="true">
            <defs><linearGradient id="scissor-steel" x1="0" x2="1"><stop stopColor="var(--launch-steel-dark)" /><stop offset=".45" stopColor="var(--launch-text)" /><stop offset="1" stopColor="var(--launch-steel-dark)" /></linearGradient></defs>
            <g className="launch-blade launch-blade-left"><path d="M51 56 L54 112 Q64 100 57 55Z" fill="url(#scissor-steel)" /><path d="M47 56 L37 36" fill="none" stroke="var(--launch-steel-dark)" strokeWidth="4" /><ellipse cx="31" cy="23" rx="12" ry="17" fill="none" stroke="var(--launch-gold)" strokeWidth="4" /></g>
            <g className="launch-blade launch-blade-right"><path d="M49 56 L46 112 Q36 100 43 55Z" fill="url(#scissor-steel)" /><path d="M53 56 L63 36" fill="none" stroke="var(--launch-steel-dark)" strokeWidth="4" /><ellipse cx="69" cy="23" rx="12" ry="17" fill="none" stroke="var(--launch-gold)" strokeWidth="4" /></g>
            <circle cx="50" cy="56" r="7" fill="var(--launch-steel-dark)" stroke="var(--launch-text)" strokeWidth="1.5" /><path d="M47 56H53" stroke="var(--launch-fold)" strokeWidth="1.5" />
          </svg>
        </button>
        <div className="launch-instructions" id="launch-instructions">
          <p>Drag gently to unveil SkillAxis</p>
          <span>Drag down to cut · Enter to unveil</span>
        </div>
      </div>}
      <p className="launch-announcement" role="status">{phase === "opening" ? "Ribbon cut. Revealing SkillAxis." : phase === "revealed" ? "SkillAxis is unveiled. Proceed to platform when ready." : ""}</p>
    </main>
  );
}
