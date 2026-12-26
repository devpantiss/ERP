import { useState } from "react";
import SlidePanel from "../../common/SlidePanel";
import PerformanceOverview from "../../../features/employee-performance/PerformanceOverview";

const initialBankDetails = {
  bankName: "State Bank of India",
  accountHolder: "Gautam Samanta",
  accountNumber: "3500624153309",
  ifsc: "SBIN0001234",
  branch: "Cuttack Main Branch",
  passbookImage: "/passbook.jpeg",
};

export default function MobilizerOverview() {
  const [showBankModal, setShowBankModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [bankDetails, setBankDetails] = useState(initialBankDetails);
  function handleBankChange(e) {
    const { name, value } = e.target;
    setBankDetails((prev) => ({ ...prev, [name]: value }));
  }


  return (
    <PerformanceOverview role="mobilizer" fallbackUserId="USR-0004" onBankDetails={() => setShowBankModal(true)}>
      {showBankModal && (
        <SlidePanel open={!!showBankModal} onClose={() => setShowBankModal(false)} title={editMode ? "Edit Bank Details" : "Bank Details"} width="md">
            <h3 className="text-lg font-semibold mb-4">
              {editMode ? "Edit Bank Details" : "Bank Details"}
            </h3>

            {!editMode ? (
              <>
                <Detail label="Bank Name" value={bankDetails.bankName} />
                <Detail label="Account Holder" value={bankDetails.accountHolder} />
                <Detail label="Account Number" value={bankDetails.accountNumber} />
                <Detail label="IFSC Code" value={bankDetails.ifsc} />
                <Detail label="Branch" value={bankDetails.branch} />

                <img
                  src={bankDetails.passbookImage}
                  className="mt-4 w-[260px] rounded-lg border border-yellow-400/30 bg-white p-2"
                  alt="Passbook"
                />

                <div className="flex justify-end gap-3 mt-6">
                  <button
                    onClick={() => setShowBankModal(false)}
                    className="px-4 py-2 rounded-md bg-white/10"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => setEditMode(true)}
                    className="px-4 py-2 rounded-md bg-yellow-400 text-black"
                  >
                    Edit
                  </button>
                </div>
              </>
            ) : (
              <>
                {["bankName", "accountHolder", "accountNumber", "ifsc", "branch"].map(
                  (f) => (
                    <Input
                      key={f}
                      label={f.replace(/([A-Z])/g, " $1")}
                      name={f}
                      value={bankDetails[f]}
                      onChange={handleBankChange}
                    />
                  )
                )}

                <div className="flex justify-end gap-3 mt-6">
                  <button
                    onClick={() => setEditMode(false)}
                    className="px-4 py-2 rounded-md bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setEditMode(false)}
                    className="px-4 py-2 rounded-md bg-yellow-400 text-black"
                  >
                    Save
                  </button>
                </div>
              </>
            )}
        </SlidePanel>
      )}
    </PerformanceOverview>
  );
}

function Detail({ label, value }) {
  return (
    <p className="text-sm mb-2">
      <span className="text-white/60">{label}:</span>{" "}
      <span className="text-white/90">{value}</span>
    </p>
  );
}

function Input({ label, ...props }) {
  return (
    <div className="mb-3">
      <label className="text-sm text-white/60">{label}</label>
      <input
        {...props}
        className="w-full mt-1 rounded-md bg-[#111827]
        border border-yellow-400 px-3 py-2
        text-sm text-white/90 focus:outline-none"
      />
    </div>
  );
}
