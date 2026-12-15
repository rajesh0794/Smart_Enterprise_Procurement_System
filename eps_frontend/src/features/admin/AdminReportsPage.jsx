import { useState } from 'react'
import { Building2, CheckCircle2, CreditCard, Download, Eye, FileSpreadsheet, Layers, Package, ShieldCheck, ShoppingCart, Truck, Users, X } from 'lucide-react'
import { downloadAdminReportCsv } from '../../services/authApi'

const datasets = [
  {
    id: 'products',
    title: 'Products Master Dataset',
    icon: Package,
    description: 'Catalog products, SKUs, brands, pricing, stock thresholds, and verification status.',
    endpoint: '/api/admin/reports/products/download',
    badge: 'Postman 5.5',
    columns: ['productId', 'sku', 'productName', 'brand', 'unit', 'price', 'status', 'minimumStock', 'reorderLevel', 'verified'],
    sampleCount: '24 items',
  },
  {
    id: 'suppliers',
    title: 'Suppliers Directory Dataset',
    icon: Truck,
    description: 'Registered vendor partners, locations (Chennai, Bengaluru, Mumbai), contact info, and supplier performance ratings.',
    endpoint: '/api/admin/reports/suppliers/download',
    badge: 'Postman 5.6',
    columns: ['supplierId', 'supplierCode', 'supplierName', 'email', 'phone', 'city', 'state', 'country', 'rating', 'status'],
    sampleCount: '8 suppliers',
  },
  {
    id: 'organizations',
    title: 'Organizations & Entities Dataset',
    icon: Building2,
    description: 'Corporate organizational hierarchies, entity codes (ABC001, EPS001), and branch addresses.',
    endpoint: '/api/admin/reports/organizations/download',
    badge: 'Postman 5.7',
    columns: ['organizationId', 'organizationCode', 'organizationName', 'email', 'phone', 'city', 'state', 'country', 'status'],
    sampleCount: '2 organizations',
  },
  {
    id: 'carts',
    title: 'Active Carts & Line Items',
    icon: ShoppingCart,
    description: 'Employee procurement shopping carts, user IDs, cart items, line quantities, and line totals.',
    endpoint: '/api/admin/reports/carts/download',
    badge: 'Postman 5.8',
    columns: ['cartId', 'userId', 'cartStatus', 'cartItemId', 'productId', 'quantity', 'unitPrice', 'lineTotal'],
    sampleCount: '12 cart items',
  },
  {
    id: 'purchase-orders',
    title: 'Purchase Orders Register',
    icon: FileSpreadsheet,
    description: 'Complete PO ledger, order dates, delivery ETAs, suppliers, grand totals, and approval states.',
    endpoint: '/api/admin/reports/purchase-orders/download',
    badge: 'Postman 5.9',
    columns: ['poId', 'poNumber', 'supplierId', 'orderDate', 'expectedDeliveryDate', 'totalAmount', 'taxAmount', 'discount', 'grandTotal', 'status'],
    sampleCount: '16 purchase orders',
  },
  {
    id: 'invoices',
    title: 'Invoices & Billing Register',
    icon: Layers,
    description: 'Vendor invoices, invoice dates, PO associations, subtotal, tax calculation, and settlement status.',
    endpoint: '/api/admin/reports/invoices/download',
    badge: 'Postman 5.10',
    columns: ['invoiceId', 'invoiceNumber', 'supplierId', 'purchaseOrderId', 'invoiceDate', 'subtotal', 'tax', 'discount', 'totalAmount', 'status'],
    sampleCount: '14 invoices',
  },
  {
    id: 'payments',
    title: 'Payment Gateway Transactions',
    icon: CreditCard,
    description: 'UPI and Corporate NEFT transactions, OTP verification references, settled amounts, and bank remarks.',
    endpoint: '/api/admin/reports/payments/download',
    badge: 'Postman 5.11',
    columns: ['paymentId', 'invoiceId', 'paymentReference', 'paymentMethod', 'paymentDate', 'amount', 'paymentStatus', 'remarks'],
    sampleCount: '18 transactions',
  },
  {
    id: 'users',
    title: 'System Users & Roles Directory',
    icon: Users,
    description: 'User accounts, role assignments (ADMIN, EMPLOYEE), employee codes, and activity audit stamps.',
    endpoint: '/api/admin/reports/users/download',
    badge: 'Postman Master',
    columns: ['userId', 'employeeCode', 'firstName', 'lastName', 'email', 'phone', 'status', 'organizationId', 'roleId', 'createdAt'],
    sampleCount: '35 accounts',
  },
]

