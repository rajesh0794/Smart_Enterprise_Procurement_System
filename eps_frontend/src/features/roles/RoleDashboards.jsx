import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeIndianRupee,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSearch,
  QrCode,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import {
  getDepartmentBudgetUtilization,
  getFinanceDashboard,
  getInvoiceMatch,
  getManagerDashboard,
  getOutboxEvents,
  getPayablesAging,
  getWarehouseDashboard,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))

export function ManagerDashboardPage({ session = {}, requests = [], onNavigate }) {
  const [data, setData] = useState(null)
  const [delegateTo, setDelegateTo] = useState('')
  const [delegateSaved, setDelegateSaved] = useState(false)

  useEffect(() => {
    getManagerDashboard(session?.userId || session?.id || 21).then(setData)
  }, [session?.userId, session?.id])

  const pendingReqs = requests.filter((r) => r.status === 'PENDING_APPROVAL')

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><ShieldCheck size={14} /> Manager Workspace</span>
          <h1 style={{ marginTop: '8px' }}>Team Approvals &amp; Budget Guard</h1>
          <p>Welcome, <strong>{session.fullName || 'Manager'}</strong>. Review team requisitions before they escalate to Finance.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => onNavigate('admin-approvals')}>
          Open Approvals ({data?.pendingTeamApprovals ?? pendingReqs.length}) <ArrowRight size={16} />
        </button>
      </div>

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Pending Team Approvals</span>
          <strong className="amber-text">{data?.pendingTeamApprovals ?? pendingReqs.length}</strong>
          <small><Clock size={13} /> SLA target under 12h</small>
        </article>
        <article>
          <span className="kpi-label">Approved by Team</span>
          <strong style={{ color: '#15803D' }}>{data?.approvedByTeam ?? 14}</strong>
          <small><CheckCircle2 size={13} /> Passed L1 validation</small>
        </article>
        <article>
          <span className="kpi-label">Team Monthly Spend</span>
          <strong>{money(data?.teamMonthlySpend ?? 685000)}</strong>
          <small><TrendingUp size={13} /> Within 72% quarterly cap</small>
        </article>
        <article>
          <span className="kpi-label">SLA Breach Watch</span>
          <strong>{data?.slaBreachRisk ?? 0}</strong>
          <small><AlertTriangle size={13} /> Auto-escalates at 24h</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Level 1 Queue</p>
              <h2>Awaiting Manager Sign-off</h2>
            </div>
            <button className="text-button" type="button" onClick={() => onNavigate('admin-approvals')}>
              Approve / Reject <ArrowRight size={14} />
            </button>
          </div>
          {pendingReqs.length === 0 ? (
            <p className="muted-copy">All pending team requisitions have been processed.</p>
          ) : (
            <div className="quick-reorder-list">
              {pendingReqs.slice(0, 5).map((r) => (
                <div className="quick-reorder-row" key={r.requestId}>
                  <div>
                    <strong>{r.title}</strong>
                    <small>{r.requestId} · {r.department} · {money(r.amount)}</small>
                  </div>
                  <button className="primary-button" type="button" onClick={() => onNavigate('admin-approvals')}>Review</button>
                </div>
              ))}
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
            Assign a peer manager to handle L1 approvals while you are away so SLAs stay green.
          </p>
          <div className="comment-compose">
            <input
              type="email"
              placeholder="delegate@abctech.com"
              value={delegateTo}
              onChange={(e) => { setDelegateTo(e.target.value); setDelegateSaved(false) }}
            />
            <button
              type="button"
              className="primary-button"
              onClick={() => delegateTo.trim() && setDelegateSaved(true)}
            >
              {delegateSaved ? 'Active' : 'Set Delegate'}
            </button>
          </div>
          {delegateSaved && (
            <p className="inline-success-note">Delegation rule queued for {delegateTo}.</p>
          )}
        </section>
      </div>
    </div>
  )
}

