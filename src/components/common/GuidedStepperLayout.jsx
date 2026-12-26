import { useEffect, useRef } from "react";
import { Check, Layers3 } from "lucide-react";
import "./guidedStepper.css";

export default function GuidedStepperLayout({ steps, currentStep, eyebrow, title, icon: Icon = Layers3, className = "", children, actions, footerHint }) {
  const contentRef = useRef(null);
  const headingRef = useRef(null);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [currentStep]);

  return (
      <div className={`guided-stepper ${className}`}>
        <div className="enrollment-progress-heading">
          <span className="enrollment-progress-icon"><Icon size={20} aria-hidden="true" /></span>
          <div><p>{eyebrow}</p><strong>{title}</strong></div>
          <span className="enrollment-step-count" aria-live="polite">Step {currentStep + 1} of {steps.length}</span>
        </div>
        <div className="stepper-meter" aria-hidden="true"><div style={{ width: ((currentStep + 1) / steps.length * 100) + "%" }} /></div>
        <div className="enrollment-layout">
          <nav className="enrollment-step-rail" aria-label={`${title} progress`}>
            <ol style={{ "--stepper-count": steps.length }}>
              {steps.map((item, index) => (
                <li key={item.label} className={`enrollment-step ${index === currentStep ? "is-current" : index < currentStep ? "is-complete" : ""}`} aria-current={index === currentStep ? "step" : undefined}>
                  <span className="enrollment-step-number" aria-hidden="true">{index < currentStep ? <Check size={16} /> : index + 1}</span>
                  <div><span className="enrollment-step-label">{item.label}</span><small>{index < currentStep ? "Completed" : index === currentStep ? "In progress" : "Upcoming"}</small></div>
                </li>
              ))}
            </ol>
          </nav>
          <section ref={contentRef} className="enrollment-content" aria-labelledby="enrollment-step-title">
            <header className="enrollment-content-heading">
              <p>Step {String(currentStep + 1).padStart(2, "0")}</p>
              <h2 ref={headingRef} tabIndex={-1} id="enrollment-step-title">{steps[currentStep].title}</h2>
              <span>{steps[currentStep].description}</span>
            </header>
            {children}
          </section>
        </div>
        <footer className="enrollment-actions">
          <p>{footerHint}</p>
          <div className="flex gap-3">{actions}</div>
        </footer>
      </div>
  );
}
