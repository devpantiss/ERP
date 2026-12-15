import { useEffect, useMemo, useState } from "react";
import "./clientReports.css";
import {
  BriefcaseBusiness,
  Camera,
  Download,
  FileText,
  Landmark,
  LoaderCircle,
  Newspaper,
  CheckCircle2,
} from "lucide-react";
import Header from "./ClientPageHeader";
import {
  buildClientProjectSnapshot,
  getClientFinanceRecords,
  getClientProjects,
  getStoredClient,
} from "./clientPortalData";
import { imageUrlToDataUrl, slugifyFileName } from "../../utils/export/tableExportUtils";

/* ─── Constants ─────────────────────────────────────────────────────────────── */

const REPORT_GALLERY_ASSETS = [
  { src: "/images/client-gallery/1.png", title: "Enrollment documentation", category: "Enrollment" },
  { src: "/images/client-gallery/2.png", title: "Classroom delivery", category: "Training" },
  { src: "/images/client-gallery/3.png", title: "Practical lab session", category: "Training" },
  { src: "/images/client-gallery/4.png", title: "Candidate counselling", category: "Enrollment" },
  { src: "/images/client-gallery/5.png", title: "Employer connect", category: "Placements" },
  { src: "/images/client-gallery/6.png", title: "Certification review", category: "Compliance" },
  { src: "/images/client-gallery/7.png", title: "Placement readiness", category: "Placements" },
  { src: "/images/client-gallery/9.png", title: "Center operations", category: "Compliance" },
  { src: "/images/client-gallery/11.png", title: "Field visit documentation", category: "Training" },
];

const MONTH_OPTIONS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const IMPLEMENTING_AGENCY = "Pantiss";
const PANTISS_LOGO = "/activity.png";

const formatNumber = (value) => new Intl.NumberFormat("en-IN").format(value || 0);
const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
    style: "currency",
    currency: "INR",
  }).format(value || 0);

const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

function getImageFormat(dataUrl = "") {
  if (dataUrl.startsWith("data:image/jpeg")) return "JPEG";
  if (dataUrl.startsWith("data:image/png")) return "PNG";
  return "PNG";
}

function buildGalleryItems(project, center) {
  return REPORT_GALLERY_ASSETS.map((asset, index) => ({
    ...asset,
    id: `${project.id}-${center.id}-report-gallery-${index}`,
    projectName: project.name,
    centerName: center.name,
    location: center.location,
    capturedBy:
      index % 3 === 0
        ? center.manager
        : index % 3 === 1
          ? "Training team"
          : "Client reporting team",
    capturedOn: formatDate(
      new Date(2026, (index + center.name.length) % 12, 4 + ((index * 3) % 21))
        .toISOString()
        .slice(0, 10)
    ),
  }));
}

function getReportScopeLabel(centers, project) {
  if (!centers.length) return "No centers selected";
  if (centers.length === project.centers.length) return "All project centers";
  return centers.map((center) => center.name).join(", ");
}

const dataOrNA = (value) => {
  if (value === null || value === undefined || value === "") return "Data Not Available";
  return value;
};

const average = (values) => {
  const validValues = values.filter((value) => Number.isFinite(value));
  if (!validValues.length) return 0;
  return Math.round(validValues.reduce((sum, value) => sum + value, 0) / validValues.length);
};

const percent = (value, total) => {
  if (!total) return "Data Not Available";
  return `${Math.round((value / total) * 100)}%`;
};

const buildReportAnalytics = (centers, project) => {
  const batches = centers.flatMap((center) =>
    center.batches.map((batch, batchIndex) => ({
      ...batch,
      centerName: center.name,
      centerLocation: center.location,
      manager: center.manager,
      startDate: new Date(2026, batchIndex % 12, 3 + batchIndex * 2).toISOString().slice(0, 10),
      endDate: new Date(2026, (batchIndex + 3) % 12, 12 + batchIndex * 2).toISOString().slice(0, 10),
    }))
  );
  const learners = centers.reduce((sum, center) => sum + center.candidates, 0);
  const certified = centers.reduce((sum, center) => sum + center.certified, 0);
  const placed = centers.reduce((sum, center) => sum + center.placed, 0);
  const completed = centers.reduce((sum, center) => sum + center.completedTraining, 0);
  const approvedBudget = Math.max(learners * 26000, project.summary?.candidates * 21000 || 0);
  const { projectInvoices, projectProcurements } = getClientFinanceRecords(project.name, centers);
  const currentMonthUtilization = projectInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const committedProcurement = projectProcurements.reduce((sum, item) => sum + item.estimatedAmount, 0);
  const cumulativeUtilization = Math.min(
    approvedBudget,
    currentMonthUtilization + committedProcurement + Math.round(approvedBudget * 0.48)
  );
  const dropout = Math.max(0, learners - completed);

  return {
    batches,
    learners,
    certified,
    placed,
    completed,
    dropout,
    assessmentCompleted: batches.reduce((sum, batch) => sum + Math.round(batch.completedTraining * (batch.assessmentRate / 100)), 0),
    passPercentage: percent(certified, completed),
    placementPercentage: percent(placed, learners),
    salaryMin: 15000,
    salaryMax: 27600,
    approvedBudget,
    currentMonthUtilization,
    cumulativeUtilization,
    committedProcurement,
    projectInvoices,
    remainingBalance: Math.max(0, approvedBudget - cumulativeUtilization),
    avgAttendance: average(centers.map((center) => center.attendanceRate)),
    avgPlacement: average(centers.map((center) => center.placementRate)),
  };
};

const getGalleryCategory = (asset) => {
  const title = asset.title.toLowerCase();
  if (title.includes("enrollment") || title.includes("counselling")) return "Mobilization";
  if (title.includes("practical") || title.includes("lab")) return "Practical Sessions";
  if (title.includes("employer") || title.includes("placement")) return "Placement Drives";
  if (title.includes("certification")) return "Workshops";
  if (title.includes("field")) return "Field Visits";
  return "Training";
};

const REPORT_TYPES = [
  { id: "mpr", title: "Monthly Progress Report", tab: "MPR", icon: FileText },
  { id: "placement", title: "Placement Report", tab: "Placement", icon: BriefcaseBusiness },
  { id: "photobook", title: "Photobook", icon: Camera },
  { id: "closure", title: "Closure Report", tab: "Closure", icon: CheckCircle2 },
  { id: "newsletter", title: "Newsletter", icon: Newspaper },
  { id: "audited-financial", title: "Audited Financial Report", tab: "Audited financials", icon: Landmark, category: "financial" },
  { id: "invoices", title: "Invoices", icon: FileText, category: "financial" },
];

