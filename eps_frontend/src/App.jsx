import { useEffect, useMemo, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  FileText,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import EpsLogo from './components/common/EpsLogo'
import LoginPage from './features/auth/LoginPage'
import CatalogPage from './features/catalog/CatalogPage'
import DashboardPage from './features/dashboard/DashboardPage'
import AdminDashboardPage from './features/admin/AdminDashboardPage'
import ProductVerificationPage from './features/admin/ProductVerificationPage'
import AdminReportsPage from './features/admin/AdminReportsPage'
import AdminApprovalsPage from './features/admin/AdminApprovalsPage'
import AdminOrdersPage from './features/admin/AdminOrdersPage'
import SecureCheckoutPage, { getSupplierByCategoryAndItem } from './features/admin/SecureCheckoutPage'
import SupplierOperationsPage from './features/admin/SupplierOperationsPage'
import {
  AuditorDashboardPage,
  FinanceDashboardPage,
  ManagerDashboardPage,
  ProcurementHeadDashboardPage,
  WarehouseDashboardPage,
} from './features/roles/RoleDashboards'
import RequestTable from './components/procurement/RequestTable'
import { getMenuForRole } from './config/menuConfig'
import { getRoleMeta, normalizeRole } from './config/roles'

import {
  checkApiHealth,
  createPurchaseRequisition,
  createPurchaseRequisitionItem,
  getApiBaseUrl,
  getCatalog,
  getDepartments,
  getMyPurchaseRequisitions,
  getNotifications,
  getPurchaseRequisitions,
  getPurchaseRequisitionItems,
  getUnreadNotificationCount,
  globalSearch,
  logoutUser,
  markNotificationRead,
  subscribeToLiveNotifications,
  updatePurchaseRequisitionStatus,
} from './services/authApi'

const initialRequests = [
  { requestId: 'REQ-2026-014', title: 'Team laptops', department: 'Engineering', category: 'IT equipment', requiredDate: '2026-09-10', priority: 'HIGH', status: 'PENDING_APPROVAL', amount: 300000, submitted: 'Today' },
  { requestId: 'REQ-2026-013', title: 'Design software seats', department: 'Product', category: 'Software', requiredDate: '2026-09-05', priority: 'NORMAL', status: 'APPROVED', amount: 184500, submitted: 'Yesterday' },
  { requestId: 'REQ-2026-012', title: 'Ergonomic workstations', department: 'People', category: 'Office supplies', requiredDate: '2026-08-30', priority: 'NORMAL', status: 'REJECTED', amount: 72000, submitted: '18 Aug 2026' },
]

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(value)

const normalizeRequest = (request) => {
  const reqId = request.requestId || request.requestNumber || `REQ-${request.id || 'unknown'}`
  const rawRemarks = request.remarks || ''
  const splitRemarks = rawRemarks.includes(':') ? rawRemarks.split(':')[1]?.trim() : rawRemarks
  const title = request.title || splitRemarks || (request.items?.[0]?.remarks) || (request.items?.[0]?.productName) || 'Purchase requisition'
  const department = request.department || request.departmentName || `Department ${request.departmentId || '-'}`
  const amount = Number(request.amount || request.totalAmount || 0)
  const submitted = request.submitted || (request.requestDate ? request.requestDate : 'Recently')

  return {
    ...request,
    requestId: reqId,
    requestNumber: request.requestNumber || reqId,
    title,
    department,
    amount,
    submitted,
  }
}

const triggerConfetti = () => {
  try {
    confetti({
      particleCount: 110,
      spread: 75,
      origin: { y: 0.6 },
    })
    setTimeout(() => {
      confetti({
        particleCount: 70,
        angle: 60,
        spread: 60,
        origin: { x: 0 },
      })
      confetti({
        particleCount: 70,
        angle: 120,
        spread: 60,
        origin: { x: 1 },
      })
    }, 280)
  } catch (err) {
    console.warn('Confetti error:', err)
  }
}

const downloadRequestsCsv = (requests) => {
  const headers = ['Request number', 'Title', 'Department', 'Request date', 'Required date', 'Priority', 'Status', 'Amount', 'Remarks']
  const escapeCsv = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const rows = requests.map((request) =>
    [request.requestId, request.title, request.department, request.requestDate, request.requiredDate, request.priority, request.status, request.amount, request.remarks]
      .map(escapeCsv)
      .join(',')
  )
  const blob = new Blob([[headers.map(escapeCsv).join(','), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `eps-requisitions-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  )
}

function RaiseRequestPage({ session, onSubmitted, onNavigate }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [departments, setDepartments] = useState([])
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)
  const [submittedModal, setSubmittedModal] = useState(null)
  const defaultRequiredDate = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() + 7)
    return d.toISOString().slice(0, 10)
  }, [])

  const [form, setForm] = useState({
    title: '',
    productId: '',
    department: 'Information Technology',
    departmentId: '',
    category: 'Laptops',
    requiredDate: '',
    priority: 'NORMAL',
    quantity: 1,
    unitPrice: 0,
    remarks: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const total = Number(form.quantity || 0) * Number(form.unitPrice || 0)
  const normalizeCategory = (value) => String(value || '').trim().toLowerCase().replace(/s$/, '')
  const displayCategoryName = (categoryName) => normalizeCategory(categoryName) === 'laptop' ? 'Laptops' : categoryName
  const selectedCategory = categories.find((category) => normalizeCategory(category.categoryName) === normalizeCategory(form.category))
  const selectedDepartment = departments.find((department) =>
    (form.departmentId && String(department.departmentId) === String(form.departmentId)) ||
    String(department.departmentName).toLowerCase() === String(form.department).toLowerCase()
  )

  const categoryProducts = products.filter((product) => {
    if (selectedCategory?.categoryId != null && product.categoryId != null) {
      return String(product.categoryId) === String(selectedCategory.categoryId)
    }
    return normalizeCategory(product.categoryName) === normalizeCategory(form.category)
  })

  useEffect(() => {
    getDepartments()
      .then((departmentList) => {
        const activeDepartments = Array.isArray(departmentList)
          ? departmentList.filter((department) => department.status !== 'INACTIVE')
          : []
        setDepartments(activeDepartments)
        if (activeDepartments.length > 0) {
          setForm((current) => {
            const match = activeDepartments.find((d) => String(d.departmentName).toLowerCase() === String(current.department).toLowerCase())
            const selected = match || activeDepartments[0]
            return {
              ...current,
              department: selected.departmentName,
              departmentId: selected.departmentId,
            }
          })
        }
      })
      .catch(() => setDepartments([]))

    getCatalog()
      .then((catalog) => {
        const liveCategories = Array.isArray(catalog.categories)
          ? catalog.categories.filter((category) => category.status !== 'INACTIVE').map((category) => ({
            ...category,
            categoryName: displayCategoryName(category.categoryName),
          }))
          : []
        const categoriesById = new Map(liveCategories.map((category) => [String(category.categoryId), category.categoryName]))
        setCategories(liveCategories)

        const liveProducts = Array.isArray(catalog.products) ? catalog.products
          .filter((product) => product.status !== 'INACTIVE')
          .map((product) => ({
            ...product,
            categoryName: product.categoryName || categoriesById.get(String(product.categoryId)) || '',
          })) : []
        setProducts(liveProducts)

        setForm((current) => {
          const cat = liveCategories.find((c) => normalizeCategory(c.categoryName) === normalizeCategory(current.category)) || liveCategories[0]
          const catName = cat?.categoryName || ''
          const matchingProducts = liveProducts.filter((p) => {
            if (cat?.categoryId != null && p.categoryId != null) return String(p.categoryId) === String(cat.categoryId)
            return normalizeCategory(p.categoryName) === normalizeCategory(catName)
          })
          const firstProd = matchingProducts[0] || liveProducts[0]
          return {
            ...current,
            category: catName,
            productId: firstProd ? String(firstProd.productId) : '',
            title: firstProd ? firstProd.productName : '',
            unitPrice: firstProd ? Number(firstProd.price || 0) : 0,
            requiredDate: current.requiredDate || defaultRequiredDate,
          }
        })
      })
      .catch(() => setError('Sample catalog loaded offline — start backend API on port 8080 for database persistence.'))
      .finally(() => setIsLoadingProducts(false))
  }, [defaultRequiredDate])

  const update = (event) => {
    const { name, value } = event.target
    if (name === 'productId') {
      const selectedProduct = products.find((product) => String(product.productId) === String(value))
      setForm((current) => ({
        ...current,
        productId: value,
        title: selectedProduct?.productName || '',
        unitPrice: selectedProduct ? Number(selectedProduct.price || 0) : 0,
      }))
      return
    }
    if (name === 'category') {
      const cat = categories.find((c) => c.categoryName === value || normalizeCategory(c.categoryName) === normalizeCategory(value))
      const matchingProducts = products.filter((p) => {
        if (cat?.categoryId != null && p.categoryId != null) return String(p.categoryId) === String(cat.categoryId)
        return normalizeCategory(p.categoryName) === normalizeCategory(value)
      })
      const firstProd = matchingProducts[0]
      setForm((current) => ({
        ...current,
        category: value,
        productId: firstProd ? String(firstProd.productId) : '',
        title: firstProd ? firstProd.productName : '',
        unitPrice: firstProd ? Number(firstProd.price || 0) : 0,
      }))
      return
    }
    if (name === 'department') {
      const selected = departments.find((department) => String(department.departmentId) === String(value) || String(department.departmentName) === String(value))
      setForm((current) => ({
        ...current,
        department: selected?.departmentName || value,
        departmentId: selected?.departmentId || current.departmentId,
      }))
      return
    }
    setForm((current) => ({ ...current, [name]: value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')
    const isAdmin = session?.role === 'ADMIN'
    const chosenDept = departments.find((d) => String(d.departmentId) === String(form.departmentId)) || selectedDepartment || departments[0]
    const chosenProduct = products.find((p) => String(p.productId) === String(form.productId))
    const prodTitle = form.title || chosenProduct?.productName || 'Purchase requisition item'

    const requestPayload = {
      requestedById: Number(session?.userId) || (isAdmin ? 5 : 7),
      departmentId: Number(chosenDept?.departmentId) || 1,
      departmentName: chosenDept?.departmentName || form.department || 'Procurement',
      requestDate: new Date().toISOString().slice(0, 10),
      requiredDate: form.requiredDate || defaultRequiredDate,
      priority: form.priority || 'NORMAL',
      status: isAdmin ? 'APPROVED' : 'PENDING_APPROVAL',
      remarks: `${form.category || 'General'}: ${form.remarks || prodTitle}`,
    }

    try {
      const savedRequest = await createPurchaseRequisition(requestPayload)
      if (form.productId && savedRequest?.requestId) {
        try {
          await createPurchaseRequisitionItem({
            purchaseRequisitionId: savedRequest.requestId,
            productId: Number(form.productId),
            quantity: Number(form.quantity || 1),
            remarks: form.remarks || prodTitle,
          })
        } catch (itemErr) {
          console.warn('Item creation warning:', itemErr)
        }
      }

      const matchedSupplier = getSupplierByCategoryAndItem(form.category, prodTitle)

      const fullNormalized = normalizeRequest({
        ...savedRequest,
        title: prodTitle,
        category: form.category,
        supplierName: matchedSupplier.supplierName,
        supplierId: matchedSupplier.supplierId,
        amount: total,
        department: chosenDept?.departmentName || form.department,
        submitted: 'Just now',
      })

      // Fire confetti celebration!
      triggerConfetti()

      onSubmitted(fullNormalized)
      setSubmittedModal(fullNormalized)
      setNotice(
        isAdmin
          ? `${savedRequest.requestNumber || `REQ-${savedRequest.requestId}`} created and auto-approved with Administrator priority.`
          : `${savedRequest.requestNumber || `REQ-${savedRequest.requestId}`} submitted to database and queued for Admin approval.`
      )
      setForm((cur) => ({ ...cur, remarks: '', quantity: 1 }))
    } catch (requestError) {
      console.error('Submit failed:', requestError)
      setError(requestError.response?.data?.message || 'The request could not be saved to backend. Please check connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const liveMatchedSupplier = getSupplierByCategoryAndItem(form.category, form.title)

  return (
    <>
      <PageHeader
        eyebrow="New requisition"
        title="Raise a purchase request"
        description="Give the approvers enough context to make a fast, confident decision."
        action={
          <button className="quiet-button" type="button" onClick={() => onNavigate('requests')}>
            <ClipboardList size={16} /> All requests
          </button>
        }
      />
      {notice && (
        <div className="success-banner">
          <ShieldCheck size={18} />
          <span>{notice}</span>
          <button type="button" onClick={() => onNavigate('requests')}>
            <ArrowRight size={15} />
          </button>
        </div>
      )}
      {error && <div className="error-banner" role="alert">{error}</div>}
      <form className="request-form" onSubmit={submit}>
        <div className="form-main">
          <section className="content-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Request details</p>
                <h2>What does your team need?</h2>
              </div>
              <span className="form-step">1 of 2</span>
            </div>
            <div className="form-grid">
              <label className="wide">
                Product or service
                <select name="productId" value={form.productId} onChange={update} required disabled={isLoadingProducts || !products.length}>
                  <option value="">{isLoadingProducts ? 'Loading products...' : 'Select a product'}</option>
                  {categoryProducts.map((product) => (
                    <option key={product.productId} value={product.productId}>
                      {product.productName} · {product.supplierName || 'Supplier pending'}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Department
                <select name="department" value={selectedDepartment?.departmentId || ''} onChange={update} required>
                  {departments.length ? departments.map((department) => (
                    <option key={department.departmentId} value={department.departmentId}>{department.departmentName}</option>
                  )) : <option value="">Loading departments...</option>}
                </select>
              </label>
              <label>
                Category
                <select name="category" value={form.category} onChange={update} required>
                  {categories.length ? categories.map((category) => (
                    <option key={category.categoryId} value={category.categoryName}>{category.categoryName}</option>
                  )) : <option value="">Loading categories...</option>}
                </select>
              </label>

              {/* Fixed Supplier Preview Badge */}
              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', background: '#FFF4E0', border: '1px solid #F2CFA0', borderRadius: '12px', fontSize: '13px', color: '#29221E' }}>
                <Building2 size={18} style={{ color: '#A63F1B', flexShrink: 0 }} />
                <div>
                  <span>Fixed Supplier for <strong>{form.category || 'this item'}</strong>: <strong>{liveMatchedSupplier.supplierName}</strong> ({liveMatchedSupplier.category}) · Rating: <strong>{liveMatchedSupplier.rating}★</strong></span>
                  <small style={{ display: 'block', color: '#71645C', fontSize: '12px', marginTop: '2px' }}>Beneficiary: {liveMatchedSupplier.beneficiaryName} · VPA: {liveMatchedSupplier.upiVpa}</small>
                </div>
              </div>

              <label>
                Required by
                <input name="requiredDate" type="date" value={form.requiredDate} onChange={update} required />
              </label>
              <label>
                Priority
                <select name="priority" value={form.priority} onChange={update}>
                  <option>NORMAL</option>
                  <option>HIGH</option>
                  <option>URGENT</option>
                </select>
              </label>
              <label className="wide">
                Reason and justification
                <textarea
                  name="remarks"
                  value={form.remarks}
                  onChange={update}
                  placeholder="What outcome will this purchase support?"
                  rows="4"
                  required
                />
              </label>
            </div>
          </section>

          <section className="content-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Items</p>
                <h2>Build your request</h2>
              </div>
              <span className="form-step">2 of 2</span>
            </div>
            <div className="item-line">
              <div className="item-number">01</div>
              <div>
                <strong>{form.title || 'Your item or service'}</strong>
                <small>{form.category} · {form.department}</small>
              </div>
              <label>
                Qty
                <input name="quantity" type="number" min="1" value={form.quantity} onChange={update} required />
              </label>
              <label>
                Unit price (INR)
                <input name="unitPrice" type="number" min="0" value={form.unitPrice} onChange={update} required />
              </label>
            </div>
            <div className="total-line">
              <span>Estimated total</span>
              <strong>{money(total)}</strong>
            </div>
          </section>
        </div>

        <aside className="form-summary">
          <p className="eyebrow">Ready to submit?</p>
          <h2>Approval snapshot</h2>
          <p>Your request will be routed through the EPS multi-tier authorization pipeline.</p>
          <div className="summary-list">
            <span>
              <FileText size={15} /> Requester<strong>{session?.fullName || 'You'}</strong>
            </span>
            <span>
              <ShieldCheck size={15} /> First reviewer<strong>{session?.role === 'ADMIN' ? 'Admin Direct' : 'Manager'}</strong>
            </span>
            <span>
              <Package size={15} /> Estimated total<strong>{money(total)}</strong>
            </span>
          </div>
          <button className="primary-button full" type="submit" disabled={isSubmitting || total <= 0}>
            {isSubmitting ? 'Submitting...' : 'Submit requisition'}
            <ArrowRight size={17} />
          </button>
          <button className="secondary-button full" type="button" onClick={() => onNavigate('dashboard')}>
            Save as draft
          </button>
        </aside>
      </form>

      {submittedModal && (
        <div className="modal-overlay" onClick={() => setSubmittedModal(null)}>
          <div className="celebration-modal" onClick={(e) => e.stopPropagation()}>
            <div className="celebration-badge-icon">
              <Sparkles size={32} />
            </div>
            <h2>🎉 Requisition Submitted Successfully!</h2>
            <p className="celebration-subtext">
              Your purchase requisition has been registered in the database and submitted to the EPS authorization pipeline.
            </p>

            <div className="celebration-details-card">
              <div className="detail-row">
                <span>Requisition ID:</span>
                <strong className="req-id-pill">{submittedModal.requestNumber || submittedModal.requestId}</strong>
              </div>
              <div className="detail-row">
                <span>Requested Item:</span>
                <strong>{submittedModal.title}</strong>
              </div>
              <div className="detail-row">
                <span>Estimated Value:</span>
                <strong style={{ color: '#A63F1B', fontSize: '14px' }}>{money(submittedModal.amount)}</strong>
              </div>
              <div className="detail-row">
                <span>Department:</span>
                <strong>{submittedModal.department}</strong>
              </div>
              <div className="detail-row">
                <span>Priority:</span>
                <strong>{submittedModal.priority || 'NORMAL'}</strong>
              </div>
            </div>

            <div className="celebration-approval-notice">
              <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: '2px', color: '#A63F1B' }} />
              <div>
                <strong>Awaiting Administrator Approval</strong>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#71645C' }}>
                  Your request (ID: <strong>{submittedModal.requestNumber || submittedModal.requestId}</strong>) is currently in the review queue. Please wait until the Admin approves it to proceed to purchase order & payment disbursement.
                </p>
              </div>
            </div>

            <div className="celebration-actions">
              <button
                className="quiet-button"
                type="button"
                onClick={() => {
                  setSubmittedModal(null)
                  onNavigate('dashboard')
                }}
              >
                Go to Dashboard
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setSubmittedModal(null)
                  onNavigate('requests')
                }}
              >
                <ClipboardList size={16} /> View in My Requests
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function RequestsPage({ requests, isLoading, onNavigate, isAdmin, session, onRefreshRequests, onToast }) {
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      const matchesStatus = filterStatus === 'ALL' || r.status === filterStatus
      const matchesSearch =
        (r.title || '').toLowerCase().includes(search.toLowerCase()) ||
        (r.department || '').toLowerCase().includes(search.toLowerCase()) ||
        (r.requestId || '').toLowerCase().includes(search.toLowerCase())
      return matchesStatus && matchesSearch
    })
  }, [requests, filterStatus, search])

  return (
    <>
      <PageHeader
        eyebrow="Procurement activity"
        title={isAdmin ? 'Enterprise Requisitions Register' : 'My Requisitions'}
        description="Track and inspect purchase requisitions from first submission to final authorization."
        action={
          <div className="heading-actions">
            <button className="quiet-button" type="button" onClick={() => downloadRequestsCsv(requests)} disabled={!requests.length}>
              <Download size={16} /> Download CSV
            </button>
            {!isAdmin && (
              <button className="primary-button" type="button" onClick={() => onNavigate('raise')}>
                <Plus size={17} /> Raise request
              </button>
            )}
          </div>
        }
      />
      <div className="filter-row">
        <div className="inner-search">
          <Search size={16} />
          <input
            placeholder="Search requisitions by title or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tab-pill-group">
          <button className={`tab-pill ${filterStatus === 'ALL' ? 'active' : ''}`} type="button" onClick={() => setFilterStatus('ALL')}>
            All ({requests.length})
          </button>
          <button className={`tab-pill ${filterStatus === 'PENDING_APPROVAL' ? 'active' : ''}`} type="button" onClick={() => setFilterStatus('PENDING_APPROVAL')}>
            Pending
          </button>
          <button className={`tab-pill ${filterStatus === 'APPROVED' ? 'active' : ''}`} type="button" onClick={() => setFilterStatus('APPROVED')}>
            Approved
          </button>
          <button className={`tab-pill ${filterStatus === 'REJECTED' ? 'active' : ''}`} type="button" onClick={() => setFilterStatus('REJECTED')}>
            Rejected
          </button>
        </div>
      </div>
      <section className="content-panel">
        {isLoading ? (
          <div className="catalog-loading">Loading requisitions from the database...</div>
        ) : (
          <RequestTable requests={filtered} session={session} onRefreshRequests={onRefreshRequests} onToast={onToast} />
        )}
      </section>
    </>
  )
}

function NotificationsView({ notifications = [], onMarkRead, onMarkAllRead, onInspect }) {
  const unreadTotal = notifications.filter((n) => !n.isRead).length
  return (
    <>
      <PageHeader
        eyebrow="Activity & Alerts"
        title="Notification Center"
        description="Real-time requisition updates, SLA warnings, goods receipts, and payout settlements."
        action={
          unreadTotal > 0 ? (
            <button type="button" className="quiet-button" onClick={onMarkAllRead}>
              <CheckCheck size={15} /> Mark all read ({unreadTotal})
            </button>
          ) : null
        }
      />
      <section className="content-panel">
        {notifications.length === 0 ? (
          <div className="empty-inline-state">
            <Bell size={22} />
            <strong>You are all caught up</strong>
            <p>New approval transitions, invoice matches, and outbox dispatches will appear here automatically.</p>
          </div>
        ) : (
          <div className="quick-reorder-list">
            {notifications.map((n) => (
              <div className={`quick-reorder-row ${n.isRead ? '' : 'notif-unread-row'}`} key={n.notificationId || n.id}>
                <div>
                  <strong>{n.title || n.notificationType || 'Procurement Update'}</strong>
                  <small>{n.message || n.body || 'Workflow status updated.'}</small>
                </div>
                <div className="row-mini-actions">
                  {!n.isRead && (
                    <button
                      type="button"
                      className="quiet-button"
                      onClick={() => onMarkRead(n.notificationId || n.id)}
                    >
                      <CheckCheck size={14} /> Mark Read
                    </button>
                  )}
                  <button type="button" className="text-button" onClick={onInspect}>
                    Inspect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

function Workspace({ session, onLogout }) {
  const role = normalizeRole(session?.role)
  const roleMeta = getRoleMeta(role)
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN'
  const isSupplier = role === 'SUPPLIER'
  const canApproveAll = isAdmin || role === 'MANAGER' || role === 'PROCUREMENT_HEAD' || role === 'FINANCE' || role === 'AUDITOR'
  const menuGroups = useMemo(() => getMenuForRole(role), [role])
  const flatNavItems = useMemo(() => menuGroups.flatMap((g) => g.items), [menuGroups])
  const requestStorageKey = `eps-requests-${session?.userId || 'unknown'}`
  const defaultView = roleMeta.defaultView || 'dashboard'

  const [activeView, setActiveView] = useState(() => {
    const urlView = new URLSearchParams(window.location.search).get('view')
    const pathname = window.location.pathname.replace(/^\//, '').trim()
    const storedView = localStorage.getItem('eps-active-view')
    const candidate = urlView || (pathname && pathname !== '/' ? pathname : '') || storedView
    const validNavIds = [
      ...flatNavItems.map((n) => n.id),
      'payment', 'purchase-orders', 'approvals', 'product-verification', 'reports', 'raise', 'requests', 'dashboard',
      'admin-dashboard', 'manager-dashboard', 'finance-dashboard', 'head-dashboard', 'warehouse-dashboard', 'auditor-dashboard',
      'notifications-view', 'invoices', 'raise-request', 'admin-approvals', 'admin-products', 'admin-payments', 'admin-reports',
    ]
    if (candidate && validNavIds.includes(candidate)) {
      return candidate
    }
    return defaultView
  })

  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('eps-sidebar-collapsed') === '1')
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('eps-theme') === 'dark')
  const [toastMsg, setToastMsg] = useState('')
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifOpen, setNotifOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteQuery, setPaletteQuery] = useState('')
  const [paletteResults, setPaletteResults] = useState({ products: [], suppliers: [], purchaseOrders: [], requisitions: [] })
  const [reloadTick, setReloadTick] = useState(0)
  const [apiHealth, setApiHealth] = useState({ status: 'checking', url: getApiBaseUrl() })
  const notifAnchorRef = useRef(null)

  const [requests, setRequests] = useState(() => {
    try {
      const storedRequests = JSON.parse(localStorage.getItem(requestStorageKey)) || JSON.parse(localStorage.getItem('eps-requests')) || []
      return [...initialRequests, ...storedRequests]
    } catch {
      return initialRequests
    }
  })
  const [isLoadingRequests, setIsLoadingRequests] = useState(!isSupplier)

  const showToast = (msg) => {
    setToastMsg(msg)
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3600)
  }

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
  }, [darkMode])

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setNotifOpen(false)
        setPaletteOpen((open) => !open)
      } else if (e.key === 'Escape') {
        setPaletteOpen(false)
        setNotifOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!notifOpen) return undefined
    const handlePointerDown = (event) => {
      if (notifAnchorRef.current && !notifAnchorRef.current.contains(event.target)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [notifOpen])

  const runApiHealthCheck = async (manual = false) => {
    if (manual) {
      setApiHealth((prev) => ({ ...prev, status: 'checking' }))
    }
    const result = await checkApiHealth()
    const isDemoFallback = import.meta.env.VITE_DEMO_MODE === 'true'
    const nextStatus = result.ok ? 'online' : (isDemoFallback ? 'demo' : 'offline')
    setApiHealth({ status: nextStatus, url: result.url })
    if (manual) {
      setReloadTick((t) => t + 1)
      if (nextStatus === 'online') {
        showToast('Backend API connected')
      } else if (nextStatus === 'demo') {
        showToast('Backend unreachable — running in Demo Mode')
      } else {
        showToast(`Backend unreachable (${result.url})`)
      }
    }
  }

  useEffect(() => {
    let active = true
    checkApiHealth().then((result) => {
      if (!active) return
      const isDemoFallback = import.meta.env.VITE_DEMO_MODE === 'true'
      setApiHealth({
        status: result.ok ? 'online' : (isDemoFallback ? 'demo' : 'offline'),
        url: result.url,
      })
    })
    return () => {
      active = false
    }
  }, [reloadTick])

  useEffect(() => {
    if (!paletteOpen) return
    const timer = window.setTimeout(() => {
      globalSearch(paletteQuery).then(setPaletteResults)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [paletteQuery, paletteOpen])

  useEffect(() => {
    Promise.all([
      getNotifications(),
      getUnreadNotificationCount(session?.userId || session?.id),
    ]).then(([list, count]) => {
      setNotifications(list)
      setUnreadCount(count || list.filter((n) => !n.isRead).length)
    })

    const unsubscribe = subscribeToLiveNotifications(
      session?.accessToken || session?.token,
      (evt) => {
        setNotifications((prev) => [
          {
            notificationId: evt.eventId || Date.now(),
            title: evt.title || 'Live Procurement Event',
            message: evt.message || evt.topic || 'Workflow updated.',
            isRead: false,
          },
          ...prev,
        ])
        setUnreadCount((c) => c + 1)
        showToast(evt.title || 'Procurement notification received')
      },
    )
    return unsubscribe
  }, [session?.userId, session?.id, session?.accessToken, session?.token, reloadTick])

  useEffect(() => {
    if (isSupplier) {
      return undefined
    }

    let isCurrent = true
    const requestLoader = canApproveAll
      ? getPurchaseRequisitions(session?.accessToken || session?.token)
      : getMyPurchaseRequisitions(session?.userId, session?.accessToken || session?.token)

    Promise.all([
      requestLoader.catch(() => []),
      getPurchaseRequisitionItems().catch(() => []),
    ])
      .then(([reqData, itemsData]) => {
        if (isCurrent && Array.isArray(reqData)) {
          const itemsByReqId = new Map()
          if (Array.isArray(itemsData)) {
            itemsData.forEach((it) => {
              if (it.purchaseRequisitionId) {
                const existing = itemsByReqId.get(it.purchaseRequisitionId) || []
                existing.push(it)
                itemsByReqId.set(it.purchaseRequisitionId, existing)
              }
            })
          }

          const apiRequests = reqData.map((rawReq) => {
            const reqItems = itemsByReqId.get(rawReq.requestId) || []
            const itemTotal = reqItems.reduce((sum, it) => sum + (Number(it.estimatedPrice || 0) * Number(it.quantity || 1)), 0)
            const itemTitle = reqItems[0]?.remarks || rawReq.remarks?.split(':')[1]?.trim() || rawReq.remarks
            return normalizeRequest({
              ...rawReq,
              amount: rawReq.amount || (itemTotal > 0 ? itemTotal : 0),
              title: rawReq.title || itemTitle,
            })
          })

          let cachedRequests = []
          try {
            cachedRequests = JSON.parse(localStorage.getItem(requestStorageKey)) || []
          } catch {
            // ignore malformed cache
          }

          const apiRequestIds = new Set(apiRequests.map((request) => String(request.requestId)))
          const mergedRequests = [
            ...apiRequests,
            ...cachedRequests.filter((request) => !apiRequestIds.has(String(normalizeRequest(request).requestId))),
          ]
          setRequests(mergedRequests.length ? mergedRequests : initialRequests)
          localStorage.setItem(
            requestStorageKey,
            JSON.stringify(mergedRequests.filter((item) => !initialRequests.some((seed) => seed.requestId === item.requestId)))
          )
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isCurrent) setIsLoadingRequests(false)
      })

    return () => {
      isCurrent = false
    }
  }, [session?.accessToken, session?.token, session?.userId, isSupplier, canApproveAll, requestStorageKey, reloadTick])

  const navigate = (view) => {
    setActiveView(view)
    localStorage.setItem('eps-active-view', view)
    const url = new URL(window.location.href)
    url.searchParams.set('view', view)
    window.history.replaceState({}, '', url)
    setMobileOpen(false)
    setNotifOpen(false)
    setPaletteOpen(false)
  }

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      localStorage.setItem('eps-sidebar-collapsed', next ? '1' : '0')
      return next
    })
  }

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev
      localStorage.setItem('eps-theme', next ? 'dark' : 'light')
      return next
    })
  }

  const handleMarkNotificationRead = async (id) => {
    setNotifications((prev) => {
      const target = prev.find((n) => (n.notificationId || n.id) === id)
      if (target && !target.isRead) {
        setUnreadCount((c) => Math.max(0, c - 1))
      }
      return prev.map((n) => ((n.notificationId || n.id) === id ? { ...n, isRead: true } : n))
    })
    try {
      await markNotificationRead(id)
    } catch {
      // Keep optimistic read state when offline/demo
    }
  }

  const handleMarkAllNotificationsRead = async () => {
    const unreadIds = notifications
      .filter((n) => !n.isRead)
      .map((n) => n.notificationId || n.id)
      .filter(Boolean)
    if (!unreadIds.length) return
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
    await Promise.allSettled(unreadIds.map((id) => markNotificationRead(id)))
    showToast('All notifications marked as read')
  }

  const getProcurementTargetView = () => {
    if (isSupplier) return 'supplier-operations'
    if (role === 'WAREHOUSE') return 'warehouse-dashboard'
    if (role === 'FINANCE') return 'finance-dashboard'
    if (canApproveAll) return 'admin-approvals'
    return 'requests'
  }

  const openQuickJump = () => {
    setNotifOpen(false)
    setPaletteOpen(true)
  }

  const toggleNotifMenu = () => {
    setPaletteOpen(false)
    setNotifOpen((o) => !o)
  }

  const addRequest = (request) => {
    setRequests((current) => {
      const next = [request, ...current]
      localStorage.setItem(
        requestStorageKey,
        JSON.stringify(next.filter((item) => !initialRequests.some((seed) => seed.requestId === item.requestId)))
      )
      return next
    })
    showToast(`Requisition ${request.requestId || ''} submitted successfully`)
  }

  const updateRequestStatus = async (requestId, newStatus) => {
    const updated = await updatePurchaseRequisitionStatus(requestId, newStatus, session?.userId)
    setRequests((current) => {
      const next = current.map((r) => (String(r.requestId) === String(requestId) ? normalizeRequest({ ...r, ...updated }) : r))
      localStorage.setItem(
        requestStorageKey,
        JSON.stringify(next.filter((item) => !initialRequests.some((seed) => seed.requestId === item.requestId)))
      )
      return next
    })
    showToast(`Requisition ${requestId} marked ${newStatus}`)
  }

  const badgeCounts = useMemo(() => {
    const pendingCount = requests.filter((r) => r.status === 'PENDING_APPROVAL').length
    return {
      unreadNotifications: unreadCount,
      pendingRequests: pendingCount,
      pendingApprovals: pendingCount,
      unverifiedProducts: 2,
    }
  }, [requests, unreadCount])

  const view = useMemo(() => {
    const approvalsEl = (
      <AdminApprovalsPage
        requests={requests}
        onUpdateRequestStatus={updateRequestStatus}
        onNavigate={navigate}
      />
    )
    const raiseEl = (
      <RaiseRequestPage
        session={session}
        onSubmitted={addRequest}
        onNavigate={navigate}
      />
    )
    const reportsEl = <AdminReportsPage />
    const productsEl = <ProductVerificationPage onNavigate={navigate} />
    const ordersEl = <AdminOrdersPage onNavigate={navigate} />
    const paymentsEl = <SecureCheckoutPage onNavigate={navigate} />

    const views = {
      'admin-dashboard': <AdminDashboardPage session={session} requests={requests} onNavigate={navigate} />,
      'manager-dashboard': <ManagerDashboardPage session={session} requests={requests} onNavigate={navigate} />,
      'finance-dashboard': <FinanceDashboardPage session={session} onNavigate={navigate} />,
      'head-dashboard': <ProcurementHeadDashboardPage session={session} requests={requests} onNavigate={navigate} />,
      'warehouse-dashboard': <WarehouseDashboardPage session={session} />,
      'auditor-dashboard': <AuditorDashboardPage session={session} onNavigate={navigate} />,
      'product-verification': productsEl,
      'admin-products': productsEl,
      reports: reportsEl,
      'admin-reports': reportsEl,
      approvals: approvalsEl,
      'admin-approvals': approvalsEl,
      dashboard: (
        <DashboardPage
          session={session}
          requests={requests}
          onNavigate={navigate}
          onRefreshRequests={() => setReloadTick((t) => t + 1)}
          onToast={showToast}
        />
      ),
      raise: !isAdmin ? raiseEl : <AdminDashboardPage session={session} requests={requests} onNavigate={navigate} />,
      'raise-request': !isAdmin ? raiseEl : <AdminDashboardPage session={session} requests={requests} onNavigate={navigate} />,
      requests: (
        <RequestsPage
          requests={requests}
          isLoading={isLoadingRequests}
          onNavigate={navigate}
          onUpdateRequestStatus={updateRequestStatus}
          isAdmin={canApproveAll}
          session={session}
          onRefreshRequests={() => setReloadTick((t) => t + 1)}
          onToast={showToast}
        />
      ),
      'purchase-orders': ordersEl,
      invoices: role === 'FINANCE' ? <FinanceDashboardPage session={session} onNavigate={navigate} /> : ordersEl,
      payment: paymentsEl,
      'admin-payments': paymentsEl,
      'supplier-operations': isSupplier ? (
        <SupplierOperationsPage session={session} />
      ) : (
        <AdminDashboardPage session={session} requests={requests} onNavigate={navigate} />
      ),
      catalog: <CatalogPage session={session} onNavigate={navigate} onLogout={onLogout} />,
      'notifications-view': (
        <NotificationsView
          notifications={notifications}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onInspect={() => navigate(getProcurementTargetView())}
        />
      ),
    }
    return views[activeView] || views[defaultView] || views.dashboard
  }, [activeView, requests, isLoadingRequests, session, onLogout, isAdmin, isSupplier, canApproveAll, role, defaultView, notifications])

  return (
    <main className={`workspace ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${darkMode ? 'theme-dark' : ''}`}>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside className={`workspace-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="workspace-brand">
          <EpsLogo dark />
          <div className="sidebar-brand-actions">
            <button type="button" className="collapse-desktop-btn" onClick={toggleSidebar} aria-label="Collapse sidebar">
              {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            <button type="button" className="close-mobile-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="workspace-context">
          <span className="context-avatar">
            {(session?.fullName || 'R').slice(0, 1).toUpperCase()}
          </span>
          <div className="context-copy">
            <strong>{session?.fullName || 'User'}</strong>
            <small>
              {roleMeta.label} · {session?.departmentName || session?.department || roleMeta.badge}
            </small>
          </div>
        </div>

        <nav className="workspace-nav" aria-label="Main navigation">
          {menuGroups.map((group) => (
            <div className="nav-group-block" key={group.group}>
              <p>{group.group}</p>
              {group.items.map(({ id, label, icon: Icon, badgeKey }) => {
                const count = badgeKey ? badgeCounts[badgeKey] : 0
                return (
                  <button
                    key={id}
                    className={activeView === id ? 'active' : ''}
                    type="button"
                    title={label}
                    onClick={() => navigate(id)}
                  >
                    <Icon size={17} />
                    <span className="nav-item-label">{label}</span>
                    {count > 0 && <span className="nav-count">{count}</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" onClick={toggleTheme} title="Toggle theme">
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            <span className="nav-item-label">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          <button type="button" onClick={onLogout} title="Sign out">
            <LogOut size={17} />
            <span className="nav-item-label">Sign out</span>
          </button>
        </div>
      </aside>

      <div className="workspace-body">
        <header className="workspace-topbar">
          <button className="menu-button" type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="topbar-title">
            <span>{roleMeta.label} Workspace</span>
            <strong>
              {flatNavItems.find((item) => item.id === activeView)?.label || 'Overview'}
            </strong>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="command-trigger-btn"
              onClick={openQuickJump}
              aria-label="Global Search"
              aria-expanded={paletteOpen}
            >
              <Search size={15} />
              <span>Quick Jump</span>
              <kbd>Ctrl+K</kbd>
            </button>
            <span className="role-chip" data-role={role}>
              {roleMeta.label}
            </span>
            <button
              type="button"
              className="topbar-icon-btn"
              onClick={toggleTheme}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <div className="notif-anchor" ref={notifAnchorRef}>
              <button
                type="button"
                className="notif-bell-btn"
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                onClick={toggleNotifMenu}
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span className="notif-dot-badge" aria-hidden="true">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="notif-popover" role="dialog" aria-label="Notifications">
                  <div className="notif-popover-head">
                    <strong>Notifications ({unreadCount})</strong>
                    <div className="notif-popover-actions">
                      {unreadCount > 0 && (
                        <button type="button" className="text-button" onClick={handleMarkAllNotificationsRead}>
                          Mark all
                        </button>
                      )}
                      <button type="button" className="text-button" onClick={() => navigate('notifications-view')}>
                        Open All
                      </button>
                    </div>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="notif-empty-copy">No alerts right now.</p>
                  ) : (
                    <div className="notif-popover-list">
                      {notifications.slice(0, 5).map((n) => {
                        const nid = n.notificationId || n.id
                        return (
                          <button
                            type="button"
                            key={nid}
                            className={`notif-popover-item ${n.isRead ? '' : 'unread'}`}
                            onClick={() => {
                              if (!n.isRead) handleMarkNotificationRead(nid)
                              navigate(getProcurementTargetView())
                            }}
                          >
                            <div className="notif-popover-row-title">
                              <strong>{n.title || 'Update'}</strong>
                              {!n.isRead && <span className="notif-unread-pill">New</span>}
                            </div>
                            <small>{n.message || 'Tap to view details'}</small>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
            <span className="topbar-divider" />
            <button
              type="button"
              className="api-status-btn"
              onClick={() => runApiHealthCheck(true)}
              title={`API: ${apiHealth.url} — Click to re-check connection`}
              aria-label="Check API connection status"
            >
              <span className={`online-dot is-${apiHealth.status}`} />
              <small className="api-status-label">
                {apiHealth.status === 'online'
                  ? 'API Live'
                  : apiHealth.status === 'demo'
                    ? 'Demo Mode'
                    : apiHealth.status === 'checking'
                      ? 'Checking...'
                      : 'API Offline'}
              </small>
            </button>
          </div>
        </header>

        <div className="workspace-content">{view}</div>

        <nav className="mobile-bottom-nav" aria-label="Quick navigation">
          {flatNavItems.slice(0, 4).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={activeView === id ? 'active' : ''}
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              <span>{label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>
      </div>

      {paletteOpen && (() => {
        const q = paletteQuery.trim().toLowerCase()
        const matchingScreens = flatNavItems.filter((item) => item.label.toLowerCase().includes(q))
        const products = paletteResults.products || []
        const suppliers = paletteResults.suppliers || []
        const purchaseOrders = paletteResults.purchaseOrders || []
        const apiReqs = paletteResults.requisitions || []
        const localReqs = q && apiReqs.length === 0
          ? requests
              .filter((r) =>
                String(r.requestId || '').toLowerCase().includes(q) ||
                String(r.title || '').toLowerCase().includes(q) ||
                String(r.department || '').toLowerCase().includes(q) ||
                String(r.status || '').toLowerCase().includes(q)
              )
              .slice(0, 6)
              .map((r) => ({ id: r.requestId, title: r.title || r.requestId, subtitle: `${r.requestId} · ${r.status}` }))
          : []
        const requisitions = apiReqs.length > 0 ? apiReqs : localReqs
        const productView = isAdmin ? 'admin-products' : isSupplier ? 'supplier-operations' : 'catalog'
        const poView = isSupplier ? 'supplier-operations' : role === 'FINANCE' ? 'admin-payments' : 'purchase-orders'
        const reqView = getProcurementTargetView()
        const totalMatches = matchingScreens.length + products.length + suppliers.length + purchaseOrders.length + requisitions.length

        const jumpToFirstMatch = () => {
          if (matchingScreens.length) return navigate(matchingScreens[0].id)
          if (products.length) return navigate(productView)
          if (suppliers.length) return navigate(productView)
          if (purchaseOrders.length) return navigate(poView)
          if (requisitions.length) return navigate(reqView)
        }

        return (
          <div className="eps-modal-backdrop" onClick={() => setPaletteOpen(false)}>
            <div className="palette-modal" role="dialog" aria-label="Quick Jump" onClick={(e) => e.stopPropagation()}>
              <div className="palette-search-row">
                <Search size={18} />
                <input
                  autoFocus
                  type="text"
                  placeholder="Jump to screens, POs, requisitions, products, or suppliers..."
                  value={paletteQuery}
                  onChange={(e) => setPaletteQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      jumpToFirstMatch()
                    }
                  }}
                />
                {paletteQuery && (
                  <button type="button" className="quiet-button" onClick={() => setPaletteQuery('')}>Clear</button>
                )}
                <button type="button" className="quiet-button" onClick={() => setPaletteOpen(false)}>ESC</button>
              </div>
              <div className="palette-results">
                {matchingScreens.length > 0 && (
                  <div className="palette-group">
                    <p className="eyebrow">Workspace Screens</p>
                    {matchingScreens.map((item) => (
                      <button key={item.id} type="button" className="palette-row" onClick={() => navigate(item.id)}>
                        <item.icon size={15} />
                        <strong>{item.label}</strong>
                        <small>Navigate</small>
                      </button>
                    ))}
                  </div>
                )}

                {products.length > 0 && (
                  <div className="palette-group">
                    <p className="eyebrow">Catalog Products</p>
                    {products.map((p) => (
                      <button key={`p-${p.id}`} type="button" className="palette-row" onClick={() => navigate(productView)}>
                        <ShoppingBag size={15} />
                        <strong>{p.title}</strong>
                        <small>{p.subtitle}</small>
                      </button>
                    ))}
                  </div>
                )}

                {suppliers.length > 0 && (
                  <div className="palette-group">
                    <p className="eyebrow">Suppliers</p>
                    {suppliers.map((s) => (
                      <button key={`s-${s.id}`} type="button" className="palette-row" onClick={() => navigate(productView)}>
                        <Building2 size={15} />
                        <strong>{s.title}</strong>
                        <small>{s.subtitle}</small>
                      </button>
                    ))}
                  </div>
                )}

                {purchaseOrders.length > 0 && (
                  <div className="palette-group">
                    <p className="eyebrow">Purchase Orders</p>
                    {purchaseOrders.map((po) => (
                      <button key={`po-${po.id}`} type="button" className="palette-row" onClick={() => navigate(poView)}>
                        <Package size={15} />
                        <strong>{po.title}</strong>
                        <small>{po.subtitle}</small>
                      </button>
                    ))}
                  </div>
                )}

                {requisitions.length > 0 && (
                  <div className="palette-group">
                    <p className="eyebrow">Requisitions</p>
                    {requisitions.map((r) => (
                      <button key={`r-${r.id}`} type="button" className="palette-row" onClick={() => navigate(reqView)}>
                        <ClipboardList size={15} />
                        <strong>{r.title}</strong>
                        <small>{r.subtitle}</small>
                      </button>
                    ))}
                  </div>
                )}

                {totalMatches === 0 && (
                  <p className="palette-empty">No matching screens or records for "{paletteQuery}".</p>
                )}
              </div>
            </div>
          </div>
        )
      })()}

      {toastMsg && (
        <div className="eps-toast" role="status">
          <Sparkles size={15} />
          <span>{toastMsg}</span>
        </div>
      )}
    </main>
  )
}

function App() {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('eps-session'))
    } catch {
      return null
    }
  })

  const handleLogin = (user) => {
    const normalized = {
      ...user,
      role: normalizeRole(user.role),
    }
    localStorage.setItem('eps-session', JSON.stringify(normalized))
    const initialRoleView = getRoleMeta(normalized.role).defaultView || 'dashboard'
    localStorage.setItem('eps-active-view', initialRoleView)
    setSession(normalized)
  }

  const handleLogout = async () => {
    await logoutUser(session?.refreshToken)
    localStorage.removeItem('eps-session')
    localStorage.removeItem('eps-active-view')
    setSession(null)
  }

  if (!session) return <LoginPage onLogin={handleLogin} />

  return <Workspace session={session} onLogout={handleLogout} />
}

export default App
