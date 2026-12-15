import {
  LayoutDashboard,
  ShoppingBag,
  FilePlus2,
  ClipboardList,
  ReceiptText,
  Package,
  ShieldCheck,
  Wallet,
  Scale,
  Boxes,
  FileSearch,
  Activity,
  TrendingUp,
  BadgeIndianRupee,
  CheckCircle2,
  Truck,
  Bell,
} from 'lucide-react'
import { normalizeRole } from './roles'

export const ROLE_MENUS = {
  EMPLOYEE: [
    {
      group: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'notifications-view', label: 'Notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      ],
    },
    {
      group: 'Buy',
      items: [
        { id: 'catalog', label: 'Catalog', icon: ShoppingBag },
        { id: 'raise-request', label: 'Raise Request', icon: FilePlus2 },
      ],
    },
    {
      group: 'Track & Money',
      items: [
        { id: 'requests', label: 'My Requests', icon: ClipboardList, badgeKey: 'pendingRequests' },
        { id: 'invoices', label: 'Invoices & Receipts', icon: ReceiptText },
      ],
    },
  ],

  MANAGER: [
    {
      group: 'Overview',
      items: [
        { id: 'manager-dashboard', label: 'Manager Dashboard', icon: LayoutDashboard },
        { id: 'notifications-view', label: 'Notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      ],
    },
    {
      group: 'Approvals & Team',
      items: [
        { id: 'admin-approvals', label: 'Pending Approvals', icon: CheckCircle2, badgeKey: 'pendingRequests' },
        { id: 'requests', label: 'Team Requests', icon: ClipboardList },
        { id: 'catalog', label: 'Verified Catalog', icon: ShoppingBag },
      ],
    },
  ],

  FINANCE: [
    {
      group: 'Treasury & Overview',
      items: [
        { id: 'finance-dashboard', label: 'Finance Dashboard', icon: BadgeIndianRupee },
        { id: 'notifications-view', label: 'Notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      ],
    },
    {
      group: 'Matching & Payouts',
      items: [
        { id: 'admin-payments', label: 'Payments & Payouts', icon: Wallet },
        { id: 'invoices', label: 'Invoices & Matching', icon: Scale },
        { id: 'admin-reports', label: 'Financial Reports', icon: FileSearch },
      ],
    },
  ],

  PROCUREMENT_HEAD: [
    {
      group: 'Executive Strategy',
      items: [
        { id: 'head-dashboard', label: 'Head Dashboard', icon: TrendingUp },
        { id: 'admin-approvals', label: 'High-Value Approvals', icon: CheckCircle2, badgeKey: 'pendingRequests' },
        { id: 'admin-reports', label: 'Compliance & Outbox', icon: Activity },
        { id: 'catalog', label: 'Supplier Catalog', icon: ShoppingBag },
      ],
    },
  ],

  ADMIN: [
    {
      group: 'Overview',
      items: [
        { id: 'admin-dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
        { id: 'notifications-view', label: 'Live Activity', icon: Bell, badgeKey: 'unreadNotifications' },
      ],
    },
    {
      group: 'Catalog & Suppliers',
      items: [
        { id: 'admin-products', label: 'Product Verification', icon: ShieldCheck, badgeKey: 'unverifiedProducts' },
        { id: 'catalog', label: 'Catalog Browser', icon: ShoppingBag },
      ],
    },
    {
      group: 'Procurement & Finance',
      items: [
        { id: 'admin-approvals', label: 'Approvals Queue', icon: ClipboardList, badgeKey: 'pendingApprovals' },
        { id: 'admin-payments', label: 'Payments & Payouts', icon: Wallet },
        { id: 'finance-dashboard', label: 'Three-Way Match', icon: Scale },
        { id: 'admin-reports', label: 'Audit & Data Export', icon: FileSearch },
      ],
    },
  ],

  SUPPLIER: [
    {
      group: 'Fulfillment',
      items: [
        { id: 'supplier-operations', label: 'Supplier Dashboard', icon: Package },
        { id: 'catalog', label: 'Product Catalog', icon: ShoppingBag },
        { id: 'notifications-view', label: 'Dispatch Alerts', icon: Truck, badgeKey: 'unreadNotifications' },
      ],
    },
  ],

  WAREHOUSE: [
    {
      group: 'Receiving & Stock',
      items: [
        { id: 'warehouse-dashboard', label: 'Warehouse Dashboard', icon: Boxes },
        { id: 'notifications-view', label: 'Delivery Alerts', icon: Truck, badgeKey: 'unreadNotifications' },
        { id: 'catalog', label: 'Item Inventory Ref', icon: ShoppingBag },
      ],
    },
  ],

  AUDITOR: [
    {
      group: 'Compliance (Read-Only)',
      items: [
        { id: 'auditor-dashboard', label: 'Compliance Dashboard', icon: FileSearch },
        { id: 'admin-reports', label: 'Audit Trail & Exports', icon: Activity },
        { id: 'invoices', label: 'Invoices Ledger', icon: ReceiptText },
      ],
    },
  ],
}

export function getMenuForRole(role) {
  const key = normalizeRole(role)
  if (key === 'SUPER_ADMIN') {
    return ROLE_MENUS.ADMIN
  }
  return ROLE_MENUS[key] || ROLE_MENUS.EMPLOYEE
}
