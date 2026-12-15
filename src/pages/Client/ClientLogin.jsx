import { PRODUCT_BRAND } from "../../config/brand";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ChevronDown, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { AuthBrandIcon } from "../../components/common/AuthBrand";
import "../Home2.css";
import "./clientPortal.css";
import { CLIENT_ACCOUNTS } from "./clientPortalData";

const preloadStaffLogin = () => import("../Home2").catch(() => {});

const GENERATED_CLIENT_ACCOUNTS_KEY = "generatedClientAccounts";

export default function ClientLogin() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [generatedAccounts, setGeneratedAccounts] = useState([]);
  const clientAccounts = useMemo(() => [...CLIENT_ACCOUNTS, ...generatedAccounts], [generatedAccounts]);
  const [clientId, setClientId] = useState(CLIENT_ACCOUNTS[0].id);
  const [email, setEmail] = useState(CLIENT_ACCOUNTS[0].email);
  const [password, setPassword] = useState("client123");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const storedAccounts = JSON.parse(localStorage.getItem(GENERATED_CLIENT_ACCOUNTS_KEY) || "[]");
      setGeneratedAccounts(Array.isArray(storedAccounts) ? storedAccounts : []);
    } catch {
      setGeneratedAccounts([]);
    }
  }, []);

  const selectClient = (id) => {
    const nextClient = clientAccounts.find((client) => client.id === id) || clientAccounts[0] || CLIENT_ACCOUNTS[0];
    setClientId(nextClient.id);
    setEmail(nextClient.email);
    setPassword(nextClient.password || "");
    setError("");
  };

  const submit = (event) => {
    event.preventDefault();
    const match = clientAccounts.find(
      (client) =>
        client.id === clientId &&
        client.email.toLowerCase() === email.trim().toLowerCase() &&
        client.password === password
    );

    if (!match) {
      setError("Use the selected client's email and generated password.");
      return;
    }

    localStorage.setItem(
      "clientSession",
      JSON.stringify({
        id: match.id,
        name: match.name,
        email: match.email,
        projectIds: match.projectIds || [],
        signedInAt: new Date().toISOString(),
      })
    );
    sessionStorage.removeItem("staffWorkspace");
    navigate("/client/dashboard");
  };

  return (
    <main className={`login-page client-access-login${state?.authSwitch ? " login-portal-switch" : ""}`}>

      <section className="login-workspace" aria-labelledby="client-login-title">
        <div className="login-workspace-top"><span className="login-portal-label">Skill development ERP</span><span className="login-private"><LockKeyhole size={13} aria-hidden="true" /> Client portal</span></div>
        <div className="login-panel">
          <div className="login-heading">
            <span className="login-eyebrow">Your portfolio awaits</span>
            <h2 id="client-login-title">Welcome back</h2>
            <p>Sign in to review your projects and track their progress.</p>
          </div>
          <form onSubmit={submit} className="login-form">
            <label className="login-field"><span>Organization</span><span className="login-select-wrap">
              <select value={clientId} onChange={(event) => selectClient(event.target.value)}>
                {clientAccounts.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
              </select><ChevronDown size={16} aria-hidden="true" />
            </span></label>
            <Field label="Work email" type="email" value={email} onChange={setEmail} invalid={Boolean(error)} autoComplete="username" />
            <div className="login-password">
              <Field label="Password" type={showPassword ? "text" : "password"} value={password} onChange={setPassword} invalid={Boolean(error)} autoComplete="current-password" />
              <button type="button" className="login-password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
            {error && <p id="client-login-error" className="login-error" role="alert">{error}</p>}
            <button type="submit" className="login-submit">Sign in <ArrowRight size={17} aria-hidden="true" /></button>
          </form>
          <div className="login-client"><span>Part of the Pantiss team?</span><Link to="/" state={{ authSwitch: true }} onMouseEnter={preloadStaffLogin} onFocus={preloadStaffLogin}>Go to staff portal <ArrowRight size={14} aria-hidden="true" /></Link></div>
          <details className="login-demo"><summary>Demo access</summary><p>Demo organizations use password <code>client123</code>. New clients use the password provided by their project administrator.</p></details>
        </div>
        <footer className="login-footer"><span>© {new Date().getFullYear()} Pantiss Skill Universe</span><span>{PRODUCT_BRAND.initiative}</span></footer>
      </section>
      <aside className="login-story" aria-label="SkillAxis, a Pantiss Skill Universe initiative">
        <Link to="/" className="login-brand" aria-label="SkillAxis home"><AuthBrandIcon /><span><strong>{PRODUCT_BRAND.name}</strong><small>Skill division ERP</small></span></Link>
        <div className="login-story-content">
          <div className="login-emblem"><AuthBrandIcon /></div>
          <p className="login-eyebrow">{PRODUCT_BRAND.initiative}</p>
          <h1>One platform. Every skill.<br />Endless possibilities.</h1>
          <p className="login-story-description">One connected workspace to follow your projects, review delivery, and see the difference your partnership makes.</p>
        </div>
        <div className="login-story-footer"><span>Learn</span><i /><span>Upskill</span><i /><span>Empower</span></div>
      </aside>
    </main>
  );
}

function Field({ label, value, onChange, type = "text", autoComplete, invalid }) {
  return <label className="login-field"><span>{label}</span><input required type={type} value={value} onChange={(event) => onChange(event.target.value)} autoComplete={autoComplete} aria-invalid={invalid || undefined} aria-describedby={invalid ? "client-login-error" : undefined} /></label>;
}
