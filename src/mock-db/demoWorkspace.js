import { restoreEnrollments } from "./enrollmentSession.js";
// Extend the small domain fixtures once at application startup, before stores
// take their initial snapshots. Nothing here writes to browser storage.
import { mockDb as db } from "./index.js";
import { idPrefixes } from "./shared/id.js";

function add(entity, fields) {
  const table = db[entity];
  const id = `${idPrefixes[entity]}-DEMO-${String(table.allIds.length + 1).padStart(4, "0")}`;
  table.allIds.push(id);
  table.byId[id] = { ...fields, id, demo: true };
  return table.byId[id];
}

const firstNames = ["Isha", "Amit", "Nisha", "Arun", "Riya", "Kiran", "Mitali", "Sourav", "Lina", "Rahul", "Anjali", "Sagar", "Puja", "Manoj", "Asha", "Aman", "Sneha", "Rohan", "Meera", "Pranav"];
const surnames = ["Sahu", "Nayak", "Mishra", "Behera", "Das", "Pradhan", "Patnaik", "Rout", "Sethi", "Samal", "Jena", "Ghosh", "Roy", "Patel", "Barik", "Panda"];
const trades = ["Solar PV Installer", "Retail Associate", "Warehouse Assistant", "Field Technician", "Customer Care Executive"];
const items = ["Solar training kits", "Barcode scanners", "Safety helmets", "Digital multimeters", "USB headsets"];
const sites = ["Cuttack", "Sambalpur", "Puri", "Balasore", "Rayagada", "Bargarh", "Koraput"];
const day = (n) => String(n).padStart(2, "0");
function person(n) {
  return { firstName: firstNames[n % firstNames.length], lastName: surnames[Math.floor(n / firstNames.length) % surnames.length] };
}

function staff(template, center, managerEmployeeId) {
  const n = db.employees.allIds.length;
  const email = `demo-${n}@example.invalid`;
  const employee = add("employees", {
    ...db.employees.byId[template], ...person(n * 7), email, employeeCode: `DEMO-${n}`,
    projectIds: [center.projectId], centerIds: [center.id], assignedBatchIds: [], managerEmployeeId,
  });
  add("users", { employeeId: employee.id, email, roleIds: employee.roleIds, status: "ACTIVE", passwordHash: "mock-only" });
  return employee;
}

for (const [index, district] of sites.entries()) {
  const project = add("projects", {
    ...db.projects.byId["PRJ-0001"], fundingAgencyId: index < 4 ? "FAG-0001" : "FAG-0002", code: `DEMO-${district.toUpperCase()}`, name: `${district} Skills Initiative`,
  });
  const center = add("centers", {
    ...db.centers.byId["CTR-0001"], projectId: project.id, name: `${district} Training Center`, district,
  });
  const head = index < 4 ? db.employees.byId[project.projectHeadEmployeeId] : staff("EMP-0007", center, "EMP-0008");
  project.projectHeadEmployeeId = head.id;
  if (index < 4) {
    head.projectIds.push(project.id);
    head.centerIds.push(center.id);
  }
  center.managerEmployeeId = staff("EMP-0011", center, head.id).id;
}

for (const [name, sector, city] of [
  ["Eastern Grid", "Power & Green Energy", "Angul"], ["River Freight", "Shipping & Logistics", "Cuttack"],
  ["Coastal Retail", "Retail", "Puri"], ["Sunrise Systems", "Manufacturing", "Bhubaneswar"],
  ["Odisha Care", "Healthcare", "Sambalpur"],
]) add("companies", { name, sector, city, status: "ACTIVE" });

