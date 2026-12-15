export const ROLES = {
  EMPLOYEE: 'EMPLOYEE',
  MANAGER: 'MANAGER',
  FINANCE: 'FINANCE',
  PROCUREMENT_HEAD: 'PROCUREMENT_HEAD',
  ADMIN: 'ADMIN',
  SUPPLIER: 'SUPPLIER',
  WAREHOUSE: 'WAREHOUSE',
  AUDITOR: 'AUDITOR',
  SUPER_ADMIN: 'SUPER_ADMIN',
}

export const ROLE_META = {
  EMPLOYEE: { label: 'Employee', badge: 'Requester', defaultView: 'dashboard', accountType: 'employee' },
  MANAGER: { label: 'Manager', badge: 'Dept Approver', defaultView: 'manager-dashboard', accountType: 'employee' },
  FINANCE: { label: 'Finance', badge: 'Treasury & Match', defaultView: 'finance-dashboard', accountType: 'employee' },
  PROCUREMENT_HEAD: { label: 'Procurement Head', badge: 'Executive', defaultView: 'head-dashboard', accountType: 'employee' },
  ADMIN: { label: 'Procurement Admin', badge: 'Controller', defaultView: 'admin-dashboard', accountType: 'admin' },
  SUPPLIER: { label: 'Supplier', badge: 'Vendor Portal', defaultView: 'supplier-operations', accountType: 'supplier' },
  WAREHOUSE: { label: 'Warehouse', badge: 'GRN & Stock', defaultView: 'warehouse-dashboard', accountType: 'employee' },
  AUDITOR: { label: 'Auditor', badge: 'Read-Only', defaultView: 'auditor-dashboard', accountType: 'employee' },
  SUPER_ADMIN: { label: 'Super Admin', badge: 'Platform', defaultView: 'admin-dashboard', accountType: 'admin' },
}

export function normalizeRole(role) {
  const upper = String(role || 'EMPLOYEE').trim().toUpperCase().replace(/^ROLE_/, '')
  return ROLES[upper] ? upper : 'EMPLOYEE'
}

export function getRoleMeta(role) {
  return ROLE_META[normalizeRole(role)] || ROLE_META.EMPLOYEE
}