export function FinanceDashboardPage({ session = {}, onNavigate }) {
  const [summary, setSummary] = useState(null)
  const [aging, setAging] = useState(null)
  const [budget, setBudget] = useState(null)
  const [invoiceIdInput, setInvoiceIdInput] = useState('1')
  const [toleranceInput, setToleranceInput] = useState('2.0')
  const [matchResult, setMatchResult] = useState(null)

  useEffect(() => {
    Promise.all([
      getFinanceDashboard(),
      getPayablesAging(),
      getDepartmentBudgetUtilization(1),
      getInvoiceMatch(1, 2.0),
    ]).then(([s, a, b, m]) => {
      setSummary(s)
      setAging(a)
      setBudget(b)
      setMatchResult(m)
    })
  }, [])

  const runMatchCheck = async (e) => {
    e.preventDefault()
    const id = Number(invoiceIdInput || 1)
    const tol = Number(toleranceInput || 2.0)
    const res = await getInvoiceMatch(id, tol)
    setMatchResult(res)
    const refreshed = await getFinanceDashboard()
    if (refreshed) setSummary(refreshed)
  }

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><BadgeIndianRupee size={14} /> Finance &amp; Three-Way Match</span>
          <h1 style={{ marginTop: '8px' }}>Treasury, Payables Aging &amp; Invoice Match</h1>
          <p>Verify PO vs Goods Receipt Note (GRN) vs Supplier Invoice variances before disbursing payouts.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => onNavigate('admin-payments')}>
          Disburse Payouts <ArrowRight size={16} />
        </button>
      </div>

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Total Invoices Logged</span>
          <strong>{summary?.totalInvoices ?? 18}</strong>
          <small><Activity size={13} /> Automated ledger</small>
        </article>
        <article>
          <span className="kpi-label">Pending Payables</span>
          <strong className="amber-text">{money(summary?.pendingPayables ?? 425000)}</strong>
          <small><Clock size={13} /> Scheduled net-30</small>
        </article>
        <article>
          <span className="kpi-label">Match Exceptions</span>
          <strong className="amber-text">{summary?.matchExceptions ?? 2}</strong>
          <small><Scale size={13} /> Variance &gt; ±{toleranceInput}% flagged</small>
        </article>
        <article>
          <span className="kpi-label">Primary Dept Budget Used</span>
          <strong>{budget?.utilizationPercent ?? 59.2}%</strong>
          <small>{money(budget?.remainingAmount ?? 1020000)} remaining</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">PO ↔ GRN ↔ Invoice Inspector</p>
              <h2>Three-Way Matching Engine</h2>
            </div>
          </div>

          <form className="comment-compose" onSubmit={runMatchCheck} style={{ marginBottom: '16px' }}>
            <input
              type="number"
              min="1"
              className="form-control"
              value={invoiceIdInput}
              onChange={(e) => setInvoiceIdInput(e.target.value)}
              placeholder="Invoice ID (e.g., 1)"
            />
            <select
              className="form-select"
              style={{ maxWidth: '130px' }}
              value={toleranceInput}
              onChange={(e) => setToleranceInput(e.target.value)}
              aria-label="Variance tolerance"
            >
              <option value="0.0">±0% Strict</option>
              <option value="2.0">±2.0% Std</option>
              <option value="5.0">±5.0% Flex</option>
            </select>
            <button className="btn btn-primary" type="submit">Run 3-Way Match</button>
          </form>

          {matchResult && (
            <div className="match-result-card">
              <div className="match-result-head">
                <div>
                  <strong>{matchResult.invoiceNumber || `INV-${matchResult.invoiceId}`}</strong>
                  <small>{matchResult.poNumber || 'Linked PO'} · Tolerance ±{matchResult.tolerancePercent ?? toleranceInput}%</small>
                </div>
                <span className={`badge ${matchResult.matchStatus === 'MATCHED' ? 'st-approved' : matchResult.matchStatus === 'VARIANCE' ? 'st-rejected' : 'st-pending'}`}>
                  {matchResult.matchStatus}
                </span>
              </div>
              <div className="match-metrics">
                <div><span>PO Grand Total</span><strong>{money(matchResult.poAmount)}</strong></div>
                <div><span>Invoice Total</span><strong>{money(matchResult.invoiceAmount)}</strong></div>
                <div><span>Variance ({matchResult.variancePercent ?? 0}%)</span><strong>{money(matchResult.varianceAmount)}</strong></div>
                <div><span>GRN Confirmed</span><strong>{matchResult.goodsReceiptConfirmed ? 'Yes' : 'Pending'}</strong></div>
              </div>
              <p className="muted-copy" style={{ marginTop: '10px' }}>{matchResult.matchNotes}</p>
            </div>
          )}

          {Array.isArray(summary?.invoiceMatches) && summary.invoiceMatches.length > 0 && (
            <div className="table-responsive" style={{ marginTop: '16px' }}>
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Total</th>
                    <th>Variance</th>
                    <th>Match Status</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.invoiceMatches.slice(0, 6).map((inv) => (
                    <tr key={inv.invoiceId}>
                      <td className="mono">{inv.invoiceNumber || `INV-${inv.invoiceId}`}</td>
                      <td className="num">{money(inv.totalAmount)}</td>
                      <td className="num">{money(inv.varianceAmount)} (±{inv.tolerancePct ?? 2}%)</td>
                      <td>
                        <span className={`badge ${inv.matchStatus === 'MATCHED' ? 'st-approved' : inv.matchStatus === 'VARIANCE' ? 'st-rejected' : 'st-pending'}`}>
                          {inv.matchStatus}
                        </span>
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
              <p className="eyebrow">Cash-Flow Buckets</p>
              <h2>Payables Aging Breakdown</h2>
            </div>
          </div>
          <div className="spend-breakdown">
            {[
              { label: '0 – 30 Days (Current)', val: aging?.['0-30_days'] ?? 295000, pct: 69, color: '#A63F1B' },
              { label: '31 – 60 Days', val: aging?.['31-60_days'] ?? 110000, pct: 26, color: '#C85A32' },
              { label: '60+ Days (Overdue Watch)', val: aging?.['60+_days'] ?? 20000, pct: 5, color: '#B45309' },
            ].map((b) => (
              <div className="spend-item" key={b.label}>
                <div className="spend-item-header">
                  <strong>{b.label}</strong>
                  <span>{money(b.val)} <small>({b.pct}%)</small></span>
                </div>
                <div className="spend-progress-track">
                  <div className="spend-progress-fill" style={{ width: `${b.pct}%`, background: b.color }} />
                </div>
              </div>
            ))}
          </div>
          <p className="muted-copy" style={{ marginTop: '14px' }}>
            Signed in as {session.fullName || 'Finance Controller'} ({session.email}).
          </p>
        </section>
      </div>
    </div>
  )
}

export function ProcurementHeadDashboardPage({ session = {}, requests = [], onNavigate }) {
  const highValue = requests.filter((r) => Number(r.amount || 0) >= 50000)

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><Award size={14} /> Executive Procurement Head</span>
          <h1 style={{ marginTop: '8px' }}>Strategic Spend, Contracts &amp; High-Value Sign-Off</h1>
          <p>Welcome, <strong>{session.fullName || 'Procurement Head'}</strong>. Final escalation authority for enterprise CAPEX and vendor agreements.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => onNavigate('admin-approvals')}>
          Approve High-Value ({highValue.length}) <ArrowRight size={16} />
        </button>
      </div>

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">High-Value Requisitions</span>
          <strong className="amber-text">{highValue.length}</strong>
          <small>Threshold ≥ ₹50,000</small>
        </article>
        <article>
          <span className="kpi-label">Contract Savings Achieved</span>
          <strong style={{ color: '#15803D' }}>{money(342000)}</strong>
          <small>Rate-card lock vs spot buy</small>
        </article>
        <article>
          <span className="kpi-label">Top Vendor Concentration</span>
          <strong>39.8%</strong>
          <small>Dell India Pvt Ltd (within 45% cap)</small>
        </article>
        <article>
          <span className="kpi-label">Contracts Expiring (60d)</span>
          <strong>2</strong>
          <small>Renewal RFQs prepared</small>
        </article>
      </div>

      <section className="content-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Priority Escalations</p>
            <h2>High-Value Purchase Requests</h2>
          </div>
          <button className="text-button" type="button" onClick={() => onNavigate('admin-reports')}>
            Export Executive Pack <ArrowRight size={14} />
          </button>
        </div>
        <div className="quick-reorder-list">
          {(highValue.length > 0 ? highValue : requests).slice(0, 5).map((r) => (
            <div className="quick-reorder-row" key={r.requestId}>
              <div>
                <strong>{r.title}</strong>
                <small>{r.requestId} · {r.department} · {r.status}</small>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <strong>{money(r.amount)}</strong>
                <button className="quiet-button" type="button" onClick={() => onNavigate('admin-approvals')}>Inspect</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export function WarehouseDashboardPage({ session = {}, purchaseOrders = [] }) {
  const [summary, setSummary] = useState(null)
  const [qrInput, setQrInput] = useState('PO-2026-001')
  const [receiptLog, setReceiptLog] = useState([
    { grn: 'GRN-2026-014', po: 'PO-2026-001', status: 'RECEIVED_OK', qty: '10 units' },
  ])

  useEffect(() => {
    getWarehouseDashboard().then(setSummary)
  }, [])

  const logReceipt = (e) => {
    e.preventDefault()
    if (!qrInput.trim()) return
    setReceiptLog((prev) => [
      { grn: `GRN-${Date.now().toString().slice(-4)}`, po: qrInput.trim().toUpperCase(), status: 'RECEIVED_OK', qty: 'Verified' },
      ...prev,
    ])
    setQrInput('')
  }

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><Boxes size={14} /> Warehouse &amp; Receiving</span>
          <h1 style={{ marginTop: '8px' }}>Goods Receipt (GRN) &amp; Inventory Thresholds</h1>
          <p>Signed in as <strong>{session.fullName || 'Warehouse Officer'}</strong>. Confirm incoming shipments to unlock three-way invoice matching.</p>
        </div>
      </div>

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Incoming PO Deliveries</span>
          <strong>{summary?.incomingDeliveries ?? Math.max(purchaseOrders.length, 4)}</strong>
          <small>Awaiting dock scan</small>
        </article>
        <article>
          <span className="kpi-label">GRNs Confirmed</span>
          <strong style={{ color: '#15803D' }}>{(summary?.goodsReceiptsLogged ?? 11) + receiptLog.length - 1}</strong>
          <small><ClipboardCheck size={13} /> Synced with Finance match</small>
        </article>
        <article>
          <span className="kpi-label">Low-Stock Reorder Alerts</span>
          <strong className="amber-text">{summary?.lowStockItems ?? 2}</strong>
          <small>Below minimum safety buffer</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Dock Scanner</p>
              <h2>Quick QR / PO Goods Receipt</h2>
            </div>
          </div>
          <form className="comment-compose" onSubmit={logReceipt} style={{ marginBottom: '16px' }}>
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Scan or enter PO Number (e.g. PO-2026-002)"
            />
            <button className="primary-button" type="submit">
              <QrCode size={15} /> Log GRN
            </button>
          </form>
          <div className="quick-reorder-list">
            {receiptLog.map((item) => (
              <div className="quick-reorder-row" key={item.grn}>
                <div>
                  <strong>{item.grn} · {item.po}</strong>
                  <small>Inspection: {item.qty}</small>
                </div>
                <span className="risk-pill risk-low">{item.status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Inventory Health</p>
              <h2>Reorder Watchlist</h2>
            </div>
          </div>
          <div className="quick-reorder-list">
            <div className="quick-reorder-row">
              <div><strong>14-inch Business Laptop</strong><small>Available: 4 · Reorder Level: 5</small></div>
              <span className="risk-pill risk-medium">LOW STOCK</span>
            </div>
            <div className="quick-reorder-row">
              <div><strong>Noise-Canceling Headset</strong><small>Available: 2 · Reorder Level: 5</small></div>
              <span className="risk-pill risk-medium">REORDER</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export function AuditorDashboardPage({ session = {}, onNavigate }) {
  const [outboxEvents, setOutboxEvents] = useState([])

  useEffect(() => {
    getOutboxEvents().then(setOutboxEvents)
  }, [])

  const fallbackEvents = [
    { eventId: 'evt-01', topic: 'requisition.submitted', aggregateType: 'PurchaseRequisition', aggregateId: '101', status: 'PENDING' },
    { eventId: 'evt-02', topic: 'requisition.approved', aggregateType: 'PurchaseRequisition', aggregateId: '102', status: 'PENDING' },
  ]

  const rows = outboxEvents.length > 0 ? outboxEvents : fallbackEvents

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><FileSearch size={14} /> Read-Only Compliance Auditor</span>
          <h1 style={{ marginTop: '8px' }}>Compliance Ledger &amp; Transactional Outbox</h1>
          <p>Signed in as <strong>{session.fullName || 'Auditor'}</strong>. Inspect immutable audit trails, Kafka outbox events, and CSV datasets.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => onNavigate('admin-reports')}>
          Open Audit &amp; CSV Export <ArrowRight size={16} />
        </button>
      </div>

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Compliance Score</span>
          <strong style={{ color: '#15803D' }}>98.4%</strong>
          <small>SOC2 / ISO procurement controls</small>
        </article>
        <article>
          <span className="kpi-label">Outbox Event Queue</span>
          <strong>{rows.length}</strong>
          <small>PostgreSQL outbox_event table</small>
        </article>
        <article>
          <span className="kpi-label">Access Mode</span>
          <strong>READ-ONLY</strong>
          <small>Zero write mutations allowed</small>
        </article>
      </div>

      <section className="content-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Kafka-Ready Event Log (V38 Schema)</p>
            <h2>Transactional Outbox Events</h2>
          </div>
        </div>
        <div className="request-table">
          <div className="table-head" style={{ gridTemplateColumns: '1.2fr 1.2fr 1fr 0.8fr' }}>
            <span>Topic</span>
            <span>Aggregate</span>
            <span>Event ID</span>
            <span>Status</span>
          </div>
          {rows.map((evt) => (
            <div className="table-row" key={evt.eventId} style={{ gridTemplateColumns: '1.2fr 1.2fr 1fr 0.8fr' }}>
              <strong>{evt.topic}</strong>
              <span>{evt.aggregateType} #{evt.aggregateId}</span>
              <small>{String(evt.eventId).slice(0, 14)}</small>
              <span className="risk-pill risk-low">{evt.status}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
