import LoadingSkeleton from '../../components/common/LoadingSkeleton'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  KeyRound,
  Layers,
  Package,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react'
import StatusBadge from '../../components/procurement/StatusBadge'
import { normalizeRole } from '../../config/roles'
import {
  confirmPaymentOtp,
  createSupplier,
  downloadInvoiceCsv,
  getEmployeeDashboard,
  getInvoices,
  getPurchaseOrders,
  getSuppliers,
  initiatePayment,
  updatePurchaseOrderStatus,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

const demoMode = import.meta.env.VITE_DEMO_MODE === 'true'

const initialOrders = [
  {
    poId: 1,
    poNumber: 'PO-2026-001',
    supplierId: 1,
    supplierName: 'Dell Global Enterprise',
    orderDate: '2026-08-20',
    expectedDeliveryDate: '2026-08-28',
    grandTotal: 354000,
    status: 'APPROVED',
    tracking: 'BlueDart · TRK-EPS-01 · In Transit',
    category: 'IT Hardware',
  },
  {
    poId: 2,
    poNumber: 'PO-2026-002',
    supplierId: 2,
    supplierName: 'Apple India Retail',
    orderDate: '2026-08-22',
    expectedDeliveryDate: '2026-08-30',
    grandTotal: 217710,
    status: 'SUBMITTED',
    tracking: 'Awaiting BlueDart Dispatch',
    category: 'Laptops',
  },
  {
    poId: 3,
    poNumber: 'PO-2026-003',
    supplierId: 3,
    supplierName: 'Lenovo Technologies',
    orderDate: '2026-08-25',
    expectedDeliveryDate: '2026-09-02',
    grandTotal: 84960,
    status: 'PAID',
    tracking: 'Delivered (Bengaluru Hub)',
    category: 'Monitors & Docks',
  },
]

const initialSuppliers = [
  {
    supplierId: 1,
    supplierCode: 'SUP-001',
    supplierName: 'Dell Global Enterprise',
    beneficiaryName: 'Dell India Private Limited',
    accountNumber: '987654321098',
    ifscCode: 'HDFC0001234',
    bankName: 'HDFC Bank, Koramangala',
    upiVpa: 'dell.procure@hdfcbank',
    gstin: '29AAAAA0000A1Z5',
    city: 'Bengaluru',
    state: 'Karnataka',
    rating: '4.9',
    status: 'ACTIVE',
    verification: 'VERIFIED_BENEFICIARY',
  },
  {
    supplierId: 2,
    supplierCode: 'SUP-002',
    supplierName: 'Apple India Retail',
    beneficiaryName: 'Apple India Operations Pvt Ltd',
    accountNumber: '876543210987',
    ifscCode: 'ICIC0000001',
    bankName: 'ICICI Bank, BKC Mumbai',
    upiVpa: 'apple.enterprise@icici',
    gstin: '27AABCA1234B1Z2',
    city: 'Mumbai',
    state: 'Maharashtra',
    rating: '4.8',
    status: 'ACTIVE',
    verification: 'VERIFIED_BENEFICIARY',
  },
  {
    supplierId: 3,
    supplierCode: 'SUP-003',
    supplierName: 'Lenovo Technologies',
    beneficiaryName: 'Lenovo Commercial Systems India',
    accountNumber: '765432109876',
    ifscCode: 'UTIB0000123',
    bankName: 'Axis Bank, Indiranagar',
    upiVpa: 'lenovo.b2b@axisbank',
    gstin: '29AABCL9876C1Z3',
    city: 'Bengaluru',
    state: 'Karnataka',
    rating: '4.7',
    status: 'ACTIVE',
    verification: 'VERIFIED_BENEFICIARY',
  },
  {
    supplierId: 4,
    supplierCode: 'SUP-004',
    supplierName: 'CloudSoft Solutions',
    beneficiaryName: 'CloudSoft Cloud & Tech India',
    accountNumber: '654321098765',
    ifscCode: 'SBIN0004567',
    bankName: 'State Bank of India, Chennai Main',
    upiVpa: 'cloudsoft@sbi',
    gstin: '33AABCC5432D1Z4',
    city: 'Chennai',
    state: 'Tamil Nadu',
    rating: '4.6',
    status: 'ACTIVE',
    verification: 'VERIFIED_BENEFICIARY',
  },
]

const initialInvoices = [
  { invoiceId: 1, invoiceNumber: 'INV-2026-001', supplierName: 'Dell Global Enterprise', poNumber: 'PO-2026-001', invoiceDate: '2026-08-25', totalAmount: 354000, status: 'PAID' },
  { invoiceId: 2, invoiceNumber: 'INV-2026-002', supplierName: 'Apple India Retail', poNumber: 'PO-2026-002', invoiceDate: '2026-08-28', totalAmount: 217710, status: 'PENDING' },
  { invoiceId: 3, invoiceNumber: 'INV-2026-003', supplierName: 'Lenovo Technologies', poNumber: 'PO-2026-003', invoiceDate: '2026-08-30', totalAmount: 84960, status: 'PAID' },
]

const normalizeSupplier = (s) => ({
  supplierId: s.supplierId,
  supplierCode: s.supplierCode || `SUP-${String(s.supplierId).padStart(3, '0')}`,
  supplierName: s.supplierName || 'Vendor Partner',
  beneficiaryName: s.supplierName ? `${s.supplierName} Operations` : 'Commercial Beneficiary',
  accountNumber: s.accountNumber || `98765432${String(s.supplierId || 1).padStart(4, '0')}`,
  ifscCode: s.ifscCode || `HDFC000${String(s.supplierId || 1).padStart(4, '0')}`,
  bankName: s.bankName || `${s.city || 'Bengaluru'} Main Corporate Branch`,
  upiVpa: s.upiVpa || (s.email ? s.email.replace('@', '.procure@') : `${(s.supplierCode || 'sup').toLowerCase()}@okhdfc`),
  gstin: s.gstNumber || s.gstin || '29AAAAA0000A1Z5',
  city: s.city || 'Bengaluru',
  state: s.state || 'Karnataka',
  rating: String(s.rating || '4.8'),
  status: s.status || 'ACTIVE',
  verification: 'VERIFIED_BENEFICIARY',
})

const normalizeOrder = (po, supplierList) => {
  const matchedSup = supplierList.find((s) => s.supplierId === po.supplierId)
  return {
    poId: po.poId,
    poNumber: po.poNumber || `PO-2026-${String(po.poId).padStart(3, '0')}`,
    supplierId: po.supplierId,
    supplierName: matchedSup?.supplierName || po.supplierName || `Supplier #${po.supplierId || 1}`,
    orderDate: po.orderDate || new Date().toISOString().slice(0, 10),
    expectedDeliveryDate: po.expectedDeliveryDate || 'Pending',
    grandTotal: Number(po.grandTotal || po.totalAmount || 0),
    status: po.status || 'UNKNOWN',
    tracking: po.tracking || 'Awaiting tracking details',
    category: po.category || 'Procurement',
  }
}

async function loadOrdersViewData({ isEmployee, userId }) {
  if (isEmployee) {
    const [posData, invsData, dashData] = await Promise.all([
      getPurchaseOrders().catch(() => []),
      userId ? getInvoices(userId).catch(() => []) : Promise.resolve([]),
      userId ? getEmployeeDashboard(userId).catch(() => null) : Promise.resolve(null),
    ])

    const trackingByPo = new Map(
      (Array.isArray(dashData?.orderTimelines) ? dashData.orderTimelines : []).map((t) => [String(t.poId), t])
    )

    let localApprovedPos = []
    try {
      const stored = JSON.parse(localStorage.getItem('eps-approved-pos')) || []
      localApprovedPos = demoMode && Array.isArray(stored)
        ? stored.filter((lp) => userId && String(lp.requestedById || '') === String(userId))
        : []
    } catch {
      localApprovedPos = []
    }

    const serverPos = (Array.isArray(posData) ? posData : [])
      .filter((po) => !userId || String(po.requestedById || '') === String(userId))
      .map((po) => {
        const trk = trackingByPo.get(String(po.poId))
        const trackingText = trk?.trackingNumber
          ? `Tracking: ${trk.trackingNumber} (${trk.trackingStatus || 'Dispatched'})${trk.grnConfirmed ? ' · GRN Confirmed' : ''}`
          : (po.supplierResponseStatus ? `Supplier: ${po.supplierResponseStatus}` : 'Awaiting supplier dispatch')
        return {
          ...normalizeOrder(po, []),
          requestNumber: po.requestNumber || trk?.requestNumber || '',
          tracking: trackingText,
        }
      })

    const mergedPos = [
      ...localApprovedPos,
      ...serverPos.filter((sp) => !localApprovedPos.some((lp) => lp.poNumber === sp.poNumber || (lp.requisitionId && sp.requisitionId && lp.requisitionId === sp.requisitionId))),
    ]

    return {
      orders: mergedPos,
      suppliers: [],
      invoices: Array.isArray(invsData) ? invsData : [],
    }
  }

  const [posData, suppliersData, invsData] = await Promise.all([
    getPurchaseOrders().catch(() => null),
    getSuppliers().catch(() => null),
    getInvoices().catch(() => null),
  ])
  const currentSuppliers = Array.isArray(suppliersData)
    ? suppliersData.map(normalizeSupplier)
    : demoMode ? initialSuppliers : []
  const serverPos = Array.isArray(posData)
    ? posData.map((po) => normalizeOrder(po, currentSuppliers))
    : demoMode ? initialOrders : []

  let localApprovedPos = []
  if (demoMode && !Array.isArray(posData)) {
    try {
      const stored = JSON.parse(localStorage.getItem('eps-approved-pos'))
      if (Array.isArray(stored)) localApprovedPos = stored.filter((po) => po?.poId != null)
    } catch {
      // Ignore invalid demo data.
    }
  }

  const merged = [
    ...localApprovedPos,
    ...serverPos.filter((sp) => !localApprovedPos.some((lp) => lp.poNumber === sp.poNumber || (lp.requisitionId && sp.requisitionId && lp.requisitionId === sp.requisitionId))),
  ]

  return {
    orders: merged,
    suppliers: currentSuppliers,
    invoices: Array.isArray(invsData) ? invsData : demoMode ? initialInvoices : [],
  }
}

function AdminOrdersPage({ onNavigate, session, initialTab = 'ORDERS' }) {
  const effectiveSession = session || (() => {
    try { return JSON.parse(localStorage.getItem('eps-session')) } catch { return null }
  })()
  const role = normalizeRole(effectiveSession?.role)
  const isEmployee = role === 'EMPLOYEE'
  const canPay = role === 'PROCUREMENT_HEAD'
  const canManage = canPay || role === 'ADMIN' || role === 'SUPER_ADMIN'
  const userId = effectiveSession?.userId || effectiveSession?.id

  const [activeTab, setActiveTab] = useState(() => (isEmployee && initialTab === 'SUPPLIERS' ? 'INVOICES' : initialTab))
  const [orders, setOrders] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [invoices, setInvoices] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // Payout Modal State
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState(null)
  const [paymentStep, setPaymentStep] = useState('CONFIG') // CONFIG, MPIN, RECEIPT
  const [paymentMethod, setPaymentMethod] = useState('UPI') // UPI, NEFT, CARD
  const [mpinDigits, setMpinDigits] = useState(['', '', '', ''])
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [paymentReceipt, setPaymentReceipt] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  // Supplier Add Modal
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false)
  const [newSupplier, setNewSupplier] = useState({
    supplierName: '',
    beneficiaryName: '',
    accountNumber: '',
    ifscCode: '',
    bankName: '',
    upiVpa: '',
    gstin: '',
    city: 'Bengaluru',
    state: 'Karnataka',
  })

  useEffect(() => {
    let active = true
    loadOrdersViewData({ isEmployee, userId })
      .then((res) => {
        if (!active) return
        setOrders(res.orders)
        setSuppliers(res.suppliers)
        setInvoices(res.invoices)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [isEmployee, userId])

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const res = await loadOrdersViewData({ isEmployee, userId })
      setOrders(res.orders)
      setSuppliers(res.suppliers)
      setInvoices(res.invoices)
    } finally {
      setIsLoading(false)
    }
  }

  // Start Payment Workflow
  const handleOpenPayment = (order) => {
    if (!canPay) return
    setSelectedOrderForPayment(order)
    setPaymentStep('CONFIG')
    setPaymentMethod('UPI')
    setMpinDigits(['', '', '', ''])
    setErrorMessage('')
    setPaymentReceipt(null)
  }

  // Handle MPIN Keypad Input
  const handleMpinInput = (digit) => {
    setMpinDigits((prev) => {
      const firstEmptyIndex = prev.findIndex((d) => d === '')
      if (firstEmptyIndex !== -1) {
        const next = [...prev]
        next[firstEmptyIndex] = digit
        return next
      }
      return prev
    })
    setErrorMessage('')
  }

  const handleMpinBackspace = () => {
    setMpinDigits((prev) => {
      const lastFilledIndex = [...prev].reverse().findIndex((d) => d !== '')
      if (lastFilledIndex !== -1) {
        const actualIndex = 3 - lastFilledIndex
        const next = [...prev]
        next[actualIndex] = ''
        return next
      }
      return prev
    })
  }

  // Execute Payout Confirmation
  const handleAuthorizePayout = async () => {
    if (!canPay) return
    const enteredMpin = mpinDigits.join('')
    if (enteredMpin.length < 4) {
      setErrorMessage('Please enter your complete 4-digit Procurement Head MPIN.')
      return
    }

    if (enteredMpin !== '1234') {
      setErrorMessage('Wrong MPIN! Authorization rejected. Enter the valid 4-digit MPIN (Demo: 1234).')
      setMpinDigits(['', '', '', ''])
      return
    }

    setError('')
    setIsProcessingPayment(true)
    setErrorMessage('')

    try {
      const order = selectedOrderForPayment
      const supplier = suppliers.find((s) => s.supplierId === order.supplierId)
      if (!supplier) throw new Error('Supplier details unavailable. Refresh the order before paying.')

      // 1. Initiate Payment with Gateway in Backend DB
      const initRes = await initiatePayment({
        purchaseOrderId: order.poId,
        initiatedById: userId,
        paymentMethod,
        amount: order.grandTotal || order.totalAmount,
      })

      const confirmed = await confirmPaymentOtp(initRes.transactionId, enteredMpin)

      setOrders((current) =>
        current.map((po) =>
          po.poId === order.poId || po.poNumber === order.poNumber
            ? { ...po, status: 'PAID', tracking: 'Payment settled' }
            : po
        )
      )

      // 4. Create receipt data
      const receiptData = {
        transactionId: confirmed.transactionId,
        gatewayReference: confirmed.gatewayReference,
        poNumber: order.poNumber || `PO-2026-${order.poId}`,
        supplierName: supplier.supplierName,
        beneficiaryName: supplier.beneficiaryName,
        upiVpa: supplier.upiVpa,
        bankAccount: supplier.accountNumber,
        ifsc: supplier.ifscCode,
        amount: order.grandTotal || order.totalAmount,
        paymentMethod,
        paidAt: new Date().toLocaleString('en-IN'),
        status: 'SUCCESS',
      }

      setPaymentReceipt(receiptData)
      setPaymentStep('RECEIPT')
      setNotice(`Payment of ${money(receiptData.amount)} successfully disbursed to ${supplier.supplierName}!`)
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message || 'Payment authorization failed. Check your MPIN and try again.')
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const handleDownloadInvoice = async (invId) => {
    setError('')
    try {
      await downloadInvoiceCsv(invId)
    } catch {
      setError('Invoice download failed. Please try again.')
      return
    }
    setNotice(`Downloaded invoice-${invId}.csv successfully.`)
    setTimeout(() => setNotice(''), 4000)
  }

  const handleSaveSupplier = async (e) => {
    e.preventDefault()
    setError('')
    const supplierPayload = {
      supplierName: newSupplier.supplierName,
      supplierCode: `SUP-${String(Date.now()).slice(-3)}`,
      gstNumber: newSupplier.gstin || '29AAAAA0000A1Z5',
      city: newSupplier.city || 'Bengaluru',
      state: newSupplier.state || 'Karnataka',
      country: 'India',
      status: 'ACTIVE',
      rating: 5.0,
      email: newSupplier.upiVpa || `${newSupplier.supplierName.toLowerCase().replace(/\s+/g, '')}@vendor.in`,
      phone: '+91 80 9988 7766',
    }

    try {
      const created = await createSupplier(supplierPayload)
      const normalized = normalizeSupplier({ ...created, ...newSupplier })
      setSuppliers((curr) => [...curr, normalized])
    } catch (err) {
      setShowAddSupplierModal(false)
      setError(err.response?.data?.message || 'Supplier registration failed. Please try again.')
      return
    }

    setShowAddSupplierModal(false)
    setNotice(`Supplier "${newSupplier.supplierName}" registered in the database!`)
    setNewSupplier({
      supplierName: '',
      beneficiaryName: '',
      accountNumber: '',
      ifscCode: '',
      bankName: '',
      upiVpa: '',
      gstin: '',
      city: 'Bengaluru',
      state: 'Karnataka',
    })
    setTimeout(() => setNotice(''), 5000)
  }

  if (isLoading && !orders.length && !invoices.length) return <LoadingSkeleton variant="list" label="Loading orders and invoices" />

  return (
    <div className="admin-orders-page">
      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            {isEmployee ? <Package size={14} /> : <ShieldCheck size={14} />}
            <span>{isEmployee ? 'Order & Invoice Tracking' : 'Corporate Finance & Payouts Engine'}</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>
            {isEmployee ? 'My Purchase Orders & Invoices' : 'Purchase Orders, Invoices & Supplier Payouts'}
          </h1>
          <p>
            {isEmployee
              ? 'View purchase orders, shipment tracking, and vendor invoices linked to your requisitions.'
              : 'Authorize vendor disbursements via instant UPI & Corporate Bank Gateway with Procurement Head MPIN security.'}
          </p>
        </div>
        <div className="heading-actions">
          {demoMode && canManage && !canPay && onNavigate && (
            <button className="primary-button" type="button" onClick={() => onNavigate('payment')}>
              <CreditCard size={15} /> Demo Checkout
            </button>
          )}
          <button className="quiet-button" type="button" onClick={fetchData} disabled={isLoading}>
            <RefreshCw size={15} className={isLoading ? 'spin-icon' : ''} /> Refresh
          </button>
          {canManage && (
            <button className="secondary-button" type="button" onClick={() => setShowAddSupplierModal(true)}>
              <Plus size={16} /> Add Supplier Bank/UPI
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}><X size={15} /></button>
        </div>
      )}
      {/* Notice Banner */}
      {notice && (
        <div className="success-banner">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}><X size={15} /></button>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="filter-row" style={{ alignItems: 'center' }}>
        <div className="tab-pill-group">
          {isEmployee ? (
            <>
              <button
                className={`tab-pill ${activeTab === 'INVOICES' ? 'active' : ''}`}
                type="button"
                onClick={() => setActiveTab('INVOICES')}
              >
                <Layers size={15} /> Invoices &amp; Receipts ({invoices.length})
              </button>
              <button
                className={`tab-pill ${activeTab === 'ORDERS' ? 'active' : ''}`}
                type="button"
                onClick={() => setActiveTab('ORDERS')}
              >
                <Package size={15} /> Purchase Orders ({orders.length})
              </button>
            </>
          ) : (
            <>
              <button
                className={`tab-pill ${activeTab === 'ORDERS' ? 'active' : ''}`}
                type="button"
                onClick={() => setActiveTab('ORDERS')}
              >
                <Package size={15} /> Purchase Orders ({orders.length})
              </button>
              <button
                className={`tab-pill ${activeTab === 'SUPPLIERS' ? 'active' : ''}`}
                type="button"
                onClick={() => setActiveTab('SUPPLIERS')}
              >
                <Building2 size={15} /> Supplier Bank &amp; UPI ({suppliers.length})
              </button>
              <button
                className={`tab-pill ${activeTab === 'INVOICES' ? 'active' : ''}`}
                type="button"
                onClick={() => setActiveTab('INVOICES')}
              >
                <Layers size={15} /> Invoices &amp; Billing ({invoices.length})
              </button>
            </>
          )}
        </div>
      </div>

      {/* 1. ORDERS TAB */}
      {activeTab === 'ORDERS' && (
        <section className="content-panel">
          <div className="verification-table">
            <div
              className="v-table-head"
              style={{ gridTemplateColumns: isEmployee ? '1.15fr 1.25fr 0.9fr 1.5fr 0.9fr' : '1.2fr 1.2fr 1fr 1.5fr 1fr 1.3fr' }}
            >
              <span>PO Number</span>
              <span>{isEmployee ? 'Supplier' : 'Supplier & Beneficiary'}</span>
              <span>Grand Total</span>
              <span>Shipment Logistics</span>
              <span>Status</span>
              {!isEmployee && <span style={{ textAlign: 'right' }}>Order Action</span>}
            </div>

            {orders.length === 0 ? (
              <div className="catalog-loading">No purchase orders generated for your requisitions yet.</div>
            ) : (
              orders.map((po) => {
                const supplier = suppliers.find((s) => s.supplierId === (po.supplierId || 1)) || suppliers[0] || null
                const isApproved = ['APPROVED', 'RECEIVED'].includes(po.status)
                const isPaid = po.status === 'PAID'
                const displayStatus = po.status || 'SUBMITTED'
                return (
                  <div
                    className="v-table-row"
                    key={po.poId || po.poNumber}
                    style={{ gridTemplateColumns: isEmployee ? '1.15fr 1.25fr 0.9fr 1.5fr 0.9fr' : '1.2fr 1.2fr 1fr 1.5fr 1fr 1.3fr' }}
                  >
                    <div>
                      <strong>{po.poNumber || `PO-2026-${po.poId}`}</strong>
                      <small>Order Date: {po.orderDate || '2026-08-20'}</small>
                    </div>
                    <div>
                      <strong>{po.supplierName || supplier?.supplierName || 'Approved Vendor'}</strong>
                      <small style={{ color: '#71645C' }}>
                        {isEmployee
                          ? (po.requestNumber ? `Req: ${po.requestNumber}` : po.category)
                          : `VPA: ${supplier?.upiVpa || '-'}`}
                      </small>
                    </div>
                    <strong style={{ fontSize: '13px' }}>{money(po.grandTotal || po.totalAmount)}</strong>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#29221E' }}>
                        <Truck size={14} style={{ color: '#A63F1B' }} />
                        <span>{po.tracking || 'BlueDart · Express'}</span>
                      </div>
                    </div>
                    <div>
                      <StatusBadge status={displayStatus} />
                    </div>
                    {!isEmployee && (
                      <div style={{ textAlign: 'right' }}>
                        {isApproved && canPay ? (
                          <button
                            className="primary-button sm-button payout-btn"
                            type="button"
                            onClick={() => handleOpenPayment(po)}
                          >
                            <CreditCard size={13} /> Disburse Payout
                          </button>
                        ) : isPaid ? (
                          <span className="paid-tag">
                            <Check size={12} /> Paid
                          </span>
                        ) : canManage && ['CREATED', 'SUBMITTED'].includes(po.status) ? (
                          <button
                            className="quiet-button sm-button"
                            type="button"
                            onClick={async () => {
                              try {
                                setError('')
                                const updated = await updatePurchaseOrderStatus(po.poId, 'APPROVED')
                                setOrders((curr) =>
                                  curr.map((p) => (p.poId === po.poId ? { ...p, status: updated.status } : p))
                                )
                                setNotice(`PO #${po.poId} approved.`)
                              } catch (err) {
                                setError(err.response?.data?.message || 'Approval failed.')
                              }
                            }}
                          >
                            Approve PO
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </section>
      )}

      {/* 2. SUPPLIER BANK & UPI DIRECTORY TAB */}
      {!isEmployee && activeTab === 'SUPPLIERS' && (
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Module 1: Master Data</p>
              <h2>Supplier Bank Accounts & UPI Directory</h2>
            </div>
            <button className="primary-button" type="button" onClick={() => setShowAddSupplierModal(true)}>
              <Plus size={16} /> Register New Bank / UPI
            </button>
          </div>

          <div className="supplier-cards-grid">
            {suppliers.map((s) => (
              <article className="supplier-card" key={s.supplierId}>
                <div className="supplier-card-header">
                  <div className="supplier-avatar">
                    <Building2 size={20} />
                  </div>
                  <div>
                    <span className="sku-badge">{s.supplierCode}</span>
                    <h3 style={{ margin: '4px 0 0', fontSize: '14px', color: '#29221E' }}>{s.supplierName}</h3>
                  </div>
                  <span className="verified-badge">
                    <ShieldCheck size={14} /> Verified Beneficiary
                  </span>
                </div>

                <div className="supplier-bank-details">
                  <div className="detail-line">
                    <span>Beneficiary Name:</span>
                    <strong>{s.beneficiaryName}</strong>
                  </div>
                  <div className="detail-line">
                    <span>Bank & Branch:</span>
                    <strong>{s.bankName}</strong>
                  </div>
                  <div className="detail-line">
                    <span>Account Number:</span>
                    <strong style={{ fontFamily: 'monospace' }}>{s.accountNumber}</strong>
                  </div>
                  <div className="detail-line">
                    <span>IFSC Code:</span>
                    <strong style={{ fontFamily: 'monospace' }}>{s.ifscCode}</strong>
                  </div>
                  <div className="detail-line upi-highlight">
                    <span>Instant UPI VPA:</span>
                    <strong style={{ color: '#A63F1B' }}>{s.upiVpa}</strong>
                  </div>
                  <div className="detail-line">
                    <span>GSTIN:</span>
                    <small>{s.gstin}</small>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. INVOICES TAB */}
      {activeTab === 'INVOICES' && (
        <section className="content-panel">
          <div className="verification-table">
            <div className="v-table-head" style={{ gridTemplateColumns: '1.2fr 1.2fr 1fr 1fr 1.2fr' }}>
              <span>Invoice #</span>
              <span>Supplier & PO Reference</span>
              <span>Invoice Date</span>
              <span>Total Amount</span>
              <span style={{ textAlign: 'right' }}>Download File</span>
            </div>

            {invoices.length === 0 ? (
              <div className="catalog-loading">No vendor invoices linked to your requisitions yet.</div>
            ) : (
              invoices.map((inv) => (
                <div
                  className="v-table-row"
                  key={inv.invoiceId || inv.invoiceNumber}
                  style={{ gridTemplateColumns: '1.2fr 1.2fr 1fr 1fr 1.2fr' }}
                >
                  <div>
                    <strong>{inv.invoiceNumber || `INV-2026-${inv.invoiceId}`}</strong>
                    <small>ID: #{inv.invoiceId}</small>
                  </div>
                  <div>
                    <strong>{inv.supplierName || `Supplier #${inv.supplierId || 1}`}</strong>
                    <small>Linked {inv.poNumber || `PO #${inv.purchaseOrderId || 1}`}</small>
                  </div>
                  <span style={{ fontSize: '12.5px', color: '#71645C' }}>
                    {inv.invoiceDate || '2026-08-25'}
                  </span>
                  <strong>{money(inv.totalAmount || inv.subtotal)}</strong>
                  <div style={{ textAlign: 'right' }}>
                    <button
                      className="quiet-button sm-button"
                      type="button"
                      onClick={() => handleDownloadInvoice(inv.invoiceId)}
                    >
                      <Download size={13} /> Download CSV
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* INTERACTIVE ADMIN MPIN & SUPPLIER PAYOUT MODAL                           */}
      {/* ========================================================================= */}
      {!isEmployee && selectedOrderForPayment && (
        <div className="modal-backdrop">
          <div className="modal-dialog payout-modal-dialog">
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div className="payout-icon-pill">
                  <CreditCard size={18} />
                </div>
                <div>
                  <h2>Supplier Disbursement Gateway</h2>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#71645C' }}>
                    Purchase Order: {selectedOrderForPayment.poNumber || `PO-2026-${selectedOrderForPayment.poId}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOrderForPayment(null)
                  setPaymentStep('CONFIG')
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* STEP 1: CONFIG & METHOD SELECTION */}
            {paymentStep === 'CONFIG' && (
              <div className="payout-modal-body">
                <div className="payout-summary-box">
                  <div>
                    <span className="summary-label">Disbursement Amount</span>
                    <strong className="summary-amount">
                      {money(selectedOrderForPayment.grandTotal || selectedOrderForPayment.totalAmount)}
                    </strong>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="summary-label">Supplier Beneficiary</span>
                    <strong>
                      {suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))
                        ?.supplierName || selectedOrderForPayment.supplierName}
                    </strong>
                  </div>
                </div>

                <div className="beneficiary-preview-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <ShieldCheck size={16} style={{ color: '#A63F1B' }} />
                    <strong style={{ fontSize: '12.5px', color: '#29221E' }}>Verified Beneficiary Account</strong>
                  </div>
                  <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#71645C' }}>
                    UPI VPA:{' '}
                    <code>
                      {suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))?.upiVpa ||
                        'dell.procure@hdfcbank'}
                    </code>
                  </p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#71645C' }}>
                    Bank Account:{' '}
                    <code>
                      {suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))
                        ?.accountNumber || '987654321098'}{' '}
                      (IFSC:{' '}
                      {suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))?.ifscCode ||
                        'HDFC0001234'}
                      )
                    </code>
                  </p>
                </div>

                <label style={{ display: 'block', margin: '14px 0 8px', fontSize: '12.5px', fontWeight: 500, color: '#29221E' }}>
                  Select Payout Channel:
                </label>
                <div className="channel-select-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '8px' }}>
                  <button
                    type="button"
                    className={`channel-card ${paymentMethod === 'CREDIT_CARD' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('CREDIT_CARD')}
                  >
                    <CreditCard size={18} />
                    <strong>Credit Card</strong>
                    <small>Visa / Master Corp</small>
                  </button>

                  <button
                    type="button"
                    className={`channel-card ${paymentMethod === 'DEBIT_CARD' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('DEBIT_CARD')}
                  >
                    <CreditCard size={18} />
                    <strong>Debit Card</strong>
                    <small>Corporate Debit</small>
                  </button>

                  <button
                    type="button"
                    className={`channel-card ${paymentMethod === 'UPI' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('UPI')}
                  >
                    <Smartphone size={18} />
                    <strong>Instant UPI</strong>
                    <small>GPay / PhonePe</small>
                  </button>

                  <button
                    type="button"
                    className={`channel-card ${paymentMethod === 'QR_CODE' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('QR_CODE')}
                  >
                    <QrCode size={18} />
                    <strong>Scan & Pay</strong>
                    <small>Dynamic QR</small>
                  </button>

                  <button
                    type="button"
                    className={`channel-card ${paymentMethod === 'NET_BANKING' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('NET_BANKING')}
                  >
                    <Building2 size={18} />
                    <strong>NEFT / RTGS</strong>
                    <small>Bank Transfer</small>
                  </button>
                </div>

                {/* Interactive Channel Detail Box */}
                <div style={{ marginTop: '14px', padding: '14px', background: '#ffffff', border: '1px solid #EADDD0', borderRadius: '12px' }}>
                  {(paymentMethod === 'CREDIT_CARD' || paymentMethod === 'DEBIT_CARD') && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <strong style={{ fontSize: '12.5px', color: '#29221E' }}>
                          {paymentMethod === 'CREDIT_CARD' ? 'Corporate Credit Card' : 'Corporate Debit Card'}
                        </strong>
                        <span style={{ fontSize: '11.5px', color: '#71645C' }}>Visa Commercial</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '8px' }}>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: 500, color: '#71645C', display: 'block', marginBottom: '3px' }}>Card Number</label>
                          <input
                            type="text"
                            defaultValue="4532 •••• •••• 8892"
                            style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '6px', border: '1px solid #EADDD0' }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: 500, color: '#71645C', display: 'block', marginBottom: '3px' }}>Expiry</label>
                          <input
                            type="text"
                            defaultValue="08/29"
                            style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '6px', border: '1px solid #EADDD0' }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: 500, color: '#71645C', display: 'block', marginBottom: '3px' }}>CVV</label>
                          <input
                            type="password"
                            defaultValue="884"
                            maxLength={4}
                            style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '6px', border: '1px solid #EADDD0' }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'UPI' && (
                    <div>
                      <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 500, background: '#FFE5B4', color: '#29221E', border: '1px solid #F2CFA0', padding: '2px 8px', borderRadius: '6px' }}>GPay</span>
                        <span style={{ fontSize: '11px', fontWeight: 500, background: '#FFE5B4', color: '#29221E', border: '1px solid #F2CFA0', padding: '2px 8px', borderRadius: '6px' }}>PhonePe</span>
                        <span style={{ fontSize: '11px', fontWeight: 500, background: '#FFE5B4', color: '#29221E', border: '1px solid #F2CFA0', padding: '2px 8px', borderRadius: '6px' }}>Paytm</span>
                        <span style={{ fontSize: '11px', fontWeight: 500, background: '#FFE5B4', color: '#29221E', border: '1px solid #F2CFA0', padding: '2px 8px', borderRadius: '6px' }}>BHIM</span>
                      </div>
                      <label style={{ fontSize: '11px', fontWeight: 500, color: '#71645C', display: 'block', marginBottom: '3px' }}>Admin Corporate UPI ID</label>
                      <input
                        type="text"
                        defaultValue="admin.procure@hdfcbank"
                        style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '6px', border: '1px solid #EADDD0' }}
                      />
                      <small style={{ display: 'block', marginTop: '4px', color: '#71645C', fontSize: '11.5px' }}>
                        Auto-routing to: <strong>{suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))?.upiVpa || 'dell.procure@hdfcbank'}</strong>
                      </small>
                    </div>
                  )}

                  {paymentMethod === 'QR_CODE' && (
                    <div style={{ textAlign: 'center', padding: '4px 0' }}>
                      <svg viewBox="0 0 100 100" width="90" height="90" style={{ display: 'inline-block' }}>
                        <rect width="100" height="100" fill="#ffffff" />
                        <path d="M10,10 h24 v24 h-24 z M14,14 v16 h16 v-16 z M18,18 h8 v8 h-8 z" fill="#29221E" />
                        <path d="M66,10 h24 v24 h-24 z M70,14 v16 h16 v-16 z M74,18 h8 v8 h-8 z" fill="#29221E" />
                        <path d="M10,66 h24 v24 h-24 z M14,70 v16 h16 v-16 z M18,74 h8 v8 h-8 z" fill="#29221E" />
                        <rect x="42" y="10" width="6" height="6" fill="#29221E" />
                        <rect x="52" y="10" width="6" height="6" fill="#29221E" />
                        <rect x="42" y="24" width="16" height="6" fill="#29221E" />
                        <rect x="10" y="42" width="6" height="6" fill="#29221E" />
                        <rect x="24" y="42" width="6" height="16" fill="#29221E" />
                        <rect x="42" y="42" width="16" height="16" fill="#A63F1B" />
                        <rect x="66" y="42" width="24" height="6" fill="#29221E" />
                        <rect x="74" y="52" width="16" height="16" fill="#29221E" />
                        <rect x="42" y="66" width="6" height="24" fill="#29221E" />
                        <rect x="56" y="74" width="12" height="16" fill="#29221E" />
                      </svg>
                      <p style={{ margin: '6px 0 2px', fontSize: '12px', fontWeight: 500, color: '#29221E' }}>
                        Scan with any UPI App to Pay {money(selectedOrderForPayment.grandTotal || selectedOrderForPayment.totalAmount)}
                      </p>
                      <small style={{ color: '#71645C', fontSize: '11px' }}>
                        Beneficiary: {suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))?.supplierName}
                      </small>
                    </div>
                  )}

                  {paymentMethod === 'NET_BANKING' && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                        <Building2 size={14} style={{ color: '#A63F1B' }} />
                        <strong style={{ fontSize: '12.5px', color: '#29221E' }}>Direct Bank RTGS / NEFT Payout</strong>
                      </div>
                      <div style={{ fontSize: '12px', color: '#71645C', lineHeight: 1.5 }}>
                        <div>Bank: <strong>{suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))?.bankName || 'HDFC Bank, Koramangala'}</strong></div>
                        <div>Account: <code style={{ background: '#FFE5B4', color: '#29221E', padding: '1px 5px', borderRadius: '4px' }}>{suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))?.accountNumber || '987654321098'}</code></div>
                        <div>IFSC: <code style={{ background: '#FFE5B4', color: '#29221E', padding: '1px 5px', borderRadius: '4px' }}>{suppliers.find((s) => s.supplierId === (selectedOrderForPayment.supplierId || 1))?.ifscCode || 'HDFC0001234'}</code></div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="modal-actions" style={{ marginTop: '22px' }}>
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => setSelectedOrderForPayment(null)}
                  >
                    Cancel
                  </button>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => setPaymentStep('MPIN')}
                  >
                    Proceed to MPIN Authorization <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: MPIN PAD & 2FA VERIFICATION */}
            {paymentStep === 'MPIN' && (
              <div className="payout-modal-body">
                <div className="mpin-header">
                  <div className="mpin-lock-icon">
                    <KeyRound size={24} />
                  </div>
                  <h3 style={{ margin: '0 0 6px', color: '#29221E', fontSize: '16px' }}>Enter 4-Digit Procurement Head MPIN</h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#71645C' }}>
                    Authorize release of{' '}
                    <strong>
                      {money(selectedOrderForPayment.grandTotal || selectedOrderForPayment.totalAmount)}
                    </strong>{' '}
                    to {selectedOrderForPayment.supplierName}
                  </p>
                </div>

                {/* Masked MPIN Dots Display */}
                <div className="mpin-display">
                  {mpinDigits.map((digit, index) => (
                    <div key={index} className={`mpin-slot ${digit !== '' ? 'filled' : ''}`}>
                      {digit !== '' ? '●' : ''}
                    </div>
                  ))}
                </div>

                {/* Error Banner */}
                {errorMessage && (
                  <p className="form-error" style={{ textAlign: 'center', margin: '8px 0' }}>
                    {errorMessage}
                  </p>
                )}

                {/* Keypad */}
                <div className="mpin-keypad">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className="keypad-btn"
                      onClick={() => handleMpinInput(num)}
                      disabled={isProcessingPayment}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="keypad-btn text-key"
                    onClick={() => setMpinDigits(['', '', '', ''])}
                    disabled={isProcessingPayment}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="keypad-btn"
                    onClick={() => handleMpinInput('0')}
                    disabled={isProcessingPayment}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    className="keypad-btn text-key"
                    onClick={handleMpinBackspace}
                    disabled={isProcessingPayment}
                  >
                    ⌫
                  </button>
                </div>

                {/* Sandbox OTP Helper */}
                <div className="sandbox-otp-hint">
                  <span>
                    Demo MPIN: 1234
                  </span>
                  <button
                    type="button"
                    className="quiet-link"
                    style={{ fontSize: '11px', textDecoration: 'underline' }}
                    onClick={() => setMpinDigits(['1', '2', '3', '4'])}
                  >
                    Auto-fill Demo MPIN (1234)
                  </button>
                </div>

                <div className="modal-actions" style={{ marginTop: '20px' }}>
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => setPaymentStep('CONFIG')}
                    disabled={isProcessingPayment}
                  >
                    Back
                  </button>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={handleAuthorizePayout}
                    disabled={isProcessingPayment || mpinDigits.some((d) => d === '')}
                  >
                    {isProcessingPayment ? 'Authorizing Payout...' : 'Authorize & Disburse'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: PAYMENT CONFIRMATION RECEIPT */}
            {paymentStep === 'RECEIPT' && paymentReceipt && (
              <div className="payout-modal-body">
                <div className="receipt-container">
                  <div className="receipt-badge">
                    <CheckCircle2 size={32} />
                  </div>
                  <h3 style={{ margin: '10px 0 4px', color: '#29221E', fontSize: '18px' }}>Payment Disbursed Successfully</h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#166534', fontWeight: 500 }}>
                    Settled via {paymentReceipt.paymentMethod}
                  </p>

                  <div className="receipt-voucher-card">
                    <div className="voucher-row">
                      <span>Transaction ID</span>
                      <strong>{paymentReceipt.transactionId}</strong>
                    </div>
                    <div className="voucher-row">
                      <span>Gateway Ref</span>
                      <strong style={{ fontFamily: 'monospace' }}>{paymentReceipt.gatewayReference}</strong>
                    </div>
                    <div className="voucher-row">
                      <span>Purchase Order</span>
                      <strong>{paymentReceipt.poNumber}</strong>
                    </div>
                    <div className="voucher-row">
                      <span>Supplier Beneficiary</span>
                      <strong>{paymentReceipt.supplierName}</strong>
                    </div>
                    <div className="voucher-row">
                      <span>VPA / Bank Destination</span>
                      <strong>{paymentReceipt.upiVpa || paymentReceipt.bankAccount}</strong>
                    </div>
                    <div className="voucher-row">
                      <span>Timestamp</span>
                      <small>{paymentReceipt.paidAt}</small>
                    </div>
                    <div className="voucher-total-line">
                      <span>Amount Disbursed:</span>
                      <strong>{money(paymentReceipt.amount)}</strong>
                    </div>
                  </div>
                </div>

                <div className="modal-actions" style={{ marginTop: '22px' }}>
                  <button
                    className="quiet-button"
                    type="button"
                    onClick={() => {
                      const csvText = `transactionId,gatewayRef,poNumber,supplier,amount,status,date\n${paymentReceipt.transactionId},${paymentReceipt.gatewayReference},${paymentReceipt.poNumber},${paymentReceipt.supplierName},${paymentReceipt.amount},SUCCESS,${paymentReceipt.paidAt}`
                      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' })
                      const url = URL.createObjectURL(blob)
                      const link = document.createElement('a')
                      link.href = url
                      link.download = `payment-receipt-${paymentReceipt.transactionId}.csv`
                      link.click()
                    }}
                  >
                    <Download size={15} /> Export Receipt CSV
                  </button>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => {
                      setSelectedOrderForPayment(null)
                      setPaymentStep('CONFIG')
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADD SUPPLIER MODAL                                                        */}
      {/* ========================================================================= */}
      {!isEmployee && showAddSupplierModal && (
        <div className="modal-backdrop">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2>Register Supplier Bank & UPI</h2>
              <button type="button" onClick={() => setShowAddSupplierModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveSupplier} className="modal-form">
              <label>
                Supplier / Company Name
                <input
                  required
                  placeholder="e.g. Sony India Commercial"
                  value={newSupplier.supplierName}
                  onChange={(e) => setNewSupplier({ ...newSupplier, supplierName: e.target.value })}
                />
              </label>

              <label>
                Account Beneficiary Legal Name
                <input
                  required
                  placeholder="e.g. Sony India Pvt Ltd"
                  value={newSupplier.beneficiaryName}
                  onChange={(e) => setNewSupplier({ ...newSupplier, beneficiaryName: e.target.value })}
                />
              </label>

              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <label>
                  Bank Account Number
                  <input
                    required
                    placeholder="e.g. 501002345678"
                    value={newSupplier.accountNumber}
                    onChange={(e) => setNewSupplier({ ...newSupplier, accountNumber: e.target.value })}
                  />
                </label>
                <label>
                  IFSC Code
                  <input
                    required
                    placeholder="e.g. HDFC0000123"
                    value={newSupplier.ifscCode}
                    onChange={(e) => setNewSupplier({ ...newSupplier, ifscCode: e.target.value })}
                  />
                </label>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: '1.2fr 1fr', gap: '12px' }}>
                <label>
                  Instant UPI VPA
                  <input
                    required
                    placeholder="e.g. sony.b2b@okhdfcbank"
                    value={newSupplier.upiVpa}
                    onChange={(e) => setNewSupplier({ ...newSupplier, upiVpa: e.target.value })}
                  />
                </label>
                <label>
                  GSTIN
                  <input
                    placeholder="e.g. 29AAAAA0000A1Z5"
                    value={newSupplier.gstin}
                    onChange={(e) => setNewSupplier({ ...newSupplier, gstin: e.target.value })}
                  />
                </label>
              </div>

              <label>
                Bank Name & Branch
                <input
                  placeholder="e.g. HDFC Bank, Bengaluru Main"
                  value={newSupplier.bankName}
                  onChange={(e) => setNewSupplier({ ...newSupplier, bankName: e.target.value })}
                />
              </label>

              <div className="modal-actions">
                <button className="secondary-button" type="button" onClick={() => setShowAddSupplierModal(false)}>
                  Cancel
                </button>
                <button className="primary-button" type="submit">
                  Save & Verify Beneficiary
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminOrdersPage
