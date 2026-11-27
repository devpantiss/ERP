import BrandMark from "./BrandMark";
import { PRODUCT_BRAND } from "../../config/brand";

export default function Loader({ intro = false }) {
  return (
    <div className={`skillaxis-loading${intro ? " is-intro" : ""}`} role="status" aria-live="polite" aria-label="Preparing SkillAxis workspace">
      <div className="skillaxis-loading-atmosphere" aria-hidden="true"><span /><span /></div>
      <div className="skillaxis-loading-topline" aria-hidden="true"><span><i /> SKILL DEVELOPMENT ERP</span><span>PANTISS SKILL UNIVERSE</span></div>
      <div className="skillaxis-loading-center">
        <div className="skillaxis-loading-brand">
          <span className="skillaxis-loading-halo" aria-hidden="true" />
          <span className="skillaxis-loading-orbit" aria-hidden="true"><i /><i /><i /></span>
          <svg className="skillaxis-loading-arc" viewBox="0 0 256 256" aria-hidden="true"><circle cx="128" cy="128" r="119" /><circle cx="128" cy="128" r="119" /></svg>
          <BrandMark />
        </div>
        <p className="skillaxis-loading-eyebrow">A connected world of skills</p>
        <h1>{PRODUCT_BRAND.name}</h1>
        <p className="skillaxis-loading-initiative">{PRODUCT_BRAND.initiative}</p>
        <div className="skillaxis-loading-track" aria-hidden="true"><span /></div>
        <p className="skillaxis-loading-status"><span aria-hidden="true" />Preparing your workspace</p>
      </div>
      <div className="skillaxis-loading-bottom">
        <div className="skillaxis-loading-principles" aria-hidden="true">{["Learn", "Upskill", "Empower"].map((label, index) => <span key={label} style={{ "--step": index }}><i />{label}</span>)}</div>
        <p className="skillaxis-loading-tagline">{PRODUCT_BRAND.tagline}</p>
      </div>
    </div>
  );
}
