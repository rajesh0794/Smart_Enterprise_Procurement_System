import {
  LayoutDashboard,
  ShoppingBag,
  FilePlus2,
  ClipboardList,
  ReceiptText,
  Package,
  ShieldCheck,
  Scale,
  Boxes,
  FileSearch,
  Activity,
  TrendingUp,
  BadgeIndianRupee,
  CheckCircle2,
  Truck,
  Bell,
  Users,
  LockKeyhole,
  Sliders,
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
      group: 'Tracking & Receipts',
      items: [
        { id: 'requests', label: 'My Requisitions', icon: ClipboardList, badgeKey: 'pendingRequests' },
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
      group: 'Approvals & Dept',
      items: [
        { id: 'admin-approvals', label: 'Level 1 Approvals', icon: CheckCircle2, badgeKey: 'pendingRequests' },
        { id: 'requests', label: 'Department Requests', icon: ClipboardList },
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
      group: 'Budget, Match & Payouts',
      items: [
        { id: 'invoices', label: '3-Way Match & Budget', icon: Scale },
        { id: 'admin-reports', label: 'Financial CSV Reports', icon: FileSearch },
      ],
    },
  ],

  PROCUREMENT_HEAD: [
    {
      group: 'Executive Strategy',
      items: [
        { id: 'head-dashboard', label: 'Head Dashboard', icon: TrendingUp },
        { id: 'admin-approvals', label: 'Level 3 Sign-Off', icon: CheckCircle2, badgeKey: 'pendingRequests' },
        { id: 'admin-reports', label: 'Compliance & Exports', icon: Activity },
        { id: 'catalog', label: 'Supplier Catalog', icon: ShoppingBag },
        { id: 'notifications-view', label: 'Notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      ],
    },
  ],

  ADMIN: [
    {
      group: 'System Overview',
      items: [
        { id: 'admin-dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
        { id: 'notifications-view', label: 'Live Activity', icon: Bell, badgeKey: 'unreadNotifications' },
      ],
    },
    {
      group: 'Access & Security',
      items: [
        { id: 'admin-users', label: 'Users & Lockouts', icon: Users },
        { id: 'admin-security', label: 'Login Attempt Log', icon: LockKeyhole },
      ],
    },
    {
      group: 'Master Data & Health',
      items: [
        { id: 'admin-config', label: 'Config & Thresholds', icon: Sliders },
        { id: 'admin-products', label: 'Categories & Products', icon: ShieldCheck, badgeKey: 'unverifiedProducts' },
        { id: 'admin-health', label: 'System Health & Outbox', icon: Activity },
        { id: 'admin-reports', label: 'Data Export Hub', icon: FileSearch },
      ],
    },
  ],

  SUPPLIER: [
    {
      group: 'Fulfillment',
      items: [
        { id: 'supplier-operations', label: 'Supplier Portal', icon: Package },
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
        { id: 'admin-reports', label: 'CSV Audit Exports', icon: Activity },
      ],
    },
  ],
}

export function getMenuForRole(role) {
  const normalized = normalizeRole(role)
  return ROLE_MENUS[normalized] || ROLE_MENUS.EMPLOYEE
}
