import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import RequestTable from '../../components/procurement/RequestTable'
import { getDepartmentBudgetUtilization, getEmployeeDashboard } from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))
const getGreeting = (hour) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening')
const formatDate = (date) => new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)

const monthlySpendSeries = [
  { month: 'Jul', amount: 128000 },
  { month: 'Aug', amount: 185000 },
  { month: 'Sep', amount: 149000 },
  { month: 'Oct', amount: 242000 },
  { month: 'Nov', amount: 198000 },
  { month: 'Dec', amount: 265000 },
]

const quickReorderTemplates = [
  { name: '14-inch Business Laptop', category: 'Laptops', supplier: 'Dell India Pvt Ltd', price: 89900 },
  { name: '27-inch 4K USB-C Monitor', category: 'Monitors', supplier: 'Dell India Pvt Ltd', price: 48900 },
  { name: 'Microsoft 365 E5 Seat', category: 'Software', supplier: 'Microsoft India', price: 18450 },
]

function BudgetRing({ percent = 59, allocated = 2500000, utilized = 1480000, warning = false }) {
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
          Utilized
        </text>
      </svg>
      <div className="budget-ring-details">
        <strong>Department FY Budget</strong>
        <div className="budget-line">
          <span>Allocated</span>
          <strong>{money(allocated)}</strong>
        </div>
        <div className="budget-line">
          <span>Utilized</span>
          <strong>{money(utilized)}</strong>
        </div>
        <div className="budget-line">
          <span>Remaining</span>
          <strong style={{ color: '#15803D' }}>{money(Math.max(0, allocated - utilized))}</strong>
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

  useEffect(() => {
    let active = true
    const uid = session?.userId || session?.id || 20
    const deptId = session?.departmentId || 1
    Promise.all([
      getEmployeeDashboard(uid),
      getDepartmentBudgetUtilization(deptId),
    ]).then(([dashData, budgetData]) => {
      if (!active) return
      if (dashData) setSummary(dashData)
      if (budgetData) setBudget(budgetData)
    })
    return () => { active = false }
  }, [session?.userId, session?.id, session?.departmentId])

  const currentDate = new Date()
  const pending = summary?.openRequests ?? requests.filter((r) => r.status === 'PENDING_APPROVAL').length
  const approved = summary?.approvedCount ?? requests.filter((r) => r.status === 'APPROVED').length
  const rejected = summary?.rejectedCount ?? requests.filter((r) => r.status === 'REJECTED').length
  const ordersInTransit = summary?.ordersInTransit ?? 2
  const avgApprovalHours = summary?.avgApprovalHours ?? 14.5
  const totalAmount = summary?.totalSpend ?? requests.reduce((sum, r) => sum + Number(r.amount || 0), 0)

  const allocated = budget?.allocatedAmount ?? summary?.budgetAllocated ?? 2500000
  const utilized = budget?.utilizedAmount ?? summary?.budgetUtilized ?? 1480000
  const utilPct = budget?.utilizationPercent ?? (allocated > 0 ? (utilized / allocated) * 100 : 59)
  const maxTrend = Math.max(...monthlySpendSeries.map((m) => m.amount), 1)

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{formatDate(currentDate)} · {session.departmentName || 'Engineering'}</p>
          <h1>{`${getGreeting(currentDate.getHours())}, ${(session.fullName || 'Rajesh').split(' ')[0]}.`}</h1>
          <p>Employee Dashboard v2 — track approvals, department budget headroom, and active shipments in one view.</p>
        </div>
        <div className="heading-actions">
          <button className="quiet-button" type="button" onClick={() => onNavigate('catalog')}>
            <Package size={16} /> Browse Catalog
          </button>
          <button className="primary-button" type="button" onClick={() => onNavigate('raise')}>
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
              ? `Action Required: ${rejected} rejected requisition${rejected > 1 ? 's' : ''} ready to edit & resubmit`
              : 'Enterprise Procurement Pipeline Active'}
          </strong>
          <p>
            {pending > 0
              ? `You have ${pending} requisition${pending > 1 ? 's' : ''} awaiting Manager / Finance sign-off and ${ordersInTransit} PO${ordersInTransit === 1 ? '' : 's'} in transit.`
              : 'All your submitted purchase requisitions have completed the approval pipeline.'}
          </p>
        </div>
        <button className="text-button" type="button" onClick={() => onNavigate('requests')}>
          Open Requests <ArrowRight size={15} />
        </button>
      </section>

      {/* 5 KPI Cards */}
      <div className="kpi-grid kpi-grid-5">
        <article>
          <span className="kpi-label">Open Requests</span>
          <strong className="amber-text">{pending}</strong>
          <small className="amber-text"><Activity size={13} /> In review queue</small>
        </article>
        <article>
          <span className="kpi-label">Approved This Cycle</span>
          <strong style={{ color: '#15803D' }}>{approved}</strong>
          <small><ShieldCheck size={13} /> Ready for PO fulfillment</small>
        </article>
        <article>
          <span className="kpi-label">Total Spend Submitted</span>
          <strong>{money(totalAmount)}</strong>
          <small><TrendingUp size={13} /> {requests.length} requisitions</small>
        </article>
        <article>
          <span className="kpi-label">Orders In Transit</span>
          <strong>{ordersInTransit}</strong>
          <small><Package size={13} /> Live courier ETA synced</small>
        </article>
        <article>
          <span className="kpi-label">Avg Approval Turnaround</span>
          <strong>{avgApprovalHours}h</strong>
          <small><Clock size={13} /> SLA target: 24.0h</small>
        </article>
      </div>

      {/* Middle Row: Spend Trend + Department Budget Ring */}
      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">6-Month Analytics</p>
              <h2>Monthly Requisition Spend</h2>
            </div>
            <span className="soft-pill">INR · FY 2026</span>
          </div>
          <div className="bar-chart-grid">
            {monthlySpendSeries.map((pt) => {
              const heightPct = Math.round((pt.amount / maxTrend) * 100)
              return (
                <div className="bar-chart-col" key={pt.month}>
                  <span className="bar-chart-val">{Math.round(pt.amount / 1000)}k</span>
                  <div className="bar-chart-track">
                    <div className="bar-chart-fill" style={{ height: `${heightPct}%` }} />
                  </div>
                  <small>{pt.month}</small>
                </div>
              )
            })}
          </div>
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
            warning={Boolean(budget?.warningThresholdReached) || utilPct >= 80}
          />
        </section>
      </div>

      {/* Bottom Row: Activity Table + Workflow & Quick Reorder */}
      <div className="dashboard-grid" style={{ marginTop: '24px' }}>
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Your activity · Click Thread to comment or resubmit</p>
              <h2>Recent requisitions</h2>
            </div>
            <button className="text-button" type="button" onClick={() => onNavigate('requests')}>
              View all <ArrowRight size={15} />
            </button>
          </div>
          <RequestTable
            requests={requests.slice(0, 6)}
            session={session}
            onRefreshRequests={onRefreshRequests}
            onToast={onToast}
          />
        </section>

        <div className="stack-column">
          <section className="content-panel workflow-card">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Live Approval Tracker</p>
                <h2>3-Tier Chain</h2>
              </div>
            </div>
            <div className={`workflow-step ${pending > 0 ? 'active' : 'done'}`}>
              <span>01</span>
              <div>
                <strong>Manager review</strong>
                <small>Team necessity &amp; budget reserve</small>
              </div>
              <ShieldCheck size={17} />
            </div>
            <div className={`workflow-step ${approved > 0 ? 'active' : ''}`}>
              <span>02</span>
              <div>
                <strong>Finance treasury</strong>
                <small>Cost-center &amp; three-way match check</small>
              </div>
              <ShieldCheck size={17} />
            </div>
            <div className="workflow-step">
              <span>03</span>
              <div>
                <strong>Procurement head</strong>
                <small>Final sign-off &amp; PO issue</small>
              </div>
              <ShieldCheck size={17} />
            </div>
          </section>

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Quick Reorder Templates</p>
                <h2>Frequently Ordered</h2>
              </div>
            </div>
            <div className="quick-reorder-list">
              {quickReorderTemplates.map((item) => (
                <div className="quick-reorder-row" key={item.name}>
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.supplier} · {money(item.price)}</small>
                  </div>
                  <button
                    type="button"
                    className="quiet-button"
                    onClick={() => onNavigate('raise')}
                  >
                    <RefreshCw size={13} /> Reorder
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

export default DashboardPage
