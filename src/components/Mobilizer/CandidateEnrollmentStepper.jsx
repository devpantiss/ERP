import { useState } from "react";
import { GraduationCap } from "lucide-react";
import GuidedStepperLayout from "../common/GuidedStepperLayout";
import SlidePanel from "../../components/common/SlidePanel";
import Step1 from "./Dashboard/EnrollmentSteps/Step1";
import Step2 from "./Dashboard/EnrollmentSteps/Step2";
import Step3 from "./Dashboard/EnrollmentSteps/Step3";
import Step4 from "./Dashboard/EnrollmentSteps/Step4";

const STEPS = [
  { title: "Select Job Role & Project", label: "Program selection", description: "Choose the project, training center, job role and batch for this enrollment." },
  { title: "Choose Your Location", label: "Address & location", description: "Locate the candidate’s address and confirm the location details." },
  { title: "Basic Information", label: "Candidate details", description: "Complete personal information, qualifications and experience." },
  { title: "Live Photo & Location", label: "Photo & verification", description: "Capture the candidate’s live photo and location to complete enrollment." },
];

export default function CandidateEnrollmentStepper({ onClose, onComplete }) {
  const [step, setStep] = useState(0);
  const [canProceed, setCanProceed] = useState(false);

  const [formData, setFormData] = useState({
    roleProject: { role: "", project: "" },
    address: { lat: null, lng: null },
    basic: { fullName: "", dateOfBirth: null, phoneNumber: "" },
    capture: { photo: "", location: null },
  });

  const update = (key, value) =>
    setFormData((prev) => ({ ...prev, [key]: value }));

  return (
    <SlidePanel open={true} onClose={onClose} title="Candidate Enrollment" width="5xl">
      <GuidedStepperLayout
        steps={STEPS}
        currentStep={step}
        eyebrow="New candidate"
        title="Enrollment setup"
        icon={GraduationCap}
        footerHint={step === STEPS.length - 1 ? "Complete verification to submit." : `Next: ${STEPS[step + 1].label}`}
        actions={<>
            <button
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition cursor-pointer
                ${
                  step === 0
                    ? "bg-slate-700 text-white/60 cursor-not-allowed"
                    : "border border-yellow-400 text-yellow-400 hover:bg-yellow-400/10"
                }`}
            >
              ← Back
            </button>

            <button
              disabled={!canProceed}
              onClick={() => {
                if (step === STEPS.length - 1) {
                  onComplete?.(formData);
                  onClose();
                } else {
                  setCanProceed(false);
                  setStep(step + 1);
                }
              }}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition cursor-pointer
                ${
                  canProceed
                    ? "bg-yellow-400 text-black hover:bg-yellow-300"
                    : "bg-slate-700 text-white/60 cursor-not-allowed"
                }`}
            >
              {step === STEPS.length - 1 ? "Submit" : "Next →"}
            </button></>}
      >
            <div className={`enrollment-fields enrollment-fields--${step}`}>
                {step === 0 && (
                  <Step1
                    value={formData.roleProject}
                    onChange={(v) => update("roleProject", v)}
                    onValidChange={setCanProceed}
                  />
                )}

                {step === 1 && (
                  <Step2
                    value={formData.address}
                    onChange={(v) => update("address", v)}
                    onValidChange={setCanProceed}
                  />
                )}

                {step === 2 && (
                  <Step3
                    value={{ ...formData.basic, role: formData.roleProject.role }}
                    onChange={(v) => update("basic", v)}
                    onValidChange={setCanProceed}
                  />
                )}

                {step === 3 && (
                  <Step4
                    value={formData.capture}
                    onChange={(v) => update("capture", v)}
                    onValidChange={setCanProceed}
                  />
                )}

            </div>
      </GuidedStepperLayout>
    </SlidePanel>
  );
}
