import LoadingSkeleton from '../../components/common/LoadingSkeleton'
import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  FileText,
  Package,
  RefreshCw,
  Truck,
  Upload,
  X,
} from 'lucide-react'
import StatusBadge from '../../components/procurement/StatusBadge'
import {
  createInvoice,
  getInvoices,
  getPurchaseOrders,
  getSupplierDashboard,
  respondToPurchaseOrder,
  updatePurchaseOrderTracking,
  uploadStorageFile,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))
const dateFormatted = (value) => (value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value)) : 'TBD')
const defaultEtaString = (days = 3) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10)

const SHIPMENT_MILESTONES = [
  { id: 'ACCEPTED', label: 'Accepted' },
  { id: 'PACKED', label: 'Packed' },
  { id: 'DISPATCHED', label: 'Dispatched' },
  { id: 'DELIVERED', label: 'Delivered' },
]

function SupplierOperationsPage({ session }) {
  const [activeTab, setActiveTab] = useState('ORDERS') // ORDERS, INVOICES
  const [summary, setSummary] = useState(null)
  const [orders, setOrders] = useState([])
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // Tracking modal state
  const [trackingOrder, setTrackingOrder] = useState(null)
  const [trackingForm, setTrackingForm] = useState({
    status: 'DISPATCHED',
    carrierName: 'BlueDart Express',
    trackingNumber: 'BD-77821',
    location: 'Bengaluru Dispatch Hub',
    eta: '',
    note: 'Consignment dispatched.',
  })
  const [reloadTick, setReloadTick] = useState(0)

  // Propose date modal
  const [dateOrder, setDateOrder] = useState(null)
  const [proposedDate, setProposedDate] = useState('')
  const [responseNote, setResponseNote] = useState('')

  // Invoice upload modal
  const [invoiceBusy, setInvoiceBusy] = useState(false)
  const [invoiceOrder, setInvoiceOrder] = useState(null)
  const [invForm, setInvForm] = useState({
    invoiceNumber: '',
    invoiceDate: new Date().toISOString().slice(0, 10),
    totalAmount: '',
    qtyInvoiced: 10,
    pdfFileKey: '',
    pdfFileName: '',
  })

  const supplierId = session?.supplierId || session?.userId || 1

  const loadData = () => setReloadTick((t) => t + 1)

  useEffect(() => {
    let active = true
    Promise.all([
      getSupplierDashboard(supplierId).catch(() => null),
      getPurchaseOrders().catch(() => []),
      getInvoices().catch(() => []),
    ])
      .then(([sumData, poData, invData]) => {
        if (!active) return
        setSummary(sumData)
        setOrders(Array.isArray(poData) ? poData : [])
        setInvoices(Array.isArray(invData) ? invData : [])
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'Unable to load supplier POs.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [supplierId, reloadTick])

  const handlePoResponse = async (po, action, dateVal = null, noteVal = '') => {
    setError('')
    try {
      await respondToPurchaseOrder(po.poId, {
        action,
        proposedDeliveryDate: dateVal,
        note: noteVal,
      })
      setNotice(`Purchase Order ${po.poNumber}: recorded ${action}.`)
      setDateOrder(null)
      loadData()
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to submit PO response.')
    }
  }

  const handleSaveTracking = async (e) => {
    e.preventDefault()
    if (!trackingOrder) return
    setError('')
    try {
      await updatePurchaseOrderTracking(trackingOrder.poId, {
        status: trackingForm.status,
        carrierName: trackingForm.carrierName,
        trackingNumber: trackingForm.trackingNumber,
        location: trackingForm.location,
        eta: trackingForm.eta ? `${trackingForm.eta}T14:00:00` : null,
        note: trackingForm.note,
      })
      setNotice(`Shipment milestone updated for ${trackingOrder.poNumber} (${trackingForm.status} · ${trackingForm.trackingNumber}).`)
      setTrackingOrder(null)
      loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update tracking.')
    }
  }

  const handlePdfSelect = async (e) => {
    const input = e.target
    const file = input.files?.[0]
    setInvForm((f) => ({ ...f, pdfFileKey: '', pdfFileName: '' }))
    if (!file) return
    setInvoiceBusy(true)
    setError('')
    try {
      const key = await uploadStorageFile(`invoices/${Date.now()}-${file.name}`, file)
      setInvForm((f) => ({ ...f, pdfFileKey: key, pdfFileName: file.name }))
    } catch (err) {
      input.value = ''
      setError(err.response?.data?.message || err.message || 'Invoice PDF upload failed.')
    } finally {
      setInvoiceBusy(false)
    }
  }

  const openInvoiceUpload = (po) => {
    setInvoiceOrder(po)
    const orderedQty = (po.items || []).reduce((s, it) => s + Number(it.quantity || 0), 0) || 10
    setInvForm({
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(5500 + Math.random() * 400)}`,
      invoiceDate: new Date().toISOString().slice(0, 10),
      totalAmount: String(po.grandTotal || ''),
      qtyInvoiced: orderedQty,
      pdfFileKey: '',
      pdfFileName: '',
    })
  }

  const submitInvoice = async (e) => {
    e.preventDefault()
    if (!invoiceOrder || invoiceBusy) return
    setInvoiceBusy(true)
    setError('')
    const total = Number(invForm.totalAmount || 0)
    const subtotal = Math.round((total / 1.18) * 100) / 100
    const tax = Math.round((total - subtotal) * 100) / 100
    try {
      const saved = await createInvoice({
        supplierId,
        purchaseOrderId: invoiceOrder.poId,
        invoiceNumber: invForm.invoiceNumber.trim(),
        invoiceDate: invForm.invoiceDate,
        subtotal,
        tax,
        discount: 0,
        totalAmount: total,
        qtyInvoiced: Number(invForm.qtyInvoiced || 1),
        pdfFileKey: invForm.pdfFileKey || null,
        pdfFileName: invForm.pdfFileName || null,
        status: 'PENDING',
      })
      setNotice(`Invoice ${saved.invoiceNumber} uploaded and linked to ${invoiceOrder.poNumber}.`)
      setInvoiceOrder(null)
      loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to upload invoice.')
    } finally {
      setInvoiceBusy(false)
    }
  }

  if (loading) return <LoadingSkeleton label="Loading supplier orders" />

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><Package size={14} /> Supplier Portal · {summary?.supplierName || session?.fullName}</span>
          <h1 style={{ marginTop: '8px' }}>Incoming Purchase Orders, Shipments &amp; Invoices</h1>
          <p>Isolated vendor workspace: view only POs addressed to your organization, confirm schedules, update dispatch milestones, and upload invoices.</p>
        </div>
        <div className="tab-pill-group">
          <button type="button" className={`tab-pill ${activeTab === 'ORDERS' ? 'active' : ''}`} onClick={() => setActiveTab('ORDERS')}>
            Incoming POs ({orders.length})
          </button>
          <button type="button" className={`tab-pill ${activeTab === 'INVOICES' ? 'active' : ''}`} onClick={() => setActiveTab('INVOICES')}>
            Uploaded Invoices ({invoices.length})
          </button>
        </div>
      </div>

      {notice && <div className="success-banner"><CheckCircle2 size={16} /><span>{notice}</span></div>}
      {error && <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>}

      <div className="kpi-grid">
        <article><span className="kpi-label">Your POs</span><strong>{summary?.allocatedOrders ?? orders.length}</strong><small>{summary?.pendingResponseOrders ?? 0} awaiting response</small></article>
        <article><span className="kpi-label">Settled POs</span><strong style={{ color: '#15803D' }}>{summary?.settledOrders ?? 0}</strong><small>Paid via Finance</small></article>
        <article><span className="kpi-label">Gross Order Value</span><strong>{money(summary?.grossRevenue ?? 0)}</strong><small>{summary?.invoicesSubmitted ?? invoices.length} invoices uploaded</small></article>
        <article><span className="kpi-label">On-Time Delivery</span><strong>{summary?.onTimeDeliveryPct ?? 96}%</strong><small>Rejection rate {summary?.rejectionRatePct ?? 1.2}%</small></article>
      </div>

      {activeTab === 'ORDERS' && (
        <section className="content-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">Vendor Queue</p><h2>Purchase Orders Addressed to You</h2></div>
            <button type="button" className="quiet-button" onClick={loadData}><RefreshCw size={14} /> Refresh</button>
          </div>
          {orders.length === 0 ? (
            <p className="muted-copy">No purchase orders assigned to your supplier account yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr><th>PO Number</th><th>Items</th><th>Deliver By</th><th>Amount</th><th>Response / Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {orders.map((po) => {
                    const itemDesc = (po.items || []).map((it) => `${it.quantity} × ${it.productName || 'Item'}`).join(', ') || 'Enterprise Order'
                    return (
                      <tr key={po.poId}>
                        <td className="mono"><strong>{po.poNumber}</strong><small style={{ display: 'block', color: 'var(--muted)' }}>{po.paymentTerms || 'Net 30'}</small></td>
                        <td>{itemDesc}</td>
                        <td>{dateFormatted(po.expectedDeliveryDate)}</td>
                        <td><strong>{money(po.grandTotal)}</strong></td>
                        <td>
                          <StatusBadge status={po.status} />
                          <small style={{ display: 'block', color: 'var(--muted)' }}>Vendor: {po.supplierResponseStatus || 'PENDING'}</small>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {(po.supplierResponseStatus === 'PENDING' || !po.supplierResponseStatus) && (
                              <>
                                <button type="button" className="primary-button sm-button" onClick={() => handlePoResponse(po, 'ACCEPT')}>
                                  <Check size={13} /> Accept
                                </button>
                                <button type="button" className="quiet-button sm-button" onClick={() => { setDateOrder(po); setProposedDate(po.expectedDeliveryDate || '') }}>
                                  <Calendar size={13} /> Propose Date
                                </button>
                                <button type="button" className="quiet-button sm-button reject-btn" onClick={() => handlePoResponse(po, 'REJECT', null, 'Unable to fulfill')}>
                                  <X size={13} /> Reject
                                </button>
                              </>
                            )}
                            {po.status !== 'REJECTED' && (
                              <>
                                <button type="button" className="quiet-button sm-button" onClick={() => { setTrackingOrder(po); setTrackingForm((f) => ({ ...f, eta: f.eta || defaultEtaString(3) })) }}>
                                  <Truck size={13} /> Shipment Update
                                </button>
                                <button type="button" className="quiet-button sm-button" onClick={() => openInvoiceUpload(po)}>
                                  <Upload size={13} /> Upload Invoice
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'INVOICES' && (
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Submitted Billing</p><h2>Your Uploaded Invoices</h2></div></div>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead><tr><th>Invoice #</th><th>PO #</th><th>Date</th><th>Amount</th><th>PDF</th><th>Match Status</th><th>Payment</th></tr></thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.invoiceId}>
                    <td className="mono"><strong>{inv.invoiceNumber}</strong></td>
                    <td className="mono">{inv.poNumber}</td>
                    <td>{inv.invoiceDate}</td>
                    <td><strong>{money(inv.totalAmount)}</strong></td>
                    <td><small><FileText size={13} style={{ display: 'inline' }} /> {inv.pdfFileName || 'No PDF'}{inv.pdfFileName && !inv.pdfFileKey && ' (filename only)'}</small></td>
                    <td><span className="soft-pill">{inv.matchStatus || 'PENDING'}</span></td>
                    <td><StatusBadge status={inv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {dateOrder && (
        <div className="eps-modal-backdrop" onClick={() => setDateOrder(null)}>
          <div className="eps-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Propose New Delivery Date · {dateOrder.poNumber}</h2>
            <form onSubmit={(e) => { e.preventDefault(); handlePoResponse(dateOrder, 'PROPOSE_DATE', proposedDate, responseNote) }} style={{ display: 'grid', gap: '10px', marginTop: '12px' }}>
              <label>New Proposed Date<input type="date" className="form-control" value={proposedDate} onChange={(e) => setProposedDate(e.target.value)} required /></label>
              <label>Note<input className="form-control" placeholder="Reason for schedule adjustment" value={responseNote} onChange={(e) => setResponseNote(e.target.value)} /></label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="primary-button">Submit Date Proposal</button>
                <button type="button" className="quiet-button" onClick={() => setDateOrder(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {trackingOrder && (
        <div className="eps-modal-backdrop" onClick={() => setTrackingOrder(null)}>
          <div className="eps-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Shipment Milestones · {trackingOrder.poNumber}</h2>
            <form onSubmit={handleSaveTracking} style={{ display: 'grid', gap: '10px', marginTop: '12px' }}>
              <label>
                Milestone Stage
                <select className="form-select" value={trackingForm.status} onChange={(e) => setTrackingForm({ ...trackingForm, status: e.target.value })}>
                  {SHIPMENT_MILESTONES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </label>
              <label>Carrier<input className="form-control" value={trackingForm.carrierName} onChange={(e) => setTrackingForm({ ...trackingForm, carrierName: e.target.value })} required /></label>
              <label>Tracking Number<input className="form-control" value={trackingForm.trackingNumber} onChange={(e) => setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })} required /></label>
              <label>Current Hub / Location<input className="form-control" value={trackingForm.location} onChange={(e) => setTrackingForm({ ...trackingForm, location: e.target.value })} /></label>
              <label>ETA<input type="date" className="form-control" value={trackingForm.eta} onChange={(e) => setTrackingForm({ ...trackingForm, eta: e.target.value })} /></label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="primary-button">Update Tracking</button>
                <button type="button" className="quiet-button" onClick={() => setTrackingOrder(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {invoiceOrder && (
        <div className="eps-modal-backdrop" onClick={() => !invoiceBusy && setInvoiceOrder(null)}>
          <div className="eps-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Upload Invoice · {invoiceOrder.poNumber}</h2>
            <form onSubmit={submitInvoice} style={{ display: 'grid', gap: '10px', marginTop: '12px' }}>
              <label>Invoice Number<input className="form-control" value={invForm.invoiceNumber} onChange={(e) => setInvForm({ ...invForm, invoiceNumber: e.target.value })} required /></label>
              <label>Invoice Date<input type="date" className="form-control" value={invForm.invoiceDate} onChange={(e) => setInvForm({ ...invForm, invoiceDate: e.target.value })} required /></label>
              <label>Total Amount (INR)<input type="number" step="0.01" className="form-control" value={invForm.totalAmount} onChange={(e) => setInvForm({ ...invForm, totalAmount: e.target.value })} required /></label>
              <label>Quantity Billed<input type="number" min="1" className="form-control" value={invForm.qtyInvoiced} onChange={(e) => setInvForm({ ...invForm, qtyInvoiced: e.target.value })} required /></label>
              <label>Invoice PDF (S3 Storage)<input type="file" accept=".pdf" className="form-control" disabled={invoiceBusy} onChange={handlePdfSelect} /></label>
              {error && <p role="alert">{error}</p>}
              {invForm.pdfFileName && !invForm.pdfFileKey && <small>Storage unavailable. Only the filename will be saved.</small>}
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="primary-button" disabled={invoiceBusy}>Submit Invoice to Finance</button>
                <button type="button" className="quiet-button" onClick={() => !invoiceBusy && setInvoiceOrder(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default SupplierOperationsPage
