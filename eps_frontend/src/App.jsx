import { useEffect, useMemo, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import elogo from './assets/elogo.png';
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
import RequestTable from './components/procurement/RequestTable'

import { createPurchaseRequisition, createPurchaseRequisitionItem, getCatalog, getDepartments, getMyPurchaseRequisitions, getPurchaseRequisitions, getPurchaseRequisitionItems, updatePurchaseRequisitionStatus } from './services/authApi'
import './App.css'

const initialRequests = [
  { requestId: 'REQ-2026-014', title: 'Team laptops', department: 'Engineering', category: 'IT equipment', requiredDate: '2026-09-10', priority: 'HIGH', status: 'PENDING_APPROVAL', amount: 300000, submitted: 'Today' },
  { requestId: 'REQ-2026-013', title: 'Design software seats', department: 'Product', category: 'Software', requiredDate: '2026-09-05', priority: 'NORMAL', status: 'APPROVED', amount: 184500, submitted: 'Yesterday' },
  { requestId: 'REQ-2026-012', title: 'Ergonomic workstations', department: 'People', category: 'Office supplies', requiredDate: '2026-08-30', priority: 'NORMAL', status: 'REJECTED', amount: 72000, submitted: '18 Aug 2026' },
]

const adminNavItems = [
  { id: 'admin-dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
  { id: 'product-verification', label: 'Product Verification', icon: FileCheck, badge: '2' },
  { id: 'approvals', label: 'Approvals Hub', icon: ShieldCheck, badge: '2' },
  { id: 'payment', label: 'Secure Checkout', icon: CreditCard },
  { id: 'purchase-orders', label: 'Orders & Invoices', icon: Package },
  { id: 'requests', label: 'All Requisitions', icon: ClipboardList },
  { id: 'reports', label: 'CSV Data Center', icon: Download },
  { id: 'catalog', label: 'Browse Catalog', icon: ShoppingBag },
]

const employeeNavItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'requests', label: 'My Requisitions', icon: ClipboardList },
  { id: 'raise', label: 'Raise Request', icon: Plus },
  { id: 'catalog', label: 'Browse Catalog', icon: ShoppingBag },
]

const supplierNavItems = [
  { id: 'supplier-operations', label: 'Orders & Dispatches', icon: Package },
  { id: 'catalog', label: 'Product Catalogue', icon: ShoppingBag },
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
      .catch(() => setError('Products could not be loaded from the database. Please try again.'))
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
              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: '#eaf4ed', border: '1px solid #c7e5d0', borderRadius: '8px', fontSize: '12px', color: '#164837' }}>
                <Building2 size={18} style={{ color: '#1b5a45', flexShrink: 0 }} />
                <div>
                  <span>Fixed Supplier for <strong>{form.category || 'this item'}</strong>: <strong>{liveMatchedSupplier.supplierName}</strong> ({liveMatchedSupplier.category}) · Rating: <strong>{liveMatchedSupplier.rating}★</strong></span>
                  <small style={{ display: 'block', color: '#4a6b5c', fontSize: '11px', marginTop: '2px' }}>Beneficiary: {liveMatchedSupplier.beneficiaryName} · VPA: {liveMatchedSupplier.upiVpa}</small>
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
                <strong style={{ color: '#17483c', fontSize: '14px' }}>{money(submittedModal.amount)}</strong>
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
              <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: '2px', color: '#b37b39' }} />
              <div>
                <strong>Awaiting Administrator Approval</strong>
                <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#7b4f17' }}>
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

function RequestsPage({ requests, isLoading, onNavigate, onUpdateRequestStatus, isAdmin }) {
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
          <RequestTable requests={filtered} />
        )}
      </section>
    </>
  )
}

