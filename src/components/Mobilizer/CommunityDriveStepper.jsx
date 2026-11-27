import { useState } from "react";
import { UsersRound } from "lucide-react";
import GuidedStepperLayout from "../common/GuidedStepperLayout";
import "./communityDriveStepper.css";
import SlidePanel from "../../components/common/SlidePanel";
import Step1EventDetails from "./Dashboard/CommunitySteps/Step1";
import Step2Location from "./Dashboard/CommunitySteps/Step2";
import Step4Review from "./Dashboard/CommunitySteps/Step4";

const STEPS = [
  { title: "Event Details", label: "Event details", description: "Set up the programme, its project and participation details." },
  { title: "Location", label: "Event location", description: "Add the venue where the programme will take place." },
  { title: "Review & Submit", label: "Review & submit", description: "Check the programme details before submitting your entry." },
];

export default function CommunityEventStepper({ onSubmit, onClose }) {
  const [step, setStep] = useState(0);
  const [canProceed, setCanProceed] = useState(false);

  const [formData, setFormData] = useState({
    eventName: "",
    project: "",
    block: "",
    gpName: "",
    eventDate: "",
    participants: "",
    location: "", // TEXT PLACE NAME ONLY
  });

  const update = (key, value) =>
    setFormData((prev) => ({ ...prev, [key]: value }));

  /* ===================== SUBMIT ===================== */

  const handleSubmit = () => {
    const payload = {
      id: Date.now(),
      name: formData.eventName,
      project: formData.project,
      block: formData.block,
      gp: formData.gpName,
      date: formData.eventDate,
      participants: Number(formData.participants),
      location: formData.location,

      // Table workflow fields
      status: "Pending",
      image: null,
      video: null,
      lat: null,
      lng: null,
      timestamp: null,
    };

    console.log("Final Submission:", payload);

    if (onSubmit) onSubmit(payload);
  };

  return (
    <SlidePanel open={true} onClose={onClose} title="Community Awareness Programme Entry" width="5xl">
      <GuidedStepperLayout
        steps={STEPS}
        currentStep={step}
        eyebrow="Community engagement"
        title="Programme setup"
        icon={UsersRound}
        className="community-engagement-stepper"
        footerHint={step < STEPS.length - 1 ? `Next: ${STEPS[step + 1].label}` : "Review your details before submitting."}
        actions={<>
          <button
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
            className="px-6 py-2 border border-yellow-400/30 rounded-md
            text-yellow-400 hover:bg-yellow-400/10 disabled:opacity-40 cursor-pointer"
          >
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              disabled={!canProceed}
              onClick={() => {
                setCanProceed(false);
                setStep(step + 1);
              }}
              className="px-8 py-2 bg-yellow-400 text-black
              rounded-md font-semibold hover:bg-yellow-300 disabled:opacity-40 cursor-pointer"
            >
              Continue →
            </button>
          ) : (
            <button
              onClick={() => {
                handleSubmit();
                onClose();
              }}
              className="px-8 py-2 bg-yellow-400 text-black
              rounded-md font-semibold hover:bg-yellow-300 cursor-pointer"
            >
              Submit
            </button>
          )}
        </>}
      >
        <div className={`community-fields community-fields--${step}`}>
          {step === 0 && (
            <Step1EventDetails
              value={formData}
              update={update}
              onValidChange={setCanProceed}
            />
          )}

          {step === 1 && (
            <Step2Location
              value={formData}
              update={update}
              onValidChange={setCanProceed}
            />
          )}

          {step === 2 && (
            <Step4Review
              value={formData}
              onValidChange={() => setCanProceed(true)}
            />
          )}

        </div>
      </GuidedStepperLayout>
    </SlidePanel>
  );
}
