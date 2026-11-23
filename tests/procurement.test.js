import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceProcurement, procurementTotal, validateProcurement } from '../src/features/procurement/procurementModel.js';
const storage = new Map();
globalThis.localStorage = {getItem:(key) => storage.get(key) || null,setItem:(key,value) => storage.set(key,value),removeItem:(key) => storage.delete(key)};
const {useProcurementStore,scopedProcurements} = await import('../src/features/procurement/procurementStore.js');
const {mockDb} = await import('../src/mock-db/index.js');
const center = mockDb.users.byId['USR-0007'], admin = mockDb.users.byId['USR-0002'], vertical = mockDb.users.byId['USR-0001'];
const draft = () => ({centerId:'CTR-0001',purpose:'Safety kits for center practical training',requiredOn:'2099-11-30',priority:'High',category:'PPE & safety',items:[{name:'Gloves',quantity:3,unitCost:12.50},{name:'Safety goggles',quantity:2,unitCost:50}]});
test('procurement validates item estimates and real dates', () => {
 assert.equal(procurementTotal(draft().items),137.50);
 assert.equal(validateProcurement(draft(),'2026-11-23'),'');
 for (const cost of [0,-1,NaN,0.001,12.345]) assert.notEqual(validateProcurement({...draft(),items:[{name:'Test',quantity:1,unitCost:cost}]},'2026-11-23'),'');
 assert.match(validateProcurement({...draft(),requiredOn:'2099-02-31'},'2026-11-23'),/required-by/);
 assert.match(validateProcurement({...draft(),items:[{name:'Test',quantity:1.5,unitCost:10}]},'2026-11-23'),/whole-number/);
});
test('requester scope and reviewer permissions are enforced in the store', () => {
 assert.throws(() => useProcurementStore.getState().submit({...draft(),centerId:'CTR-0002'},center),/assigned/);
 assert.throws(() => useProcurementStore.getState().submit({...draft(),centerId:'CTR-0002'},admin),/assigned/);
 assert.throws(() => useProcurementStore.getState().submit(draft(),vertical),/Only a Center/);
 const record = useProcurementStore.getState().submit(draft(),center);
 assert.equal(record.projectId,'PRJ-0001'); assert.equal(record.status,'SUBMITTED'); assert.equal(record.estimatedAmount,137.50);
 assert.ok(scopedProcurements(useProcurementStore.getState().records,vertical).some((row) => row.id === record.id));
 assert.throws(() => useProcurementStore.getState().transition(record.id,'APPROVED',{},center),/Only the Super Admin/);
 assert.throws(() => useProcurementStore.getState().transition(record.id,'APPROVED',{},admin),/Only the Super Admin/);
 useProcurementStore.setState({records:{...useProcurementStore.getState().records,'PRC-OUTSIDE':{...record,id:'PRC-OUTSIDE',projectId:'PRJ-0003',centerId:'CTR-0003'}}});
 assert.throws(() => useProcurementStore.getState().transition('PRC-OUTSIDE','APPROVED',{},vertical),/outside/);
 const state = useProcurementStore.getState();
 for (const status of ['APPROVED','PROCESSING','ORDERED','RECEIVED']) state.transition(record.id,status,{note:'Checked',vendor:'Demo supplier',orderReference:'PO-TEST'},vertical);
 const completed = useProcurementStore.getState().records[record.id];
 assert.equal(completed.status,'RECEIVED'); assert.equal(completed.history.length,5); assert.equal(completed.orderReference,'PO-TEST');
 assert.equal(mockDb.procurements.byId[record.id].status,'RECEIVED');
 assert.ok(!scopedProcurements(useProcurementStore.getState().records,center).some((row) => row.centerId === 'CTR-0002'));
});
test('processing prevents skipped steps and requires rejection and purchase order details', () => {
 assert.throws(() => advanceProcurement({status:'SUBMITTED'},'ORDERED',{},vertical),/not allowed/);
 assert.throws(() => advanceProcurement({status:'SUBMITTED'},'REJECTED',{},vertical),/reason/);
 assert.throws(() => advanceProcurement({status:'PROCESSING'},'ORDERED',{},vertical),/vendor/);
 const rejected = advanceProcurement({status:'SUBMITTED',history:[]},'REJECTED',{note:'Duplicate request'},vertical);
 assert.equal(rejected.history[0].note,'Duplicate request');
 assert.throws(() => advanceProcurement(rejected,'APPROVED',{},vertical),/not allowed/);
});
test('storage failures do not publish requests or approval changes', () => {
 const original = localStorage.setItem;
 const before = useProcurementStore.getState().records;
 localStorage.setItem = () => {throw new Error('Storage full');};
 try {
  assert.throws(() => useProcurementStore.getState().submit(draft(),admin),/Storage full/);
  assert.equal(useProcurementStore.getState().records,before);
  assert.throws(() => useProcurementStore.getState().transition('PRC-0001','APPROVED',{},vertical),/Storage full/);
  assert.equal(useProcurementStore.getState().records['PRC-0001'].status,'SUBMITTED');
 } finally {localStorage.setItem = original;}
});
