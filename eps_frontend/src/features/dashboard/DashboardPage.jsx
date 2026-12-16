import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileEdit,
  Package,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import RequestTable from '../../components/procurement/RequestTable'
import { getDepartmentBudgetUtilization, getEmployeeDashboard } from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))
const getGreeting = (hour) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening')
const formatDate = (date) => new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)

function BudgetRing({ percent = 0, allocated = 0, utilized = 0, reserved = 0, available = 0, warning = false }) {
  const clamped = Math.min(100, Math.max(0, Number(percent || 0)))
  const radius = 50
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (clamped / 100) * circumference

  return (
    <div className="budget-ring-card">
      <svg width="128" height="128" viewBox="0 0 128 128" aria-label="Department budget utilization">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="#F4E6D6" strokeWidth="12" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={warning ? '#B45309' : '#A63F1B'}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 64 64)"
        />
        <text x="64" y="61" textAnchor="middle" className="budget-ring-pct">
          {clamped.toFixed(0)}%
        </text>
        <text x="64" y="79" textAnchor="middle" className="budget-ring-sub">
          Committed
        </text>
      </svg>
      <div className="budget-ring-details">
        <strong>Department Q3 Budget</strong>
        <div className="budget-line">
          <span>Allocated</span>
          <strong>{money(allocated)}</strong>
        </div>
        <div className="budget-line">
          <span>Spent</span>
          <strong>{money(utilized)}</strong>
        </div>
        <div className="budget-line">
          <span>Reserved</span>
          <strong>{money(reserved)}</strong>
        </div>
        <div className="budget-line">
          <span>Available</span>
          <strong style={{ color: '#15803D' }}>{money(Math.max(0, available))}</strong>
        </div>
        {warning && (
          <span className="budget-warning-tag">
            <AlertTriangle size={13} /> Above 80% threshold
          </span>
        )}
      </div>
    </div>
  )
}

