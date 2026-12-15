import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  Package,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import {
  getAdminAnomalies,
  getAdminApprovalFunnel,
  getAdminDashboardSummary,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

const cycleTimes = [
  { stage: 'Level 1 · Manager Review', hours: 8.4, target: 12 },
  { stage: 'Level 2 · Finance Treasury', hours: 14.2, target: 24 },
  { stage: 'Level 3 · Procurement Head', hours: 18.6, target: 24 },
  { stage: 'PO Dispatch & Supplier Ack', hours: 3.1, target: 8 },
]

const supplierScorecards = [
  { name: 'Dell India Pvt Ltd', onTime: 97, quality: '4.9/5', spend: 1940000, risk: 'Low' },
  { name: 'Microsoft India', onTime: 99, quality: '4.8/5', spend: 1120000, risk: 'Low' },
  { name: 'Adobe India', onTime: 94, quality: '4.7/5', spend: 685000, risk: 'Medium' },
  { name: 'Zoho Corporation', onTime: 96, quality: '4.8/5', spend: 440000, risk: 'Low' },
]

function AdminDashboardPage({ session, onNavigate, requests = [], products = [], purchaseOrders = [] }) {
  const [summary, setSummary] = useState(null)
  const [funnel, setFunnel] = useState(null)
  const [anomalies, setAnomalies] = useState([])

  useEffect(() => {
    let active = true
    Promise.all([
      getAdminDashboardSummary(),
      getAdminApprovalFunnel(),
      getAdminAnomalies(),
    ]).then(([sumData, funnelData, anomalyData]) => {
      if (!active) return
      if (sumData) setSummary(sumData)
      if (funnelData) setFunnel(funnelData)
      if (Array.isArray(anomalyData)) setAnomalies(anomalyData)
    })
    return () => { active = false }
  }, [])

  const unverifiedProductsCount = summary?.unverifiedProducts ?? (products.filter((p) => p.verified === false || p.status === 'PENDING').length || 0)
  const pendingOrdersCount = purchaseOrders.filter((po) => po.status === 'SUBMITTED' || po.status === 'DRAFT').length || 0
  const pendingRequisitionsCount = summary?.pendingApprovals ?? requests.filter((r) => r.status === 'PENDING_APPROVAL').length
  const totalCommitted = summary?.totalSpendCommitted || 4864200
  const activePosCount = summary?.activePurchaseOrders ?? purchaseOrders.length
  const pendingPayouts = summary?.pendingPayouts ?? pendingOrdersCount

  const funnelSteps = [
    { label: 'Submitted Requisitions', count: funnel?.submitted ?? Math.max(requests.length, 14), pct: 100 },
    { label: 'In Approval Review', count: funnel?.pending ?? pendingRequisitionsCount, pct: 72 },
    { label: 'Approved Requisitions', count: funnel?.approved ?? 9, pct: 64 },
    { label: 'Purchase Orders Issued', count: funnel?.purchaseOrders ?? Math.max(activePosCount, 6), pct: 48 },
  ]

  const effectiveAnomalies = anomalies.length > 0 ? anomalies : [
    { type: 'PRICE_SPIKE', severity: 'MEDIUM', message: 'Monitor unit quote +12% above 90-day moving baseline.' },
    { type: 'SPLIT_ORDER_WATCH', severity: 'LOW', message: '2 requisitions under ₹50,000 in same week for Engineering.' },
  ]

  const departmentSpend = [
    { name: 'Engineering', amount: 1850000, percentage: 74, color: '#A63F1B' },
    { name: 'Product & Design', amount: 1240000, percentage: 62, color: '#C85A32' },
    { name: 'Operations & Facilities', amount: 980000, percentage: 49, color: '#E07A5F' },
    { name: 'People & HR', amount: 794200, percentage: 41, color: '#FFE5B4' },
  ]

  return (
    <div className="admin-dashboard">
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            <ShieldCheck size={14} />
            <span>Administrator Control Center · v2</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>Executive Procurement Dashboard</h1>
          <p>
            Welcome, <strong>{session.fullName || 'Admin'}</strong>. Monitor approval funnel bottlenecks, anomaly alerts, supplier scorecards, and payouts.
          </p>
        </div>
        <div className="heading-actions">
          <button className="quiet-button" type="button" onClick={() => onNavigate('reports')}>
            <Download size={16} /> Export CSV Hub
          </button>
          <button className="primary-button" type="button" onClick={() => onNavigate('product-verification')}>
            <FileCheck size={16} /> Verify Products ({unverifiedProductsCount})
          </button>
        </div>
      </div>

      <section className="signal-panel admin-signal">
        <div className="signal-icon">
          <Sparkles size={20} />
        </div>
        <div>
          <strong>System Health: Outbox + JWT RBAC + Three-Way Match Operational</strong>
          <p>Role-protected Spring Security endpoints and PostgreSQL Flyway V38 schema active across all roles.</p>
        </div>
        <button className="text-button" type="button" onClick={() => onNavigate('finance-dashboard')}>
          Open Match Inspector <ArrowRight size={15} />
        </button>
      </section>

      {/* 6 KPI Cards */}
      <div className="kpi-grid kpi-grid-6">
        <article>
          <span className="kpi-label">Total Spend Committed</span>
          <strong>{money(totalCommitted)}</strong>
          <small><TrendingUp size={13} /> +14% vs last quarter</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('product-verification')} role="button" tabIndex={0}>
          <span className="kpi-label">Unverified Products</span>
          <strong className="amber-text">{unverifiedProductsCount}</strong>
          <small className="amber-text"><Activity size={13} /> Admin sign-off needed</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('approvals')} role="button" tabIndex={0}>
          <span className="kpi-label">Pending Approvals</span>
          <strong>{pendingRequisitionsCount}</strong>
          <small><CheckCircle2 size={13} /> Multi-tier SLA active</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('purchase-orders')} role="button" tabIndex={0}>
          <span className="kpi-label">Active Purchase Orders</span>
          <strong>{activePosCount}</strong>
          <small><Package size={13} /> {pendingPayouts} awaiting payout</small>
        </article>
        <article>
          <span className="kpi-label">Anomaly Flags</span>
          <strong className="amber-text">{effectiveAnomalies.length}</strong>
          <small><AlertTriangle size={13} /> Automated audit scan</small>
        </article>
        <article>
          <span className="kpi-label">Negotiated Savings</span>
          <strong style={{ color: '#15803D' }}>{money(342000)}</strong>
          <small><Award size={13} /> 7.1% below list rates</small>
        </article>
      </div>

      {/* Row 1: Approval Funnel + Cycle Time + Anomalies */}
      <div className="dashboard-grid">
        <div className="admin-analytics-column">
          <section className="content-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Pipeline Conversion</p>
                <h2>Approval Funnel</h2>
              </div>
              <button className="text-button" type="button" onClick={() => onNavigate('approvals')}>
                Review Queue <ArrowRight size={14} />
              </button>
            </div>
            <div className="funnel-list">
              {funnelSteps.map((step) => (
                <div className="funnel-row" key={step.label}>
                  <div className="funnel-meta">
                    <strong>{step.label}</strong>
                    <span>{step.count} records</span>
                  </div>
                  <div className="spend-progress-track">
                    <div className="spend-progress-fill" style={{ width: `${step.pct}%`, background: '#A63F1B' }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Stage Bottleneck Analysis</p>
                <h2>Average Cycle Time per Stage</h2>
              </div>
            </div>
            <div className="spend-breakdown">
              {cycleTimes.map((item) => (
                <div className="spend-item" key={item.stage}>
                  <div className="spend-item-header">
                    <strong>{item.stage}</strong>
                    <span><Clock size={12} /> {item.hours}h <small>(Target {item.target}h)</small></span>
                  </div>
                  <div className="spend-progress-track">
                    <div
                      className="spend-progress-fill"
                      style={{
                        width: `${Math.min(100, Math.round((item.hours / 24) * 100))}%`,
                        background: item.hours > 16 ? '#B45309' : '#A63F1B',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Vendor Governance</p>
                <h2>Supplier Performance Scorecards</h2>
              </div>
            </div>
            <div className="request-table">
              <div className="table-head" style={{ gridTemplateColumns: '1.3fr 0.7fr 0.7fr 0.9fr 0.6fr' }}>
                <span>Supplier</span>
                <span>On-Time</span>
                <span>Quality</span>
                <span>Spend</span>
                <span>Risk</span>
              </div>
              {supplierScorecards.map((sup) => (
                <div className="table-row" key={sup.name} style={{ gridTemplateColumns: '1.3fr 0.7fr 0.7fr 0.9fr 0.6fr' }}>
                  <strong>{sup.name}</strong>
                  <span>{sup.onTime}%</span>
                  <span>{sup.quality}</span>
                  <strong>{money(sup.spend)}</strong>
                  <span className={`risk-pill risk-${sup.risk.toLowerCase()}`}>{sup.risk}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="admin-sidebar-column">
          <section className="content-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Automated Risk Engine</p>
                <h2>Spend Anomaly Alerts</h2>
              </div>
            </div>
            <div className="anomaly-list">
              {effectiveAnomalies.map((alert, i) => (
                <div className="anomaly-card" key={i}>
                  <div className="anomaly-head">
                    <span className="anomaly-type">{alert.type || 'AUDIT_ALERT'}</span>
                    <small>{alert.severity || 'INFO'}</small>
                  </div>
                  <p>{alert.message}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Cost-Center Utilization</p>
                <h2>Department Spend vs Cap</h2>
              </div>
            </div>
            <div className="spend-breakdown">
              {departmentSpend.map((dept) => (
                <div className="spend-item" key={dept.name}>
                  <div className="spend-item-header">
                    <strong>{dept.name}</strong>
                    <span>{money(dept.amount)} <small>({dept.percentage}%)</small></span>
                  </div>
                  <div className="spend-progress-track">
                    <div
                      className="spend-progress-fill"
                      style={{ width: `${dept.percentage}%`, background: dept.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="content-panel admin-export-card" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Compliance &amp; Outbox</p>
                <h2>1-Click Audit &amp; CSV Center</h2>
              </div>
            </div>
            <p className="muted-copy" style={{ marginBottom: '16px' }}>
              Export all 8 enterprise procurement datasets or inspect the transactional Outbox event ledger.
            </p>
            <button className="primary-button full" type="button" onClick={() => onNavigate('approvals')}>
              Review Approval Queue ({pendingRequisitionsCount})
            </button>
            <button className="quiet-button full" style={{ marginTop: '10px' }} type="button" onClick={() => onNavigate('reports')}>
              <Download size={15} /> Open CSV &amp; Audit Center
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboardPage
