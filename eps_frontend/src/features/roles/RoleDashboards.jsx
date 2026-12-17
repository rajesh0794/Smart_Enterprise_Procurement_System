import LoadingSkeleton from '../../components/common/LoadingSkeleton'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeIndianRupee,
  Boxes,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Download,
  FileSearch,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react'
import PoPaymentModal from '../../components/procurement/PoPaymentModal'
import {
  confirmPaymentOtp,
  convertRequisitionToPo,
  createGoodsReceiptNote,
  disputeInvoice,
  downloadAdminReportCsv,
  getAuditorDashboard,
  getFinanceDashboard,
  getInvoiceMatch,
  getManagerDashboard,
  getPayablesAging,
  getProcurementHeadDashboard,
  getRequisitionReviewContext,
  getWarehouseDashboard,
  initiatePayment,
  overrideInvoiceMatch,
  setManagerDelegation,
  updatePurchaseRequisitionStatus,
  uploadStorageFile,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))
const dateFmt = (value) => (value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-')
const futureDateStr = (days = 10) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10)

// =========================================================================
// 2. MANAGER DASHBOARD (Level 1 Approval, Dept-Scoped, Review Context)
// =========================================================================
export function ManagerDashboardPage({ session = {}, onNavigate }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [delegateTo, setDelegateTo] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [reviewItem, setReviewItem] = useState(null)
  const [reviewContext, setReviewContext] = useState(null)
  const [decisionComment, setDecisionComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  const uid = session?.userId || session?.id

  const load = () => setReloadTick((t) => t + 1)

  useEffect(() => {
    if (!uid) return undefined
    let active = true
    getManagerDashboard(uid)
      .then((res) => {
        if (!active) return
        setData(res)
        if (res?.activeDelegateEmail) setDelegateTo(res.activeDelegateEmail)
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'Unable to load Manager dashboard.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [uid, reloadTick])

  const openReview = async (row) => {
    setReviewItem(row)
    setDecisionComment('')
    setError('')
    try {
      const ctx = await getRequisitionReviewContext(row.requestId)
      setReviewContext(ctx)
    } catch {
      setReviewContext(null)
    }
  }

  const executeDecision = async (status) => {
    if (!reviewItem) return
    if ((status === 'REJECTED' || status === 'CHANGES_REQUESTED') && !decisionComment.trim()) {
      setError('Comment is mandatory when rejecting or requesting changes.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await updatePurchaseRequisitionStatus(reviewItem.requestId, status, uid, decisionComment.trim())
      setNotice(`Requisition ${reviewItem.requestNumber} marked ${status.replace('_', ' ')}.`)
      setReviewItem(null)
      setReviewContext(null)
      load()
    } catch (e) {
      setError(e.response?.data?.message || 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  const saveDelegation = async (e) => {
    e.preventDefault()
    if (!delegateTo.trim()) return
    setError('')
    try {
      const res = await setManagerDelegation(uid, delegateTo.trim())
      setNotice(`Delegation active: ${res.delegateName} (${res.delegateEmail}) can cover L1 approvals.`)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to set delegation.')
    }
  }

  if (loading) return <LoadingSkeleton />

  const queue = Array.isArray(data?.queue) ? data.queue : []

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><ShieldCheck size={14} /> Manager Workspace · {data?.departmentName || 'Department'}</span>
          <h1 style={{ marginTop: '8px' }}>Level 1 Approvals &amp; Department Spend</h1>
          <p>Welcome, <strong>{session.fullName || 'Manager'}</strong>. You see only your department&apos;s requisitions and cannot approve your own.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => onNavigate('admin-approvals')}>
          Full Queue ({data?.pendingTeamApprovals ?? queue.length}) <ArrowRight size={16} />
        </button>
      </div>

      {notice && <div className="success-banner"><CheckCircle2 size={16} /><span>{notice}</span></div>}
      {error && <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>}

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Pending L1 Approvals</span>
          <strong className="amber-text">{data?.pendingTeamApprovals ?? 0}</strong>
          <small><Clock size={13} /> Department queue</small>
        </article>
        <article>
          <span className="kpi-label">Approved by You / Dept</span>
          <strong style={{ color: '#15803D' }}>{data?.approvedByTeam ?? 0}</strong>
          <small><CheckCircle2 size={13} /> Escalated to Finance</small>
        </article>
        <article>
          <span className="kpi-label">Dept Spend This Month</span>
          <strong>{money(data?.teamMonthlySpend ?? 0)}</strong>
          <small>{data?.teamBudgetUsedPct ?? 0}% of allocated budget</small>
        </article>
        <article>
          <span className="kpi-label">SLA Breach Watch</span>
          <strong>{data?.slaBreachRisk ?? 0}</strong>
          <small><AlertTriangle size={13} /> Under 12h remaining</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="content-panel" style={{ gridColumn: '1 / -1' }}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Level 1 Queue</p>
              <h2>Awaiting Manager Review</h2>
            </div>
            <button className="quiet-button" type="button" onClick={load}><RefreshCw size={14} /> Refresh</button>
          </div>
          {queue.length === 0 ? (
            <p className="muted-copy">All pending department requisitions have been processed.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>PR ID</th>
                    <th>Requester</th>
                    <th>Items</th>
                    <th>Amount</th>
                    <th>Submitted</th>
                    <th>SLA</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((row) => (
                    <tr key={row.requestId}>
                      <td className="mono"><strong>{row.requestNumber}</strong></td>
                      <td>{row.requesterName}</td>
                      <td>{row.itemsSummary}</td>
                      <td><strong>{money(row.amount)}</strong></td>
                      <td><small>{dateFmt(row.submittedAt)}</small></td>
                      <td>
                        <span className={`risk-pill ${row.slaHoursRemaining < 0 ? 'risk-high' : row.slaHoursRemaining <= 12 ? 'risk-medium' : 'risk-low'}`}>
                          {row.slaHoursRemaining < 0 ? 'OVERDUE' : row.slaHoursRemaining >= 24 ? `${Math.round(row.slaHoursRemaining / 24)} days left` : `${row.slaHoursRemaining}h left`}
                        </span>
                      </td>
                      <td>
                        <button type="button" className="primary-button sm-button" onClick={() => openReview(row)}>
                          Review Panel
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Out-of-Office Continuity</p>
              <h2>Approval Delegation</h2>
            </div>
          </div>
          <p className="muted-copy" style={{ marginBottom: '12px' }}>
            Persist an active delegate manager in PostgreSQL so department SLAs stay protected when you are away.
          </p>
          <form className="comment-compose" onSubmit={saveDelegation}>
            <input
              type="email"
              placeholder="peer.manager@company.com"
              value={delegateTo}
              onChange={(e) => setDelegateTo(e.target.value)}
            />
            <button type="submit" className="primary-button">Set Delegate</button>
          </form>
          {data?.activeDelegateEmail && (
            <p className="inline-success-note">Active delegate: {data.activeDelegateName} ({data.activeDelegateEmail})</p>
          )}
        </section>
      </div>

      {reviewItem && (
        <div className="eps-modal-backdrop" onClick={() => setReviewItem(null)}>
          <div className="eps-modal-card" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">{reviewItem.requestNumber} · {reviewItem.costCenter || reviewItem.departmentName}</p>
                <h2>Review: {reviewItem.itemsSummary}</h2>
              </div>
              <button type="button" className="quiet-button" onClick={() => setReviewItem(null)}><X size={16} /></button>
            </div>

            <div className="thread-meta-bar">
              <span>Requester: <strong>{reviewItem.requesterName}</strong></span>
              <span>Amount: <strong>{money(reviewItem.amount)}</strong></span>
              <span>Dept Spend This Month: <strong>{money(reviewContext?.departmentMonthlySpend ?? data?.teamMonthlySpend ?? 0)}</strong></span>
            </div>

            <div style={{ margin: '12px 0', padding: '12px', borderRadius: '10px', border: '1px solid var(--line)' }}>
              <strong>Justification:</strong>
              <p style={{ margin: '4px 0 0' }}>{reviewItem.justification}</p>
              {(reviewItem.quotationFileName || reviewItem.secondQuotationName) && (
                <small style={{ display: 'block', marginTop: '6px', color: 'var(--terracotta)' }}>
                  Attachments: {[reviewItem.quotationFileName, reviewItem.secondQuotationName].filter(Boolean).join(' · ')}
                </small>
              )}
            </div>

            {Array.isArray(reviewContext?.similarPastRequests) && reviewContext.similarPastRequests.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <p className="eyebrow">Similar Past Requests in Department</p>
                <div className="quick-reorder-list">
                  {reviewContext.similarPastRequests.map((p) => (
                    <div className="quick-reorder-row" key={p.requestId}>
                      <div><strong>{p.requestNumber}</strong><small>{p.remarks}</small></div>
                      <strong>{money(p.totalAmount)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <textarea
              className="form-control"
              rows="2"
              placeholder="Approval notes or mandatory reason for Reject / Request Changes..."
              value={decisionComment}
              onChange={(e) => setDecisionComment(e.target.value)}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '14px' }}>
              <button type="button" className="primary-button" disabled={busy} onClick={() => executeDecision('APPROVED')}>
                <Check size={15} /> Approve (Escalate to Finance)
              </button>
              <button type="button" className="quiet-button" disabled={busy} onClick={() => executeDecision('CHANGES_REQUESTED')}>
                Request Changes
              </button>
              <button type="button" className="quiet-button reject-btn" disabled={busy} onClick={() => executeDecision('REJECTED')}>
                <X size={15} /> Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// =========================================================================
// 3. FINANCE DASHBOARD (Budget Reserve, 3-Way Match, Dual-Control Payment)
// =========================================================================
export function FinanceDashboardPage({ session = {} }) {
  const [tab, setTab] = useState('BUDGET') // BUDGET, MATCH, PAYOUT
  const [summary, setSummary] = useState(null)
  const [aging, setAging] = useState(null)
  const [toleranceInput, setToleranceInput] = useState('2.0')
  const [matchResult, setMatchResult] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [otpInputs, setOtpInputs] = useState({})
  const [priceDrafts, setPriceDrafts] = useState({})
  const [busy, setBusy] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  const uid = session?.userId || session?.id

  const load = () => setReloadTick((t) => t + 1)

  useEffect(() => {
    let active = true
    Promise.all([getFinanceDashboard(), getPayablesAging()])
      .then(([s, a]) => {
        if (!active) return
        setSummary(s)
        setAging(a)

      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'Unable to load Finance data.')
      })
    return () => { active = false }
  }, [reloadTick])

  const firstInvoice = summary?.invoiceMatches?.[0]?.invoiceId
  const selectedInvoice = matchResult?.invoiceId || firstInvoice
  useEffect(() => {
    if (!selectedInvoice) return
    let active = true
    getInvoiceMatch(selectedInvoice, Number(toleranceInput))
      .then(result => { if (active) setMatchResult(result) })
      .catch(() => { if (active) setError('Could not load invoice match.') })
    return () => { active = false }
  }, [selectedInvoice, toleranceInput])

  const getPriceDraft = (req) => {
    const existing = priceDrafts[req.requestId]
    if (existing) return existing
    const quotes = Array.isArray(req.vendorQuotes) ? req.vendorQuotes : []
    const preferred = quotes.find((q) => q.isPreferred) || quotes[0]
    return {
      selectedSupplierId: preferred ? String(preferred.supplierId) : '',
      unitPrice: preferred ? Number(preferred.unitPrice) : Number(req.unitPrice || 0),
    }
  }

  const updatePriceDraft = (req, patch) => {
    const base = getPriceDraft(req)
    setPriceDrafts((curr) => ({ ...curr, [req.requestId]: { ...base, ...patch } }))
  }

  const handleBudgetDecision = async (req, status) => {
    const draft = getPriceDraft(req)
    const qty = Number(req.quantity || 1)
    const chosenUnit = Number(draft.unitPrice || req.unitPrice || 0)
    const computedTotal = chosenUnit > 0 ? Math.round(chosenUnit * qty * 1.18) : Number(req.amount || 0)
    const quotes = Array.isArray(req.vendorQuotes) ? req.vendorQuotes : []
    const matchedSup = quotes.find((q) => String(q.supplierId) === String(draft.selectedSupplierId))
      || (summary?.allSuppliers || []).find((s) => String(s.supplierId) === String(draft.selectedSupplierId))

    let comment = matchedSup
      ? `Budget verified & approved @ ${money(chosenUnit)}/unit (${matchedSup.supplierName})`
      : (chosenUnit > 0 ? `Budget verified & approved @ ${money(chosenUnit)}/unit` : 'Budget verified and reserved by Finance')
    if (status === 'REJECTED') {
      comment = window.prompt(`Rejection reason for ${req.requestNumber}:`, 'Insufficient budget')
      if (!comment) return
    }
    setBusy(true)
    setError('')
    try {
      const extra = status === 'APPROVED'
        ? {
            approvedUnitPrice: chosenUnit > 0 ? chosenUnit : null,
            approvedTotalAmount: computedTotal > 0 ? computedTotal : null,
            selectedSupplierId: draft.selectedSupplierId ? Number(draft.selectedSupplierId) : null,
          }
        : null
      await updatePurchaseRequisitionStatus(req.requestId, status, uid, comment, extra)
      setNotice(status === 'APPROVED'
        ? `Reserved ${money(computedTotal)} (${comment}) and forwarded ${req.requestNumber}.`
        : `Rejected ${req.requestNumber} (${comment}).`)
      load()
    } catch (e) {
      setError(e.response?.data?.message || 'Budget decision failed.')
    } finally {
      setBusy(false)
    }
  }

  const runMatchCheck = async (invoiceId) => {
    setError('')
    try {
      const res = await getInvoiceMatch(invoiceId, Number(toleranceInput || 2.0))
      setMatchResult(res)
      load()
    } catch (e) {
      setError(e.response?.data?.message || 'Three-way match failed.')
    }
  }

  const handleOverride = async (invoiceId, invoiceNum) => {
    const reason = window.prompt(`Mandatory override reason for ${invoiceNum}:`, 'Approved variance per Finance policy')
    if (!reason || !reason.trim()) return
    setError('')
    try {
      await overrideInvoiceMatch(invoiceId, reason.trim())
      setNotice(`Invoice ${invoiceNum} overridden and cleared for payment.`)
      await runMatchCheck(invoiceId)
    } catch (e) {
      setError(e.response?.data?.message || 'Override failed.')
    }
  }

  const handleDispute = async (invoiceId, invoiceNum) => {
    const reason = window.prompt(`Dispute reason for ${invoiceNum}:`, 'Amount variance exceeds tolerance; credit note requested')
    if (!reason || !reason.trim()) return
    setError('')
    try {
      await disputeInvoice(invoiceId, reason.trim())
      setNotice(`Invoice ${invoiceNum} marked DISPUTED and supplier alerted.`)
      await runMatchCheck(invoiceId)
    } catch (e) {
      setError(e.response?.data?.message || 'Dispute failed.')
    }
  }

  const handleInitiatePayout = async (po) => {
    setError('')
    setBusy(true)
    try {
      const res = await initiatePayment({
        purchaseOrderId: po.poId,
        initiatedById: uid,
        paymentMethod: 'NET_BANKING',
        amount: po.grandTotal,
      })
      setNotice(`Payout initiated for ${po.poNumber} (${res.gatewayReference}). A different Finance user must now confirm it!`)
      load()
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to initiate payout.')
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmPayout = async (txn) => {
    setError('')
    setBusy(true)
    try {
      const otp = otpInputs[txn.transactionId] || '123456'
      setNotice('')
      const res = await confirmPaymentOtp(txn.transactionId, otp)
      setNotice(res.message || `Payout confirmed for ${txn.poNumber}!`)
      load()
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Confirmation blocked.')
      load()
    } finally {
      setBusy(false)
    }
  }

  if (!summary && !error) return <LoadingSkeleton />

  const budgets = Array.isArray(summary?.budgets) ? summary.budgets : []
  const stage2Queue = Array.isArray(summary?.stage2Queue) ? summary.stage2Queue : []
  const invoiceMatches = Array.isArray(summary?.invoiceMatches) ? summary.invoiceMatches : []
  const pendingDual = Array.isArray(summary?.pendingDualControlPayouts) ? summary.pendingDualControlPayouts : []
  const readyPos = Array.isArray(summary?.readyForPayoutPos) ? summary.readyForPayoutPos : []
  const totalUnpaid = Number(aging?.totalPayableAmount || 0) || 1

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><BadgeIndianRupee size={14} /> Finance Treasury &amp; Control</span>
          <h1 style={{ marginTop: '8px' }}>Budget Reserve, ±2% Three-Way Match &amp; Dual-Control Payouts</h1>
          <p>Signed in as <strong>{session.fullName || 'Finance'}</strong>. Part A: Budget Verification · Part B: 3-Way Match · Part C: Two-User Payment.</p>
        </div>
        <div className="tab-pill-group">
          <button type="button" className={`tab-pill ${tab === 'BUDGET' ? 'active' : ''}`} onClick={() => setTab('BUDGET')}>
            Part A: Budget ({stage2Queue.length})
          </button>
          <button type="button" className={`tab-pill ${tab === 'MATCH' ? 'active' : ''}`} onClick={() => setTab('MATCH')}>
            Part B: 3-Way Match ({invoiceMatches.length})
          </button>
          <button type="button" className={`tab-pill ${tab === 'PAYOUT' ? 'active' : ''}`} onClick={() => setTab('PAYOUT')}>
            Part C: Dual Payout ({pendingDual.length + readyPos.length})
          </button>
        </div>
      </div>

      {notice && <div className="success-banner"><CheckCircle2 size={16} /><span>{notice}</span></div>}
      {error && <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>}

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Total Invoices Logged</span>
          <strong>{summary?.totalInvoices ?? 0}</strong>
          <small>{summary?.pendingInvoices ?? 0} unpaid</small>
        </article>
        <article>
          <span className="kpi-label">Pending Payables</span>
          <strong className="amber-text">{money(summary?.pendingPayables ?? 0)}</strong>
          <small>Net-30 live ledger</small>
        </article>
        <article>
          <span className="kpi-label">Match Exceptions</span>
          <strong className="amber-text">{summary?.matchExceptions ?? 0}</strong>
          <small>Variance &gt; ±{toleranceInput}% or Qty mismatch</small>
        </article>
        <article>
          <span className="kpi-label">Awaiting 2nd Finance Sign-off</span>
          <strong>{pendingDual.length}</strong>
          <small>Dual-control queue</small>
        </article>
      </div>

      {tab === 'BUDGET' && (
        <div className="dashboard-grid">
          <section className="content-panel">
            <div className="panel-heading"><div><p className="eyebrow">Level 2 Queue</p><h2>Budget Verification &amp; Fund Reservation</h2></div></div>
            {stage2Queue.length === 0 ? (
              <p className="muted-copy">No Level 2 requisitions awaiting Finance budget reservation.</p>
            ) : (
              <div className="quick-reorder-list">
                {stage2Queue.map((req) => {
                  const draft = getPriceDraft(req)
                  const qty = Number(req.quantity || 1)
                  const unitNum = Number(draft.unitPrice || 0)
                  const effectiveTotal = unitNum > 0 ? Math.round(unitNum * qty * 1.18) : Number(req.amount || 0)
                  const afterReserve = Number(req.budgetAvailable || 0) - effectiveTotal
                  const sufficient = afterReserve >= 0
                  const quotes = Array.isArray(req.vendorQuotes) ? req.vendorQuotes : []
                  return (
                    <div className="match-result-card" key={req.requestId} style={{ marginBottom: '12px' }}>
                      <div className="match-result-head">
                        <div>
                          <strong>{req.requestNumber} · {req.departmentName}</strong>
                          <small>{req.requesterName} · {req.productName || req.justification} (Qty: {qty})</small>
                        </div>
                        <span className={`badge ${sufficient ? 'st-approved' : 'st-rejected'}`}>
                          {sufficient ? 'Budget OK' : 'Insufficient'}
                        </span>
                      </div>

                      <div className="form-grid" style={{ gridTemplateColumns: '1.2fr 1fr', gap: '8px', marginTop: '10px', marginBottom: '8px' }}>
                        <label style={{ fontSize: '11.5px', display: 'grid', gap: '4px' }}>
                          <span>Finance Vendor Price Choice</span>
                          <select
                            className="form-select"
                            value={draft.selectedSupplierId}
                            onChange={(e) => {
                              const supId = e.target.value
                              const q = quotes.find((item) => String(item.supplierId) === String(supId))
                              updatePriceDraft(req, {
                                selectedSupplierId: supId,
                                ...(q ? { unitPrice: Number(q.unitPrice) } : {}),
                              })
                            }}
                          >
                            <option value="">Keep Estimated ({money(req.unitPrice)}/unit)</option>
                            {quotes.map((q) => (
                              <option key={q.supplierId} value={String(q.supplierId)}>
                                {q.supplierName} — {money(q.unitPrice)}/unit {q.isPreferred ? '★ Preferred' : ''}
                              </option>
                            ))}
                            {quotes.length === 0 && (summary?.allSuppliers || []).map((s) => (
                              <option key={s.supplierId} value={String(s.supplierId)}>
                                {s.supplierName}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label style={{ fontSize: '11.5px', display: 'grid', gap: '4px' }}>
                          <span>Approved Unit Price (INR)</span>
                          <input
                            type="number"
                            min="1"
                            className="form-control"
                            value={draft.unitPrice}
                            onChange={(e) => updatePriceDraft(req, { unitPrice: e.target.value })}
                          />
                        </label>
                      </div>

                      <div className="match-metrics">
                        <div><span>Available</span><strong>{money(req.budgetAvailable)}</strong></div>
                        <div><span>Approved Total (incl. 18% GST)</span><strong>{money(effectiveTotal)}</strong></div>
                        <div><span>Available After Reserve</span><strong style={{ color: sufficient ? '#15803D' : '#B91C1C' }}>{money(afterReserve)}</strong></div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        <button type="button" className="primary-button sm-button" disabled={busy || !sufficient} onClick={() => handleBudgetDecision(req, 'APPROVED')}>
                          Reserve Funds &amp; Approve Price
                        </button>
                        <button type="button" className="quiet-button sm-button reject-btn" disabled={busy} onClick={() => handleBudgetDecision(req, 'REJECTED')}>
                          Reject
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="content-panel">
            <div className="panel-heading"><div><p className="eyebrow">Quarterly Allocations</p><h2>Department Budgets Breakdown</h2></div></div>
            <div className="table-responsive">
              <table className="table table-hover">
                <thead><tr><th>Department</th><th>Allocated</th><th>Spent</th><th>Reserved</th><th>Available</th></tr></thead>
                <tbody>
                  {budgets.map((b) => (
                    <tr key={b.budgetId}>
                      <td><strong>{b.departmentName}</strong><small style={{ display: 'block', color: 'var(--muted)' }}>{b.quarter} · {b.costCenter}</small></td>
                      <td>{money(b.allocated)}</td>
                      <td>{money(b.spent)}</td>
                      <td>{money(b.reserved)}</td>
                      <td><strong style={{ color: '#15803D' }}>{money(b.available)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'MATCH' && (
        <div className="dashboard-grid">
          <section className="content-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">PO ↔ GRN ↔ Invoice</p><h2>Three-Way Matching Engine</h2></div>
              <select
                className="form-select"
                style={{ maxWidth: '140px' }}
                value={toleranceInput}
                onChange={(e) => setToleranceInput(e.target.value)}
                aria-label="Tolerance"
              >
                <option value="0.0">±0% Strict</option>
                <option value="2.0">±2.0% Std</option>
                <option value="5.0">±5.0% Flex</option>
              </select>
            </div>

            {matchResult && (
              <div className="match-result-card" style={{ marginBottom: '16px' }}>
                <div className="match-result-head">
                  <div>
                    <strong>{matchResult.invoiceNumber} · {matchResult.poNumber}</strong>
                    <small>{matchResult.supplierName} · Tolerance ±{matchResult.tolerancePercent}%</small>
                  </div>
                  <span className={`badge ${matchResult.matchStatus === 'MATCHED' || matchResult.matchStatus === 'OVERRIDDEN' ? 'st-approved' : 'st-rejected'}`}>
                    {matchResult.matchStatus}
                  </span>
                </div>
                <div className="match-metrics">
                  <div><span>PO Total</span><strong>{money(matchResult.poAmount)}</strong></div>
                  <div><span>Invoice Total</span><strong>{money(matchResult.invoiceAmount)}</strong></div>
                  <div><span>Variance</span><strong>{money(matchResult.varianceAmount)} ({matchResult.variancePercent}%)</strong></div>
                  <div><span>Qty (PO / GRN / Inv)</span><strong>{matchResult.qtyOrdered ?? '-'} / {matchResult.qtyReceived ?? '-'} / {matchResult.qtyInvoiced ?? '-'}</strong></div>
                </div>
                <p className="muted-copy" style={{ marginTop: '8px' }}>{matchResult.matchNotes}</p>
              </div>
            )}

            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr><th>Invoice</th><th>PO</th><th>Qty (GRN/Inv)</th><th>Amount / Diff</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {invoiceMatches.map((inv) => (
                    <tr key={inv.invoiceId}>
                      <td className="mono"><strong>{inv.invoiceNumber}</strong></td>
                      <td className="mono">{inv.poNumber}</td>
                      <td>{inv.qtyReceived ?? '-'} / {inv.qtyInvoiced ?? '-'}</td>
                      <td><strong>{money(inv.totalAmount)}</strong><small style={{ display: 'block' }}>Diff {inv.variancePercent}%</small></td>
                      <td>
                        <span className={`badge ${inv.matchStatus === 'MATCHED' || inv.matchStatus === 'OVERRIDDEN' ? 'st-approved' : 'st-rejected'}`}>
                          {inv.matchStatus}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button type="button" className="quiet-button sm-button" onClick={() => runMatchCheck(inv.invoiceId)}>Re-Match</button>
                          {inv.matchStatus === 'VARIANCE' && (
                            <>
                              <button type="button" className="primary-button sm-button" onClick={() => handleOverride(inv.invoiceId, inv.invoiceNumber)}>Override</button>
                              <button type="button" className="quiet-button sm-button reject-btn" onClick={() => handleDispute(inv.invoiceId, inv.invoiceNumber)}>Dispute</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="content-panel">
            <div className="panel-heading"><div><p className="eyebrow">Cash-Flow Buckets</p><h2>Live Payables Aging</h2></div></div>
            <div className="spend-breakdown">
              {[
                { label: '0 – 30 Days', val: Number(aging?.bucket0to30 ?? 0), color: '#A63F1B' },
                { label: '31 – 60 Days', val: Number(aging?.bucket31to60 ?? 0), color: '#C85A32' },
                { label: '60+ Days', val: Number(aging?.bucket60Plus ?? 0), color: '#B45309' },
              ].map((b) => {
                const pct = Math.round((b.val / totalUnpaid) * 100)
                return (
                  <div className="spend-item" key={b.label}>
                    <div className="spend-item-header"><strong>{b.label}</strong><span>{money(b.val)} ({pct}%)</span></div>
                    <div className="spend-progress-track"><div className="spend-progress-fill" style={{ width: `${pct}%`, background: b.color }} /></div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}

      {tab === 'PAYOUT' && (
        <div className="dashboard-grid">
          <section className="content-panel">
            <div className="panel-heading"><div><p className="eyebrow">Step 1 · Initiator</p><h2>Auto-Matched POs Ready to Initiate</h2></div></div>
            {readyPos.length === 0 ? (
              <p className="muted-copy">No matched unpaid POs awaiting payout initiation.</p>
            ) : (
              <div className="quick-reorder-list">
                {readyPos.map((po) => (
                  <div className="quick-reorder-row" key={po.poId}>
                    <div><strong>{po.poNumber} · {po.supplierName}</strong><small>{money(po.grandTotal)} · Status: {po.status}</small></div>
                    <button type="button" className="primary-button sm-button" disabled={busy} onClick={() => handleInitiatePayout(po)}>
                      Initiate Payout
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="content-panel">
            <div className="panel-heading"><div><p className="eyebrow">Step 2 · Different Finance Confirmer</p><h2>Awaiting Second Finance Confirmation</h2></div></div>
            {pendingDual.length === 0 ? (
              <p className="muted-copy">No pending dual-control payouts awaiting second confirmation.</p>
            ) : (
              <div className="quick-reorder-list">
                {pendingDual.map((txn) => {
                  const sameUser = Number(txn.initiatedById) === Number(uid)
                  return (
                    <div className="match-result-card" key={txn.transactionId} style={{ marginBottom: '12px' }}>
                      <div className="match-result-head">
                        <div>
                          <strong>{txn.poNumber} · {txn.supplierName}</strong>
                          <small>Initiated by: <strong>{txn.initiatedByName}</strong> · Ref: {txn.gatewayReference}</small>
                        </div>
                        <strong>{money(txn.amount)}</strong>
                      </div>
                      <div className="comment-compose" style={{ marginTop: '10px' }}>
                        <input
                          placeholder="OTP (123456)"
                          value={otpInputs[txn.transactionId] ?? '123456'}
                          onChange={(e) => setOtpInputs({ ...otpInputs, [txn.transactionId]: e.target.value })}
                        />
                        <button type="button" className="primary-button" disabled={busy} onClick={() => handleConfirmPayout(txn)}>
                          {sameUser ? <><Lock size={14} /> Try Self-Confirm (SoD)</> : 'Confirm Payout'}
                        </button>
                      </div>
                      {sameUser && (
                        <small style={{ color: '#B45309', display: 'block', marginTop: '6px' }}>
                          Note: You initiated this payout; signing in as a second Finance user (e.g. kiran.f@company.com) is required to confirm.
                        </small>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

// =========================================================================
// 4. PROCUREMENT HEAD DASHBOARD (Thresholds, Vendor Comparison, Convert to PO & Pay)
// =========================================================================
export function ProcurementHeadDashboardPage({ session = {} }) {
  const [data, setData] = useState(null)
  const [selectedReq, setSelectedReq] = useState(null)
  const [poForm, setPoForm] = useState({ supplierId: '', unitPrice: '', paymentTerms: 'Net 30', expectedDeliveryDate: '' })
  const [paymentPo, setPaymentPo] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  const uid = session?.userId || session?.id
  const load = () => setReloadTick((t) => t + 1)

  useEffect(() => {
    let active = true
    getProcurementHeadDashboard()
      .then((res) => { if (active) setData(res) })
      .catch((e) => { if (active) setError(e.response?.data?.message || 'Unable to load Procurement Head dashboard.') })
    return () => { active = false }
  }, [reloadTick])

  if (!data && !error) return <LoadingSkeleton />

  const openConvert = (req) => {
    const quotes = Array.isArray(req.vendorQuotes) ? req.vendorQuotes : []
    const matchedQuote = req.unitPrice
      ? quotes.find((q) => Math.abs(Number(q.unitPrice) - Number(req.unitPrice)) < 0.01)
      : null
    const preferred = matchedQuote || quotes.find((q) => q.isPreferred) || quotes[0] || (data?.allSuppliers || [])[0]
    const defaultDate = futureDateStr(10)
    setSelectedReq(req)
    setPoForm({
      supplierId: preferred ? String(preferred.supplierId) : '',
      unitPrice: req.unitPrice != null && Number(req.unitPrice) > 0
        ? String(req.unitPrice)
        : (preferred?.unitPrice ? String(preferred.unitPrice) : ''),
      paymentTerms: 'Net 30',
      expectedDeliveryDate: defaultDate,
    })
    setError('')
  }

  const submitConvert = async (e, openPaymentAfter = false) => {
    if (e) e.preventDefault()
    if (!selectedReq || !poForm.supplierId) return
    setBusy(true)
    setError('')
    try {
      const po = await convertRequisitionToPo(selectedReq.requestId, {
        supplierId: Number(poForm.supplierId),
        paymentTerms: poForm.paymentTerms,
        expectedDeliveryDate: poForm.expectedDeliveryDate,
        ...(poForm.unitPrice ? { unitPrice: Number(poForm.unitPrice) } : {}),
      })
      setNotice(`Generated ${po.poNumber} for ${selectedReq.requestNumber} (${po.supplierName}, ${po.paymentTerms})!`)
      setSelectedReq(null)
      load()
      if (openPaymentAfter) {
        const matchedSupplier = (data?.allSuppliers || []).find((s) => String(s.supplierId) === String(po.supplierId)) || null
        setPaymentPo({ order: po, supplier: matchedSupplier })
      }
    } catch (err) {
      setError(err.response?.data?.message || 'PO conversion failed.')
    } finally {
      setBusy(false)
    }
  }

  const queue = Array.isArray(data?.stage3Queue) ? data.stage3Queue : []
  const issuedPos = Array.isArray(data?.issuedPurchaseOrders) ? data.issuedPurchaseOrders : []
  const perf = Array.isArray(data?.vendorPerformance) ? data.vendorPerformance : []

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><Award size={14} /> Executive Procurement Head · Level 3</span>
          <h1 style={{ marginTop: '8px' }}>Approval Thresholds, Vendor Comparison &amp; PO Conversion</h1>
          <p>Welcome, <strong>{session.fullName || 'Procurement Head'}</strong>. Review Finance-approved requisitions and issue Purchase Orders.</p>
        </div>
      </div>

      {notice && <div className="success-banner"><CheckCircle2 size={16} /><span>{notice}</span></div>}
      {error && <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>}

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Awaiting Head / PO Conversion</span>
          <strong className="amber-text">{data?.highValueCount ?? queue.length}</strong>
          <small>Threshold ≥ {money(data?.tier1Max ?? 50000)}</small>
        </article>
        <article>
          <span className="kpi-label">Negotiated Quote Savings</span>
          <strong style={{ color: '#15803D' }}>{money(data?.contractSavings ?? 0)}</strong>
          <small>Preferred vendor vs spot quote</small>
        </article>
        <article>
          <span className="kpi-label">Top Vendor Share</span>
          <strong>{data?.topVendorConcentrationPct ?? 0}%</strong>
          <small>{data?.topVendorName || 'N/A'}</small>
        </article>
        <article>
          <span className="kpi-label">Dual-Quote Threshold</span>
          <strong>&gt; {money(data?.tier2Max ?? 500000)}</strong>
          <small>Mandatory 2nd quotation</small>
        </article>
      </div>

      <section className="content-panel" style={{ marginBottom: '20px' }}>
        <div className="panel-heading"><div><p className="eyebrow">Admin-Configured Policy</p><h2>Active Approval Thresholds</h2></div></div>
        <div className="hierarchy-flow-grid">
          <div className="flow-node completed"><span className="node-num">01</span><div className="node-info"><strong>&lt; {money(data?.tier1Max ?? 50000)}</strong><small>Manager → Finance</small></div></div>
          <div className="flow-node in-progress"><span className="node-num">02</span><div className="node-info"><strong>{money(data?.tier1Max ?? 50000)} – {money(data?.tier2Max ?? 500000)}</strong><small>Manager → Finance → Procurement Head</small></div></div>
          <div className="flow-node"><span className="node-num">03</span><div className="node-info"><strong>&gt; {money(data?.tier2Max ?? 500000)}</strong><small>3-Tier + Mandatory 2nd Quotation</small></div></div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Level 3 Queue</p><h2>Finance-Approved PRs Ready for PO</h2></div></div>
          {queue.length === 0 ? (
            <p className="muted-copy">No requisitions currently awaiting Level 3 approval or PO conversion.</p>
          ) : (
            <div className="quick-reorder-list">
              {queue.map((req) => (
                <div className="match-result-card" key={req.requestId} style={{ marginBottom: '12px' }}>
                  <div className="match-result-head">
                    <div>
                      <strong>{req.requestNumber} · {req.departmentName}</strong>
                      <small>{req.requesterName} · {req.justification}</small>
                    </div>
                    <strong>{money(req.amount)}</strong>
                  </div>
                  <div style={{ marginTop: '8px', fontSize: '12px' }}>
                    {(req.approvalTrail || []).map((t) => (
                      <div key={t.level}>✓ L{t.level} {t.approverName}: {t.comments}</div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                    <span className={`badge ${!req.requiresSecondQuote || req.hasSecondQuote ? 'st-approved' : 'st-rejected'}`}>
                      {req.requiresSecondQuote ? (req.hasSecondQuote ? '2nd Quotation Verified' : 'Missing 2nd Quote') : 'Single Quote OK'}
                    </span>
                    <button type="button" className="primary-button sm-button" onClick={() => openConvert(req)}>
                      Compare Vendors &amp; Convert to PO
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Live Scorecard</p><h2>Vendor Performance</h2></div></div>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead><tr><th>Supplier</th><th>On-Time %</th><th>Rejection %</th><th>POs</th><th>Spend</th></tr></thead>
              <tbody>
                {perf.map((v) => (
                  <tr key={v.supplierId}>
                    <td><strong>{v.supplierName}</strong>{v.blacklisted && <span className="risk-pill risk-high" style={{ marginLeft: '6px' }}>Blacklisted</span>}</td>
                    <td>{v.onTimeDeliveryPct}%</td>
                    <td>{v.rejectionRatePct}%</td>
                    <td>{v.poCount}</td>
                    <td>{money(v.totalSpend)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="content-panel" style={{ marginTop: '20px' }}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">PO Settlement Gateway</p>
            <h2>Issued Purchase Orders &amp; Direct Payment (UPI / QR / Card / MPIN)</h2>
          </div>
        </div>
        {issuedPos.length === 0 ? (
          <p className="muted-copy">No Purchase Orders issued yet. Convert a Finance-approved requisition above to generate and pay a PO.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr><th>PO #</th><th>Req #</th><th>Supplier</th><th>Terms</th><th>Grand Total</th><th>Status</th><th style={{ textAlign: 'right' }}>Payment Action</th></tr>
              </thead>
              <tbody>
                {issuedPos.map((po) => {
                  const isPaid = String(po.status || '').toUpperCase() === 'PAID'
                  const supObj = (data?.allSuppliers || []).find((s) => String(s.supplierId) === String(po.supplierId)) || po
                  return (
                    <tr key={po.poId}>
                      <td className="mono"><strong>{po.poNumber}</strong></td>
                      <td className="mono">{po.requestNumber || '-'}</td>
                      <td>{po.supplierName}</td>
                      <td>{po.paymentTerms || 'Net 30'}</td>
                      <td><strong>{money(po.grandTotal)}</strong></td>
                      <td>
                        <span className={`badge ${isPaid ? 'st-approved' : 'st-pending'}`}>
                          {po.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {isPaid ? (
                          <span className="paid-tag"><Check size={12} /> Paid</span>
                        ) : (
                          <button
                            type="button"
                            className="primary-button sm-button"
                            disabled={['PAYMENT_PENDING', 'PARTIALLY_RECEIVED', 'REJECTED', 'DRAFT'].includes(po.status)}
                            onClick={() => setPaymentPo({ order: po, supplier: supObj })}
                          >
                            <CreditCard size={13} /> Pay (UPI / QR / MPIN)
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedReq && (
        <div className="eps-modal-backdrop" onClick={() => setSelectedReq(null)}>
          <div className="eps-modal-card" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
            <h2>Convert {selectedReq.requestNumber} to Purchase Order</h2>
            <p className="muted-copy">
              Finance Approved Total: <strong>{money(selectedReq.amount)}</strong>
              {selectedReq.unitPrice ? ` (${money(selectedReq.unitPrice)}/unit · Qty ${selectedReq.quantity || 1})` : ''}
            </p>

            {Array.isArray(selectedReq.vendorQuotes) && selectedReq.vendorQuotes.length > 0 && (
              <div style={{ margin: '12px 0' }}>
                <p className="eyebrow">Vendor Price Comparison (Click to select)</p>
                <div className="quick-reorder-list">
                  {selectedReq.vendorQuotes.map((vq) => {
                    const isPicked = String(poForm.supplierId) === String(vq.supplierId)
                    return (
                      <div
                        className="quick-reorder-row"
                        key={vq.supplierId}
                        style={{
                          cursor: 'pointer',
                          background: isPicked ? 'var(--peach-soft)' : undefined,
                          borderRadius: '8px',
                          padding: '8px 10px',
                        }}
                        onClick={() => setPoForm((f) => ({ ...f, supplierId: String(vq.supplierId), unitPrice: String(vq.unitPrice) }))}
                      >
                        <div>
                          <strong>{vq.supplierName} {vq.isPreferred ? '★ Preferred' : ''}</strong>
                          <small>{vq.notes} · Lead time {vq.leadTimeDays}d · On-time {vq.onTimeDeliveryPct}%</small>
                        </div>
                        <strong>{money(vq.unitPrice)} / unit</strong>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <form onSubmit={(e) => submitConvert(e, false)} style={{ display: 'grid', gap: '10px', marginTop: '12px' }}>
              <div className="form-grid" style={{ gridTemplateColumns: '1.2fr 1fr', gap: '10px' }}>
                <label>
                  Select Supplier
                  <select
                    className="form-select"
                    value={poForm.supplierId}
                    onChange={(e) => {
                      const nextSupId = e.target.value
                      const q = (selectedReq.vendorQuotes || []).find((vq) => String(vq.supplierId) === String(nextSupId))
                      setPoForm({
                        ...poForm,
                        supplierId: nextSupId,
                        ...(q ? { unitPrice: String(q.unitPrice) } : {}),
                      })
                    }}
                    required
                  >
                    {(data?.allSuppliers || []).map((s) => (
                      <option key={s.supplierId} value={s.supplierId}>{s.supplierName}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Approved Unit Price (INR)
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    className="form-control"
                    value={poForm.unitPrice}
                    onChange={(e) => setPoForm({ ...poForm, unitPrice: e.target.value })}
                    required
                  />
                </label>
              </div>
              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <label>
                  Payment Terms
                  <select className="form-select" value={poForm.paymentTerms} onChange={(e) => setPoForm({ ...poForm, paymentTerms: e.target.value })}>
                    <option value="Net 30">Net 30</option>
                    <option value="Net 45">Net 45</option>
                    <option value="Net 15">Net 15</option>
                    <option value="Immediate / UPI">Immediate / UPI</option>
                  </select>
                </label>
                <label>
                  Expected Delivery Date
                  <input type="date" className="form-control" value={poForm.expectedDeliveryDate} onChange={(e) => setPoForm({ ...poForm, expectedDeliveryDate: e.target.value })} required />
                </label>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="submit" className="secondary-button" disabled={busy}>
                  Approve &amp; Issue PO
                </button>
                <button
                  type="button"
                  className="primary-button"
                  disabled={busy}
                  onClick={() => submitConvert(null, true)}
                >
                  <QrCode size={15} /> Issue PO &amp; Pay Now (UPI / QR / MPIN)
                </button>
                <button type="button" className="quiet-button" onClick={() => setSelectedReq(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {paymentPo?.order && (
        <PoPaymentModal
          order={paymentPo.order}
          supplier={paymentPo.supplier}
          initiatedById={uid}
          actorLabel="Procurement Head"
          onClose={() => setPaymentPo(null)}
          onPaid={(receiptData) => {
            setNotice(`PO ${receiptData.poNumber} settled (${money(receiptData.amount)} via ${receiptData.paymentMethod}).`)
            load()
          }}
        />
      )}
    </div>
  )
}

// =========================================================================
// 6. WAREHOUSE DASHBOARD (Expected Deliveries, Real GRN Form, Low Stock)
// =========================================================================
export function WarehouseDashboardPage({ session = {} }) {
  const [summary, setSummary] = useState(null)
  const [form, setForm] = useState({
    poNumber: '',
    orderedQuantity: 10,
    receivedQuantity: 10,
    damagedQuantity: 0,
    remarks: '',
    photoKey: '',
  })
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  const load = () => setReloadTick((t) => t + 1)

  useEffect(() => {
    let active = true
    getWarehouseDashboard()
      .then((res) => {
        if (!active) return
        setSummary(res)
        if (Array.isArray(res?.expectedDeliveries) && res.expectedDeliveries.length > 0) {
          const first = res.expectedDeliveries[0]
          setForm((f) => (f.poNumber ? f : {
            ...f,
            poNumber: first.poNumber,
            orderedQuantity: first.orderedQuantity || 10,
            receivedQuantity: first.orderedQuantity || 10,
          }))
        }
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'Unable to load Warehouse dashboard.')
      })
    return () => { active = false }
  }, [reloadTick])

  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  if (!summary && !error) return <LoadingSkeleton />

  const handlePhotoUpload = async (e) => {
    const input = e.target
    const file = input.files?.[0]
    setForm((f) => ({ ...f, photoKey: '' }))
    if (!file) return
    setUploadingPhoto(true)
    setNotice('')
    setError('')
    try {
      const key = await uploadStorageFile(`grn-photos/${Date.now()}-${file.name}`, file)
      if (!key) throw new Error('Storage unavailable. The optional photo was not saved.')
      setForm((f) => ({ ...f, photoKey: key }))
      setNotice(`Uploaded proof photo (${file.name}).`)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Photo upload failed.')
    } finally {
      input.value = ''
      setUploadingPhoto(false)
    }
  }

  const submitGrn = async (e) => {
    e.preventDefault()
    if (!form.poNumber.trim() || busy || uploadingPhoto) return
    setBusy(true)
    setError('')
    try {
      const saved = await createGoodsReceiptNote({
        poNumber: form.poNumber.trim().toUpperCase(),
        orderedQuantity: Number(form.orderedQuantity),
        receivedQuantity: Number(form.receivedQuantity),
        damagedQuantity: Number(form.damagedQuantity || 0),
        remarks: form.remarks || `Logged by ${session.fullName || 'Warehouse'}`,
        photoKey: form.photoKey || null,
        receivedById: session?.userId || session?.id,
      })
      setNotice(`${saved.grnNumber} logged for ${saved.poNumber} with status ${saved.status}.`)
      setForm((f) => ({ ...f, remarks: '', photoKey: '' }))
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'GRN logging failed.')
    } finally {
      setBusy(false)
    }
  }

  const deliveries = Array.isArray(summary?.expectedDeliveries) ? summary.expectedDeliveries : []
  const grns = Array.isArray(summary?.grns) ? summary.grns : []
  const watchlist = Array.isArray(summary?.lowStockWatchlist) ? summary.lowStockWatchlist : []

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><Boxes size={14} /> Warehouse &amp; Receiving</span>
          <h1 style={{ marginTop: '8px' }}>Expected Deliveries, GRN Confirmation &amp; Inventory</h1>
          <p>Signed in as <strong>{session.fullName || 'Warehouse'}</strong>. Confirm full or partial receipts to unlock Finance three-way matching.</p>
        </div>
      </div>

      {notice && <div className="success-banner"><CheckCircle2 size={16} /><span>{notice}</span></div>}
      {error && <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>}

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Expected Deliveries</span>
          <strong>{summary?.incomingDeliveries ?? deliveries.length}</strong>
          <small><Truck size={13} /> Active incoming POs</small>
        </article>
        <article>
          <span className="kpi-label">GRNs Confirmed</span>
          <strong style={{ color: '#15803D' }}>{summary?.goodsReceiptsLogged ?? grns.length}</strong>
          <small><ClipboardCheck size={13} /> Synced with Finance match</small>
        </article>
        <article>
          <span className="kpi-label">Low-Stock Alerts</span>
          <strong className="amber-text">{summary?.lowStockItems ?? watchlist.length}</strong>
          <small>At or below reorder level</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Dock Receiving</p><h2>Log Goods Receipt Note (GRN)</h2></div></div>
          <form onSubmit={submitGrn} style={{ display: 'grid', gap: '10px' }}>
            <label>
              PO Number
              <select
                className="form-select"
                value={form.poNumber}
                onChange={(e) => {
                  const sel = deliveries.find((d) => d.poNumber === e.target.value)
                  setForm({
                    ...form,
                    poNumber: e.target.value,
                    orderedQuantity: sel?.orderedQuantity ?? 10,
                    receivedQuantity: sel?.orderedQuantity ?? 10,
                  })
                }}
              >
                {deliveries.map((d) => (
                  <option key={d.poId} value={d.poNumber}>{d.poNumber} · {d.supplierName} (ETA {d.expectedDeliveryDate || 'TBD'})</option>
                ))}
              </select>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              <label>Ordered Qty<input type="number" className="form-control" min="1" value={form.orderedQuantity} onChange={(e) => setForm({ ...form, orderedQuantity: e.target.value })} required /></label>
              <label>Received Qty<input type="number" className="form-control" min="0" value={form.receivedQuantity} onChange={(e) => setForm({ ...form, receivedQuantity: e.target.value })} required /></label>
              <label>Damaged Qty<input type="number" className="form-control" min="0" value={form.damagedQuantity} onChange={(e) => setForm({ ...form, damagedQuantity: e.target.value })} /></label>
            </div>
            {Number(form.receivedQuantity) < Number(form.orderedQuantity) && (
              <div className="error-banner">
                Partial receipt detected ({form.receivedQuantity}/{form.orderedQuantity}): PO will be marked <strong>PARTIALLY_RECEIVED</strong> and Finance will be alerted.
              </div>
            )}
            <label>
              Remarks
              <input className="form-control" placeholder="Box condition, serial verification..." value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
            </label>
            <label>
              Photo Upload (Optional)
              <input type="file" accept="image/*" className="form-control" disabled={busy || uploadingPhoto} onChange={handlePhotoUpload} />
            </label>
            <button className="primary-button" type="submit" disabled={busy || uploadingPhoto}>
              <QrCode size={15} /> {uploadingPhoto ? 'Uploading...' : busy ? 'Logging GRN...' : 'Confirm Goods Receipt (GRN)'}
            </button>
          </form>
        </section>

        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Incoming Schedule</p><h2>Expected PO Deliveries</h2></div></div>
          <div className="quick-reorder-list">
            {deliveries.map((d) => (
              <div className="quick-reorder-row" key={d.poId}>
                <div>
                  <strong>{d.poNumber} · {d.supplierName}</strong>
                  <small>ETA: {d.expectedDeliveryDate || 'Scheduled'} · Ordered: {d.orderedQuantity} {d.trackingNumber ? `· Track ${d.trackingNumber}` : ''}</small>
                </div>
                <span className="risk-pill risk-low">{d.status}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="dashboard-grid" style={{ marginTop: '20px' }}>
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Receipt Ledger</p><h2>Confirmed &amp; Partial GRNs</h2></div></div>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead><tr><th>GRN</th><th>PO</th><th>Ordered / Received / Damaged</th><th>Received By</th><th>Status</th></tr></thead>
              <tbody>
                {grns.map((g) => (
                  <tr key={g.grnId}>
                    <td className="mono"><strong>{g.grnNumber}</strong></td>
                    <td className="mono">{g.poNumber}</td>
                    <td>{g.orderedQuantity} / {g.receivedQuantity} / {g.damagedQuantity}</td>
                    <td>{g.receivedByName}</td>
                    <td><span className={`badge ${g.status === 'RECEIVED' ? 'st-approved' : 'st-pending'}`}>{g.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">PostgreSQL Inventory</p><h2>Reorder Watchlist</h2></div></div>
          {watchlist.length === 0 ? (
            <p className="muted-copy">All warehouse stock levels are healthy.</p>
          ) : (
            <div className="quick-reorder-list">
              {watchlist.map((w) => (
                <div className="quick-reorder-row" key={w.inventoryId}>
                  <div><strong>{w.productName} ({w.sku})</strong><small>{w.warehouseName} · Available: {w.availableQuantity} · Reorder Level: {w.reorderLevel}</small></div>
                  <span className="risk-pill risk-medium">LOW STOCK</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

// =========================================================================
// 7. AUDITOR DASHBOARD (Strictly Read-Only Compliance, Trails, Match, Payments)
// =========================================================================
export function AuditorDashboardPage({ session = {} }) {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('REQS') // REQS, MATCH, PAYMENTS, SUPPLIERS, SOD
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [supplierFilter, setSupplierFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedTrail, setSelectedTrail] = useState(null)

  useEffect(() => {
    getAuditorDashboard().then(setData).catch(() => setData(false))
  }, [])

  const reqs = useMemo(() => {
    return (data?.requisitionReview || []).filter((r) => {
      if (deptFilter !== 'ALL' && r.departmentName !== deptFilter) return false
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false
      if (dateFrom && r.requestDate && r.requestDate < dateFrom) return false
      if (dateTo && r.requestDate && r.requestDate > dateTo) return false
      return true
    })
  }, [data, deptFilter, statusFilter, dateFrom, dateTo])

  const matches = useMemo(() => {
    return (data?.matchReport || []).filter((m) => {
      if (supplierFilter !== 'ALL' && m.supplierName !== supplierFilter) return false
      if (dateFrom && m.invoiceDate && m.invoiceDate < dateFrom) return false
      if (dateTo && m.invoiceDate && m.invoiceDate > dateTo) return false
      return true
    })
  }, [data, supplierFilter, dateFrom, dateTo])

  if (data === null) return <LoadingSkeleton />
  if (!data) return <p className="error-banner" role="alert">Unable to load audit records.</p>

  const departments = Array.from(new Set((data?.requisitionReview || []).map((r) => r.departmentName).filter(Boolean)))
  const suppliers = Array.from(new Set((data?.supplierReview || []).map((s) => s.supplierName).filter(Boolean)))

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><FileSearch size={14} /> Read-Only Compliance Auditor</span>
          <h1 style={{ marginTop: '8px' }}>Compliance Metrics, Approval Trails &amp; Dual-Control Audit</h1>
          <p>Signed in as <strong>{session.fullName || 'Auditor'}</strong>. Strictly read-only: zero create, edit, or delete permissions.</p>
        </div>
        <button className="quiet-button" type="button" onClick={() => downloadAdminReportCsv('purchase-orders')}>
          <Download size={15} /> Export Audit CSV
        </button>
      </div>

      {/* 5 Real Compliance Metrics from Spec */}
      <div className="kpi-grid kpi-grid-5">
        <article>
          <span className="kpi-label">SoD Violations Attempted</span>
          <strong>{data?.sodViolationsAttempted ?? 0}</strong>
          <small>Blocked by server RBAC</small>
        </article>
        <article>
          <span className="kpi-label">Approvals Over SLA</span>
          <strong className="amber-text">{data?.approvalsOverSla ?? 0}</strong>
          <small>Exceeded SLA window</small>
        </article>
        <article>
          <span className="kpi-label">3-Way Match Overrides</span>
          <strong className="amber-text">{data?.threeWayMatchOverrides ?? 0}</strong>
          <small>With recorded override reasons</small>
        </article>
        <article>
          <span className="kpi-label">Failed Login Spikes</span>
          <strong className="amber-text">{data?.failedLoginSpikesCount ?? 0}</strong>
          <small>{(data?.failedLoginSpikeDetails || []).join(', ') || 'None'}</small>
        </article>
        <article>
          <span className="kpi-label">PRs &gt; ₹5L w/o 2nd Quote</span>
          <strong style={{ color: '#15803D' }}>{data?.highValueWithoutSecondQuote ?? 0}</strong>
          <small>Policy compliance check</small>
        </article>
      </div>

      {/* Filters & Export */}
      <section className="content-panel" style={{ marginBottom: '20px' }}>
        <div className="filter-row" style={{ flexWrap: 'wrap', gap: '10px', marginBottom: 0 }}>
          <div className="tab-pill-group">
            <button type="button" className={`tab-pill ${tab === 'REQS' ? 'active' : ''}`} onClick={() => setTab('REQS')}>Requisition Trails ({reqs.length})</button>
            <button type="button" className={`tab-pill ${tab === 'MATCH' ? 'active' : ''}`} onClick={() => setTab('MATCH')}>3-Way Match ({matches.length})</button>
            <button type="button" className={`tab-pill ${tab === 'PAYMENTS' ? 'active' : ''}`} onClick={() => setTab('PAYMENTS')}>Payment Dual-Control ({(data?.paymentReview || []).length})</button>
            <button type="button" className={`tab-pill ${tab === 'SUPPLIERS' ? 'active' : ''}`} onClick={() => setTab('SUPPLIERS')}>Suppliers ({suppliers.length})</button>
            <button type="button" className={`tab-pill ${tab === 'SOD' ? 'active' : ''}`} onClick={() => setTab('SOD')}>SoD &amp; Outbox</button>
          </div>
          <select className="form-select" style={{ maxWidth: '150px' }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="ALL">All Depts</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select className="form-select" style={{ maxWidth: '150px' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="APPROVED">APPROVED</option>
            <option value="IN_REVIEW">IN_REVIEW</option>
            <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
            <option value="REJECTED">REJECTED</option>
          </select>
          <select className="form-select" style={{ maxWidth: '160px' }} value={supplierFilter} onChange={(e) => setSupplierFilter(e.target.value)}>
            <option value="ALL">All Suppliers</option>
            {suppliers.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input type="date" className="form-control" style={{ maxWidth: '140px' }} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <input type="date" className="form-control" style={{ maxWidth: '140px' }} value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </section>

      {tab === 'REQS' && (
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Read-Only Review</p><h2>Requisitions &amp; Approval Trails</h2></div></div>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead><tr><th>PR</th><th>Requester</th><th>Department</th><th>Date</th><th>Amount</th><th>Status</th><th>Trail</th></tr></thead>
              <tbody>
                {reqs.map((r) => (
                  <tr key={r.requestId}>
                    <td className="mono"><strong>{r.requestNumber}</strong></td>
                    <td>{r.requesterName}</td>
                    <td>{r.departmentName}</td>
                    <td>{r.requestDate}</td>
                    <td><strong>{money(r.amount)}</strong></td>
                    <td><span className="soft-pill">{r.status}</span></td>
                    <td>
                      <button type="button" className="quiet-button sm-button" onClick={() => setSelectedTrail(r)}>
                        Inspect Trail ({(r.approvalTrail || []).length})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'MATCH' && (
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">PO vs GRN vs Invoice</p><h2>Three-Way Match Compliance Report</h2></div></div>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead><tr><th>Invoice</th><th>PO</th><th>Supplier</th><th>PO vs Invoice</th><th>Diff %</th><th>Status</th><th>Override / Dispute Reason</th></tr></thead>
              <tbody>
                {matches.map((m) => (
                  <tr key={m.invoiceId}>
                    <td className="mono"><strong>{m.invoiceNumber}</strong></td>
                    <td className="mono">{m.poNumber}</td>
                    <td>{m.supplierName}</td>
                    <td>{money(m.poAmount)} vs {money(m.invoiceAmount)}</td>
                    <td>{m.differencePct}%</td>
                    <td><span className={`badge ${m.matchStatus === 'MATCHED' || m.matchStatus === 'OVERRIDDEN' ? 'st-approved' : 'st-rejected'}`}>{m.matchStatus}</span></td>
                    <td><small>{m.overrideReason || m.disputeReason || '-'}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'PAYMENTS' && (
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Dual-Control Verification</p><h2>Payment Initiator vs Confirmer</h2></div></div>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead><tr><th>Ref</th><th>PO / Invoice</th><th>Supplier</th><th>Amount</th><th>Initiator (User A)</th><th>Confirmer (User B)</th><th>2-User Verified</th></tr></thead>
              <tbody>
                {(data?.paymentReview || []).map((p) => (
                  <tr key={p.paymentId}>
                    <td className="mono"><strong>{p.paymentReference}</strong></td>
                    <td>{p.poNumber} · {p.invoiceNumber}</td>
                    <td>{p.supplierName}</td>
                    <td><strong>{money(p.amount)}</strong></td>
                    <td>{p.initiatorName}</td>
                    <td>{p.confirmerName}</td>
                    <td><span className={`badge ${p.dualControlVerified ? 'st-approved' : 'st-rejected'}`}>{p.dualControlVerified ? 'VERIFIED' : 'CHECK'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'SUPPLIERS' && (
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Vendor Compliance</p><h2>Supplier Reliability &amp; Blacklist Status</h2></div></div>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead><tr><th>Supplier</th><th>On-Time Delivery %</th><th>Rejection Rate %</th><th>Status</th><th>Blacklist Reason</th></tr></thead>
              <tbody>
                {(data?.supplierReview || []).map((s) => (
                  <tr key={s.supplierId}>
                    <td><strong>{s.supplierName}</strong></td>
                    <td>{s.onTimeDeliveryPct}%</td>
                    <td>{s.rejectionRatePct}%</td>
                    <td><span className={`badge ${s.blacklisted ? 'st-rejected' : 'st-approved'}`}>{s.blacklisted ? 'BLACKLISTED' : s.status}</span></td>
                    <td><small>{s.blacklistReason || '-'}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'SOD' && (
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Immutable Security &amp; Events</p><h2>Blocked SoD Attempts &amp; Outbox Ledger</h2></div></div>
          {(data?.sodLogs || []).length === 0 ? (
            <p className="muted-copy">Zero SoD violations attempted so far.</p>
          ) : (
            <div className="quick-reorder-list" style={{ marginBottom: '16px' }}>
              {(data?.sodLogs || []).map((v) => (
                <div className="quick-reorder-row" key={v.violationId}>
                  <div><strong>{v.userEmail} ({v.userRole})</strong><small>{v.actionType} on {v.targetType} {v.targetId} — {v.reason}</small></div>
                  <span className="risk-pill risk-high">BLOCKED</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {selectedTrail && (
        <div className="eps-modal-backdrop" onClick={() => setSelectedTrail(null)}>
          <div className="eps-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Approval Trail: {selectedTrail.requestNumber}</h2>
            <p className="muted-copy">{selectedTrail.requesterName} · {selectedTrail.departmentName} · {money(selectedTrail.amount)}</p>
            <div className="quick-reorder-list" style={{ marginTop: '12px' }}>
              {(selectedTrail.approvalTrail || []).map((t) => (
                <div className="quick-reorder-row" key={t.level}>
                  <div>
                    <strong>Level {t.level} · {t.approverName} ({t.approverRole})</strong>
                    <small>{t.comments} · {dateFmt(t.approvedAt)}</small>
                  </div>
                  <span className="soft-pill">{t.status}</span>
                </div>
              ))}
            </div>
            <button type="button" className="quiet-button" style={{ marginTop: '14px' }} onClick={() => setSelectedTrail(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}