function AdminReportsPage() {
  const [downloadingId, setDownloadingId] = useState(null)
  const [successBanner, setSuccessBanner] = useState('')
  const [previewDataset, setPreviewDataset] = useState(null)

  const handleDownload = async (datasetId) => {
    setDownloadingId(datasetId)
    try {
      const res = await downloadAdminReportCsv(datasetId)
      setSuccessBanner(`Successfully downloaded ${res.filename}`)
      setTimeout(() => setSuccessBanner(''), 5000)
    } catch {
      setSuccessBanner(`Error exporting ${datasetId}.`)
    } finally {
      setDownloadingId(null)
    }
  }

  const handleDownloadAll = async () => {
    setDownloadingId('ALL')
    for (const ds of datasets) {
      await downloadAdminReportCsv(ds.id)
    }
    setSuccessBanner('Batch exported all 8 system datasets successfully!')
    setDownloadingId(null)
    setTimeout(() => setSuccessBanner(''), 6000)
  }

  return (
    <div className="admin-reports-page">
      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            <ShieldCheck size={14} />
            <span>Postman Section 5: Admin Reports</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>CSV Data Center & Export Hub</h1>
          <p>
            Generate and export production-grade CSV datasets directly from the EPS enterprise database for external audit and analytics.
          </p>
        </div>
        <div className="heading-actions">
          <button
            className="primary-button"
            type="button"
            onClick={handleDownloadAll}
            disabled={downloadingId === 'ALL'}
          >
            <Download size={16} /> {downloadingId === 'ALL' ? 'Exporting All...' : 'Download All 8 Datasets'}
          </button>
        </div>
      </div>

      {/* Success Notification */}
      {successBanner && (
        <div className="success-banner">
          <CheckCircle2 size={18} />
          <span>{successBanner}</span>
          <button type="button" onClick={() => setSuccessBanner('')}><X size={15} /></button>
        </div>
      )}

      {/* Datasets Grid */}
      <div className="reports-grid">
        {datasets.map((dataset) => {
          const Icon = dataset.icon
          const isDownloading = downloadingId === dataset.id
          return (
            <article className="report-card" key={dataset.id}>
              <div className="report-card-header">
                <div className="report-icon-wrap">
                  <Icon size={20} />
                </div>
                <div>
                  <span className="postman-tag">{dataset.badge}</span>
                  <h3>{dataset.title}</h3>
                </div>
              </div>

              <p className="report-card-desc">{dataset.description}</p>

              <div className="report-schema-preview">
                <span className="schema-label">Columns:</span>
                <div className="schema-pill-list">
                  {dataset.columns.slice(0, 5).map((col) => (
                    <span key={col} className="col-pill">{col}</span>
                  ))}
                  {dataset.columns.length > 5 && (
                    <span className="col-pill more">+{dataset.columns.length - 5} more</span>
                  )}
                </div>
              </div>

              <div className="report-card-footer">
                <button
                  className="quiet-button sm-button"
                  type="button"
                  onClick={() => setPreviewDataset(dataset)}
                >
                  <Eye size={14} /> Preview
                </button>
                <button
                  className="primary-button sm-button"
                  type="button"
                  onClick={() => handleDownload(dataset.id)}
                  disabled={isDownloading}
                >
                  <Download size={14} /> {isDownloading ? 'Generating...' : 'Download CSV'}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {/* Preview Modal */}
      {previewDataset && (
        <div className="modal-backdrop">
          <div className="modal-dialog" style={{ maxWidth: '680px' }}>
            <div className="modal-header">
              <div>
                <h2>{previewDataset.title} Schema Preview</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#71645C' }}>{previewDataset.endpoint}</p>
              </div>
              <button type="button" onClick={() => setPreviewDataset(null)}><X size={18} /></button>
            </div>
            <div className="modal-body" style={{ padding: '20px' }}>
              <p style={{ fontSize: '13px', color: '#71645C', marginBottom: '14px' }}>
                This CSV report exports with UTF-8 encoding with BOM for seamless compatibility in Excel, Sheets, and BI tools.
              </p>
              <div className="table-preview-scroll">
                <table className="schema-table">
                  <thead>
                    <tr>
                      <th>Column Index</th>
                      <th>Header Field Name</th>
                      <th>Data Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewDataset.columns.map((col, idx) => (
                      <tr key={col}>
                        <td>0{idx + 1}</td>
                        <td><code>{col}</code></td>
                        <td>{col.toLowerCase().includes('date') ? 'ISO Timestamp' : col.toLowerCase().includes('id') ? 'Long / Key' : col.toLowerCase().includes('amount') || col.toLowerCase().includes('price') ? 'Decimal (INR)' : 'String'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="modal-actions" style={{ padding: '16px 20px', borderTop: '1px solid #EADDD0' }}>
              <button className="secondary-button" type="button" onClick={() => setPreviewDataset(null)}>
                Close Preview
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  handleDownload(previewDataset.id)
                  setPreviewDataset(null)
                }}
              >
                <Download size={15} /> Download {previewDataset.title}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminReportsPage
