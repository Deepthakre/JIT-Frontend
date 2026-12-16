export const APP_NAME = 'JIT Smart Canteen';
export const INSTITUTION_NAME = 'Jhulelal Institute of Technology';

export const ROLES = {
  STUDENT: 'student',
  STAFF: 'staff',
  ADMIN: 'admin',
};

export const ORDER_STATUS_META = {
  'Pending Payment': { label: 'Pending Payment', color: 'amber' },
  Confirmed: { label: 'Confirmed', color: 'blue' },
  Preparing: { label: 'Preparing', color: 'orange' },
  Ready: { label: 'Ready for Pickup', color: 'emerald' },
  Collected: { label: 'Collected', color: 'slate' },
  Cancelled: { label: 'Cancelled', color: 'red' },
  'No-show': { label: 'No-show', color: 'rose' },
};

export const QUALITY_STATUS_META = {
  Flagged: { label: 'Flagged', color: 'red' },
  'Action Taken': { label: 'Action Taken', color: 'amber' },
  Monitoring: { label: 'Monitoring', color: 'blue' },
  Resolved: { label: 'Resolved', color: 'emerald' },
  Escalated: { label: 'Escalated', color: 'rose' },
};