function Workspace({ session, onLogout }) {
  const isAdmin = session?.role === 'ADMIN'
  const isSupplier = session?.role === 'SUPPLIER'
  const navItems = isAdmin ? adminNavItems : isSupplier ? supplierNavItems : employeeNavItems
  const requestStorageKey = `eps-requests-${session?.userId || 'unknown'}`
  const defaultView = isAdmin ? 'admin-dashboard' : isSupplier ? 'supplier-operations' : 'dashboard'
  
  const [activeView, setActiveView] = useState(() => {
    const urlView = new URLSearchParams(window.location.search).get('view')
    const pathname = window.location.pathname.replace(/^\//, '').trim()
    const storedView = localStorage.getItem('eps-active-view')
    const candidate = urlView || (pathname && pathname !== '/' ? pathname : '') || storedView
    const validNavIds = [...navItems.map((n) => n.id), 'payment', 'purchase-orders', 'approvals', 'product-verification', 'reports', 'raise', 'requests', 'dashboard', 'admin-dashboard']
    if (candidate && validNavIds.includes(candidate)) {
      return candidate
    }
    return defaultView
  })

  const [mobileOpen, setMobileOpen] = useState(false)
  const [requests, setRequests] = useState(() => {
    try {
      const storedRequests = JSON.parse(localStorage.getItem(requestStorageKey)) || JSON.parse(localStorage.getItem('eps-requests')) || []
      return [...initialRequests, ...storedRequests]
    } catch {
      return initialRequests
    }
  })
  const [isLoadingRequests, setIsLoadingRequests] = useState(!isSupplier)

  useEffect(() => {
    if (isSupplier) {
      return undefined
    }

    let isCurrent = true
    const requestLoader = isAdmin
      ? getPurchaseRequisitions(session?.token)
      : getMyPurchaseRequisitions(session?.userId, session?.token)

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
            cachedRequests = []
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
  }, [session?.token, session?.userId, isSupplier, isAdmin, requestStorageKey])

  const navigate = (view) => {
    setActiveView(view)
    localStorage.setItem('eps-active-view', view)
    const url = new URL(window.location.href)
    url.searchParams.set('view', view)
    window.history.replaceState({}, '', url)
    setMobileOpen(false)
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
  }

  const view = useMemo(() => {
    const views = {
      // Admin Views
      'admin-dashboard': (
        <AdminDashboardPage
          session={session}
          requests={requests}
          onNavigate={navigate}
        />
      ),
      'product-verification': (
        <ProductVerificationPage onNavigate={navigate} />
      ),
      reports: <AdminReportsPage />,
      approvals: (
        <AdminApprovalsPage
          requests={requests}
          onUpdateRequestStatus={updateRequestStatus}
          onNavigate={navigate}
        />
      ),
      // Shared / Standard Views
      dashboard: (
        <DashboardPage
          session={session}
          requests={requests}
          onNavigate={navigate}
        />
      ),
      raise: !isAdmin ? (
        <RaiseRequestPage
          session={session}
          onSubmitted={addRequest}
          onNavigate={navigate}
        />
      ) : (
        <AdminDashboardPage
          session={session}
          requests={requests}
          onNavigate={navigate}
        />
      ),
      requests: (
        <RequestsPage
          requests={requests}
          isLoading={isLoadingRequests}
          onNavigate={navigate}
          onUpdateRequestStatus={updateRequestStatus}
          isAdmin={isAdmin}
        />
      ),
      'purchase-orders': isAdmin ? <AdminOrdersPage onNavigate={navigate} /> : <DashboardPage session={session} requests={requests} onNavigate={navigate} />,
      payment: isAdmin ? <SecureCheckoutPage onNavigate={navigate} /> : <DashboardPage session={session} requests={requests} onNavigate={navigate} />,
      'supplier-operations': isSupplier ? (
        <SupplierOperationsPage session={session} />
      ) : isAdmin ? (
        <AdminDashboardPage
          session={session}
          requests={requests}
          onNavigate={navigate}
        />
      ) : (
        <DashboardPage session={session} requests={requests} onNavigate={navigate} />
      ),
      catalog: <CatalogPage session={session} onLogout={onLogout} />,
    }
    return views[activeView] || views[defaultView]
  }, [activeView, requests, isLoadingRequests, session, onLogout, isAdmin, defaultView])

  return (
    <main className="workspace">
      <aside className={`workspace-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="workspace-brand">
          <img src={elogo} alt="EPS Logo" className="brand-logo-img" />
          <span>
            EPS <small>procurement</small>
          </span>
          <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="workspace-context">
          <span className="context-avatar">
            {(session?.fullName || 'R').slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{session?.fullName || 'User'}</strong>
            <small>
              {isAdmin ? 'ADMIN' : isSupplier ? ' SUPPLIER' : ' EMPLOYEE'} · {session?.department || (isAdmin ? 'Administration' : isSupplier ? 'Vendor partner' : 'Engineering')}
            </small>
          </div>
        </div>

        <nav className="workspace-nav" aria-label="Main navigation">
          <p>{isAdmin ? 'Admin Workspace' : isSupplier ? 'Supplier Workspace' : 'Workspace'}</p>
          {navItems.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              className={activeView === id ? 'active' : ''}
              type="button"
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              {label}
              {badge && <span className="nav-count">{badge}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" onClick={() => navigate(isAdmin ? 'reports' : isSupplier ? 'catalog' : 'dashboard')}>
            <Settings2 size={17} /> {isAdmin ? 'CSV Reports Hub' : isSupplier ? 'Product Catalogue' : 'Preferences'}
          </button>
          <button type="button" onClick={onLogout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <div className="workspace-body">
        <header className="workspace-topbar">
          <button className="menu-button" type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="topbar-title">
            <span>EPS Workspace</span>
            <strong>
              {navItems.find((item) => item.id === activeView)?.label || 'Overview'}
            </strong>
          </div>
          <div className="topbar-actions">
            <span className={`role-pill ${isAdmin ? 'role-admin' : isSupplier ? 'role-supplier' : 'role-user'}`}>
              {isAdmin ? ' Administrator' : isSupplier ? ' Supplier' : ' Team Member'}
            </span>
            <button type="button" aria-label="Notifications">
              <Bell size={18} />
              <i />
            </button>
            <span className="topbar-divider" />
            <span className="online-dot" /> <small>API Online (Port 8080)</small>
          </div>
        </header>

        <div className="workspace-content">{view}</div>
      </div>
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
    localStorage.setItem('eps-session', JSON.stringify(user))
    const initialRoleView = user.role === 'ADMIN' ? 'admin-dashboard' : user.role === 'SUPPLIER' ? 'supplier-operations' : 'dashboard'
    localStorage.setItem('eps-active-view', initialRoleView)
    setSession(user)
  }

  const handleLogout = () => {
    localStorage.removeItem('eps-session')
    localStorage.removeItem('eps-active-view')
    setSession(null)
  }

  if (!session) return <LoginPage onLogin={handleLogin} />

  return <Workspace session={session} onLogout={handleLogout} />
}

export default App