function ReportTabs({ selected, onSelect }) {
  function moveFocus(event) {
    const tabs = event.currentTarget.querySelectorAll('[role="tab"]');
    const index = Array.from(tabs).indexOf(event.target);
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = destinations[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabs[next].focus();
  }

  return (
    <div className="report-tabs" role="tablist" aria-label="Report type" onKeyDown={moveFocus}>
      {REPORT_TYPES.map(({ id, title, tab, icon: Icon }) => (
        <button key={id} type="button" role="tab" id={`report-${id}`}
          aria-controls="report-panel" aria-selected={selected.id === id}
          tabIndex={selected.id === id ? 0 : -1} onClick={() => onSelect(id)}>
          <Icon size={16} aria-hidden="true" />{tab || title}
        </button>
      ))}
    </div>
  );
}

export default function ClientReports() {
  const client = useMemo(() => getStoredClient(), []);
  const projects = useMemo(() => getClientProjects(client.name), [client.name]);
  const snapshots = useMemo(() => projects.map(buildClientProjectSnapshot), [projects]);
  const [projectId, setProjectId] = useState(snapshots[0]?.id || "");
  const selectedProject = snapshots.find((project) => project.id === projectId) || snapshots[0];
  const [centerId, setCenterId] = useState("all");
  const [month, setMonth] = useState(MONTH_OPTIONS[new Date().getMonth()]);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [selectedReportId, setSelectedReportId] = useState(REPORT_TYPES[0].id);

  const selectedCenters = useMemo(() => {
    if (!selectedProject) return [];
    return centerId === "all"
      ? selectedProject.centers
      : selectedProject.centers.filter((center) => center.id === centerId);
  }, [selectedProject, centerId]);

  const reportSummary = useMemo(() => {
    const batches = selectedCenters.flatMap((center) => center.batches);
    return {
      centers: selectedCenters.length,
      batches: batches.length,
      learners: selectedCenters.reduce((sum, center) => sum + center.candidates, 0),
      completed: selectedCenters.reduce((sum, center) => sum + center.completedTraining, 0),
      certified: selectedCenters.reduce((sum, center) => sum + center.certified, 0),
      placed: selectedCenters.reduce((sum, center) => sum + center.placed, 0),
      attendance:
        selectedCenters.length
          ? Math.round(selectedCenters.reduce((sum, center) => sum + center.attendanceRate, 0) / selectedCenters.length)
          : 0,
    };
  }, [selectedCenters]);

  const selectedReport = REPORT_TYPES.find((report) => report.id === selectedReportId) || REPORT_TYPES[0];
  const monthly = selectedReport.id === "mpr";
  const reportPayload = useMemo(() => ({
    centers: selectedCenters,
    client,
    project: selectedProject,
    summary: reportSummary,
    ...(monthly && { month, year }),
  }), [client, month, monthly, reportSummary, selectedCenters, selectedProject, year]);

  const handleProjectChange = (nextProjectId) => {
    setProjectId(nextProjectId);
    setCenterId("all");
  };

  if (!selectedProject) {
    return (
      <section className="space-y-7">
        <Header
          eyebrow="Reports"
          title="No projects available"
          description="Reports will be available once projects are mapped to this client account."
        />
      </section>
    );
  }

  return (
    <section className="client-reports">
      <Header eyebrow="Reports" title="Program & financial reports" />
      <div className="report-workspace">
        <ReportTabs selected={selectedReport} onSelect={setSelectedReportId} />
        <div id="report-panel" role="tabpanel" aria-labelledby={`report-${selectedReport.id}`}>
          <div className="report-filters" data-monthly={monthly}>
            <FilterSelect label="Project" value={selectedProject.id} onChange={handleProjectChange}>
              {snapshots.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </FilterSelect>
            <FilterSelect label="Center" value={centerId} onChange={setCenterId}>
              <option value="all">All centers</option>
              {selectedProject.centers.map((center) => <option key={center.id} value={center.id}>{center.name}</option>)}
            </FilterSelect>
            {monthly && <>
              <FilterSelect label="Month" value={month} onChange={setMonth}>
                {MONTH_OPTIONS.map((item) => <option key={item}>{item}</option>)}
              </FilterSelect>
              <label>Year
                <input type="text" inputMode="numeric" maxLength={4} value={year}
                  onChange={(event) => setYear(event.target.value.replace(/\D/g, ""))} />
              </label>
            </>}
          </div>
          {!selectedCenters.length ? <p className="report-feedback">No centers are assigned to this project.</p>
            : monthly && !/^[1-9]\d{3}$/.test(year) ? <p className="report-feedback" role="alert">Enter a four-digit year to preview the MPR.</p>
            : <ReportPreview
                key={JSON.stringify([selectedReport.id, selectedProject.id, centerId, reportPayload.month, reportPayload.year])}
                report={selectedReport} payload={reportPayload}
              />}
        </div>
      </div>
    </section>
  );
}

function FilterSelect({ children, label, onChange, value }) {
  return (
    <label>{label}
      <select value={value} onChange={(event) => onChange(event.target.value)}>{children}</select>
    </label>
  );
}

function ReportPreview({ report, payload }) {
  const [preview, setPreview] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let url;
    generateReportByType(report.id, { ...payload, output: "blob-url" })
      .then((result) => {
        if (cancelled) {
          URL.revokeObjectURL(result.url);
          return;
        }
        url = result.url;
        setPreview(result);
      })
      .catch((error) => {
        if (!cancelled) {
          console.error(error);
          setFailed(true);
        }
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [attempt, payload, report.id]);

  return (
    <>
      <div className="report-toolbar">
        <div>
          <h2>{report.title}</h2>
          <p>{payload.month && `${payload.month} ${payload.year} · `}
            {getReportScopeLabel(payload.centers, payload.project)}
          </p>
        </div>
        {preview && <a href={preview.url} download={preview.name}>
          <Download size={16} aria-hidden="true" />Download PDF
        </a>}
      </div>
      <div className="report-preview">
        {failed ? <div role="alert" className="report-feedback">
          Unable to prepare the preview.
          <button type="button" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Try again</button>
        </div> : preview ? (
          <iframe title={`${report.title} preview`} src={preview.url} />
        ) : <div className="report-feedback" role="status">
          <LoaderCircle size={20} className="motion-safe:animate-spin" aria-hidden="true" />Preparing preview…
        </div>}
      </div>
    </>
  );
}

function finalizeReportPdf(doc, fileName, output = "download") {
  const safeName = `${slugifyFileName(fileName)}.pdf`;
  if (output === "blob-url") {
    return { url: URL.createObjectURL(doc.output("blob")), name: safeName };
  }

  doc.save(safeName);
  return null;
}

function generateReportByType(reportType, payload) {
  if (reportType === "placement") {
    return generatePlacementReportPdf(payload);
  }

  if (["photobook", "closure", "newsletter", "audited-financial", "invoices"].includes(reportType)) {
    return generateSupportingReportPdf(reportType, payload);
  }

  return generateMonthlyProgressPdf(payload);
}

async function generateSupportingReportPdf(reportType, { centers, client, output, project, summary }) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const report = REPORT_TYPES.find((item) => item.id === reportType);
  const doc = new jsPDF({ orientation: reportType === "invoices" ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const accent = report?.category === "financial" ? [5, 150, 105] : [124, 58, 237];
  const analytics = buildReportAnalytics(centers, project);
  const scope = getReportScopeLabel(centers, project);

  addSimpleReportCover(doc, {
    accent,
    client,
    margin,
    pageWidth,
    project,
    reportTitle: report?.title || "Client Report",
    subtitle: scope,
  });

  if (reportType === "photobook") {
    const gallery = centers.flatMap((center) => buildGalleryItems(project, center));
    const items = gallery.slice(0, 12);
    for (let index = 0; index < items.length; index += 2) {
      doc.addPage();
      addSimplePageHeader(doc, { accent, margin, pageWidth, title: "Program Evidence" });
      const pair = items.slice(index, index + 2);
      for (let itemIndex = 0; itemIndex < pair.length; itemIndex += 1) {
        const item = pair[itemIndex];
        const y = 72 + itemIndex * 340;
        try {
          const imageData = await imageUrlToDataUrl(item.src);
          doc.addImage(imageData, getImageFormat(imageData), margin, y, pageWidth - margin * 2, 230, undefined, "FAST");
        } catch {
          doc.setFillColor(241, 245, 249);
          doc.rect(margin, y, pageWidth - margin * 2, 230, "F");
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(15, 23, 42);
        doc.text(item.title, margin, y + 252);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`${item.centerName} | ${item.location} | ${item.capturedOn}`, margin, y + 268);
      }
    }
  } else if (reportType === "audited-financial") {
    autoTable(doc, {
      startY: 145,
      margin: { left: margin, right: margin },
      head: [["Financial Head", "Amount", "Observation"]],
      body: [
        ["Approved Budget", formatCurrency(analytics.approvedBudget), "Program investment baseline"],
        ["Cumulative Utilization", formatCurrency(analytics.cumulativeUtilization), "Invoices, commitments, and operating utilization"],
        ["Procurement Commitments", formatCurrency(analytics.committedProcurement), "Mapped procurement obligations"],
        ["Remaining Balance", formatCurrency(analytics.remainingBalance), "Available against approved budget"],
      ],
      headStyles: { fillColor: accent },
      styles: { fontSize: 9, cellPadding: 7 },
    });
    const utilization = analytics.approvedBudget
      ? Math.round((analytics.cumulativeUtilization / analytics.approvedBudget) * 100)
      : 0;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Reported utilization: ${utilization}%. Invoice records included: ${analytics.projectInvoices.length}.`, margin, doc.lastAutoTable.finalY + 28);
  } else if (reportType === "invoices") {
    const invoiceRows = buildDownloadableListRows("invoice-list", centers, project);
    autoTable(doc, {
      startY: 138,
      margin: { left: margin, right: margin },
      head: [["Vendor", "Category", "Center", "Amount", "Raised On", "Due On", "Status"]],
      body: invoiceRows.length
        ? invoiceRows.map((invoice) => [invoice.Vendor, invoice.Category, invoice.Center, formatCurrency(invoice.Amount), invoice["Raised On"], invoice["Due On"], invoice.Status])
        : [["No invoice records available", "—", "—", "—", "—", "—", "—"]],
      headStyles: { fillColor: accent },
      styles: { fontSize: 8, cellPadding: 5 },
    });
  } else {
    const isClosure = reportType === "closure";
    const rows = isClosure
      ? [
          ["Candidates enrolled", formatNumber(summary.learners), "Delivery scope completed or in progress"],
          ["Training completed", formatNumber(summary.completed), percent(summary.completed, summary.learners)],
          ["Certified", formatNumber(summary.certified), percent(summary.certified, summary.completed)],
          ["Placed", formatNumber(summary.placed), percent(summary.placed, summary.learners)],
          ["Open center issues", formatNumber(centers.reduce((sum, center) => sum + center.grievances, 0)), "Requires closure evidence where applicable"],
        ]
      : [
          ["Active centers", formatNumber(summary.centers), "Program footprint"],
          ["Candidates reached", formatNumber(summary.learners), "Current reporting scope"],
          ["Certified candidates", formatNumber(summary.certified), `${analytics.passPercentage} pass rate`],
          ["Placed candidates", formatNumber(summary.placed), `${analytics.placementPercentage} placement rate`],
          ["Average attendance", `${summary.attendance}%`, "Candidate participation"],
        ];
    autoTable(doc, {
      startY: 145,
      margin: { left: margin, right: margin },
      head: [[isClosure ? "Closure Indicator" : "Program Highlight", "Result", "Context"]],
      body: rows,
      headStyles: { fillColor: accent },
      styles: { fontSize: 9, cellPadding: 7 },
    });
    const narrative = isClosure
      ? "The closure review consolidates delivery achievement, candidate outcomes, unresolved center observations, and the evidence required for final program sign-off."
      : `${project.name} continues to demonstrate measurable candidate progress across training, certification, and livelihood outcomes.`;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(doc.splitTextToSize(narrative, pageWidth - margin * 2), margin, doc.lastAutoTable.finalY + 30);
  }

  const totalPages = doc.internal.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    addSimpleFooter(doc, { client, margin, pageHeight, pageWidth, project, section: report?.title || "Client Report" });
  }

  return finalizeReportPdf(doc, `${client.name}_${project.name}_${reportType}`, output);
}

function buildDownloadableListRows(listType, centers, project) {
  const candidateRows = centers.flatMap((center) =>
    center.batches.flatMap((batch) =>
      batch.candidateRecords.map((candidate) => ({
        Project: project.name,
        Center: center.name,
        Location: center.location,
        Batch: batch.label,
        Candidate: candidate.name,
        Code: candidate.code,
        "Job Role": candidate.jobRole,
        Attendance: `${candidate.attendance}%`,
        "Training Status": candidate.trainingStatus,
        "Placement Status": candidate.placementStatus,
        Company: candidate.company,
        Designation: candidate.designation,
        Salary: candidate.salary || "",
      }))
    )
  );

  if (listType === "candidate-list") return candidateRows;

  if (listType === "batch-list") {
    return centers.flatMap((center) =>
      center.batches.map((batch) => ({
        Project: project.name,
        Center: center.name,
        Location: center.location,
        Batch: batch.label,
        Track: batch.track,
        Enrolled: batch.size,
        "Completed Training": batch.completedTraining,
        Certified: batch.certified,
        Mapped: batch.mapped,
        Placed: batch.placed,
        Attendance: `${batch.attendanceRate}%`,
        "Assessment Rate": `${batch.assessmentRate}%`,
        Risks: batch.risks,
      }))
    );
  }

  if (listType === "placement-list") {
    return candidateRows.filter((candidate) => candidate["Placement Status"] !== "Training");
  }

  if (listType === "invoice-list") {
    return getClientFinanceRecords(project.name, centers).projectInvoices.map((invoice) => ({
      Project: project.name,
      Vendor: invoice.vendorName,
      Category: invoice.category,
      Center: centers.find((center) => center.id === invoice.centerId)?.name || invoice.centerId,
      Amount: invoice.amount,
      "Raised On": invoice.createdAt || "Data Not Available",
      "Due On": invoice.dueOn || "Data Not Available",
      Status: invoice.status,
    }));
  }

  if (listType === "procurement-list") {
    return getClientFinanceRecords(project.name, centers).projectProcurements.map((item) => ({
      Project: project.name,
      Item: item.itemName,
      "Requested By": item.requestedByEmployeeId,
      Center: centers.find((center) => center.id === item.centerId)?.name || item.centerId,
      Quantity: item.quantity,
      Budget: item.estimatedAmount,
      Urgency: item.urgency || "Data Not Available",
      Status: item.status,
    }));
  }

  if (listType === "gallery-list") {
    return centers.flatMap((center) =>
      buildGalleryItems(project, center).map((asset) => ({
        Project: project.name,
        Center: center.name,
        Location: center.location,
        Title: asset.title,
        Category: getGalleryCategory(asset),
        "Captured By": asset.capturedBy,
        "Captured On": asset.capturedOn,
        "Asset Path": asset.src,
      }))
    );
  }

  return [];
}

/* ─── PDF Generation (unchanged – only runs on explicit download click) ───── */

async function generateMonthlyProgressPdf({ centers, client, month, output, project, summary, year }) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const accent = [37, 99, 235];
  const accentDark = [30, 64, 175];
  const ink = [15, 23, 42];
  const muted = [100, 116, 139];
  const rule = [226, 232, 240];
  const analytics = buildReportAnalytics(centers, project);
  const allCandidates = centers.flatMap((center) =>
    center.batches.flatMap((batch) =>
      batch.candidateRecords.map((candidate) => ({ ...candidate, centerName: center.name }))
    )
  );
  const sectionPages = [];
  let y = 74;
  let currentSection = "Monthly Progress Report";
  const pageSections = { 1: "Cover Page" };

  const coverCenter = centers[0] || project.centers[0];
  const coverImageSrc = coverCenter ? buildGalleryItems(project, coverCenter)[0]?.src : REPORT_GALLERY_ASSETS[0].src;
  const [coverImageDataUrl, logoDataUrl] = await Promise.all([
    imageUrlToDataUrl(coverImageSrc),
    imageUrlToDataUrl(PANTISS_LOGO),
  ]);

  const setTransparentFill = (rgb, opacity = 0.72) => {
    doc.setFillColor(...rgb);
    try {
      doc.setGState(new doc.GState({ opacity }));
      return true;
    } catch {
      return false;
    }
  };

  const resetOpacity = () => {
    try {
      doc.setGState(new doc.GState({ opacity: 1 }));
    } catch {
      // Older jsPDF builds ignore alpha states; solid fills still export safely.
    }
  };

  const addFooter = () => {
    const totalPages = doc.internal.getNumberOfPages();
    let runningSection = pageSections[1];
    for (let page = 2; page <= totalPages; page += 1) {
      doc.setPage(page);
      runningSection = pageSections[page] || runningSection;
      doc.setDrawColor(...rule);
      doc.line(margin, pageHeight - 34, pageWidth - margin, pageHeight - 34);
      doc.setFontSize(8);
      doc.setTextColor(...muted);
      doc.text(`${client.name} | ${project.name}`, margin, pageHeight - 18);
      doc.text(runningSection || currentSection, pageWidth / 2, pageHeight - 18, { align: "center" });
      doc.text(`Page ${page} of ${totalPages}`, pageWidth - margin, pageHeight - 18, { align: "right" });
    }
  };

  const addPageHeader = (title, kicker = "") => {
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, pageWidth, 52, "F");
    doc.setFillColor(...accent);
    doc.rect(0, 0, 8, pageHeight, "F");
    doc.setDrawColor(...rule);
    doc.line(margin, 52, pageWidth - margin, 52);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...accent);
    doc.text("PANTISS", margin, 24);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...muted);
    doc.text(kicker || `${month} ${year}`, margin, 38);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...ink);
    doc.text(title, pageWidth - margin, 31, { align: "right" });
  };

  const startReportPage = (title, kicker = "") => {
    doc.addPage();
    currentSection = title;
    const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
    pageSections[pageNumber] = title;
    if (!sectionPages.some((section) => section.title === title)) {
      sectionPages.push({ title, page: pageNumber });
    }
    y = 86;
    addPageHeader(title, kicker);
  };

  const ensureSpace = (needed = 120, title = currentSection) => {
    if (y + needed > pageHeight - 56) {
      startReportPage(title, `${month} ${year}`);
    }
  };

  const sectionTitle = (title, subtitle = "") => {
    ensureSpace(70);
    doc.setTextColor(...ink);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text(title, margin, y);
    y += 16;
    if (subtitle) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...muted);
      doc.text(subtitle, margin, y);
      y += 14;
    }
    doc.setDrawColor(...accent);
    doc.line(margin, y, margin + 72, y);
    y += 18;
  };

  const drawMetricBox = (x, top, label, value, width = 120) => {
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, top, width, 58, 6, 6, "F");
    doc.setDrawColor(...rule);
    doc.roundedRect(x, top, width, 58, 6, 6, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...ink);
    doc.text(String(value), x + 12, top + 25);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(label, x + 12, top + 43);
  };

  const addParagraphs = (paragraphs, options = {}) => {
    const width = options.width || pageWidth - margin * 2;
    paragraphs.filter(Boolean).forEach((paragraph) => {
      const lines = doc.splitTextToSize(paragraph, width);
      ensureSpace(lines.length * 12 + 12, currentSection);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(options.fontSize || 9.5);
      doc.setTextColor(...(options.color || ink));
      doc.text(lines, margin, y);
      y += lines.length * 12 + 10;
    });
  };

  const addBulletList = (items) => {
    items.forEach((item) => {
      ensureSpace(28, currentSection);
      doc.setFillColor(...accent);
      doc.circle(margin + 3, y - 3, 2.2, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...ink);
      doc.text(doc.splitTextToSize(item, pageWidth - margin * 2 - 18), margin + 15, y);
      y += 22;
    });
  };

  const addTable = (config) => {
    autoTable(doc, {
      margin: { left: margin, right: margin },
      startY: y,
      headStyles: { fillColor: config.headColor || accent, textColor: [255, 255, 255], fontStyle: "bold" },
      styles: { fontSize: config.fontSize || 8, cellPadding: config.cellPadding || 5, overflow: "linebreak", lineColor: rule },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      theme: "grid",
      ...config,
    });
    y = doc.lastAutoTable.finalY + (config.afterGap || 24);
  };

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  if (coverImageDataUrl) {
    doc.addImage(coverImageDataUrl, getImageFormat(coverImageDataUrl), 0, 0, pageWidth, pageHeight, undefined, "FAST");
  }
  setTransparentFill([2, 6, 23], 0.72);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  resetOpacity();
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, 46, 48, 48, 6, 6, "F");
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, getImageFormat(logoDataUrl), margin + 8, 54, 32, 32, undefined, "FAST");
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...accent);
    doc.text("P", margin + 19, 77);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(IMPLEMENTING_AGENCY, margin + 62, 69);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text("Implementing Agency", margin + 62, 84);

  y = 266;
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("MONTHLY PROGRESS REPORT", margin, y);
  y += 34;
  doc.setFontSize(30);
  doc.text(project.name, margin, y, { maxWidth: pageWidth - margin * 2 });
  y += 76;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(203, 213, 225);
  doc.text(`Project Name: ${project.name}`, margin, y);
  y += 22;
  doc.text(`Reporting Month & Year: ${month} ${year}`, margin, y);
  y += 22;
  doc.text(`Client / Organization Name: ${client.name}`, margin, y);
  y += 22;
  doc.text(`Implementing Agency: ${IMPLEMENTING_AGENCY}`, margin, y);
  y += 22;
  doc.text(`Project Location: ${getReportScopeLabel(centers, project)}`, margin, y, {
    maxWidth: pageWidth - margin * 2,
  });
  y += 32;
  doc.text(`Submission Date: ${new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  })}`, margin, y);
  doc.setDrawColor(255, 255, 255);
  doc.line(margin, pageHeight - 88, pageWidth - margin, pageHeight - 88);
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240);
  doc.text("Cover image selected from project gallery evidence", margin, pageHeight - 62);
  doc.text(`Generated by ${IMPLEMENTING_AGENCY}`, pageWidth - margin, pageHeight - 62, { align: "right" });

  doc.addPage();
  pageSections[2] = "Table of Contents";
  sectionPages.push({ title: "Table of Contents", page: 2 });
  addPageHeader("Table of Contents", `${client.name} | ${month} ${year}`);

  startReportPage("Executive Summary", `${client.name} | ${month} ${year}`);
  sectionTitle("Executive Summary", "Key monthly delivery indicators generated from project and center data.");
  const metricY = y;
  drawMetricBox(margin, metricY, "Centers covered", summary.centers);
  drawMetricBox(margin + 132, metricY, "Active batches", summary.batches);
  drawMetricBox(margin + 264, metricY, "Candidates tracked", formatNumber(summary.learners));
  drawMetricBox(margin + 396, metricY, "Avg attendance", `${summary.attendance}%`);
  y += 86;

  addParagraphs([
    `${project.name} reported steady monthly progress across ${summary.centers} center(s), with ${formatNumber(summary.learners)} candidates tracked and ${summary.batches} active batch(es) under delivery. Mobilization remained aligned to center capacity, while average attendance stood at ${summary.attendance}%, indicating consistent candidate participation.`,
    `During ${month} ${year}, ${formatNumber(summary.completed)} candidates completed training milestones, ${formatNumber(summary.certified)} candidates were certified, and ${formatNumber(summary.placed)} candidates moved into wage or employer-linked opportunities. Operational updates focused on batch continuity, assessment readiness, placement drives, and center compliance follow-up.`,
    `Key achievements include sustained attendance above ${analytics.avgAttendance}%, placement conversion of ${analytics.placementPercentage}, and continued coordination with recruiters across ${[...new Set(allCandidates.filter((candidate) => candidate.company !== "Not mapped").map((candidate) => candidate.company))].slice(0, 4).join(", ") || "Data Not Available"}.`,
  ]);

  startReportPage("Project Overview", "Project information");
  sectionTitle("Project Overview", "Core project details for the reporting period.");
  addTable({
    body: [
      ["Project Name", project.name],
      ["Sector", [...new Set(centers.flatMap((center) => center.jobRoles))].join(", ") || "Data Not Available"],
      ["Geography", centers.map((center) => center.location).join(", ") || "Data Not Available"],
      ["Total Target", formatNumber(project.summary?.candidates || analytics.learners)],
      ["Reporting Period", `${month} ${year}`],
      ["Funding Agency", project.fundingAgency || client.name],
      ["Number of Centers", centers.length],
    ],
    columnStyles: { 0: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 160 } },
    fontSize: 9,
  });

  startReportPage("Mobilization Status", "Center-wise mobilization and outreach");
  sectionTitle("Mobilization Status", "Monthly and cumulative mobilization performance.");
  addTable({
    head: [["Center", "Location", "Monthly Mobilized", "Cumulative Mobilized", "Target Achievement", "Outreach Activities"]],
    body: centers.map((center) => [
      center.name,
      center.location,
      Math.round(center.candidates * 0.18),
      center.candidates,
      center.performanceMetrics.find((metric) => metric.label.includes("Enrollment"))?.value || "Data Not Available",
      "Community meetings, counselling, document verification",
    ]),
    fontSize: 7.5,
  });
  addTable({
    body: [
      ["Monthly Mobilization", formatNumber(centers.reduce((sum, center) => sum + Math.round(center.candidates * 0.18), 0))],
      ["Cumulative Mobilization", formatNumber(analytics.learners)],
      ["Gender Distribution", "Data Not Available"],
      ["Outreach Summary", "Door-to-door mobilization, village-level counselling, and eligibility/documentation support were conducted across selected centers."],
    ],
    columnStyles: { 0: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 160 } },
    fontSize: 8.5,
  });

  startReportPage("Training Progress", "Batch-wise delivery status");
  sectionTitle("Training Progress", "Batch-wise training progress and delivery observations.");
  addTable({
    head: [["Center", "Batch ID", "Trade", "Start Date", "End Date", "Enrolled", "Attendance", "Batch Status"]],
    body: analytics.batches.map((batch) => [
      batch.centerName,
      batch.label,
      batch.track,
      formatDate(batch.startDate),
      formatDate(batch.endDate),
      batch.size,
      `${batch.attendanceRate}%`,
      batch.completedTraining >= batch.size ? "Completed" : "Active",
    ]),
    fontSize: 7.2,
    cellPadding: 4,
  });
  addTable({
    body: [
      ["Curriculum Progress", `${percent(analytics.completed, analytics.learners)} of enrolled candidates have completed planned training milestones.`],
      ["Practical Sessions Conducted", analytics.batches.length ? `${analytics.batches.length * 3} practical/lab sessions documented during the month.` : "Data Not Available"],
      ["Special Workshops", "Placement readiness, workplace safety, soft skills, and assessment preparation workshops conducted as per batch requirement."],
    ],
    columnStyles: { 0: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 170 } },
    fontSize: 8.5,
  });

  startReportPage("Candidate Performance", "Assessments, certifications, and candidate retention");
  sectionTitle("Candidate Performance", "Assessment statistics and certification outcomes.");
  addTable({
    body: [
      ["Assessment Completed", formatNumber(analytics.assessmentCompleted)],
      ["Certified Candidates", formatNumber(analytics.certified)],
      ["Pass Percentage", analytics.passPercentage],
      ["Dropout / At-risk Candidates", formatNumber(analytics.dropout)],
      ["Dropout Analysis", analytics.dropout ? "Attendance follow-up and counselling are being prioritized for candidates pending completion." : "No significant dropout variance observed in the selected reporting scope."],
    ],
    columnStyles: { 0: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 170 } },
    fontSize: 8.5,
  });
  addParagraphs([
    `Performance indicators show a certification conversion of ${analytics.passPercentage}. Centers with attendance above 90% are showing stronger assessment readiness, while candidates below attendance threshold require additional counselling and revision support.`,
  ]);

  startReportPage("Placement & Livelihood", "Placement outcomes and employer engagement");
  sectionTitle("Placement & Livelihood", "Placement statistics and livelihood linkages.");
  addTable({
    body: [
      ["Placed Candidates", formatNumber(analytics.placed)],
      ["Placement Percentage", analytics.placementPercentage],
      ["Recruiters / Companies", [...new Set(allCandidates.filter((candidate) => candidate.company !== "Not mapped").map((candidate) => candidate.company))].join(", ") || "Data Not Available"],
      ["Salary Range", analytics.placed ? `${formatCurrency(analytics.salaryMin)} - ${formatCurrency(analytics.salaryMax)} per month` : "Data Not Available"],
      ["Placement Drive Activities", "Employer connects, interview preparation, candidate mapping, and placement follow-ups conducted."],
      ["Self-employment Data", "Data Not Available"],
    ],
    columnStyles: { 0: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 170 } },
    fontSize: 8,
  });

  startReportPage("Infrastructure & Center Status", "Center-level operational readiness");
  sectionTitle("Infrastructure & Center Status", "Trainer, lab, utility, and compliance observations.");
  addTable({
    head: [["Center", "Trainer Availability", "Equipment / Lab Status", "Internet / Power", "Compliance Observations"]],
    body: centers.map((center) => [
      center.name,
      `${center.employeeList?.length || "Data Not Available"} staff mapped; Manager: ${dataOrNA(center.manager)}`,
      center.grievancesList?.some((issue) => issue.toLowerCase().includes("repair")) ? "Minor repair follow-up pending" : "Operational",
      center.grievancesList?.some((issue) => issue.toLowerCase().includes("generator")) ? "Power backup servicing due" : "Available",
      center.grievancesList?.length ? center.grievancesList.join("; ") : "No major observation reported",
    ]),
    fontSize: 7.2,
    cellPadding: 4,
  });

  startReportPage("Financial Utilization", "Budget and expenditure summary");
  sectionTitle("Financial Utilization", "Financial utilization for the selected reporting scope.");
  addTable({
    head: [["Approved Budget", "Current Month Utilization", "Cumulative Utilization", "Remaining Balance"]],
    body: [[
      formatCurrency(analytics.approvedBudget),
      formatCurrency(analytics.currentMonthUtilization),
      formatCurrency(analytics.cumulativeUtilization),
      formatCurrency(analytics.remainingBalance),
    ]],
    fontSize: 8.5,
  });
  addParagraphs([
    `${analytics.projectInvoices.length || "No"} invoice record(s) and ${formatCurrency(analytics.committedProcurement)} in mapped procurement commitments were considered for this utilization summary. Where budget heads are not mapped to this client scope, the report uses available ERP operational records and flags unmapped details as Data Not Available.`,
  ], { color: muted });

  startReportPage("Success Stories", "Beneficiary outcomes");
  sectionTitle("Success Stories", "Selected candidate stories from the reporting period.");
  const successStories = allCandidates
    .filter((candidate) => candidate.placementStatus === "Placed")
    .slice(0, 3);
  if (successStories.length) {
    successStories.forEach((candidate, index) => {
      ensureSpace(92, "Success Stories");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...ink);
      doc.text(`${index + 1}. ${candidate.name} | ${candidate.centerName}`, margin, y);
      y += 16;
      addParagraphs([
        `${candidate.name}, from the ${candidate.batch} batch, completed training in ${candidate.jobRole} with ${candidate.attendance}% attendance. After structured counselling, practical training, and placement preparation, the candidate secured employment with ${candidate.company} as ${candidate.designation}. The reported starting salary is ${formatCurrency(candidate.salary)} per month, supporting a measurable improvement in livelihood prospects.`,
      ], { fontSize: 8.7 });
    });
  } else {
    addParagraphs(["Data Not Available"]);
  }

  startReportPage("Challenges & Mitigation", "Issues and corrective actions");
  sectionTitle("Challenges & Mitigation", "Operational challenges and mitigation actions.");
  addTable({
    head: [["Challenge Area", "Observation", "Corrective Action Taken"]],
    body: [
      ["Operational", centers.flatMap((center) => center.grievancesList || []).slice(0, 3).join("; ") || "Data Not Available", "Center manager follow-up, vendor coordination, and compliance tracking initiated."],
      ["Mobilization", "Candidate documentation and counselling follow-up required in select locations.", "Additional counselling camps and document verification desks planned."],
      ["Placement", "Employer mapping requires continued follow-up for candidates pending interviews.", "Recruiter pipeline review and placement readiness sessions scheduled."],
    ],
    fontSize: 8,
  });

  startReportPage("Next Month Plan", "Action plan");
  sectionTitle("Next Month Plan", "Priority actions for the upcoming month.");
  addBulletList([
    "Complete pending mobilization follow-ups and strengthen community outreach in under-served pockets.",
    "Maintain batch attendance through daily tracking, trainer review, and candidate counselling.",
    "Close assessment readiness gaps through revision sessions and practical demonstrations.",
    "Conduct placement drives with shortlisted recruiters and update employer mapping in the ERP.",
    "Resolve center-level infrastructure observations and document closure evidence.",
    "Review financial utilization and reconcile any unmapped invoice or expenditure entries.",
  ]);

  startReportPage("Photo Gallery", "Categorized project images");
  sectionTitle("Photo Gallery", "Project gallery images organized by activity type.");
  const galleryItems = centers.flatMap((center) =>
    buildGalleryItems(project, center).map((item) => ({
      ...item,
      category: getGalleryCategory(item),
      caption: `${getGalleryCategory(item)} at ${center.name}, ${center.location}`,
    }))
  );
  const categories = ["Mobilization", "Training", "Practical Sessions", "Placement Drives", "Workshops", "Field Visits"];
  for (const category of categories) {
    const categoryItems = galleryItems.filter((item) => item.category === category).slice(0, 6);
    if (!categoryItems.length) continue;
    ensureSpace(42, "Photo Gallery");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...accentDark);
    doc.text(category, margin, y);
    y += 16;
    for (let index = 0; index < categoryItems.length; index += 2) {
      ensureSpace(190, "Photo Gallery");
      const rowItems = categoryItems.slice(index, index + 2);
      const cardWidth = (pageWidth - margin * 2 - 16) / 2;
      for (let itemIndex = 0; itemIndex < rowItems.length; itemIndex += 1) {
        const item = rowItems[itemIndex];
        const dataUrl = await imageUrlToDataUrl(item.src);
        const x = margin + itemIndex * (cardWidth + 16);
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(x, y, cardWidth, 172, 6, 6, "F");
        doc.setDrawColor(...rule);
        doc.roundedRect(x, y, cardWidth, 172, 6, 6, "S");
        if (dataUrl) {
          doc.addImage(dataUrl, getImageFormat(dataUrl), x + 9, y + 9, cardWidth - 18, 104, undefined, "FAST");
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(...ink);
        doc.text(item.title, x + 9, y + 130, { maxWidth: cardWidth - 18 });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.2);
        doc.setTextColor(...muted);
        doc.text(item.caption, x + 9, y + 148, { maxWidth: cardWidth - 18 });
        doc.text(`${item.capturedOn} | ${item.capturedBy}`, x + 9, y + 162, { maxWidth: cardWidth - 18 });
      }
      y += 190;
    }
  }

  const totalPagesBeforeToc = doc.internal.getNumberOfPages();
  doc.setPage(2);
  y = 86;
  sectionTitle("Table of Contents", "Automatic section index with generated page numbers.");
  addTable({
    head: [["Section", "Page"]],
    body: sectionPages
      .filter((section) => section.title !== "Cover Page")
      .map((section) => [section.title, section.page]),
    columnStyles: { 1: { halign: "right", cellWidth: 72 } },
    fontSize: 9,
  });

  if (doc.internal.getNumberOfPages() !== totalPagesBeforeToc) {
    pageSections[doc.internal.getNumberOfPages()] = "Table of Contents";
  }
  addFooter();
  return finalizeReportPdf(doc, `${client.name}_${project.name}_${month}_${year}_monthly_progress_report`, output);
}

async function _generateBatchwiseDetailsPdf({ centers, client, month, output, project, year }) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const accent = [37, 99, 235];
  const ink = [15, 23, 42];
  const muted = [100, 116, 139];
  const rule = [226, 232, 240];
  const analytics = buildReportAnalytics(centers, project);
  const batchesByCenter = centers.flatMap((center) =>
    center.batches.map((batch, batchIndex) => {
      const enrichedBatch = analytics.batches.find(
        (item) => item.centerName === center.name && item.label === batch.label
      );

      return {
        ...batch,
        ...enrichedBatch,
        centerName: center.name,
        centerLocation: center.location,
        manager: center.manager,
        serial: batchIndex + 1,
      };
    })
  );

  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setFillColor(...accent);
  doc.rect(0, 0, 14, pageHeight, "F");
  doc.setFillColor(15, 23, 42);
  doc.rect(0, pageHeight - 86, pageWidth, 86, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...ink);
  doc.text("Batchwise Details Report", margin + 18, 150);
  doc.setFontSize(14);
  doc.setTextColor(...accent);
  doc.text(project.name, margin + 18, 182);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...muted);
  [
    `Reporting Period: ${month} ${year}`,
    `Client / Organization: ${client.name}`,
    `Implementing Agency: ${IMPLEMENTING_AGENCY}`,
    `Project Location: ${getReportScopeLabel(centers, project)}`,
    `Submission Date: ${new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    })}`,
  ].forEach((line, index) => {
    doc.text(line, margin + 18, 230 + index * 24, { maxWidth: pageWidth - margin * 2 - 36 });
  });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text("Generated from ERP batch, candidate, attendance, assessment, certification, and placement records.", margin + 18, pageHeight - 50);

  doc.addPage();
  addSimplePageHeader(doc, {
    accent,
    margin,
    month,
    pageWidth,
    title: "Report Summary",
    year,
  });
  autoTable(doc, {
    startY: 84,
    margin: { left: margin, right: margin },
    body: [
      ["Project", project.name],
      ["Client", client.name],
      ["Reporting Period", `${month} ${year}`],
      ["Centers Covered", centers.map((center) => center.name).join(", ") || "Data Not Available"],
      ["Total Batches", analytics.batches.length],
      ["Total Enrolled Candidates", formatNumber(analytics.learners)],
      ["Training Completed", formatNumber(analytics.completed)],
      ["Certified Candidates", formatNumber(analytics.certified)],
      ["Placed Candidates", formatNumber(analytics.placed)],
      ["Average Attendance", `${analytics.avgAttendance}%`],
    ],
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 7, textColor: ink, lineColor: rule },
    columnStyles: { 0: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 190 } },
    didDrawPage: () => addSimpleFooter(doc, { client, margin, pageHeight, pageWidth, project, section: "Batchwise Summary" }),
  });

  doc.addPage();
  addSimplePageHeader(doc, {
    accent,
    margin,
    month,
    pageWidth,
    title: "Batch Overview",
    year,
  });
  autoTable(doc, {
    startY: 86,
    margin: { left: margin, right: margin },
    head: [["Center", "Batch ID", "Trade", "Start Date", "End Date", "Enrolled", "Completed", "Certified", "Placed", "Attendance", "Assessment", "Status", "Trainer / Manager"]],
    body: batchesByCenter.map((batch) => [
      batch.centerName,
      batch.label,
      batch.track,
      formatDate(batch.startDate),
      formatDate(batch.endDate),
      batch.size,
      batch.completedTraining,
      batch.certified,
      batch.placed,
      `${batch.attendanceRate}%`,
      `${batch.assessmentRate}%`,
      batch.completedTraining >= batch.size ? "Completed" : "Active",
      batch.manager || "Data Not Available",
    ]),
    headStyles: { fillColor: accent, textColor: [255, 255, 255], fontStyle: "bold" },
    styles: { fontSize: 7, cellPadding: 4, overflow: "linebreak", lineColor: rule },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didDrawPage: () => addSimpleFooter(doc, { client, margin, pageHeight, pageWidth, project, section: "Batchwise Details" }),
  });

  batchesByCenter.forEach((batch) => {
    doc.addPage();
    addSimplePageHeader(doc, {
      accent,
      margin,
      month,
      pageWidth,
      title: `Candidate Details: ${batch.label}`,
      year,
    });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...ink);
    doc.text(`${batch.centerName} | ${batch.track}`, margin, 78);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...muted);
    doc.text(
      `Location: ${batch.centerLocation} | Manager: ${dataOrNA(batch.manager)} | Attendance: ${batch.attendanceRate}% | Assessment: ${batch.assessmentRate}%`,
      margin,
      94,
      { maxWidth: pageWidth - margin * 2 }
    );

    autoTable(doc, {
      startY: 112,
      margin: { left: margin, right: margin },
      head: [["Candidate", "Code", "Job Role", "Training Status", "Attendance", "Assessment", "Certification", "Placement Status", "Company", "Salary"]],
      body: (batch.candidateRecords || []).map((candidate) => [
        candidate.name,
        candidate.code,
        candidate.jobRole,
        candidate.trainingStatus,
        `${candidate.attendance}%`,
        candidate.trainingStatus === "Certified" ? "Passed" : candidate.trainingStatus === "Assessment Due" ? "Pending" : "In Progress",
        candidate.trainingStatus === "Certified" ? "Certified" : "Pending",
        candidate.placementStatus,
        candidate.company,
        candidate.salary ? formatCurrency(candidate.salary) : "Data Not Available",
      ]),
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: "bold" },
      styles: { fontSize: 7.2, cellPadding: 4, overflow: "linebreak", lineColor: rule },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      didDrawPage: () => addSimpleFooter(doc, { client, margin, pageHeight, pageWidth, project, section: `${batch.label} Candidate Details` }),
    });
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  return finalizeReportPdf(doc, `${client.name}_${project.name}_${month}_${year}_batchwise_details`, output);
}

async function generatePlacementReportPdf({ centers, client, output, project }) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const accent = [22, 163, 74];
  const ink = [15, 23, 42];
  const analytics = buildReportAnalytics(centers, project);
  const candidates = centers.flatMap((center) =>
    center.batches.flatMap((batch) =>
      batch.candidateRecords.map((candidate) => ({
        ...candidate,
        centerName: center.name,
        trade: batch.track,
      }))
    )
  );
  const placedCandidates = candidates.filter((candidate) => candidate.placementStatus === "Placed");
  const pipelineCandidates = candidates.filter((candidate) => candidate.placementStatus !== "Placed");

  addSimpleReportCover(doc, {
    accent,
    client,
    margin,
    pageWidth,
    project,
    reportTitle: "Placement Report",
    subtitle: getReportScopeLabel(centers, project),
  });

  autoTable(doc, {
    startY: 138,
    margin: { left: margin, right: margin },
    body: [
      ["Total Candidates", formatNumber(candidates.length)],
      ["Placed Candidates", formatNumber(placedCandidates.length)],
      ["Placement Percentage", percent(placedCandidates.length, candidates.length)],
      ["Recruiters / Companies", [...new Set(placedCandidates.map((candidate) => candidate.company))].join(", ") || "Data Not Available"],
      ["Salary Range", placedCandidates.length ? `${formatCurrency(analytics.salaryMin)} - ${formatCurrency(analytics.salaryMax)} per month` : "Data Not Available"],
      ["Pipeline Candidates", formatNumber(pipelineCandidates.length)],
    ],
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 6, textColor: ink, lineColor: [226, 232, 240] },
    columnStyles: { 0: { fontStyle: "bold", fillColor: [248, 250, 252], cellWidth: 145 } },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 24,
    margin: { left: margin, right: margin },
    head: [["Candidate", "Code", "Center", "Batch", "Trade", "Company", "Designation", "Salary", "Status"]],
    body: placedCandidates.map((candidate) => [
      candidate.name,
      candidate.code,
      candidate.centerName,
      candidate.batch,
      candidate.trade,
      candidate.company,
      candidate.designation,
      formatCurrency(candidate.salary),
      candidate.placementStatus,
    ]),
    headStyles: { fillColor: accent, textColor: [255, 255, 255], fontStyle: "bold" },
    styles: { fontSize: 7.2, cellPadding: 4, overflow: "linebreak", lineColor: [226, 232, 240] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didDrawPage: () => addSimpleFooter(doc, { client, margin, pageHeight, pageWidth, project, section: "Placement Report" }),
  });

  doc.addPage();
  addSimplePageHeader(doc, {
    accent,
    margin,
    pageWidth,
    title: "Placement Pipeline",
  });
  autoTable(doc, {
    startY: 86,
    margin: { left: margin, right: margin },
    head: [["Candidate", "Code", "Center", "Batch", "Trade", "Attendance", "Current Status", "Mapped Company"]],
    body: pipelineCandidates.map((candidate) => [
      candidate.name,
      candidate.code,
      candidate.centerName,
      candidate.batch,
      candidate.trade,
      `${candidate.attendance}%`,
      candidate.placementStatus,
      candidate.company,
    ]),
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: "bold" },
    styles: { fontSize: 7.2, cellPadding: 4, overflow: "linebreak", lineColor: [226, 232, 240] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didDrawPage: () => addSimpleFooter(doc, { client, margin, pageHeight, pageWidth, project, section: "Placement Pipeline" }),
  });

  return finalizeReportPdf(doc, `${client.name}_${project.name}_placement_report`, output);
}

function addSimpleReportCover(doc, { accent, client, margin, month, pageWidth, project, reportTitle, subtitle, year }) {
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, pageWidth, 110, "F");
  doc.setFillColor(...accent);
  doc.rect(0, 0, 10, 110, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text(reportTitle, margin, 48);
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(subtitle || `${month} ${year}`, margin, 70);
  doc.text(`${client.name} | ${project.name}`, margin, 88);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...accent);
  doc.text(IMPLEMENTING_AGENCY, pageWidth - margin, 48, { align: "right" });
}

function addSimplePageHeader(doc, { accent, margin, month, pageWidth, title, year }) {
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, pageWidth, 52, "F");
  doc.setFillColor(...accent);
  doc.rect(0, 0, 8, 52, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(title, margin, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  if (month && year) doc.text(`${month} ${year}`, pageWidth - margin, 30, { align: "right" });
}

function addSimpleFooter(doc, { client, margin, pageHeight, pageWidth, project, section }) {
  const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`${client.name} | ${project.name}`, margin, pageHeight - 14);
  doc.text(section, pageWidth / 2, pageHeight - 14, { align: "center" });
  doc.text(`Page ${pageNumber}`, pageWidth - margin, pageHeight - 14, { align: "right" });
}