const companies = Object.values(db.companies.byId).filter((company) => company.demo);
for (const center of Object.values(db.centers.byId)) {
  const scope = { projectId: center.projectId, centerId: center.id };
  function teamMember(template, entity, details) {
    const employee = staff(template, center, center.managerEmployeeId);
    add(entity, { employeeId: employee.id, ...details });
    return employee;
  }
  const assigned = (role) => Object.values(db.employees.byId).filter((employee) =>
    employee.centerIds.includes(center.id) && employee.roleIds.includes(role));
  const trainers = assigned("ROL-0003");
  const teamSize = center.id === "CTR-0001" ? 4 : 1;
  for (let i = 0; i < teamSize; i++) {
    trainers.push(teamMember("EMP-0001", "trainers", { specialization: trades[i], batchIds: [] }));
    teamMember("EMP-0003", "mobilizers", { centerIds: [center.id], villagesCovered: [center.district] });
    teamMember("EMP-0002", "placementOfficers", { centerIds: [center.id], projectIds: [center.projectId] });
  }
  const mobilizers = assigned("ROL-0004");
  const officers = assigned("ROL-0005");
  const batches = Object.values(db.batches.byId).filter((batch) => batch.centerId === center.id);
  while (batches.length < (center.id === "CTR-0001" ? 9 : 5)) {
    const index = batches.length;
    const trainer = trainers[index] || trainers[0];
    const batch = add("batches", {
      ...scope, trainerEmployeeId: trainer.id, code: `${center.district.slice(0, 3).toUpperCase()}-SK-${101 + index}`,
      trade: trades[index % trades.length], capacity: 30, startDate: "2026-01-05", endDate: "2026-05-30", status: "COMPLETED",
    });
    trainer.assignedBatchIds.push(batch.id);
    Object.values(db.trainers.byId).find((item) => item.employeeId === trainer.id).batchIds.push(batch.id);
    batches.push(batch);
  }
  for (const officer of officers) {
    const completed = batches.filter((_, i) => officers[i % officers.length] === officer).length;
    for (const [index, company] of companies.entries()) {
      if (index < completed) continue;
      add("placementDrives", { ...scope, companyId: company.id, candidateIds: [], placementOfficerEmployeeId: officer.id,
        scheduledOn: `2026-12-${day(18 + index)}`, status: "SCHEDULED", offeredCtc: 198000 + index * 6000 });
    }
  }
  for (const [index, batch] of batches.entries()) {
    const batchScope = { ...scope, batchId: batch.id };
    const company = companies[index % companies.length];
    const candidateIds = [];
    for (let j = 0; j < 5; j++) {
      const n = db.candidates.allIds.length;
      const candidate = add("candidates", {
        ...person(n), phone: `+91 00000 ${String(n).padStart(5, "0")}`, gender: n % 2 ? "Male" : "Female",
        district: center.district, mobilizerEmployeeId: mobilizers[j % mobilizers.length].id, status: "PLACED",
      });
      candidateIds.push(candidate.id);
      const candidateId = candidate.id;
      add("enrollments", { ...batchScope, candidateId, enrolledOn: batch.startDate, status: "PLACED" });
      add("attendance", { ...batchScope, subjectId: candidateId, subjectType: "CANDIDATE", date: "2026-05-15", status: "PRESENT", markedByEmployeeId: batch.trainerEmployeeId });
      const assessment = add("assessments", { candidateId, batchId: batch.id, assessor: "Sector Skill Council", score: 74 + n % 23, status: "APPROVED" });
      add("certifications", { candidateId, assessmentId: assessment.id, certificateNumber: `DEMO-CERT-${n}`, issuedOn: "2026-05-25" });
      add("insurance", { candidateId, policyNumber: `DEMO-POL-${n}`, provider: "New India Assurance", validFrom: batch.startDate, validTo: "2027-01-01" });
    }
    add("placementDrives", { ...batchScope, companyId: company.id, candidateIds, placementOfficerEmployeeId: officers[index % officers.length].id,
      scheduledOn: `2026-06-${day(index + 8)}`, status: "COMPLETED", offeredCtc: 192000 + index * 12000 });
    add("exposureVisits", { ...batchScope, companyId: company.id, visitDate: `2026-04-${day(index + 10)}`, status: "APPROVED" });
    if (index >= items.length) continue;
    add("procurements", { ...scope, requestedByEmployeeId: center.managerEmployeeId, itemName: items[index],
      quantity: 10 + index, estimatedAmount: 12000 + index * 3500, status: "SUBMITTED" });
    for (const month of ["2026-03", "2026-05"]) {
      for (const category of ["Food", "Electricity", "Rent", "Others"]) {
        add("invoices", { ...scope, vendorName: company.name, category, amount: 12500 + index * 2000,
          raisedOn: `${month}-${day(1 + index * 5)}`, dueOn: `${month}-${day(7 + index * 5)}`, status: "SUBMITTED" });
      }
    }
    add("revenue", { ...scope, sourceType: "TRAINING_GRANT", amount: 75000 + index * 5000, recognizedOn: `2026-0${index + 4}-01` });
  }
}

const purposes = ["Community outreach", "Center inspection", "Employer meeting", "Candidate counselling", "Placement follow-up"];
for (const employee of Object.values(db.employees.byId)) {
  const employeeId = employee.id;
  const centerId = employee.centerIds[0];
  const projectId = employee.projectIds[0];
  const scope = { employeeId, projectId, centerId };
  for (const [i, purpose] of purposes.entries()) {
    const month = `2026-${day(7 + i)}`;
    const date = `${month}-12`;
    const status = ["APPROVED", "REJECTED", "APPROVED", "UNDER_REVIEW", "SUBMITTED"][i];
    add("salaries", { employeeId, projectId, month, grossAmount: 27500 + i * 500, attendanceDays: 23 + i % 3, status: "APPROVED" });
    add("attendance", { projectId, centerId, subjectType: "EMPLOYEE", subjectId: employeeId, sessionKey: "s1",
      date, status: "PRESENT", markedByEmployeeId: employeeId, punchIn: { time: "09:30 AM", place: "Training center" }, punchOut: { time: "05:30 PM", place: "Training center" } });
    add("leaveRequests", { employeeId, fromDate: `${month}-15`, toDate: `${month}-15`, reason: ["Medical", "Personal", "Family event", "Travel", "Personal"][i], status, approverEmployeeId: employee.managerEmployeeId });
    add("tourRequests", { ...scope, purpose, destination: db.centers.byId[centerId].district, fromDate: date, toDate: date, status });
    const bills = ["Bus fare", "Local transport", "Lunch", "Printing", "Return fare"].map((desc, index) =>
      ({ date, desc, amount: 100 + index * 20 + i * 10, mode: "Cash" }));
    const amount = bills.reduce((total, bill) => total + bill.amount, 0);
    add("reimbursements", { ...scope, claimTitle: purpose, category: "Travel", amount, totalAmount: amount,
      status, submittedOn: `${month}-13`, dateRange: `${date} → ${date}`, claimNote: `Demo · ${purpose}`, bills });
  }
}

restoreEnrollments(db);
