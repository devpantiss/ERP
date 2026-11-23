import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { mockDb, getRoleScopes } from '../../mock-db/index.js';
import { applyRoleScope } from '../../services/mockApiClient.js';
import { indiaToday } from '../project-finance/projectFinanceModel.js';
import { advanceProcurement, normalizeProcurement, procurementTotal, validateProcurement } from './procurementModel.js';
const KEY = 'pantiss:procurement:v1';
const seed = Object.fromEntries(Object.values(mockDb.procurements.byId).map((record) => [record.id,normalizeProcurement(record)]));
function publish(records) {
  for (const record of Object.values(records)) {
    if (!mockDb.procurements.byId[record.id]) mockDb.procurements.allIds.push(record.id);
    mockDb.procurements.byId[record.id] = record;
  }
}
function commit(set,records) {
  localStorage.setItem(KEY,JSON.stringify({state:{records},version:0}));
  publish(records); set({records});
}
export function procurementPermissions(user) {
  const roles = getRoleScopes(user,mockDb).roleCodes;
  return { reviewer:roles.includes('SUPER_ADMIN'), requester:roles.includes('PROJECT_HEAD') || roles.includes('CENTER_INCHARGE') };
}
export function scopedProcurements(records,user) {
  return applyRoleScope('procurements',Object.values(records),user);
}
export const useProcurementStore = create(persist((set,get) => ({
  records:seed,
  submit(draft,user) {
    if (!procurementPermissions(user).requester) throw new Error('Only a Center Incharge or Project Head can raise procurement requests.');
    const center = applyRoleScope('centers',Object.values(mockDb.centers.byId),user).find((item) => item.id === draft.centerId);
    if (!center) throw new Error('Choose a center assigned to you.');
    const error = validateProcurement(draft,indiaToday()); if (error) throw new Error(error);
    const at = new Date().toISOString(), id = `PRC-${crypto.randomUUID()}`;
    const items = draft.items.map((item) => ({name:item.name.trim(),quantity:Number(item.quantity),unitCost:Math.round(Number(item.unitCost)*100)/100}));
    const record = {id,reference:`PR-${id.slice(-8).toUpperCase()}`,centerId:center.id,projectId:center.projectId,requestedByEmployeeId:user.employeeId,createdByUserId:user.id,createdAt:at,updatedAt:at,requiredOn:draft.requiredOn,category:draft.category,priority:draft.priority,purpose:draft.purpose.trim(),items,itemName:items.map((item) => item.name).join(', '),quantity:items.reduce((sum,item) => sum + item.quantity,0),estimatedAmount:procurementTotal(items),status:'SUBMITTED',history:[{status:'SUBMITTED',actorId:user.id,employeeId:user.employeeId,at,note:'Request raised'}]};
    commit(set,{...get().records,[id]:record}); return record;
  },
  transition(id,next,details,user) {
    if (!procurementPermissions(user).reviewer) throw new Error('Only the Super Admin can approve and process procurement.');
    const record = scopedProcurements(get().records,user).find((item) => item.id === id);
    if (!record) throw new Error('This procurement request is outside your vertical.');
    const updated = advanceProcurement(record,next,details,user);
    commit(set,{...get().records,[id]:updated}); return updated;
  },
}),{name:KEY,merge:(saved,current) => ({...current,...saved,records:{...seed,...saved?.records}}),onRehydrateStorage:() => (state) => {if (state) publish(state.records);} }));
if (typeof window !== 'undefined') {
  const sync = (event) => {if (event.key === KEY) useProcurementStore.persist.rehydrate();};
  window.addEventListener('storage',sync);
  if (import.meta.hot) import.meta.hot.dispose(() => window.removeEventListener('storage',sync));
}
