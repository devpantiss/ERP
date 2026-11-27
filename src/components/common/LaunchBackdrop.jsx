import { ArrowRight } from "lucide-react";
import BrandMark from "./BrandMark";
import { PRODUCT_BRAND } from "../../config/brand";

export default function LaunchBackdrop({ revealed, onProceed, proceedRef }) {
  return (
    <section className="launch-reveal" inert={!revealed} aria-hidden={!revealed || undefined} aria-label="Introducing SkillAxis">
      <div className="launch-atmosphere" aria-hidden="true">
        <div className="launch-orbit" />
        <div className="launch-horizon" />
        <svg className="launch-light-trails" viewBox="0 0 1600 600" preserveAspectRatio="none">
          <defs>
            <filter id="launch-logo-key" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 4 0 0 -0.35" />
            </filter>
            <linearGradient id="launch-trail" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--launch-mint)" stopOpacity=".05" />
              <stop offset=".35" stopColor="var(--launch-mint)" stopOpacity=".55" />
              <stop offset=".7" stopColor="var(--launch-green)" stopOpacity=".08" />
              <stop offset="1" stopColor="var(--launch-green)" stopOpacity=".8" />
            </linearGradient>
          </defs>
          <path d="M-100 100 C380 580 850 600 1700 80 L1700 240 C920 650 360 480 -100 240Z" fill="url(#launch-trail)" opacity=".24" />
          <path d="M-100 380 C440 10 1000 650 1700 190 L1700 300 C1000 700 420 160 -100 490Z" fill="url(#launch-trail)" opacity=".17" />
          <path d="M-100 100 C380 580 850 600 1700 80" stroke="url(#launch-trail)" strokeWidth="2" fill="none" />
          <path d="M-100 380 C440 10 1000 650 1700 190" stroke="url(#launch-trail)" strokeWidth="1" fill="none" />
        </svg>
        <div className="launch-particles">{Array.from({ length: 18 }, (_, index) => <i key={index} style={{ "--particle-x": `${(index * 37 + 9) % 100}%`, "--particle-y": `${(index * 23 + 11) % 100}%`, "--particle-delay": `${index * -.7}s` }} />)}</div>
      </div>
      <header className="launch-brand-header">
        <svg className="launch-parent-logo" viewBox="70 135 1460 520" role="img" aria-label="Pantiss Skill Universe — Learn, Upskill, Empower">
          <image href="/images/brand/pantiss-logo.png" width="1600" height="822" />
        </svg>
        <span className="launch-event-label"><i /> Product launch</span>
      </header>
      <div className="launch-product-content">
        <p className="launch-product-eyebrow">Introducing a connected skill universe</p>
        <div className="launch-product-lockup"><BrandMark /><h1>{PRODUCT_BRAND.name}</h1></div>
        <h2>The connected ERP<br className="launch-mobile-break" /> for skill development.</h2>
        <p className="launch-product-tagline">{PRODUCT_BRAND.tagline}</p>
        <button className="launch-proceed" ref={proceedRef} onClick={onProceed}>Proceed to platform <ArrowRight size={18} aria-hidden="true" /></button>
        <span className="launch-product-caption">Your skill ecosystem. Connected.</span>
      </div>
      <footer className="launch-brand-footer"><span>{PRODUCT_BRAND.initiative}</span><span>Learn <i /> Upskill <i /> Empower</span></footer>
    </section>
  );
}
