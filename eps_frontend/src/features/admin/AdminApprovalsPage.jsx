import { useState } from 'react'
import { Check, CheckCircle2, ChevronRight, Clock, FileText, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import StatusBadge from '../../components/procurement/StatusBadge'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

function AdminApprovalsPage({ session = {}, requests = [], onUpdateRequestStatus, onNavigate }) {
  const [activeTab, setActiveTab] = useState('PENDING_APPROVAL')
  const [actionNotice, setActionNotice] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const role = String(session?.role || '').toUpperCase()

  const handleAction = async (req, newStatus) => {
    setErrorMsg('')
    let comment
    if (newStatus === 'REJECTED' || newStatus === 'CHANGES_REQUESTED') {
      comment = window.prompt(`Enter mandatory reason for ${newStatus.replace('_', ' ')} on ${req.requestId}:`, '')
      if (!comment || !comment.trim()) {
        setErrorMsg('A comment explaining the reason is mandatory.')
        return
      }
    } else {
      comment = window.prompt(`Optional approval note for ${req.requestId}:`, `Approved at Stage ${req.currentStage || 1} by ${session.fullName || role}`) || ''
    }
    try {
      await onUpdateRequestStatus?.(req, newStatus, comment.trim())
      setActionNotice(`Requisition ${req.requestId} updated to "${newStatus.replace('_', ' ')}".`)
      setTimeout(() => setActionNotice(''), 6000)
    } catch (e) {
      setErrorMsg(e?.response?.data?.message || e?.message || 'Action blocked.')
    }
  }

  const filteredRequests = requests.filter((r) => {
    if (activeTab === 'ALL') return true
    if (activeTab === 'PENDING_APPROVAL') return r.status === 'PENDING_APPROVAL' || r.status === 'IN_REVIEW'
    return r.status === activeTab
  })

  const pendingCount = requests.filter((r) => r.status === 'PENDING_APPROVAL' || r.status === 'IN_REVIEW').length
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED' || r.status === 'CHANGES_REQUESTED').length

  return (
    <div className="admin-approvals-page">
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            <ShieldCheck size={14} />
            <span>3-Tier Workflow Engine · Role: {role}</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>Procurement Approvals Queue</h1>
          <p>
            Stage 1: Manager (L1) → Stage 2: Finance Budget Reserve (L2) → Stage 3: Procurement Head &amp; PO Conversion (L3).
          </p>
        </div>
        {role === 'PROCUREMENT_HEAD' && (
          <button type="button" className="primary-button" onClick={() => onNavigate('head-dashboard')}>
            Open Vendor Comparison &amp; PO Conversion
          </button>
        )}
      </div>

      {actionNotice && (
        <div className="success-banner">
          <CheckCircle2 size={18} />
          <span>{actionNotice}</span>
          <button type="button" onClick={() => setActionNotice('')}><X size={15} /></button>
        </div>
      )}
      {errorMsg && (
        <div className="error-banner">
          <ShieldAlert size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      <section className="content-panel" style={{ marginBottom: '24px' }}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Threshold Rules</p>
            <h2>&lt; ₹50K: L1→L2 | ₹50K–₹5L: L1→L2→L3 | &gt; ₹5L: 3-Tier + 2nd Quote</h2>
          </div>
        </div>
        <div className="hierarchy-flow-grid">
          <div className="flow-node completed">
            <span className="node-num">01</span>
            <div className="node-info">
              <strong>Level 1: Manager</strong>
              <small>Dept-scoped · Cannot self-approve</small>
            </div>
            <ShieldCheck size={16} />
          </div>
          <ChevronRight size={18} className="flow-arrow" />
          <div className="flow-node in-progress">
            <span className="node-num">02</span>
            <div className="node-info">
              <strong>Level 2: Finance</strong>
              <small>Verifies &amp; reserves dept budget</small>
            </div>
            <Clock size={16} />
          </div>
          <ChevronRight size={18} className="flow-arrow" />
          <div className="flow-node">
            <span className="node-num">03</span>
            <div className="node-info">
              <strong>Level 3: Procurement Head</strong>
              <small>Vendor compare &amp; Convert to PO</small>
            </div>
            <ShieldAlert size={16} />
          </div>
        </div>
      </section>

      <div className="filter-row" style={{ alignItems: 'center' }}>
        <div className="tab-pill-group">
          <button className={`tab-pill ${activeTab === 'PENDING_APPROVAL' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('PENDING_APPROVAL')}>
            In Pipeline ({pendingCount})
          </button>
          <button className={`tab-pill ${activeTab === 'APPROVED' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('APPROVED')}>
            Approved ({approvedCount})
          </button>
          <button className={`tab-pill ${activeTab === 'REJECTED' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('REJECTED')}>
            Rejected / Returned ({rejectedCount})
          </button>
          <button className={`tab-pill ${activeTab === 'ALL' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('ALL')}>
            All ({requests.length})
          </button>
        </div>
      </div>

      <section className="content-panel">
        <div className="approval-table">
          <div className="app-table-head">
            <span>Requisition</span>
            <span>Department / Requester</span>
            <span>Total (incl. GST)</span>
            <span>Stage</span>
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
              const stage = Number(r.currentStage || 1)
              const canAct = (r.status === 'PENDING_APPROVAL' || r.status === 'IN_REVIEW') && (
                (role === 'MANAGER' && stage === 1) ||
                (role === 'FINANCE' && stage === 2) ||
                (role === 'PROCUREMENT_HEAD' && stage >= 3)
              )
              return (
                <div className="app-table-row" key={r.requestId}>
                  <div>
                    <strong>{r.title}</strong>
                    <small>{r.requestId} · {r.submitted || 'Recently'}</small>
                    {(r.quotationFileName || r.secondQuotationName) && (
                      <small style={{ display: 'block', color: 'var(--terracotta)' }}>
                        <FileText size={11} style={{ display: 'inline' }} /> {[r.quotationFileName, r.secondQuotationName].filter(Boolean).join(', ')}
                      </small>
                    )}
                  </div>
                  <div>
                    <strong>{r.department} {r.costCenter ? `(${r.costCenter})` : ''}</strong>
                    <small style={{ display: 'block', color: '#71645C' }}>{r.requestedByName || 'Requester'}</small>
                  </div>
                  <strong>{money(r.amount)}</strong>
                  <span className="soft-pill">Stage {stage}</span>
                  <div>
                    <span className={`priority-tag priority-${(r.priority || 'NORMAL').toLowerCase()}`}>
                      {r.priority || 'NORMAL'}
                    </span>
                  </div>
                  <div><StatusBadge status={r.status} /></div>
                  <div style={{ textAlign: 'right' }}>
                    {canAct ? (
                      <div className="action-button-group" style={{ justifyContent: 'flex-end' }}>
                        <button className="quiet-button sm-button reject-btn" type="button" onClick={() => handleAction(r, 'REJECTED')}>
                          <X size={13} /> Reject
                        </button>
                        {role === 'MANAGER' && (
                          <button className="quiet-button sm-button" type="button" onClick={() => handleAction(r, 'CHANGES_REQUESTED')}>
                            Changes
                          </button>
                        )}
                        <button className="primary-button sm-button approve-btn" type="button" onClick={() => handleAction(r, 'APPROVED')}>
                          <Check size={13} /> Approve
                        </button>
                      </div>
                    ) : (
                      <small className="muted-copy">
                        {r.status === 'APPROVED' ? 'Cleared' : `Awaiting Stage ${stage} role`}
                      </small>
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
