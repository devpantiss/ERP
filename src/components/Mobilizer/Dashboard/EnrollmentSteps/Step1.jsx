import { useEffect, useMemo, useRef, useState } from "react";
import {
  Factory,
  Leaf,
  Ship,
  Building2,
  Construction,
  CheckCircle,
  Wrench,
  Truck,
  Zap,
  Hammer,
} from "lucide-react";
import { useProjectStore } from "../../../../stores/projectStore";
import { selectEnrollmentCatalog } from "../../../../stores/selectors/projectSelectors";

/* ===================== ICON MAP ===================== */

const SCHOOL_ICONS = {
  "School for Mines, Steel & Aluminium": Factory,
  "School for Furniture & Fittings": Hammer,
  "School for Power & Green Energy": Zap,
  "School for Shipping & Logistics": Ship,
  "School for Construction Tech & Infra Equipments": Construction,
  "School for Green Jobs": Leaf,
};

const ROLE_ICON = {
  default: Wrench,
  operator: Truck,
  electrician: Zap,
};

/* ===================== COMPONENT ===================== */

export default function StepSelectService({
  value = {},
  onChange,
  onValidChange,
}) {
  const { records: projects, fetchAll } = useProjectStore();
  const onChangeRef = useRef(onChange);
  const onValidChangeRef = useRef(onValidChange);
  const [projectId, setProjectId] = useState(value.projectId || "");
  const [centerId, setCenterId] = useState(value.centerId || "");
  const [batchId, setBatchId] = useState(value.batchId || "");

  useEffect(() => {
    onChangeRef.current = onChange;
    onValidChangeRef.current = onValidChange;
  }, [onChange, onValidChange]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const catalog = useMemo(() => selectEnrollmentCatalog(projects), [projects]);
  const selectedSchool = catalog.find((s) => s.id === projectId);
  const selectedCenter = selectedSchool?.centers.find((c) => c.id === centerId);
  const selectedBatch = selectedCenter?.batches.find((batch) => batch.id === batchId);

  useEffect(() => {
    const payload = {
      school: selectedSchool?.school || "",
      project: selectedSchool?.name || "",
      projectId: selectedSchool?.id || "",
      center: selectedCenter?.name || "",
      centerId: selectedCenter?.id || "",
      role: selectedBatch?.role || "",
      batch: selectedBatch?.code || "",
      batchId: selectedBatch?.id || "",
    };
    onChangeRef.current?.(payload);
    onValidChangeRef.current?.(Boolean(payload.batchId && payload.role));
  }, [selectedSchool, selectedCenter, selectedBatch]);

  return (
    <div className="enrollment-program-options flex flex-col gap-12 text-white/90">

      {/* ================= SCHOOL ================= */}
      <Section title="Select School & Project">
        <Grid>
          {catalog.map((s) => {
            const Icon = SCHOOL_ICONS[s.school] || Building2;
            return (
              <EnterpriseCard
                key={s.id}
                title={s.name} detail={s.school}
                icon={Icon}
                active={projectId === s.id}
                onClick={() => {
                  setProjectId(s.id);
                  setCenterId("");
                  setBatchId("");
                }}
              />
            );
          })}
        </Grid>
      </Section>

      {/* ================= CENTER ================= */}
      {selectedSchool && (
        <Section title="Select Training Center">
          <Grid>
            {selectedSchool?.centers.map((c) => (
              <EnterpriseCard
                key={c.id}
                title={c.name}
                icon={Building2}
                active={centerId === c.id}
                onClick={() => {
                  setCenterId(c.id);
                  setBatchId("");
                }}
              />
            ))}
          </Grid>
        </Section>
      )}

      {/* ================= ROLE ================= */}
      {selectedCenter && (
        <Section title="Select Job Role & Batch">
          <Grid>
            {selectedCenter?.batches.map((batch) => (
              <EnterpriseCard
                key={batch.id}
                title={batch.role} detail={batch.code}
                icon={getRoleIcon(batch.role)}
                active={batchId === batch.id}
                onClick={() => setBatchId(batch.id)}
              />
            ))}
          </Grid>
        </Section>
      )}
    </div>
  );
}

/* ===================== UI COMPONENTS ===================== */

function Section({ title, children }) {
  return (
    <div>
      <h3 className="text-lg font-semibold text-yellow-400 mb-5">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Grid({ children }) {
  return <div className="enrollment-option-grid grid sm:grid-cols-3 gap-6">{children}</div>;
}

function EnterpriseCard({ title, detail, icon: Icon, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`enrollment-option relative cursor-pointer rounded-2xl border p-6 transition-all
        ${
          active
            ? "border-yellow-400 bg-yellow-400/10 shadow-lg"
            : "border-yellow-400/20 bg-[#020617] hover:border-yellow-400/40 hover:bg-yellow-400/5"
        }`}
    >
      {active && (
        <CheckCircle
          size={18}
          className="absolute top-4 right-4 text-yellow-400"
        />
      )}

      <div className="flex items-center gap-4">
        <div
          className={`p-3 rounded-xl border
            ${
              active
                ? "bg-yellow-400 text-black border-yellow-400"
                : "bg-transparent text-yellow-400 border-yellow-400/30"
            }`}
        >
          <Icon size={22} />
        </div>

        <p className="font-semibold text-slate-100 leading-snug">
          {title}
          {detail && <small className="mt-1 block font-normal">{detail}</small>}
        </p>
      </div>
    </button>
  );
}

/* ===================== ROLE ICON LOGIC ===================== */

function getRoleIcon(role) {
  const r = role.toLowerCase();
  if (r.includes("operator")) return Truck;
  if (r.includes("electric")) return Zap;
  return Wrench;
}
