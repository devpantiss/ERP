export const PROCUREMENT_STATUSES = { SUBMITTED:'Pending approval', APPROVED:'Approved', REJECTED:'Rejected', PROCESSING:'Processing', ORDERED:'Ordered', RECEIVED:'Received' };
export const PROCUREMENT_CATEGORIES = ['Training equipment','PPE & safety','Consumables','IT & software','Furniture','Maintenance','Other'];
export const NEXT_STEPS = { SUBMITTED:['APPROVED','REJECTED'], APPROVED:['PROCESSING'], PROCESSING:['ORDERED'], ORDERED:['RECEIVED'] };
export const procurementTotal = (items) => (items || []).reduce((sum,item) => sum + Math.round(Number(item.quantity) * Number(item.unitCost) * 100),0) / 100;
export function validateProcurement(draft, today) {
  if (!draft.centerId || !draft.purpose?.trim()) return 'Choose a center and describe why the items are needed.';
  if (!draft.requiredOn || !/^\d{4}-\d{2}-\d{2}$/.test(draft.requiredOn) || !Number.isFinite(Date.parse(`${draft.requiredOn}T00:00:00Z`)) || draft.requiredOn < today || new Date(`${draft.requiredOn}T00:00:00Z`).toISOString().slice(0,10) !== draft.requiredOn) return 'Choose a required-by date today or later.';
  if (!PROCUREMENT_CATEGORIES.includes(draft.category) || !['Normal','High','Urgent'].includes(draft.priority)) return 'Choose a category and priority.';
  if (!draft.items?.length || draft.items.some((item) => !item.name?.trim() || !Number.isSafeInteger(Number(item.quantity)) || Number(item.quantity) <= 0 || !Number.isFinite(Number(item.unitCost)) || Math.round(Number(item.unitCost) * 100) < 1 || Math.abs(Number(item.unitCost)*100 - Math.round(Number(item.unitCost)*100)) > 0.000001 || !Number.isSafeInteger(Math.round(Number(item.quantity) * Number(item.unitCost) * 100)))) return 'Each item needs a name, whole-number quantity and positive estimated unit cost.';
  if (!Number.isSafeInteger(Math.round(procurementTotal(draft.items) * 100))) return 'The requested amount is too large.';
  return '';
}
export function advanceProcurement(request, next, details, actor, at = new Date().toISOString()) {
  if (!NEXT_STEPS[request.status]?.includes(next)) throw new Error('This request has changed or the processing step is not allowed. Refresh and try again.');
  if (next === 'REJECTED' && !details.note?.trim()) throw new Error('Give a reason for rejecting this request.');
  if (next === 'ORDERED' && (!details.vendor?.trim() || !details.orderReference?.trim())) throw new Error('Enter the vendor and purchase order reference.');
  return { ...request, status:next, updatedAt:at,
    ...(next === 'ORDERED' ? {vendor:details.vendor.trim(),orderReference:details.orderReference.trim()} : {}),
    history:[...(request.history || []),{status:next,actorId:actor.id,employeeId:actor.employeeId,at,note:details.note?.trim() || '',...(next === 'ORDERED' ? {vendor:details.vendor.trim(),orderReference:details.orderReference.trim()} : {})}],
  };
}
export function normalizeProcurement(record) {
  const status = record.status === 'UNDER_REVIEW' ? 'SUBMITTED' : record.status;
  return { ...record, status, category:record.category || 'Training equipment', priority:record.priority || 'Normal', purpose:record.purpose || 'Legacy procurement request; purpose not recorded.', items:record.items || [{name:record.itemName,quantity:record.quantity,unitCost:record.estimatedAmount / record.quantity}], history:record.history || [] };
}
