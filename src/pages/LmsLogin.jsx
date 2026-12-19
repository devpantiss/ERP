import { useLayoutEffect, useRef, useState } from "react";
import Home2 from "./Home2";
import "./Home2.css";

const lmsUrl = import.meta.env.VITE_LMS_URL || (import.meta.env.DEV ? "http://localhost:5173" : "");

function loginUrl() {
  try {
    const url = new URL("/login", lmsUrl);
    if (url.origin === location.origin || (url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "localhost"))) return null;
    url.searchParams.set("portal", "skillaxis");
    return url;
  } catch {
    return null;
  }
}

const login = loginUrl();

export default function LmsLogin() {
  const frame = useRef(null);
  const [state, setState] = useState("loading");
  const [height, setHeight] = useState(380);
  const [attempt, setAttempt] = useState(0);
  useLayoutEffect(() => {
    if (!login) return;
    const timer = setTimeout(() => setState("offline"), 10000);
    function receive(event) {
      if (event.origin !== login.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "pantiss:form-height" && Number.isFinite(event.data.height)) {
        setHeight(Math.max(310, Math.min(760, Math.ceil(event.data.height))));
        return;
      }
      if (event.data?.type !== "pantiss:lms-session") return;
      clearTimeout(timer);
      setState(event.data.active ? "workspace" : "login");
    }
    window.addEventListener("message", receive);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [attempt]);

  return (
    <Home2 workspace={state === "workspace"}>
      {!login ? <p role="alert">Training access is unavailable. Contact your LMS administrator.</p> :
        state === "offline" ? <div role="alert">
          <h1>Unable to reach the LMS</h1>
          <p>Check the training service and try again.</p>
          <button className="login-submit" onClick={() => { setState("loading"); setAttempt(attempt + 1); }}>Retry</button>
          <a href={login.origin}>Open LMS directly</a>
        </div> : <>
          {state === "loading" && <p role="status">Opening training workspace…</p>}
          <iframe key={attempt} ref={frame} title="LMS sign-in and training workspace"
            src={login.href} allow="camera 'src'; geolocation 'src'; clipboard-write 'src'; fullscreen 'src'"
            className="lms-frame" height={height} hidden={state === "loading"} />
        </>}
    </Home2>
  );
}