function DashboardPage({ session = {}, requests = [], onNavigate, onRefreshRequests, onToast }) {
  const [summary, setSummary] = useState(null)
  const [budget, setBudget] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const uid = session?.userId || session?.id
    const deptId = session?.departmentId
    if (!uid) {
      return () => { active = false }
    }
    Promise.all([
      getEmployeeDashboard(uid).catch(() => null),
      deptId ? getDepartmentBudgetUtilization(deptId).catch(() => null) : Promise.resolve(null),
    ]).then(([dashData, budgetData]) => {
      if (!active) return
      if (dashData) setSummary(dashData)
      if (budgetData) setBudget(budgetData)
      setLoading(false)
    })
    return () => { active = false }
  }, [session?.userId, session?.id, session?.departmentId, requests.length])

  const currentDate = new Date()
  const draftCount = summary?.draftCount ?? requests.filter((r) => r.isDraft || r.status === 'DRAFT').length
  const pending = summary?.openRequests ?? requests.filter((r) => !r.isDraft && (r.status === 'PENDING_APPROVAL' || r.status === 'IN_REVIEW')).length
  const approved = summary?.approvedCount ?? requests.filter((r) => r.status === 'APPROVED').length
  const rejected = summary?.rejectedCount ?? requests.filter((r) => r.status === 'REJECTED' || r.status === 'CHANGES_REQUESTED').length
  const ordersInTransit = summary?.ordersInTransit ?? 0
  const avgApprovalHours = summary?.avgApprovalHours ?? 0
  const totalAmount = summary?.totalSpend ?? requests.reduce((sum, r) => sum + Number(r.amount || 0), 0)

  const allocated = budget?.allocatedAmount ?? summary?.budgetAllocated ?? 0
  const utilized = budget?.utilizedAmount ?? summary?.budgetUtilized ?? 0
  const reserved = budget?.reservedAmount ?? summary?.budgetReserved ?? 0
  const available = budget?.remainingAmount ?? summary?.budgetAvailable ?? Math.max(0, allocated - utilized - reserved)
  const utilPct = budget?.utilizationPercent ?? (allocated > 0 ? ((utilized + reserved) / allocated) * 100 : 0)

  const monthlySeries = Array.isArray(summary?.monthlySpendSeries) ? summary.monthlySpendSeries : []
  const maxTrend = Math.max(...monthlySeries.map((m) => Number(m.amount || 0)), 1)
  const quickTemplates = Array.isArray(summary?.quickReorderTemplates) ? summary.quickReorderTemplates : []
  const orderTimelines = Array.isArray(summary?.orderTimelines) ? summary.orderTimelines : []

  const quickReorder = (tpl) => {
    try {
      localStorage.setItem('eps-raise-prefill', JSON.stringify({
        productId: tpl.productId,
        category: tpl.category,
        title: tpl.name,
        unitPrice: tpl.price,
      }))
    } catch {
      // ignore
    }
    onNavigate('raise-request')
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{formatDate(currentDate)} · {session.departmentName || 'Workspace'}</p>
          <h1>{`${getGreeting(currentDate.getHours())}, ${(session.fullName || 'Employee').split(' ')[0]}.`}</h1>
          <p>My Requisitions summary — Draft {draftCount}, Pending {pending}, Approved {approved}, Rejected {rejected}.</p>
        </div>
        <div className="heading-actions">
          <button className="quiet-button" type="button" onClick={() => onNavigate('catalog')}>
            <Package size={16} /> Browse Catalog
          </button>
          <button className="primary-button" type="button" onClick={() => onNavigate('raise-request')}>
            <Plus size={17} /> Raise request
          </button>
        </div>
      </div>

      {/* Action Required Banner */}
      <section className="signal-panel">
        <div className="signal-icon">
          {rejected > 0 ? <AlertTriangle size={21} /> : <Sparkles size={21} />}
        </div>
        <div>
          <strong>
            {rejected > 0
              ? `Action Required: ${rejected} returned/rejected requisition${rejected > 1 ? 's' : ''} ready to Edit & Resubmit`
              : 'Enterprise Procurement Pipeline Active'}
          </strong>
          <p>
            {pending > 0
              ? `You have ${pending} requisition${pending > 1 ? 's' : ''} in review, ${draftCount} draft${draftCount === 1 ? '' : 's'}, and ${ordersInTransit} PO${ordersInTransit === 1 ? '' : 's'} in fulfillment.`
              : 'All submitted purchase requisitions have completed the approval pipeline.'}
          </p>
        </div>
        <button className="text-button" type="button" onClick={() => onNavigate('requests')}>
          Open My Requisitions <ArrowRight size={15} />
        </button>
      </section>

      {/* KPI Cards matching Employee Spec */}
      <div className="kpi-grid kpi-grid-5">
        <article>
          <span className="kpi-label">Drafts</span>
          <strong>{draftCount}</strong>
          <small><FileEdit size={13} /> Saved locally / DB</small>
        </article>
        <article>
          <span className="kpi-label">Pending Review</span>
          <strong className="amber-text">{pending}</strong>
          <small className="amber-text"><Activity size={13} /> Manager / Finance / Head</small>
        </article>
        <article>
          <span className="kpi-label">Approved</span>
          <strong style={{ color: '#15803D' }}>{approved}</strong>
          <small><CheckCircle2 size={13} /> Cleared for PO fulfillment</small>
        </article>
        <article>
          <span className="kpi-label">Rejected / Returned</span>
          <strong style={{ color: rejected > 0 ? '#B91C1C' : 'inherit' }}>{rejected}</strong>
          <small><RefreshCw size={13} /> Click Thread to Edit &amp; Resubmit</small>
        </article>
        <article>
          <span className="kpi-label">Total Submitted</span>
          <strong>{money(totalAmount)}</strong>
          <small><Clock size={13} /> Avg turnaround {avgApprovalHours}h</small>
        </article>
      </div>

      {/* Middle Row: Spend Trend + Department Budget Ring */}
      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">6-Month Live Analytics</p>
              <h2>Monthly Requisition Spend</h2>
            </div>
            <span className="soft-pill">INR · Live DB</span>
          </div>
          {loading && !monthlySeries.length ? (
            <p className="muted-copy">Loading requisition spend history...</p>
          ) : monthlySeries.length === 0 ? (
            <p className="muted-copy">No requisition spend recorded in the last 6 months.</p>
          ) : (
            <div className="bar-chart-grid">
              {monthlySeries.map((pt) => {
                const heightPct = Math.round((Number(pt.amount || 0) / maxTrend) * 100)
                return (
                  <div className="bar-chart-col" key={pt.month}>
                    <span className="bar-chart-val">{Math.round(Number(pt.amount || 0) / 1000)}k</span>
                    <div className="bar-chart-track">
                      <div className="bar-chart-fill" style={{ height: `${Math.max(4, heightPct)}%` }} />
                    </div>
                    <small>{pt.month}</small>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Budget Guardrail</p>
              <h2>Department Spend Ring</h2>
            </div>
          </div>
          <BudgetRing
            percent={utilPct}
            allocated={allocated}
            utilized={utilized}
            reserved={reserved}
            available={available}
            warning={Boolean(budget?.warningThresholdReached) || utilPct >= 80}
          />
        </section>
      </div>

      {/* Quick Reorder & Live PO Shipments */}
      <div className="dashboard-grid" style={{ marginTop: '24px' }}>
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Verified Catalog</p>
              <h2>Quick Reorder from Approved Items</h2>
            </div>
          </div>
          {quickTemplates.length === 0 ? (
            <p className="muted-copy">No verified catalog items loaded.</p>
          ) : (
            <div className="quick-reorder-list">
              {quickTemplates.map((tpl) => (
                <div className="quick-reorder-row" key={tpl.productId}>
                  <div>
                    <strong>{tpl.name}</strong>
                    <small>{tpl.sku} · {tpl.category} · {tpl.supplier}</small>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <strong>{money(tpl.price)}</strong>
                    <button className="quiet-button" type="button" onClick={() => quickReorder(tpl)}>
                      Order <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Live Fulfillment</p>
              <h2>PO &amp; Shipment Status</h2>
            </div>
          </div>
          {orderTimelines.length === 0 ? (
            <p className="muted-copy">No Purchase Orders issued for your requisitions yet.</p>
          ) : (
            <div className="quick-reorder-list">
              {orderTimelines.map((po) => (
                <div className="quick-reorder-row" key={po.poId}>
                  <div>
                    <strong>{po.poNumber} · {po.supplierName}</strong>
                    <small>
                      {po.requestNumber ? `${po.requestNumber} · ` : ''}
                      {po.trackingNumber ? `Tracking: ${po.trackingNumber} (${po.trackingStatus})` : `Status: ${po.status}`}
                      {po.grnConfirmed ? ' · GRN Confirmed' : ''}
                    </small>
                  </div>
                  <strong>{money(po.grandTotal)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Activity Table */}
      <section className="content-panel" style={{ marginTop: '24px' }}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Click Timeline / Thread on any row for 7-stage progress or Edit &amp; Resubmit</p>
            <h2>My Requisitions ({requests.length})</h2>
          </div>
          <button className="text-button" type="button" onClick={() => onNavigate('requests')}>
            View all <ArrowRight size={15} />
          </button>
        </div>
        <RequestTable
          requests={requests.slice(0, 8)}
          session={session}
          onRefreshRequests={onRefreshRequests}
          onToast={onToast}
        />
      </section>
    </>
  )
}

export default DashboardPage
