import PageHeading from "../../components/common/PageHeading";
import Pagination from "../../components/common/Pagination";
import SlidePanel from "../../components/common/SlidePanel";
import TableExportActions from "../../components/common/TableExportActions";
import { useEffect, useState, useMemo } from "react";
import { usePlacementStore } from "../../stores/placementStore";
import { selectPlacementCandidateRows } from "../../stores/selectors/placementSelectors";
import {
  FaPlus,
  FaUsers,
  FaMoneyBillWave,
  FaCheckCircle,
  FaFileAlt,
  FaSearch,
  FaUpload,
  FaEye,
  FaClock,
} from "react-icons/fa";
import PlacementStudentDetailsStepperPage from "./PlacementStudentDetailsStepper";

const getStatus = (row) => {
  if (row.docs.offer && row.docs.bank) return "Verified";
  return "Pending";
};

/* ================= MAIN COMPONENT ================= */

export default function CandidatePlacementSheetEnterpriseDark() {
  const { drives, fetchDrives } = usePlacementStore();
  const [documentState, setDocumentState] = useState({});
  const [previewFile, setPreviewFile] = useState(null);
  const [progress, setProgress] = useState({});
  const [page, setPage] = useState(1);

  const [searchTerm, setSearchTerm] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [centerFilter, setCenterFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [jobRoleFilter, setJobRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);

  const pageSize = 20;

  useEffect(() => {
    fetchDrives();
  }, [fetchDrives]);

  const baseRows = useMemo(() => selectPlacementCandidateRows(drives), [drives]);
  const data = useMemo(
    () =>
      baseRows.map((row) => ({
        ...row,
        docs: { ...row.docs, ...(documentState[row.id] || {}) },
      })),
    [baseRows, documentState]
  );

  const projects = useMemo(() => Array.from(new Set(data.map((row) => row.project))).filter(Boolean), [data]);
  const centers = useMemo(() => Array.from(new Set(data.map((row) => row.center))).filter(Boolean), [data]);
  const jobRoles = useMemo(() => Array.from(new Set(data.map((row) => row.designation))).filter(Boolean), [data]);
  const batches = useMemo(() => Array.from(new Set(data.map((row) => row.batch))).filter(Boolean), [data]);

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      const matchesSearch =
        !searchTerm ||
        row.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.designation.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesProject = !projectFilter || row.project === projectFilter;
      const matchesCenter = !centerFilter || row.center === centerFilter;
      const matchesBatch = !batchFilter || row.batch === batchFilter;
      const matchesJobRole = !jobRoleFilter || row.designation === jobRoleFilter;
      const matchesStatus = !statusFilter || getStatus(row) === statusFilter;

      return matchesSearch && matchesProject && matchesCenter && matchesBatch && matchesJobRole && matchesStatus;
    });
  }, [data, searchTerm, projectFilter, centerFilter, batchFilter, jobRoleFilter, statusFilter]);

  /* ================= PAGINATION ================= */

  const totalPages = Math.ceil(filteredData.length / pageSize);

  const paginatedData = filteredData.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  /* ================= STATS ================= */

  const total = filteredData.length;
  const placed = filteredData.filter((d) => d.company).length;
  const documentsPending = filteredData.filter((row) => getStatus(row) !== "Verified").length;
  const avgSalary =
    filteredData.reduce((acc, curr) => acc + (curr.salary || 0), 0) /
    (filteredData.length || 1);

  /* ================= FILE UPLOAD ================= */

  const simulateUpload = (id, field, file) => {
    let percent = 0;

    const interval = setInterval(() => {
      percent += 10;

      setProgress((prev) => ({
        ...prev,
        [`${id}_${field}`]: percent,
      }));

      if (percent >= 100) {
        clearInterval(interval);

        setDocumentState((prev) => ({
          ...prev,
          [id]: {
            ...(prev[id] || {}),
            [field]: file,
          },
        }));
      }
    }, 150);
  };

  const exportColumns = useMemo(
    () => [
      { key: "name", header: "Candidate" },
      { key: "project", header: "Project" },
      { key: "center", header: "Center" },
      { key: "batch", header: "Batch" },
      { key: "company", header: "Company" },
      { key: "designation", header: "Designation" },
      { key: "salary", header: "Salary", type: "currency" },
      { key: "joiningDate", header: "Joining Date", type: "date" },
      {
        key: "status",
        header: "Status",
        exportValue: (row) => getStatus(row),
      },
      {
        key: "offerDoc",
        header: "Offer",
        exportValue: (row) => (row.docs.offer ? "Uploaded" : "Pending"),
      },
      {
        key: "m1Doc",
        header: "M1",
        exportValue: (row) => (row.docs.m1 ? "Uploaded" : "Pending"),
      },
      {
        key: "m2Doc",
        header: "M2",
        exportValue: (row) => (row.docs.m2 ? "Uploaded" : "Pending"),
      },
      {
        key: "m3Doc",
        header: "M3",
        exportValue: (row) => (row.docs.m3 ? "Uploaded" : "Pending"),
      },
      {
        key: "bankDoc",
        header: "Bank",
        exportValue: (row) => (row.docs.bank ? "Uploaded" : "Pending"),
      },
    ],
    []
  );
  const canExport = true;

  /* ================= RENDER ================= */

  return (
    <div className="min-h-screen w-full min-w-0 max-w-full bg-[#0B1120] p-6 text-white/90 space-y-6">

      <PageHeading title="Placement Candidates" description="Review candidate records, placement status and supporting documents." eyebrow="Placement management" />

      {/* ================= SUMMARY CARDS ================= */}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <StatCard title="Total Candidates" value={total} icon={<FaUsers />} />
        <StatCard title="Placed" value={placed} icon={<FaCheckCircle />} />
        <StatCard
          title="Average Salary"
          value={`₹ ${Math.round(avgSalary)}`}
          icon={<FaMoneyBillWave />}
        />
        <StatCard
          title="Documents Pending"
          value={documentsPending}
          icon={<FaFileAlt />}
        />
      </div>

      {/* ================= FILTER + ACTION ================= */}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* FILTER PANEL */}

        <div className="lg:col-span-3 bg-[#111827] border border-cyan-900 rounded-xl p-5 shadow-lg">

          <div className="flex items-center justify-between mb-4">
            <h3 className="text-cyan-400 font-semibold text-sm tracking-wide">
              FILTER CANDIDATES
            </h3>

            <button
              onClick={() => {
                setSearchTerm("");
                setProjectFilter("");
                setCenterFilter("");
                setBatchFilter("");
                setJobRoleFilter("");
                setStatusFilter("");
                setPage(1);
              }}
              className="text-xs text-white/60 hover:text-cyan-400"
            >
              Clear Filters
            </button>
          </div>

          <div className="border-t border-white/[0.08] mb-5" />

          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">

            {/* Search */}

            <div className="space-y-1">
              <label className="text-xs text-white/60">Search</label>

              <div className="relative">
                <FaSearch className="absolute top-1/2 -translate-y-1/2 left-3 text-gray-500 text-sm" />

                <input
                  placeholder="Candidate name..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(1);
                  }}
                  className="w-full bg-[#020617] border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-sm
                  focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-white/60">Center</label>
              <select
                value={centerFilter}
                onChange={(e) => {
                  setCenterFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#020617] border border-gray-700 rounded-lg p-2 text-sm"
              >
                <option value="">All Centers</option>
                {centers.map((center) => (
                  <option key={center} value={center}>{center}</option>
                ))}
              </select>
            </div>

            {/* Project */}

            <div className="space-y-1">
              <label className="text-xs text-white/60">Project</label>

              <select
                value={projectFilter}
                onChange={(e) => {
                  setProjectFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#020617] border border-gray-700 rounded-lg p-2 text-sm"
              >
                <option value="">All Projects</option>
                {projects.map((project) => (
                  <option key={project} value={project}>{project}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-white/60">Job Role</label>
              <select
                value={jobRoleFilter}
                onChange={(e) => {
                  setJobRoleFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#020617] border border-gray-700 rounded-lg p-2 text-sm"
              >
                <option value="">All Job Roles</option>
                {jobRoles.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-white/60">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#020617] border border-gray-700 rounded-lg p-2 text-sm"
              >
                <option value="">All Status</option>
                <option value="Verified">Verified</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            {/* Batch */}

            <div className="space-y-1">
              <label className="text-xs text-white/60">Batch</label>

              <select
                value={batchFilter}
                onChange={(e) => {
                  setBatchFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#020617] border border-gray-700 rounded-lg p-2 text-sm"
              >
                <option value="">All Batches</option>
                {batches.map((batch) => (
                  <option key={batch} value={batch}>{batch}</option>
                ))}
              </select>
            </div>

          </div>
        </div>

        {/* ACTION BUTTON */}

        <div className="lg:col-span-1 flex lg:justify-end lg:items-start">

          <div className="w-full lg:w-auto">

            <div className="flex flex-col gap-2">
              <TableExportActions
                moduleName="Placement List"
                fileName="placement_list"
                columns={exportColumns}
                rows={filteredData}
                canExport={canExport}
                company={{
                  name: "Pantiss ERP",
                  logo: "/activity.png",
                }}
              />

              <button
                onClick={() => setShowForm(true)}
                className="
              w-full lg:w-auto
              bg-cyan-500 hover:bg-cyan-400
              text-black
              px-5 py-2.5
              rounded-lg
              flex items-center justify-center gap-2
              font-semibold
              shadow-lg
              transition
              "
              >
                <FaPlus />
                Enter Candidate Details
              </button>
            </div>

            <p className="text-xs text-gray-500 mt-2 lg:text-right">
              Add new placement record
            </p>

          </div>

        </div>

      </div>

      {/* ================= TABLE ================= */}

      <div className="w-full max-w-full bg-[#111827] border border-cyan-900 rounded-xl overflow-hidden shadow-lg">

        <div className="w-full max-w-full overflow-x-auto">

          <table className="min-w-[1400px] w-full text-sm">

            <thead className="bg-[#020617] text-cyan-300 sticky top-0 z-10">

              <tr className="text-xs uppercase tracking-wider">

                <th className="px-4 py-3 text-left min-w-[180px]">Candidate</th>
                <th className="px-4 py-3 text-left min-w-[140px]">Project</th>
                <th className="px-4 py-3 text-left min-w-[120px]">Center</th>
                <th className="px-4 py-3 text-left min-w-[120px]">Batch</th>
                <th className="px-4 py-3 text-left min-w-[180px]">Company</th>
                <th className="px-4 py-3 text-left min-w-[160px]">Designation</th>
                <th className="px-4 py-3 text-left min-w-[120px]">Salary</th>
                <th className="px-4 py-3 text-left min-w-[140px]">Joining Date</th>
                <th className="px-4 py-3 text-left min-w-[120px]">Status</th>

                <th className="px-4 py-3 text-center min-w-[140px]">Offer</th>
                <th className="px-4 py-3 text-center min-w-[140px]">M1</th>
                <th className="px-4 py-3 text-center min-w-[140px]">M2</th>
                <th className="px-4 py-3 text-center min-w-[140px]">M3</th>
                <th className="px-4 py-3 text-center min-w-[160px]">Bank</th>

              </tr>

            </thead>

            <tbody>
            {paginatedData.map((row) => (

                <tr
                  key={row.id}
                  className="border-t border-white/[0.08] hover:bg-[#0B1120]"
                >

                  <td className="px-4 py-3 font-medium">{row.name}</td>
                  <td className="px-4 py-3">{row.project}</td>
                  <td className="px-4 py-3">{row.center}</td>
                  <td className="px-4 py-3">{row.batch}</td>
                  <td className="px-4 py-3">{row.company}</td>
                  <td className="px-4 py-3">{row.designation}</td>
                  <td className="px-4 py-3 text-green-400">₹ {row.salary}</td>
                  <td className="px-4 py-3">{row.joiningDate}</td>

                  <td className="px-4 py-3">
                    <StatusBadge status={getStatus(row)} />
                  </td>

                  {["offer", "m1", "m2", "m3", "bank"].map((field) => (
                    <td key={field} className="px-4 py-3 text-center">
                      <UploadCell
                        file={row.docs[field]}
                        progress={progress[`${row.id}_${field}`]}
                        onUpload={(file) =>
                          simulateUpload(row.id, field, file)
                        }
                        onPreview={() =>
                          setPreviewFile(row.docs[field])
                        }
                      />
                    </td>
                  ))}

                </tr>

              ))}

            </tbody>

          </table>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </div>

      </div>

      {previewFile && (
        <PreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {/* SlidePanel Form */}
      {showForm && (
        <PlacementStudentDetailsStepperPage onClose={() => setShowForm(false)} />
      )}

    </div>
  );
}

/* ================= CHILD COMPONENTS ================= */

function StatCard({ title, value, icon }) {
  return (
    <div className="bg-linear-to-br from-[#0B1120] to-[#020617] border border-cyan-900 rounded-xl p-5 flex items-center gap-4">
      <div className="text-cyan-400 text-xl">{icon}</div>
      <div>
        <p className="text-white/60 text-sm">{title}</p>
        <h2 className="text-xl font-bold text-white">{value}</h2>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const verified = status === "Verified";

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1 rounded-lg text-xs
      ${
        verified
          ? "bg-green-900/30 text-green-400 border border-green-600"
          : "bg-yellow-900/30 text-yellow-400 border border-yellow-600"
      }`}
    >
      {verified ? <FaCheckCircle /> : <FaClock />}
      {status}
    </div>
  );
}

function UploadCell({ file, progress, onUpload, onPreview }) {
  return (
    <div className="flex flex-col gap-2">

      {!file && (
        <label className="cursor-pointer bg-[#020617] border border-cyan-700 text-cyan-300 px-3 py-1 rounded-lg text-xs flex items-center gap-2">
          <FaUpload />
          Upload
          <input
            type="file"
            className="hidden"
            onChange={(e) => onUpload(e.target.files[0])}
          />
        </label>
      )}

      {progress && progress < 100 && (
        <div className="w-28 bg-gray-700 rounded h-2">
          <div
            className="bg-cyan-400 h-2 rounded"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {file && (
        <button
          onClick={onPreview}
          className="flex items-center gap-2 bg-cyan-900/30 border border-cyan-500 text-cyan-300 px-3 py-1 rounded-lg text-xs"
        >
          <FaEye /> View
        </button>
      )}

    </div>
  );
}

function PreviewModal({ file, onClose }) {
  const url = file.url || URL.createObjectURL(file);
  const type = file.type || "";
  const isImage = type.startsWith("image") || /\.(jpe?g|png|webp)$/i.test(url);

  return (
    <SlidePanel open={true} onClose={onClose} title="Document Preview" width="lg">
        {isImage ? (
          <img src={url} alt="" className="max-h-[70vh] mx-auto rounded" />
        ) : (
          <iframe src={url} className="w-full h-[70vh]" title="preview" />
        )}
    </SlidePanel>
  );
}
