import PortalSwitcher from "../components/common/PortalSwitcher";
import { PRODUCT_BRAND } from "../config/brand";
import { useLocation } from "react-router-dom";
import { AuthBrandIcon as BrandIcon } from "../components/common/AuthBrand";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, ChevronDown } from "lucide-react";
import "./Home2.css";


const ROLE_ROUTE = {
  "Super Admin": "/super-admin",
  "Project Head": "/project-head",
  "Center Incharge": "/center-incharge",
  Mobilizer: "/mobilizer/dashboard",
  Trainer: "/trainer",
  "Placement Officer": "/placement-officer",
};

const ROLE_THEME = {
  "Super Admin": { accent: "#c73d3d", hover: "#ad3030", soft: "#c73d3d24", story: "#301919", glow: "#c73d3d30", eyebrow: "#f0aaaa" },
  "Project Head": { accent: "#7044ba", hover: "#6036a5", soft: "#7044ba24", story: "#231a34", glow: "#9870d830", eyebrow: "#c6acee" },
  "Center Incharge": { accent: "#a33578", hover: "#8c2966", soft: "#a3357824", story: "#301b2a", glow: "#c766a130", eyebrow: "#edafd4" },
  Mobilizer: { accent: "#916006", hover: "#795005", soft: "#b77b1224", story: "#302619", glow: "#d09b4330", eyebrow: "#e8c58a" },
  Trainer: { accent: "#286343", hover: "#1e5035", soft: "#28634324", story: "#102c23", glow: "#749f6030", eyebrow: "#a9cc86" },
  "Placement Officer": { accent: "#08719a", hover: "#075d7f", soft: "#08719a24", story: "#142a36", glow: "#55b4db30", eyebrow: "#9cd6ed" },
};

function AuthInput({ label, type = "text", value, onChange, ...props }) {
  return (
    <label className="login-field">
      <span>{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} required {...props} />
    </label>
  );
}

export default function Home2({ training }) {
  const lms = Boolean(training);
  const roles = training?.roles ?? ROLE_ROUTE;
  const { state } = useLocation();
  const [role, setRole] = useState(lms ? "Student" : "Project Head");
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState("");

  const [busy, setBusy] = useState(false);
  const student = lms && role === "Student";
  async function handleSubmit(event) {
    event.preventDefault();
    if (training) {
      if (busy) return;
      setBusy(true);
      setErr("");
      try {
        if (!await training.signIn(id, pw, roles[role])) {
          setErr("Check your role, email or student ID, and password.");
        }
      } catch {
        setErr("Unable to sign in. Please try again.");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (id === "kovon" && pw === "1234") {
      sessionStorage.setItem("staffWorkspace", ROLE_ROUTE[role].split("/")[1]);
      window.location.href = ROLE_ROUTE[role];
    } else {
      setErr("The ID or password is incorrect. Please try again.");
    }
  }

  const theme = ROLE_THEME[role] || ROLE_THEME.Trainer;

  return (
    <main className={`login-page staff-access-login${lms ? " lms-access-login" : ""}${state?.authSwitch ? " login-portal-switch" : ""}`} style={lms ? undefined : {
      "--login-accent": theme.accent,
      "--login-accent-hover": theme.hover,
      "--login-focus": theme.soft,
      "--login-story": theme.story,
      "--login-story-glow": theme.glow,
      "--login-eyebrow": theme.eyebrow,
      "--login-role-light": theme.eyebrow,
    }}>
      <aside className="login-story" aria-label="SkillAxis, a Pantiss Skill Universe initiative">
        <a href="/" className="login-brand" aria-label="SkillAxis home">
          <BrandIcon />
          <span><strong>{PRODUCT_BRAND.name}</strong><small>Skill division ERP</small></span>
        </a>
        <div className="login-story-content">
          <div className="login-emblem"><BrandIcon /></div>
          <p className="login-eyebrow">{PRODUCT_BRAND.initiative}</p>
          <h1>One platform. Every skill.<br />Endless possibilities.</h1>
          <p className="login-story-description">{lms ? "Access your training, track attendance and review learning outcomes in one place." : "One connected workspace for the teams shaping the next generation of skilled professionals."}</p>
        </div>
        <div className="login-story-footer"><span>Learn</span><i /><span>Upskill</span><i /><span>Empower</span></div>
      </aside>

      <section className="login-workspace" aria-labelledby="login-title">
        <div className="login-workspace-top"><span className="login-portal-label">Skill development ERP</span><span className="login-private"><LockKeyhole size={13} aria-hidden="true" /> {lms ? "LMS portal" : "Staff portal"}</span></div>
        <div className="login-panel">
          <PortalSwitcher />
          <div className="login-heading">
            <span className="login-eyebrow">{lms ? "Your learning workspace" : "Your workspace awaits"}</span>
            <h2 id="login-title">Welcome back</h2>
            <p>{lms ? "Sign in to access your training workspace." : "Sign in to manage your work and move things forward."}</p>
          </div>
          <form onSubmit={handleSubmit} className="login-form">
            <label className="login-field">
              <span>Sign in as</span>
              <span className="login-select-wrap">
                <select disabled={busy} value={role} onChange={(event) => { setRole(event.target.value); if (lms) { setId(""); setPw(""); setShowPassword(false); } setErr(""); }}>
                  {Object.keys(roles).map((name) => <option key={name}>{name}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </label>
            <AuthInput label={student ? "Email or student ID" : lms ? "Email" : "Staff ID"} value={id} onChange={setId} autoComplete="username" placeholder={student ? "Enter your email or student ID" : lms ? "Enter your registered email" : "Enter your staff ID"} aria-invalid={!!err} aria-describedby={err ? "login-error" : undefined} />
            <div className="login-password">
              <AuthInput label="Password" type={showPassword ? "text" : "password"} value={pw} onChange={setPw} autoComplete="current-password" placeholder="Enter your password" aria-invalid={!!err} aria-describedby={err ? "login-error" : undefined} />
              <button type="button" className="login-password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
            {err && <p className="login-error" id="login-error" role="alert">{err}</p>}
            <button type="submit" disabled={busy} className="login-submit">{busy ? "Signing in…" : "Sign in"} <ArrowRight size={17} aria-hidden="true" /></button>
          </form>
          <details className="login-demo"><summary>Demo access</summary>{lms ? training.demo(role) : <p>Staff ID: <code>kovon</code><span> · </span>Password: <code>1234</code></p>}</details>
        </div>
        <footer className="login-footer"><span>© {new Date().getFullYear()} Pantiss Skill Universe</span><span>{PRODUCT_BRAND.initiative}</span></footer>
      </section>
    </main>
  );
}
