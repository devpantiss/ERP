import test from 'node:test';
import assert from 'node:assert/strict';
import { mockDb } from '../src/mock-db/index.js';
import { accessibleBatches, enrolledStudents, smsDraft } from '../src/features/student-access/accessModel.js';

test('Super Admin access respects the assigned school and enrollment status', () => {
  const admin = mockDb.users.byId['USR-0001'];
  const batch = accessibleBatches(admin)[0];
  assert.ok(batch);
  assert.deepEqual(accessibleBatches(null), []);
  assert.deepEqual(enrolledStudents(mockDb.users.byId['USR-0003'], batch.id), []);
  const db = structuredClone(mockDb);
  const row = Object.values(db.enrollments.byId).find(r => r.batchId === batch.id);
  const listed = () => enrolledStudents(admin, batch.id, db).some(s => s.code === row.candidateId);
  assert.ok(listed());
  row.status = 'PENDING';
  assert.equal(listed(), false);
  row.status = 'IN_TRAINING';
  row.centerId = 'different';
  assert.equal(listed(), false);
  db.projects.byId[batch.projectId].schoolId = 'unassigned';
  assert.ok(!accessibleBatches(admin, db).some(b => b.id === batch.id));
});

test('SMS targets one phone and includes the LMS login and student ID', () => {
  const draft = smsDraft('+91 90000 00001', 'PS-001', 'https://example.org');
  assert.match(draft, /^sms:\+919000000001\?body=/);
  assert.match(decodeURIComponent(draft), /example.org\/lms-login.*PS-001/);
  assert.equal(smsDraft('12345,45678', 'PS-001', 'https://example.org'), null);
  assert.equal(smsDraft('', 'PS-001', 'https://example.org'), null);
});

import { rememberEnrollment, restoreEnrollments } from '../src/mock-db/enrollmentSession.js';

test('a new enrollment survives a staff role change without copying documents', () => {
  const db = structuredClone(mockDb);
  const storage = { setItem(k, data) { this.data = data }, getItem() { return this.data } };
  const candidate = { id:'CND-new', firstName:'New', phone:'1234567890', documents:{ privateFile:'private' } };
  const enrollment = { ...Object.values(db.enrollments.byId)[0], candidateId:candidate.id, id:'ENR-new', accessKey:'unique' };
  rememberEnrollment(candidate, enrollment, storage);
  restoreEnrollments(db, storage);
  restoreEnrollments(db, storage);
  assert.ok(!storage.data.includes('private'));
  assert.equal(enrolledStudents(db.users.byId['USR-0001'], enrollment.batchId, db).filter(s => s.id === 'erp-unique').length, 1);
});

test("Center Incharge access follows both project and center, including after onboarding", () => {
  const db = structuredClone(mockDb);
  const user = db.users.byId["USR-0007"];
  const batch = db.batches.byId["BTH-0001"];
  const students = () => enrolledStudents(user, batch.id, db);
  assert.ok(students().length);
  assert.deepEqual(enrolledStudents(user, "BTH-0002", db), []);
  const enrollment = Object.values(db.enrollments.byId).find(row => row.batchId === batch.id);
  const listed = () => students().some(student => student.code === enrollment.candidateId);
  assert.ok(listed());
  enrollment.status = "PENDING";
  assert.equal(listed(), false);
  enrollment.status = "APPROVED";
  assert.ok(listed());
  const employee = db.employees.byId[user.employeeId];
  employee.centerIds = [];
  assert.deepEqual(students(), []);
  employee.centerIds = [batch.centerId];
  employee.projectIds = [];
  assert.deepEqual(students(), []);
});
