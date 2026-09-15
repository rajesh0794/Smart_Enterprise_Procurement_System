import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  Layers,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react'
import StatusBadge from '../../components/procurement/StatusBadge'
import {
  createProduct,
  getInvoices,
  getPayments,
  getProducts,
  getPurchaseOrders,
  getPurchaseOrderTracking,
  getSuppliers,
  updatePurchaseOrderTracking,
} from '../../services/authApi'
import { getSupplierByCategoryAndItem } from './SecureCheckoutPage'
import './SupplierOperationsPage.css'

const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const dateFormatted = (value) =>
  value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value)) : 'Not scheduled'

const deliveryStates = [
  { id: 'ACCEPTED', label: 'Order Accepted', color: '#17483c' },
  { id: 'IN_PRODUCTION', label: 'In Assembly / Prep', color: '#2b6b58' },
  { id: 'PACKED', label: 'Packed & Labeled', color: '#8a5c1e' },
  { id: 'DISPATCHED', label: 'Dispatched (BlueDart)', color: '#b37b39' },
  { id: 'IN_TRANSIT', label: 'In Transit', color: '#1b5a8c' },
  { id: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', color: '#802f74' },
  { id: 'DELIVERED', label: 'Delivered & Completed', color: '#1b6b47' },
]

const fallbackSuppliers = [
  {
    supplierId: 1,
    supplierCode: 'SUP-DELL',
    supplierName: 'Dell India Pvt Ltd',
    beneficiaryName: 'Dell India Private Limited',
    email: 'sales@dell.co.in',
    phone: '+91 80 4110 5000',
    gstNumber: '29AACCD1234F1Z5',
    city: 'Bengaluru',
    state: 'Karnataka',
    category: 'Laptops',
    rating: '4.9',
    accountNumber: '987654321098',
    ifscCode: 'HDFC0001234',
    bankName: 'HDFC Bank, Koramangala',
    upiVpa: 'sales@dell.co.in',
  },
  {
    supplierId: 8,
    supplierCode: 'SUP-LOGI',
    supplierName: 'Logitech India',
    beneficiaryName: 'Logitech Electronics India Pvt Ltd',
    email: 'sales@logitech.eps',
    phone: '+91 80 4000 8899',
    gstNumber: '29LOGIT9988H1Z1',
    city: 'Bengaluru',
    state: 'Karnataka',
    category: 'Mouse & Peripherals',
    rating: '4.8',
    accountNumber: '112233445566',
    ifscCode: 'HDFC0005678',
    bankName: 'HDFC Bank, Whitefield',
    upiVpa: 'sales@logitech.eps',
  },
  {
    supplierId: 2,
    supplierCode: 'SUP-MSFT',
    supplierName: 'Microsoft India',
    beneficiaryName: 'Microsoft Corporation India Pvt Ltd',
    email: 'sales@microsoft.eps',
    phone: '+91 124 415 8000',
    gstNumber: '06AABCM1234A1Z1',
    city: 'Gurugram',
    state: 'Haryana',
    category: 'Software & Cloud',
    rating: '4.9',
    accountNumber: '887766554433',
    ifscCode: 'ICIC0000002',
    bankName: 'ICICI Bank, Cyber City',
    upiVpa: 'sales@microsoft.eps',
  },
  {
    supplierId: 3,
    supplierCode: 'SUP-ADBE',
    supplierName: 'Adobe India',
    beneficiaryName: 'Adobe Systems India Pvt Ltd',
    email: 'sales@adobe.eps',
    phone: '+91 120 444 4000',
    gstNumber: '09AABCA5678B1Z2',
    city: 'Noida',
    state: 'Uttar Pradesh',
    category: 'Design Software',
    rating: '4.8',
    accountNumber: '776655443322',
    ifscCode: 'CITI0000003',
    bankName: 'Citibank India, Noida',
    upiVpa: 'sales@adobe.eps',
  },
  {
    supplierId: 4,
    supplierCode: 'SUP-ATLS',
    supplierName: 'Atlassian India',
    beneficiaryName: 'Atlassian Technologies India Pvt Ltd',
    email: 'sales@atlassian.eps',
    phone: '+91 80 6789 0000',
    gstNumber: '29AABCA9012C1Z3',
    city: 'Bengaluru',
    state: 'Karnataka',
    category: 'Developer Tools',
    rating: '4.9',
    accountNumber: '665544332211',
    ifscCode: 'HSBC0560002',
    bankName: 'HSBC Bank, MG Road',
    upiVpa: 'sales@atlassian.eps',
  },
  {
    supplierId: 5,
    supplierCode: 'SUP-ZOHO',
    supplierName: 'Zoho Corporation',
    beneficiaryName: 'Zoho Corporation Private Limited',
    email: 'sales@zoho.eps',
    phone: '+91 44 6744 7000',
    gstNumber: '33AABCZ3456D1Z4',
    city: 'Chennai',
    state: 'Tamil Nadu',
    category: 'Business Software',
    rating: '4.8',
    accountNumber: '554433221100',
    ifscCode: 'SBIN0004567',
    bankName: 'State Bank of India, Chennai',
    upiVpa: 'sales@zoho.eps',
  },
  {
    supplierId: 6,
    supplierCode: 'SUP-SLCK',
    supplierName: 'Slack Technologies',
    beneficiaryName: 'Slack Technologies (Salesforce India)',
    email: 'sales@slack.eps',
    phone: '+91 80 9988 7700',
    gstNumber: '29AABCS7890E1Z5',
    city: 'Bengaluru',
    state: 'Karnataka',
    category: 'Collaboration Software',
    rating: '4.7',
    accountNumber: '443322110099',
    ifscCode: 'UTIB0000123',
    bankName: 'Axis Bank, Indiranagar',
    upiVpa: 'sales@slack.eps',
  },
  {
    supplierId: 7,
    supplierCode: 'SUP-FURN',
    supplierName: 'Furniture World',
    beneficiaryName: 'Furniture World Enterprise Solutions',
    email: 'furnitureworld@kotak',
    phone: '+91 80 2558 9900',
    gstNumber: '29AABCF4321G1Z6',
    city: 'Bengaluru',
    state: 'Karnataka',
    category: 'Furniture',
    rating: '4.8',
    accountNumber: '332211009988',
    ifscCode: 'KKBK0000456',
    bankName: 'Kotak Mahindra Bank, MG Road',
    upiVpa: 'furnitureworld@kotak',
  },
]

function SupplierOperationsPage({ session }) {
  const isSupplier = session?.role === 'SUPPLIER'
  const [activeTab, setActiveTab] = useState('ORDERS') // ORDERS, INVOICES, PRODUCTS
  const [suppliers, setSuppliers] = useState(fallbackSuppliers)
  const [selectedSupplierId, setSelectedSupplierId] = useState('1')
  const [orders, setOrders] = useState([])
  const [invoices, setInvoices] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // Edit tracking modal state
  const [editingOrder, setEditingOrder] = useState(null)
  const [trackingForm, setTrackingForm] = useState({
    status: 'DISPATCHED',
    carrierName: 'BlueDart Express',
    trackingNumber: 'TRK-BD-2026-9901',
    location: 'Bengaluru Central Dispatch Hub',
    eta: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    note: 'Consignment packaged, sealed, and handed over to BlueDart courier.',
  })

  // Add Product modal state
  const [showAddProductModal, setShowAddProductModal] = useState(false)
  const [newProduct, setNewProduct] = useState({
    productName: '',
    brand: '',
    price: '',
    categoryName: 'Laptops',
    description: '',
    stock: 50,
  })

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const [supplierData, orderData, invoiceData, productData] = await Promise.allSettled([
        getSuppliers(),
        getPurchaseOrders(),
        getInvoices(),
        getProducts(),
      ])

      let mergedSuppliers = fallbackSuppliers
      if (supplierData.status === 'fulfilled' && Array.isArray(supplierData.value) && supplierData.value.length > 0) {
        mergedSuppliers = [
          ...supplierData.value.map((s) => ({
            ...s,
            category: s.category || getSupplierByCategoryAndItem(s.supplierName, s.supplierName).category,
            accountNumber: s.accountNumber || `98765432${String(s.supplierId || 1).padStart(4, '0')}`,
            ifscCode: s.ifscCode || 'HDFC0001234',
            upiVpa: s.upiVpa || s.email,
          })),
          ...fallbackSuppliers.filter((fs) => !supplierData.value.some((s) => s.email?.toLowerCase() === fs.email.toLowerCase())),
        ]
      }
      setSuppliers(mergedSuppliers)

      // Find matching supplier based on logged-in session
      let targetSupplierId = '1'
      if (session?.email) {
        const found = mergedSuppliers.find(
          (s) => s.email?.toLowerCase() === session.email.toLowerCase() ||
                 s.supplierName?.toLowerCase() === session.fullName?.toLowerCase()
        )
        if (found) targetSupplierId = String(found.supplierId)
      }
      setSelectedSupplierId(targetSupplierId)

      // Merge local approved POs and backend POs
      let storedPos = []
      try {
        storedPos = JSON.parse(localStorage.getItem('eps-approved-pos')) || []
      } catch {
        storedPos = []
      }

      let serverPos = []
      if (orderData.status === 'fulfilled' && Array.isArray(orderData.value)) {
        serverPos = orderData.value
      }

      const seedFallbackOrders = [
        {
          poId: 8,
          poNumber: 'PO-2026-REQ-8',
          supplierId: 7,
          supplierName: 'Furniture World',
          title: 'Conference Table',
          category: 'Furniture',
          quantity: 3,
          unitPrice: 28000,
          grandTotal: 84000,
          status: 'APPROVED',
          orderDate: '2026-09-08',
          expectedDeliveryDate: '2026-09-15',
          tracking: 'BlueDart · Express Logistics Linked',
          trackingNumber: 'TRK-BD-88001',
          carrierName: 'BlueDart Express',
          location: 'Bengaluru MG Road Hub',
        },
        {
          poId: 1,
          poNumber: 'PO-2026-001',
          supplierId: 1,
          supplierName: 'Dell India Pvt Ltd',
          title: 'Dell Latitude 5440 (14-inch Business Laptop)',
          category: 'Laptops',
          quantity: 5,
          unitPrice: 70800,
          grandTotal: 354000,
          status: 'PAID',
          orderDate: '2026-09-01',
          expectedDeliveryDate: '2026-09-10',
          tracking: 'BlueDart · In Transit (Koramangala Hub)',
          trackingNumber: 'TRK-BD-99101',
          carrierName: 'BlueDart Express',
          location: 'Bengaluru Koramangala Hub',
        },
        {
          poId: 2,
          poNumber: 'PO-2026-002',
          supplierId: 8,
          supplierName: 'Logitech India',
          title: 'Logitech MX Master 3S Wireless Mouse',
          category: 'Mouse & Peripherals',
          quantity: 15,
          unitPrice: 7999,
          grandTotal: 119985,
          status: 'APPROVED',
          orderDate: '2026-09-05',
          expectedDeliveryDate: '2026-09-12',
          tracking: 'Packed & Awaiting BlueDart Pickup',
          trackingNumber: 'TRK-LOGI-3301',
          carrierName: 'Delhivery Surface',
          location: 'Whitefield Distribution Facility',
        },
        {
          poId: 3,
          poNumber: 'PO-2026-003',
          supplierId: 2,
          supplierName: 'Microsoft India',
          title: 'Microsoft 365 Enterprise E5 Annual Subscriptions',
          category: 'Software & Cloud',
          quantity: 20,
          unitPrice: 18500,
          grandTotal: 370000,
          status: 'PAID',
          orderDate: '2026-09-02',
          expectedDeliveryDate: '2026-09-04',
          tracking: 'Electronic License Keys Dispatched',
          trackingNumber: 'MS-LIC-2026-EE5',
          carrierName: 'Microsoft Cloud Delivery',
          location: 'Cloud Portal Active',
        },
        {
          poId: 4,
          poNumber: 'PO-2026-004',
          supplierId: 3,
          supplierName: 'Adobe India',
          title: 'Adobe Creative Cloud All Apps Team Seats',
          category: 'Design Software',
          quantity: 10,
          unitPrice: 24000,
          grandTotal: 240000,
          status: 'APPROVED',
          orderDate: '2026-09-06',
          expectedDeliveryDate: '2026-09-08',
          tracking: 'Admin License Portal Sync Pending',
          trackingNumber: 'ADBE-CC-2026',
          carrierName: 'Adobe VIP Direct',
          location: 'VIP Portal',
        },
      ]

      const mergedAllPos = [
        ...storedPos,
        ...seedFallbackOrders.filter((fo) => !storedPos.some((sp) => sp.poId === fo.poId || sp.poNumber === fo.poNumber)),
        ...serverPos.filter((sp) => !storedPos.some((p) => p.poId === sp.poId) && !seedFallbackOrders.some((p) => p.poId === sp.poId)),
      ]
      setOrders(mergedAllPos)

      if (invoiceData.status === 'fulfilled' && Array.isArray(invoiceData.value)) {
        setInvoices(invoiceData.value)
      }

      if (productData.status === 'fulfilled' && Array.isArray(productData.value)) {
        setProducts(productData.value)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [session?.email])

  const activeSupplier = suppliers.find((s) => String(s.supplierId) === String(selectedSupplierId)) || suppliers[0]

  // Filter orders matching active supplier
  const supplierOrders = useMemo(() => {
    if (!activeSupplier) return []
    const normName = activeSupplier.supplierName.toLowerCase()
    const normCat = (activeSupplier.category || '').toLowerCase()
    return orders.filter((o) => {
      const oSup = (o.supplierName || '').toLowerCase()
      const oCat = (o.category || '').toLowerCase()
      const oTitle = (o.title || '').toLowerCase()
      return (
        String(o.supplierId) === String(activeSupplier.supplierId) ||
        oSup.includes(normName) ||
        normName.includes(oSup) ||
        oCat.includes(normCat) ||
        (normCat.includes('laptop') && (oTitle.includes('laptop') || oCat.includes('laptop'))) ||
        (normCat.includes('mouse') && (oTitle.includes('mouse') || oTitle.includes('keyboard'))) ||
        (normCat.includes('furniture') && (oTitle.includes('table') || oTitle.includes('chair')))
      )
    })
  }, [orders, activeSupplier])

  const totalAllocatedValue = supplierOrders.reduce((sum, o) => sum + Number(o.grandTotal || o.amount || 0), 0)
  const settledOrders = supplierOrders.filter((o) => o.status === 'PAID')
  const settledValue = settledOrders.reduce((sum, o) => sum + Number(o.grandTotal || o.amount || 0), 0)
  const pendingDeliveryCount = supplierOrders.filter((o) => o.deliveryState !== 'DELIVERED').length

  // Start Editing Tracking
  const handleOpenTrackingEdit = (order) => {
    setEditingOrder(order)
    setTrackingForm({
      status: order.deliveryState || (order.status === 'PAID' ? 'DISPATCHED' : 'IN_PRODUCTION'),
      carrierName: order.carrierName || 'BlueDart Express',
      trackingNumber: order.trackingNumber || `TRK-BD-${Date.now().toString().slice(-5)}`,
      location: order.location || `${activeSupplier?.city || 'Bengaluru'} Regional Hub`,
      eta: order.expectedDeliveryDate || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      note: order.trackingNote || `Consignment in transit with ${order.carrierName || 'BlueDart'}.`,
    })
  }

  // Save Tracking Update
  const handleSaveTracking = async (e) => {
    e.preventDefault()
    if (!editingOrder) return

    const updatedDeliveryState = trackingForm.status
    const stateObj = deliveryStates.find((s) => s.id === updatedDeliveryState) || deliveryStates[3]
    const fullTrackingText = `${trackingForm.carrierName} · ${stateObj.label} (${trackingForm.location})`

    const updatedOrder = {
      ...editingOrder,
      deliveryState: updatedDeliveryState,
      carrierName: trackingForm.carrierName,
      trackingNumber: trackingForm.trackingNumber,
      location: trackingForm.location,
      expectedDeliveryDate: trackingForm.eta,
      trackingNote: trackingForm.note,
      tracking: fullTrackingText,
    }

    // 1. Update state
    setOrders((current) =>
      current.map((o) =>
        o.poId === editingOrder.poId || o.poNumber === editingOrder.poNumber ? updatedOrder : o
      )
    )

    // 2. Update localStorage so Admin and Checkout also reflect the update
    try {
      const storedPos = JSON.parse(localStorage.getItem('eps-approved-pos')) || []
      const updatedList = storedPos.map((p) =>
        p.poId === editingOrder.poId || p.poNumber === editingOrder.poNumber ? updatedOrder : p
      )
      if (!updatedList.some((p) => p.poId === editingOrder.poId)) {
        updatedList.unshift(updatedOrder)
      }
      localStorage.setItem('eps-approved-pos', JSON.stringify(updatedList))
    } catch {}

    // 3. Update API
    try {
      await updatePurchaseOrderTracking(editingOrder.poId, {
        status: updatedDeliveryState,
        carrierName: trackingForm.carrierName,
        trackingNumber: trackingForm.trackingNumber,
        location: trackingForm.location,
        eta: trackingForm.eta,
        note: trackingForm.note,
      })
    } catch {
      // Optimistic persistence
    }

    setEditingOrder(null)
    setNotice(`Order ${editingOrder.poNumber} updated to "${stateObj.label}" with ${trackingForm.carrierName}!`)
    setTimeout(() => setNotice(''), 6000)
  }

  // Save New Product
  const handleSaveProduct = async (e) => {
    e.preventDefault()
    const productPayload = {
      productName: newProduct.productName,
      brand: newProduct.brand || activeSupplier.supplierName,
      price: Number(newProduct.price),
      supplierId: activeSupplier.supplierId,
      supplierName: activeSupplier.supplierName,
      categoryName: activeSupplier.category || newProduct.categoryName,
      description: newProduct.description,
      status: 'PENDING',
      verified: false,
    }

    try {
      const created = await createProduct(productPayload)
      setProducts((current) => [...current, created || productPayload])
    } catch {
      setProducts((current) => [...current, { ...productPayload, productId: Date.now() }])
    }

    setShowAddProductModal(false)
    setNotice(`Product "${newProduct.productName}" added to catalog and submitted for Admin verification!`)
    setNewProduct({
      productName: '',
      brand: '',
      price: '',
      categoryName: activeSupplier.category || 'Laptops',
      description: '',
      stock: 50,
    })
    setTimeout(() => setNotice(''), 6000)
  }

  return (
    <div className="supplier-ops-page">
      {/* Top Heading */}
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill" style={{ background: '#eaf4ed', color: '#164837', borderColor: '#c2decb' }}>
            <Building2 size={14} />
            <span>Supplier Portal · {activeSupplier?.category || 'Vendor Partner'}</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>Supplier Order Fulfillment & Dispatch Hub</h1>
          <p>
            Manage purchase orders, live BlueDart dispatch tracking, delivery milestones, and invoice payout settlements.
          </p>
        </div>
        <div className="heading-actions">
          <button className="quiet-button" type="button" onClick={loadData} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} /> Refresh Live Orders
          </button>
          <button className="primary-button" type="button" onClick={() => setShowAddProductModal(true)}>
            <Plus size={16} /> Add Catalog Product
          </button>
        </div>
      </div>

      {/* Notice Banner */}
      {notice && (
        <div className="success-banner">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      {/* Supplier Selector (For Multi-Supplier Testing / Viewing) */}
      <div className="supplier-tab-switch-bar">
        <span className="switch-label">Select Active Vendor Profile:</span>
        <div className="supplier-pill-buttons">
          {suppliers.map((s) => (
            <button
              key={s.supplierId}
              type="button"
              className={`vendor-select-pill ${String(s.supplierId) === String(selectedSupplierId) ? 'active' : ''}`}
              onClick={() => setSelectedSupplierId(String(s.supplierId))}
            >
              <Building2 size={14} />
              <span>{s.supplierName}</span>
              <small>({s.category})</small>
            </button>
          ))}
        </div>
      </div>

      {/* Active Supplier Profile Banner */}
      <section className="supplier-profile-hero-card">
        <div className="supplier-avatar-box">
          <Building2 size={26} />
        </div>
        <div className="supplier-info-meta">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="sku-badge">{activeSupplier.supplierCode || 'SUP-ACTIVE'}</span>
            <h2>{activeSupplier.supplierName}</h2>
            <span className="rating-badge-star">★ {activeSupplier.rating || '4.9'}</span>
          </div>
          <p className="supplier-sub">
            {activeSupplier.beneficiaryName} · {activeSupplier.city}, {activeSupplier.state} · Category: <strong>{activeSupplier.category}</strong>
          </p>
          <div className="supplier-bank-pill-row">
            <span>Bank: <strong>{activeSupplier.bankName}</strong></span>
            <span>A/C: <strong style={{ fontFamily: 'monospace' }}>{activeSupplier.accountNumber}</strong></span>
            <span>IFSC: <strong style={{ fontFamily: 'monospace' }}>{activeSupplier.ifscCode}</strong></span>
            <span>UPI: <strong style={{ color: '#164837' }}>{activeSupplier.upiVpa}</strong></span>
          </div>
        </div>
        <div className="supplier-status-col">
          <span className="status-badge-verified">
            <ShieldCheck size={14} /> Verified Vendor
          </span>
          <small>GSTIN: {activeSupplier.gstNumber || '29AACCD1234F1Z5'}</small>
        </div>
      </section>

      {/* KPI Overview Cards */}
      <div className="kpi-grid supplier-kpi-grid">
        <article>
          <span className="kpi-label">Allocated Purchase Orders</span>
          <strong>{supplierOrders.length}</strong>
          <small><Package size={13} /> Active PO Pipeline</small>
        </article>
        <article>
          <span className="kpi-label">Total Allocated Spend</span>
          <strong>{money(totalAllocatedValue)}</strong>
          <small><Sparkles size={13} /> Contracted Gross Value</small>
        </article>
        <article>
          <span className="kpi-label">Settled Payouts from Admin</span>
          <strong style={{ color: '#17483c' }}>{money(settledValue)}</strong>
          <small><CheckCircle2 size={13} /> {settledOrders.length} Orders Settled via UPI/Bank</small>
        </article>
        <article>
          <span className="kpi-label">Active Dispatches</span>
          <strong className="amber-text">{pendingDeliveryCount}</strong>
          <small><Truck size={13} /> BlueDart Logistics Tracked</small>
        </article>
      </div>

      {/* Main Tabs Navigation */}
      <div className="filter-row" style={{ alignItems: 'center', marginTop: '24px' }}>
        <div className="tab-pill-group">
          <button
            className={`tab-pill ${activeTab === 'ORDERS' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveTab('ORDERS')}
          >
            <Package size={15} /> Allocated Orders & Dispatches ({supplierOrders.length})
          </button>
          <button
            className={`tab-pill ${activeTab === 'INVOICES' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveTab('INVOICES')}
          >
            <CreditCard size={15} /> Invoices & Settlement History ({settledOrders.length})
          </button>
          <button
            className={`tab-pill ${activeTab === 'PRODUCTS' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveTab('PRODUCTS')}
          >
            <ShoppingBag size={15} /> Vendor Product Catalog
          </button>
        </div>
      </div>

      {/* TAB 1: ALLOCATED ORDERS & DISPATCH OPERATIONS */}
      {activeTab === 'ORDERS' && (
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Order Fulfillment Engine</p>
              <h2>Allocated Purchase Orders for {activeSupplier.supplierName}</h2>
            </div>
            <small style={{ color: '#688277' }}>
              Update logistics status to notify Admin & Requisitioner in real-time.
            </small>
          </div>

          {supplierOrders.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px', textAlign: 'center' }}>
              <Package size={36} style={{ color: '#7a8c82', margin: '0 auto 10px' }} />
              <h3>No purchase orders allocated yet</h3>
              <p style={{ color: '#60796d', fontSize: '13px' }}>
                When Admin approves requisitions in <strong>{activeSupplier.category}</strong>, purchase orders will automatically appear here.
              </p>
            </div>
          ) : (
            <div className="supplier-orders-feed">
              {supplierOrders.map((order) => {
                const isPaid = order.status === 'PAID'
                const deliveryObj = deliveryStates.find((s) => s.id === order.deliveryState) || (isPaid ? deliveryStates[3] : deliveryStates[0])

                return (
                  <article className="supplier-order-box" key={order.poId || order.poNumber}>
                    <div className="order-box-top">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong className="po-title-num">{order.poNumber || `PO-2026-${order.poId}`}</strong>
                          <span className={`payment-pill ${isPaid ? 'paid' : 'pending'}`}>
                            {isPaid ? <Check size={12} /> : <Clock size={12} />}
                            {isPaid ? 'PAID by Admin' : 'Awaiting Admin Payout'}
                          </span>
                        </div>
                        <small style={{ color: '#657e72', display: 'block', marginTop: '2px' }}>
                          Order Date: {dateFormatted(order.orderDate)} · Required: {dateFormatted(order.expectedDeliveryDate)}
                        </small>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span className="order-amount-display">{money(order.grandTotal || order.amount)}</span>
                        <small style={{ display: 'block', color: '#688277' }}>
                          Qty: {order.quantity || 1} units
                        </small>
                      </div>
                    </div>

                    {/* Product Specs */}
                    <div className="order-product-strip">
                      <div className="prod-badge">
                        <ShoppingBag size={14} />
                        <strong>{order.title || `${activeSupplier.category} Item`}</strong>
                      </div>
                      <span className="prod-cat-tag">{order.category || activeSupplier.category}</span>
                    </div>

                    {/* Live Logistics Timeline & Update Section */}
                    <div className="logistics-status-bar">
                      <div className="logistics-current-info">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Truck size={17} style={{ color: deliveryObj.color }} />
                          <div>
                            <strong style={{ color: deliveryObj.color, fontSize: '13px' }}>
                              {order.tracking || `${order.carrierName || 'BlueDart Express'} · ${deliveryObj.label}`}
                            </strong>
                            <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#5b7367' }}>
                              Carrier: <strong>{order.carrierName || 'BlueDart Express'}</strong> · AWB Tracking: <code>{order.trackingNumber || 'TRK-BD-2026'}</code> · Hub: {order.location || activeSupplier.city}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="logistics-action-btns">
                        <button
                          className="primary-button sm-button"
                          type="button"
                          onClick={() => handleOpenTrackingEdit(order)}
                        >
                          <Edit3 size={13} /> Update Dispatch Status
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: INVOICES & SETTLEMENT HISTORY */}
      {activeTab === 'INVOICES' && (
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Financial Ledger</p>
              <h2>Disbursement Receipts & Invoices for {activeSupplier.supplierName}</h2>
            </div>
          </div>

          <div className="verification-table">
            <div className="v-table-head" style={{ gridTemplateColumns: '1.2fr 1.2fr 1.2fr 1fr 1fr' }}>
              <span>Invoice / Settlement #</span>
              <span>Linked PO Number</span>
              <span>Disbursement Channel</span>
              <span>Settled Amount</span>
              <span>Status</span>
            </div>

            {supplierOrders.map((order, idx) => {
              const isPaid = order.status === 'PAID'
              return (
                <div
                  className="v-table-row"
                  key={order.poId || idx}
                  style={{ gridTemplateColumns: '1.2fr 1.2fr 1.2fr 1fr 1fr' }}
                >
                  <div>
                    <strong>INV-2026-00{idx + 1}</strong>
                    <small>{dateFormatted(order.orderDate)}</small>
                  </div>
                  <div>
                    <strong>{order.poNumber || `PO-2026-${order.poId}`}</strong>
                    <small>{order.title || activeSupplier.category}</small>
                  </div>
                  <div>
                    <span style={{ fontSize: '12px', color: '#164837', fontWeight: 600 }}>
                      {isPaid ? 'Instant Corporate UPI / Card' : 'Pending Admin Disbursement'}
                    </span>
                    <small style={{ display: 'block', color: '#688277' }}>
                      Beneficiary: {activeSupplier.upiVpa}
                    </small>
                  </div>
                  <strong>{money(order.grandTotal || order.amount)}</strong>
                  <div>
                    <span className={`payment-pill ${isPaid ? 'paid' : 'pending'}`}>
                      {isPaid ? 'SETTLED' : 'PENDING'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* TAB 3: VENDOR PRODUCT CATALOG */}
      {activeTab === 'PRODUCTS' && (
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Inventory Management</p>
              <h2>Products Supplied by {activeSupplier.supplierName}</h2>
            </div>
            <button className="primary-button" type="button" onClick={() => setShowAddProductModal(true)}>
              <Plus size={16} /> Add Product to Catalog
            </button>
          </div>

          <div className="vendor-products-grid">
            {products
              .filter(
                (p) =>
                  String(p.supplierId) === String(activeSupplier.supplierId) ||
                  p.supplierName?.toLowerCase() === activeSupplier.supplierName.toLowerCase() ||
                  p.categoryName?.toLowerCase() === activeSupplier.category?.toLowerCase()
              )
              .map((prod) => (
                <div className="vendor-product-card" key={prod.productId || prod.id}>
                  <div className="vp-header">
                    <span className="category-tag">{prod.categoryName || activeSupplier.category}</span>
                    <span className="stock-tag in-stock">● In Stock (50+)</span>
                  </div>
                  <h4>{prod.productName}</h4>
                  <p className="vp-brand">{prod.brand || activeSupplier.supplierName}</p>
                  <p className="vp-desc">{prod.description || 'Enterprise grade procurement hardware & software license.'}</p>
                  <div className="vp-footer">
                    <strong>{money(prod.price)}</strong>
                    <span className="status-verified-pill">Verified</span>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDIT DISPATCH & TRACKING STATUS                                    */}
      {/* ========================================================================= */}
      {editingOrder && (
        <div className="modal-backdrop">
          <div className="modal-dialog tracking-modal-dialog">
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div className="payout-icon-pill" style={{ background: '#eaf4ed', color: '#164837' }}>
                  <Truck size={18} />
                </div>
                <div>
                  <h2>Update Logistics & Dispatch Status</h2>
                  <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#688277' }}>
                    Purchase Order: <strong>{editingOrder.poNumber || `PO #${editingOrder.poId}`}</strong> · {editingOrder.title}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setEditingOrder(null)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTracking} className="payout-modal-body">
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#2a443b', marginBottom: '6px' }}>
                  Select Delivery Milestone:
                </label>
                <div className="delivery-status-selector-grid">
                  {deliveryStates.map((ds) => (
                    <button
                      key={ds.id}
                      type="button"
                      className={`ds-pill-btn ${trackingForm.status === ds.id ? 'active' : ''}`}
                      onClick={() => setTrackingForm({ ...trackingForm, status: ds.id })}
                    >
                      <span className="dot" style={{ background: ds.color }} />
                      {ds.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                    Logistics Courier / Carrier
                  </label>
                  <input
                    type="text"
                    value={trackingForm.carrierName}
                    onChange={(e) => setTrackingForm({ ...trackingForm, carrierName: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                    AWB / Tracking Number
                  </label>
                  <input
                    type="text"
                    value={trackingForm.trackingNumber}
                    onChange={(e) => setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2', fontFamily: 'monospace' }}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                    Current Dispatch Hub / Location
                  </label>
                  <input
                    type="text"
                    value={trackingForm.location}
                    onChange={(e) => setTrackingForm({ ...trackingForm, location: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                    Estimated Delivery Date
                  </label>
                  <input
                    type="date"
                    value={trackingForm.eta}
                    onChange={(e) => setTrackingForm({ ...trackingForm, eta: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2' }}
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                  Shipment Notes / Manifest Details
                </label>
                <textarea
                  rows={2}
                  value={trackingForm.note}
                  onChange={(e) => setTrackingForm({ ...trackingForm, note: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2' }}
                />
              </div>

              <div className="modal-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setEditingOrder(null)}
                >
                  Cancel
                </button>
                <button
                  className="primary-button"
                  type="submit"
                >
                  Save Dispatch Updates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD PRODUCT TO CATALOG                                             */}
      {/* ========================================================================= */}
      {showAddProductModal && (
        <div className="modal-backdrop">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2>Add Product to Vendor Catalog</h2>
              <button type="button" onClick={() => setShowAddProductModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="payout-modal-body">
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                  Product Title / Model Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dell Latitude 7440 or Logitech MX Master 3S"
                  value={newProduct.productName}
                  onChange={(e) => setNewProduct({ ...newProduct, productName: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2' }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                    Brand / Manufacturer
                  </label>
                  <input
                    type="text"
                    defaultValue={activeSupplier.supplierName}
                    onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                    Unit Price (INR)
                  </label>
                  <input
                    type="number"
                    placeholder="75000"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2' }}
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#3a5448', marginBottom: '4px' }}>
                  Description & Specifications
                </label>
                <textarea
                  rows={3}
                  placeholder="Specifications, warranty, and compatibility details..."
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cedcd2' }}
                  required
                />
              </div>

              <div className="modal-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="primary-button"
                  type="submit"
                >
                  Submit for Admin Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default SupplierOperationsPage
