import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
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
import LoadingSkeleton from './components/common/LoadingSkeleton'
import EpsLogo from './components/common/EpsLogo'
import LoginPage from './features/auth/LoginPage'
import CatalogPage from './features/catalog/CatalogPage'
import DashboardPage from './features/dashboard/DashboardPage'
import {
  AdminConfigPage,
  AdminHealthPage,
  AdminSecurityPage,
  AdminUsersPage,
} from './features/admin/AdminControlPages'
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
  getApiBaseUrl,
  getCatalog,
  getDepartments,
  getMyPurchaseRequisitions,
  getNotifications,
  getPurchaseRequisitions,
  readStoredSession,
  writeStoredSession,
  globalSearch,
  logoutUser,
  markNotificationRead,
  subscribeToLiveNotifications,
  updatePurchaseRequisitionStatus,
  uploadStorageFile,
} from './services/authApi'

const AdminOrdersPage = lazy(() => import('./features/admin/AdminOrdersPage'))
const SecureCheckoutPage = lazy(() => import('./features/admin/SecureCheckoutPage'))
const SupplierOperationsPage = lazy(() => import('./features/admin/SupplierOperationsPage'))
const AdminDashboardPage = lazy(() => import('./features/admin/AdminDashboardPage'))
const ProductVerificationPage = lazy(() => import('./features/admin/ProductVerificationPage'))
const AdminReportsPage = lazy(() => import('./features/admin/AdminReportsPage'))
const AdminApprovalsPage = lazy(() => import('./features/admin/AdminApprovalsPage'))

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(value)

const normalizeRequest = (request) => {
  const reqId = request.requestNumber || request.requestId || `PR-${request.id || 'unknown'}`
  const backendId = typeof request.requestId === 'number' ? request.requestId : request.backendId
  const rawRemarks = request.remarks || ''
  const splitRemarks = rawRemarks.includes(':') ? rawRemarks.split(':')[1]?.trim() : rawRemarks
  const title = request.title || splitRemarks || (request.items?.[0]?.productName) || (request.items?.[0]?.remarks) || 'Purchase requisition'
  const department = request.department || request.departmentName || `Department ${request.departmentId || '-'}`
  const amount = Number(request.totalAmount || request.amount || 0)
  const submitted = request.submitted || (request.requestDate ? request.requestDate : 'Recently')

  return {
    ...request,
    backendId,
    rawId: backendId,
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

const normalizeCategory = (value) => String(value || '').trim().toLowerCase().replace(/s$/, '')
const displayCategoryName = (categoryName) => normalizeCategory(categoryName) === 'laptop' ? 'Laptops' : categoryName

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
    department: 'Engineering',
    departmentId: '',
    costCenter: 'CC-ENG-401',
    category: 'Laptops',
    requiredDate: '',
    priority: 'NORMAL',
    quantity: 1,
    unitPrice: 0,
    justification: '',
    remarks: '',
    quotationFileKey: '',
    quotationFileName: '',
    secondQuotationKey: '',
    secondQuotationName: '',
  })
  const [uploading, setUploading] = useState(false)
  const [fileVersion, setFileVersion] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const subtotal = Number(form.quantity || 0) * Number(form.unitPrice || 0)
  const gstAmount = Math.round(subtotal * 0.18)
  const total = subtotal + gstAmount
  const requiresSecondQuote = total > 500000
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
    let active = true
    let prefill = null
    try {
      prefill = JSON.parse(localStorage.getItem('eps-raise-prefill') || 'null')
    } catch {
      prefill = null
    }

    getDepartments()
      .then((departmentList) => {
        if (!active) return
        const activeDepartments = Array.isArray(departmentList)
          ? departmentList.filter((department) => department.status !== 'INACTIVE')
          : []
        setDepartments(activeDepartments)
        if (activeDepartments.length > 0) {
          setForm((current) => {
            const match = activeDepartments.find((d) =>
              (session?.departmentId && String(d.departmentId) === String(session.departmentId)) ||
              String(d.departmentName).toLowerCase() === String(current.department).toLowerCase()
            )
            const selected = match || activeDepartments[0]
            return {
              ...current,
              department: selected.departmentName,
              departmentId: selected.departmentId,
              costCenter: selected.costCenter || current.costCenter,
            }
          })
        }
      })
      .catch(() => setDepartments([]))

    getCatalog()
      .then((catalog) => {
        if (!active) return
        localStorage.removeItem('eps-raise-prefill')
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
          const prefillProd = prefill?.productId ? liveProducts.find((p) => String(p.productId) === String(prefill.productId)) : null
          const cat = prefillProd
            ? liveCategories.find((c) => String(c.categoryId) === String(prefillProd.categoryId))
            : (liveCategories.find((c) => normalizeCategory(c.categoryName) === normalizeCategory(current.category)) || liveCategories[0])
          const catName = cat?.categoryName || current.category
          const matchingProducts = liveProducts.filter((p) => {
            if (cat?.categoryId != null && p.categoryId != null) return String(p.categoryId) === String(cat.categoryId)
            return normalizeCategory(p.categoryName) === normalizeCategory(catName)
          })
          const firstProd = prefillProd || matchingProducts[0] || liveProducts[0]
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
      .catch(() => setError('Unable to load catalog from backend API.'))
      .finally(() => { if (active) setIsLoadingProducts(false) })
    return () => { active = false }
  }, [defaultRequiredDate, session?.departmentId])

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
        costCenter: selected?.costCenter || current.costCenter,
      }))
      return
    }
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleQuotationUpload = async (e, slot = 'primary') => {
    const input = e.target
    const file = input.files?.[0]
    const prefix = slot === 'primary' ? 'quotationFile' : 'secondQuotation'
    const attach = (name, key) => setForm((cur) => ({
      ...cur, [prefix + 'Name']: name, [prefix + 'Key']: key,
    }))
    attach('', '')
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const key = await uploadStorageFile(`quotations/${Date.now()}-${file.name}`, file)
      attach(file.name, key)
    } catch (err) {
      input.value = ''
      setError(err.response?.data?.message || err.message || 'Quotation upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const submit = async (event, saveAsDraft = false) => {
    event?.preventDefault()
    if (uploading || isSubmitting) return
    if (!saveAsDraft && requiresSecondQuote && !form.secondQuotationName) {
      setError('Requisitions above ₹5,00,000 require a mandatory second quotation PDF.')
      return
    }
    setIsSubmitting(true)
    setError('')
    const chosenDept = departments.find((d) => String(d.departmentId) === String(form.departmentId)) || selectedDepartment || departments[0]
    const chosenProduct = products.find((p) => String(p.productId) === String(form.productId))
    const prodTitle = form.title || chosenProduct?.productName || 'Purchase requisition item'

    const requestPayload = {
      requestedById: Number(session?.userId),
      departmentId: Number(chosenDept?.departmentId) || 1,
      departmentName: chosenDept?.departmentName || form.department,
      costCenter: form.costCenter || chosenDept?.costCenter || 'CC-ENG-401',
      requestDate: new Date().toISOString().slice(0, 10),
      requiredDate: form.requiredDate || defaultRequiredDate,
      priority: form.priority || 'NORMAL',
      urgency: form.priority || 'NORMAL',
      isDraft: saveAsDraft,
      status: saveAsDraft ? 'DRAFT' : 'PENDING_APPROVAL',
      taxAmount: gstAmount,
      totalAmount: total,
      justification: form.justification || form.remarks,
      remarks: `${form.category || 'General'}: ${prodTitle} — ${form.justification || form.remarks}`,
      quotationFileKey: form.quotationFileKey || null,
      quotationFileName: form.quotationFileName || null,
      secondQuotationKey: form.secondQuotationKey || null,
      secondQuotationName: form.secondQuotationName || null,
      items: form.productId ? [{
        productId: Number(form.productId),
        quantity: Number(form.quantity || 1),
        estimatedPrice: Number(form.unitPrice || 0),
        remarks: `${prodTitle} × ${form.quantity}`,
      }] : [],
    }

    try {
      const savedRequest = await createPurchaseRequisition(requestPayload)
      const fullNormalized = normalizeRequest({
        ...savedRequest,
        title: prodTitle,
        category: form.category,
        amount: total,
        department: chosenDept?.departmentName || form.department,
        submitted: 'Just now',
      })

      if (!saveAsDraft) triggerConfetti()
      onSubmitted(fullNormalized)
      if (!saveAsDraft) setSubmittedModal(fullNormalized)
      setNotice(saveAsDraft
        ? `${savedRequest.requestNumber} saved as draft.`
        : `${savedRequest.requestNumber} submitted to Manager Anita Rao for Level 1 review.`)
      setFileVersion((version) => version + 1)
      setForm((cur) => ({ ...cur, justification: '', remarks: '', quantity: 1, quotationFileKey: '', quotationFileName: '', secondQuotationKey: '', secondQuotationName: '' }))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The request could not be saved to backend.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const chosenProductObj = products.find((p) => String(p.productId) === String(form.productId))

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
      {isLoadingProducts ? <LoadingSkeleton variant="rows" label="Loading request form" /> : (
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

              {/* Vendor Preview Badge */}
              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', background: '#FFF4E0', border: '1px solid #F2CFA0', borderRadius: '12px', fontSize: '13px', color: '#29221E' }}>
                <Building2 size={18} style={{ color: '#A63F1B', flexShrink: 0 }} />
                <div>
                  <span>Catalog Vendor: <strong>{chosenProductObj?.supplierName || 'Approved Supplier'}</strong> · Cost Center: <strong>{form.costCenter}</strong></span>
                </div>
              </div>

              <label>
                Cost center
                <input name="costCenter" value={form.costCenter} onChange={update} required />
              </label>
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
                Business justification
                <textarea
                  name="justification"
                  value={form.justification}
                  onChange={update}
                  placeholder="e.g., New hires joining Jan 2027"
                  rows="3"
                  required
                />
              </label>
              <label>
                Quotation PDF (S3 Storage)
                <input key={fileVersion} disabled={uploading || isSubmitting} type="file" accept=".pdf" onChange={(e) => handleQuotationUpload(e, 'primary')} />
                {form.quotationFileName && <small>{form.quotationFileKey ? 'Attached' : 'Storage unavailable. Filename only'} · {form.quotationFileName}</small>}
              </label>
              {requiresSecondQuote && (
                <label>
                  Second Quotation PDF (Mandatory &gt; ₹5,00,000)
                  <input key={fileVersion} disabled={uploading || isSubmitting} type="file" accept=".pdf" onChange={(e) => handleQuotationUpload(e, 'second')} required />
                  {form.secondQuotationName && <small>{form.secondQuotationKey ? 'Attached' : 'Storage unavailable. Filename only'} · {form.secondQuotationName}</small>}
                </label>
              )}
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
              <span>Subtotal ({money(subtotal)}) + 18% GST ({money(gstAmount)})</span>
              <strong>{money(total)}</strong>
            </div>
          </section>
        </div>

        <aside className="form-summary">
          <p className="eyebrow">Ready to submit?</p>
          <h2>Approval snapshot</h2>
          <p>Your request will be routed through Manager → Finance → Procurement Head.</p>
          <div className="summary-list">
            <span>
              <FileText size={15} /> Requester<strong>{session?.fullName || 'You'}</strong>
            </span>
            <span>
              <ShieldCheck size={15} /> First reviewer<strong>Manager (L1)</strong>
            </span>
            <span>
              <Package size={15} /> Grand total (incl. GST)<strong>{money(total)}</strong>
            </span>
          </div>
          <button className="primary-button full" type="submit" disabled={uploading || isSubmitting || total <= 0}>
            {uploading ? 'Uploading...' : isSubmitting ? 'Submitting...' : 'Submit requisition'}
            <ArrowRight size={17} />
          </button>
          <button className="secondary-button full" type="button" disabled={uploading || isSubmitting} onClick={() => submit(null, true)}>
            Save as draft
          </button>
        </aside>
      </form>
      )}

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
                <strong>Awaiting Level 1 Manager Review</strong>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#71645C' }}>
                  Your request (ID: <strong>{submittedModal.requestNumber || submittedModal.requestId}</strong>) has entered the 3-tier pipeline: Manager (L1) → Finance Budget Reserve (L2) → Procurement Head (L3).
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
          <LoadingSkeleton variant="rows" label="Loading requisitions" />
        ) : (
          <RequestTable requests={filtered} session={session} onRefreshRequests={onRefreshRequests} onToast={onToast} />
        )}
      </section>
    </>
  )
}

function NotificationsView({ notifications = [], onMarkRead, onMarkAllRead, onInspect, isEmployee = false }) {
  const unreadTotal = notifications.filter((n) => !n.isRead).length
  return (
    <>
      <PageHeader
        eyebrow="Activity & Alerts"
        title="Notification Center"
        description={
          isEmployee
            ? 'Real-time requisition updates, approval stages, shipment alerts, and goods receipts.'
            : 'Real-time requisition updates, SLA warnings, goods receipts, and payout settlements.'
        }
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
            <p>
              {isEmployee
                ? 'New approval transitions and shipment updates will appear here automatically.'
                : 'New approval transitions, invoice matches, and outbox dispatches will appear here automatically.'}
            </p>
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

const EMPLOYEE_ALLOWED_VIEWS = [
  'dashboard',
  'catalog',
  'raise',
  'raise-request',
  'requests',
  'invoices',
  'purchase-orders',
  'notifications-view',
]

function Workspace({ session, onLogout }) {
  const role = normalizeRole(session?.role)
  const roleMeta = getRoleMeta(role)
  const isEmployee = role === 'EMPLOYEE'
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN'
  const isSupplier = role === 'SUPPLIER'
  const canApproveAll = isAdmin || role === 'MANAGER' || role === 'PROCUREMENT_HEAD' || role === 'FINANCE' || role === 'AUDITOR'
  const menuGroups = useMemo(() => getMenuForRole(role), [role])
  const flatNavItems = useMemo(() => menuGroups.flatMap((g) => g.items), [menuGroups])
  const defaultView = roleMeta.defaultView || 'dashboard'

  const [activeView, setActiveView] = useState(() => {
    const urlView = new URLSearchParams(window.location.search).get('view')
    const pathname = window.location.pathname.replace(/^\//, '').trim()
    const storedView = localStorage.getItem('eps-active-view')
    const candidate = urlView || (pathname && pathname !== '/' ? pathname : '') || storedView
    const validNavIds = isEmployee
      ? EMPLOYEE_ALLOWED_VIEWS
      : [
          ...flatNavItems.map((n) => n.id),
          'payment', 'purchase-orders', 'approvals', 'product-verification', 'reports', 'raise', 'requests', 'dashboard',
          'admin-dashboard', 'admin-users', 'admin-security', 'admin-config', 'admin-health',
          'manager-dashboard', 'finance-dashboard', 'head-dashboard', 'warehouse-dashboard', 'auditor-dashboard',
          'notifications-view', 'invoices', 'raise-request', 'admin-approvals', 'admin-products', 'admin-categories', 'admin-payments', 'admin-reports',
        ]
    if (candidate && validNavIds.includes(candidate)) {
      return candidate
    }
    return defaultView
  })

  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('eps-sidebar-collapsed') === '1')
  const [darkMode, setDarkMode] = useState(() => document.documentElement.dataset.theme === 'dark')
  const [toastMsg, setToastMsg] = useState('')
  const [notifications, setNotifications] = useState([])
  const unreadCount = notifications.filter((n) => !n.isRead).length
  const [notifOpen, setNotifOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteQuery, setPaletteQuery] = useState('')
  const [paletteResults, setPaletteResults] = useState({ products: [], suppliers: [], purchaseOrders: [], requisitions: [] })
  const [reloadTick, setReloadTick] = useState(0)
  const [apiHealth, setApiHealth] = useState({ status: 'checking', url: getApiBaseUrl() })
  const notifAnchorRef = useRef(null)

  const [requests, setRequests] = useState([])
  const [isLoadingRequests, setIsLoadingRequests] = useState(!isSupplier)
  const [loadingNotifications, setLoadingNotifications] = useState(!isSupplier)
  const needsRequests = !isSupplier && (
    flatNavItems.some(item => item.badgeKey === 'pendingRequests') ||
    ['dashboard', 'requests', 'approvals', 'admin-approvals'].includes(activeView)
  )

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
        setMobileOpen(false)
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
  }, [])

  useEffect(() => {
    if (!paletteOpen) return
    let active = true
    const timer = window.setTimeout(async () => {
      const results = paletteQuery.trim() ? await globalSearch(paletteQuery) : {}
      if (active) setPaletteResults(results)
    }, 150)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [paletteQuery, paletteOpen])

  useEffect(() => {
    if (isSupplier) return
    let active = true
    getNotifications().then((list) => {
      if (!active) return
      setLoadingNotifications(false)
      setNotifications((current) => {
        const ids = new Set(list.map((n) => n.notificationId))
        return [...current.filter((n) => !ids.has(n.notificationId)), ...list]
      })
    })
    const unsubscribe = subscribeToLiveNotifications(session?.accessToken || session?.token, (evt) => {
      if (!active || !evt.notificationId) return
      setNotifications((prev) => [evt, ...prev.filter((n) => n.notificationId !== evt.notificationId)])
      showToast(evt.title || 'Procurement notification received')
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [isSupplier, session?.accessToken, session?.token])

  useEffect(() => {
    if (!needsRequests) return

    let isCurrent = true
    const requestLoader = canApproveAll
      ? getPurchaseRequisitions()
      : getMyPurchaseRequisitions(session?.userId)

    requestLoader
      .then((reqData) => {
        if (!isCurrent || !Array.isArray(reqData)) return
        setRequests(reqData.map((req) => {
          const items = req.items || []
          return normalizeRequest({
            ...req,
            amount: req.totalAmount || req.amount || items.reduce((sum, item) =>
              sum + Number(item.estimatedPrice || 0) * Number(item.quantity || 1), 0),
            title: req.title || items[0]?.productName || items[0]?.remarks,
          })
        }))
      })
      .catch(() => {
        if (isCurrent) showToast('Unable to refresh requisitions. Please try again.')
      })
      .finally(() => {
        if (isCurrent) setIsLoadingRequests(false)
      })

    return () => {
      isCurrent = false
    }
  }, [session?.userId, needsRequests, canApproveAll, reloadTick])

  const navigate = (view) => {
    const targetView = isEmployee && !EMPLOYEE_ALLOWED_VIEWS.includes(view) ? defaultView : view
    if (targetView !== activeView) {
      document.querySelector('.workspace-body')?.scrollTo(0, 0)
      window.scrollTo(0, 0)
    }
    setActiveView(targetView)
    localStorage.setItem('eps-active-view', targetView)
    const url = new URL(window.location.href)
    url.searchParams.set('view', targetView)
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
    try {
      await markNotificationRead(id)
      setNotifications((prev) => prev.map((n) => n.notificationId === id ? { ...n, isRead: true } : n))
      return true
    } catch {
      showToast('Could not mark notification as read.')
      return false
    }
  }

  const handleMarkAllNotificationsRead = async () => {
    const unread = notifications.filter((n) => !n.isRead)
    const results = await Promise.all(unread.map((n) => handleMarkNotificationRead(n.notificationId)))
    if (results.every(Boolean)) showToast('All notifications marked as read')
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
    setRequests((current) => [request, ...current])
    showToast(`Requisition ${request.requestId || ''} saved`)
  }

  const updateRequestStatus = async (reqOrId, newStatus, comments = '') => {
    const idNum = typeof reqOrId === 'object' ? (reqOrId.backendId || reqOrId.rawId || reqOrId.requestId) : reqOrId
    const updated = await updatePurchaseRequisitionStatus(idNum, newStatus, session?.userId, comments)
    setRequests((current) =>
      current.map((r) => (String(r.backendId || r.requestId) === String(idNum) ? normalizeRequest({ ...r, ...updated }) : r))
    )
    showToast(`Requisition ${updated.requestNumber || idNum} marked ${newStatus}`)
  }

  const badgeCounts = useMemo(() => {
    const pendingCount = requests.filter((r) => r.status === 'PENDING_APPROVAL' || r.status === 'IN_REVIEW').length
    return {
      unreadNotifications: unreadCount,
      pendingRequests: pendingCount,
      pendingApprovals: pendingCount,
      unverifiedProducts: 0,
    }
  }, [requests, unreadCount])

  const renderView = () => {
    const approvalsEl = isLoadingRequests ? <LoadingSkeleton variant="list" label="Loading approvals" /> : (
      <AdminApprovalsPage
        session={session}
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
    const dashboardEl = (
      <DashboardPage
        requestsLoading={isLoadingRequests}
        refreshVersion={reloadTick}
        session={session}
        requests={requests}
        onNavigate={navigate}
        onRefreshRequests={() => setReloadTick((t) => t + 1)}
        onToast={showToast}
      />
    )
    const ordersEl = (
      <AdminOrdersPage
        key={isEmployee ? `emp-${activeView}` : 'orders'}
        session={session}
        initialTab={isEmployee && activeView === 'invoices' ? 'INVOICES' : 'ORDERS'}
        onNavigate={navigate}
      />
    )
    const demoCheckout = import.meta.env.VITE_DEMO_MODE === 'true' && isAdmin
    const paymentsEl = demoCheckout ? <SecureCheckoutPage onNavigate={navigate} /> : ordersEl

    const views = {
      'admin-dashboard': <AdminDashboardPage session={session} requests={requests} onNavigate={navigate} />,
      'admin-users': <AdminUsersPage />,
      'admin-security': <AdminSecurityPage />,
      'admin-config': <AdminConfigPage />,
      'admin-health': <AdminHealthPage />,
      'manager-dashboard': <ManagerDashboardPage session={session} requests={requests} onNavigate={navigate} />,
      'finance-dashboard': <FinanceDashboardPage session={session} onNavigate={navigate} />,
      'head-dashboard': <ProcurementHeadDashboardPage session={session} requests={requests} onNavigate={navigate} />,
      'warehouse-dashboard': <WarehouseDashboardPage session={session} />,
      'auditor-dashboard': <AuditorDashboardPage session={session} onNavigate={navigate} />,
      'product-verification': productsEl,
      'admin-products': productsEl,
      'admin-categories': productsEl,
      reports: reportsEl,
      'admin-reports': reportsEl,
      approvals: approvalsEl,
      'admin-approvals': approvalsEl,
      dashboard: dashboardEl,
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
      payment: role === 'FINANCE' ? <FinanceDashboardPage session={session} onNavigate={navigate} /> : paymentsEl,
      'admin-payments': role === 'FINANCE' ? <FinanceDashboardPage session={session} onNavigate={navigate} /> : paymentsEl,
      'supplier-operations': isSupplier ? (
        <SupplierOperationsPage session={session} />
      ) : (
        <AdminDashboardPage session={session} requests={requests} onNavigate={navigate} />
      ),
      catalog: <CatalogPage session={session} onNavigate={navigate} onLogout={onLogout} />,
      'notifications-view': loadingNotifications ? <LoadingSkeleton variant="list" label="Loading notifications" /> : (
        <NotificationsView
          notifications={notifications}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onInspect={() => navigate(getProcurementTargetView())}
          isEmployee={isEmployee}
        />
      ),
    }
    if (isEmployee && !EMPLOYEE_ALLOWED_VIEWS.includes(activeView)) {
      return dashboardEl
    }
    return views[activeView] || views[defaultView] || views.dashboard
  }
  const view = renderView()

  return (
    <main className={`workspace ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${darkMode ? 'theme-dark' : ''}`}>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside id="workspace-sidebar" className={`workspace-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="workspace-brand">
          <EpsLogo dark />
          <div className="sidebar-brand-actions">
            <button type="button" className="collapse-desktop-btn" onClick={toggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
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
          <button className="menu-button" type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" aria-expanded={mobileOpen} aria-controls="workspace-sidebar">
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
                  {loadingNotifications ? <LoadingSkeleton variant="rows" label="Loading notifications" /> : notifications.length === 0 ? (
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

        <div className="workspace-content">
          <Suspense fallback={<LoadingSkeleton label="Loading page" />}>{view}</Suspense>
        </div>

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
        const poView = isSupplier ? 'supplier-operations' : role === 'FINANCE' ? 'admin-payments' : isEmployee ? 'invoices' : 'purchase-orders'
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
  const [session, setSession] = useState(readStoredSession)

  useEffect(() => {
    const sync = () => setSession(readStoredSession())
    const syncTab = (event) => {
      if (event.key === 'eps-session' || event.key === null) sync()
    }
    window.addEventListener('eps-session-changed', sync)
    window.addEventListener('storage', syncTab)
    return () => {
      window.removeEventListener('eps-session-changed', sync)
      window.removeEventListener('storage', syncTab)
    }
  }, [])

  const handleLogin = (user) => {
    const normalized = {
      ...user,
      role: normalizeRole(user.role),
    }
    writeStoredSession(normalized)
    const initialRoleView = getRoleMeta(normalized.role).defaultView || 'dashboard'
    localStorage.setItem('eps-active-view', initialRoleView)
    setSession(normalized)
  }

  const handleLogout = async () => {
    const latest = readStoredSession()
    writeStoredSession(null)
    localStorage.removeItem('eps-active-view')
    const url = new URL(window.location.href)
    url.searchParams.delete('view')
    window.history.replaceState({}, '', url)
    setSession(null)
    await logoutUser(latest?.refreshToken)
  }

  if (!session) return <LoginPage onLogin={handleLogin} />

  return <Workspace key={session.email} session={session} onLogout={handleLogout} />
}

export default App
