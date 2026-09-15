import { useState } from 'react'
import { Check, CheckCircle2, ChevronRight, Clock, CreditCard, Download, FileText, Filter, RefreshCw, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import StatusBadge from '../../components/procurement/StatusBadge'
import { getSupplierByCategoryAndItem } from './SecureCheckoutPage'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

function AdminApprovalsPage({ requests = [], onUpdateRequestStatus, onNavigate }) {
  const [activeTab, setActiveTab] = useState('PENDING_APPROVAL')
  const [actionNotice, setActionNotice] = useState('')

  const handleAction = async (requestId, newStatus) => {
    if (onUpdateRequestStatus) {
      onUpdateRequestStatus(requestId, newStatus)
    }

    if (newStatus === 'APPROVED') {
      const targetReq = requests.find((r) => String(r.requestId) === String(requestId))
      if (targetReq) {
        const cleanReqId = String(targetReq.requestId).replace(/[^0-9]/g, '').slice(-4) || '004'
        const matchedSup = getSupplierByCategoryAndItem(targetReq.category, targetReq.title)
        const newPo = {
          poId: Date.now(),
          poNumber: `PO-2026-REQ-${cleanReqId}`,
          supplierId: matchedSup.supplierId || 1,
          supplierName: matchedSup.supplierName || 'Dell Global Enterprise',
          orderDate: new Date().toISOString().slice(0, 10),
          expectedDeliveryDate: targetReq.requiredDate || '2026-09-18',
          grandTotal: Number(targetReq.amount || 0),
          status: 'APPROVED',
          tracking: 'BlueDart · Ready for Dispatch',
          category: targetReq.category || matchedSup.category || 'Procurement',
          requisitionId: targetReq.requestId,
          requisitionNumber: targetReq.requestNumber || targetReq.requestId,
          title: targetReq.title || 'Purchase Order',
        }

        try {
          const storedPos = JSON.parse(localStorage.getItem('eps-approved-pos')) || []
          const updatedPos = [newPo, ...storedPos.filter((p) => String(p.requisitionId) !== String(targetReq.requestId))]
          localStorage.setItem('eps-approved-pos', JSON.stringify(updatedPos))
        } catch {
          // ignore
        }
      }
      setActionNotice(`Requisition #${requestId} approved! Purchase Order generated with matched supplier & queued for Payment.`)
    } else {
      setActionNotice(`Requisition #${requestId} has been updated to "${newStatus.replace('_', ' ')}".`)
    }
    setTimeout(() => setActionNotice(''), 7000)
  }

  const filteredRequests = requests.filter((r) => {
    if (activeTab === 'ALL') return true
    return r.status === activeTab
  })

  const pendingCount = requests.filter((r) => r.status === 'PENDING_APPROVAL').length
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length

  return (
    <div className="admin-approvals-page">
      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            <ShieldCheck size={14} />
            <span>Module 2: Workflow Engine</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>Procurement Approvals Hub</h1>
          <p>
            Review pending requisitions across Engineering, Product, People, and Operations. Execute multi-tier sign-offs.
          </p>
        </div>
      </div>

      {/* Notice Banner */}
      {actionNotice && (
        <div className="success-banner">
          <CheckCircle2 size={18} />
          <span>{actionNotice}</span>
          <button type="button" onClick={() => setActionNotice('')}><X size={15} /></button>
        </div>
      )}

      {/* Hierarchy Visual Card */}
      <section className="content-panel" style={{ marginBottom: '24px' }}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Approval Rules Engine</p>
            <h2>3-Tier Authorization Flow</h2>
          </div>
        </div>
        <div className="hierarchy-flow-grid">
          <div className="flow-node completed">
            <span className="node-num">01</span>
            <div className="node-info">
              <strong>Level 1: Team Manager</strong>
              <small>Requisition Verification</small>
            </div>
            <ShieldCheck size={16} />
          </div>
          <ChevronRight size={18} className="flow-arrow" />
          <div className="flow-node in-progress">
            <span className="node-num">02</span>
            <div className="node-info">
              <strong>Level 2: Finance Review</strong>
              <small>Spend & Budget Cap</small>
            </div>
            <Clock size={16} />
          </div>
          <ChevronRight size={18} className="flow-arrow" />
          <div className="flow-node">
            <span className="node-num">03</span>
            <div className="node-info">
              <strong>Level 3: Procurement Head</strong>
              <small>Admin PO Issuance</small>
            </div>
            <ShieldAlert size={16} />
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="filter-row" style={{ alignItems: 'center' }}>
        <div className="tab-pill-group">
          <button
            className={`tab-pill ${activeTab === 'PENDING_APPROVAL' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveTab('PENDING_APPROVAL')}
          >
            Awaiting Approval ({pendingCount})
          </button>
          <button
            className={`tab-pill ${activeTab === 'APPROVED' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveTab('APPROVED')}
          >
            Approved ({approvedCount})
          </button>
          <button
            className={`tab-pill ${activeTab === 'REJECTED' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveTab('REJECTED')}
          >
            Rejected ({rejectedCount})
          </button>
          <button
            className={`tab-pill ${activeTab === 'ALL' ? 'active' : ''}`}
            type="button"
            onClick={() => setActiveTab('ALL')}
          >
            All Requisitions ({requests.length})
          </button>
        </div>
      </div>

      {/* Requisitions List Table */}
      <section className="content-panel">
        <div className="approval-table">
          <div className="app-table-head">
            <span>Requisition</span>
            <span>Department</span>
            <span>Amount</span>
            <span>Required By</span>
            <span>Priority</span>
            <span>Status</span>
            <span style={{ textAlign: 'right' }}>Sign-off Actions</span>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="catalog-loading" style={{ margin: '20px 0' }}>
              No requisitions found in this queue.
            </div>
          ) : (
            filteredRequests.map((r) => {
              const isPending = r.status === 'PENDING_APPROVAL'
              return (
                <div className="app-table-row" key={r.requestId}>
                  <div>
                    <strong>{r.title}</strong>
                    <small>{r.requestId} · {r.submitted || 'Recently'}</small>
                  </div>
                  <div>
                    <strong>{r.department}</strong>
                    <small style={{ color: '#17483c', fontWeight: 600, display: 'block' }}>
                      🏢 {r.supplierName || getSupplierByCategoryAndItem(r.category, r.title).supplierName}
                    </small>
                  </div>
                  <strong>{money(r.amount)}</strong>
                  <span style={{ fontSize: '11px', color: '#556860' }}>
                    {r.requiredDate || 'Immediate'}
                  </span>
                  <div>
                    <span className={`priority-tag priority-${(r.priority || 'NORMAL').toLowerCase()}`}>
                      {r.priority || 'NORMAL'}
                    </span>
                  </div>
                  <div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {isPending ? (
                      <div className="action-button-group" style={{ justifyContent: 'flex-end' }}>
                        <button
                          className="quiet-button sm-button reject-btn"
                          type="button"
                          onClick={() => handleAction(r.requestId, 'REJECTED')}
                          title="Reject Requisition"
                        >
                          <X size={13} /> Reject
                        </button>
                        <button
                          className="primary-button sm-button approve-btn"
                          type="button"
                          onClick={() => handleAction(r.requestId, 'APPROVED')}
                          title="Approve Requisition"
                        >
                          <Check size={13} /> Approve
                        </button>
                      </div>
                    ) : r.status === 'APPROVED' ? (
                      <div className="action-button-group" style={{ justifyContent: 'flex-end' }}>
                        <button
                          className="primary-button sm-button payout-btn"
                          type="button"
                          onClick={() => onNavigate('purchase-orders')}
                          title="Disburse Payout"
                        >
                          Disburse Payout
                        </button>
                        <button
                          className="quiet-button sm-button"
                          type="button"
                          onClick={() => handleAction(r.requestId, 'PENDING_APPROVAL')}
                          title="Reopen for Review"
                        >
                          Reopen
                        </button>
                      </div>
                    ) : (
                      <button
                        className="quiet-button sm-button"
                        type="button"
                        onClick={() => handleAction(r.requestId, 'PENDING_APPROVAL')}
                        title="Reopen for Review"
                      >
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}

export default AdminApprovalsPage
