import LoadingSkeleton from '../../components/common/LoadingSkeleton'
import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Download,
  FileCheck,
  Layers,
  LockKeyhole,
  Package,
  ShieldCheck,
  Sliders,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react'
import {
  getAdminAnomalies,
  getAdminApprovalFunnel,
  getAdminDashboardSummary,
  getCategories,
  getProducts,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

function AdminDashboardPage({ session, onNavigate }) {
  const [summary, setSummary] = useState()
  const [funnel, setFunnel] = useState([])
  const [anomalies, setAnomalies] = useState([])
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])

  useEffect(() => {
    let active = true
    getAdminDashboardSummary().then((data) => {
      if (active) setSummary(data)
    }).catch(() => { if (active) setSummary(null) })
    Promise.all([
      getAdminApprovalFunnel().catch(() => []),
      getAdminAnomalies().catch(() => []),
      getCategories().catch(() => []),
      getProducts().catch(() => []),
    ]).then(([funnelData, anomalyData, catData, prodData]) => {
      if (!active) return
      if (Array.isArray(funnelData)) setFunnel(funnelData)
      if (Array.isArray(anomalyData)) setAnomalies(anomalyData)
      if (Array.isArray(catData)) setCategories(catData)
      if (Array.isArray(prodData)) setProducts(prodData)
    })
    return () => { active = false }
  }, [])

  const openCategoryCatalog = (categoryId = 'ALL') => {
    try {
      if (categoryId && categoryId !== 'ALL') {
        localStorage.setItem('eps-admin-selected-category', String(categoryId))
      } else {
        localStorage.removeItem('eps-admin-selected-category')
      }
    } catch {
      // ignore
    }
    onNavigate('admin-products')
  }

  if (summary === undefined) return <LoadingSkeleton />
  if (!summary) return <p role="alert" className="error-banner">Unable to load the administration dashboard.</p>

  const cycleTimes = Array.isArray(summary?.cycleTimes) ? summary.cycleTimes : []
  const supplierScorecards = Array.isArray(summary?.supplierScorecards) ? summary.supplierScorecards : []
  const departmentSpend = Array.isArray(summary?.departmentSpend) ? summary.departmentSpend : []
  const maxFunnelCount = Math.max(...funnel.map((s) => Number(s.count || 0)), 1)

  return (
    <div className="admin-dashboard">
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            <ShieldCheck size={14} />
            <span>Admin Control Center · Access, Config &amp; System Health</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>Platform Administration Dashboard</h1>
          <p>
            Welcome, <strong>{session.fullName || 'Admin'}</strong>. Manage users, lockouts, thresholds, master data, and system health (SoD: Admin never approves PRs or payouts).
          </p>
        </div>
        <div className="heading-actions">
          <button className="quiet-button" type="button" onClick={() => openCategoryCatalog('ALL')}>
            <Layers size={16} /> Categories &amp; Products ({categories.length})
          </button>
          <button className="quiet-button" type="button" onClick={() => onNavigate('admin-reports')}>
            <Download size={16} /> Export CSV Hub
          </button>
          <button className="primary-button" type="button" onClick={() => onNavigate('admin-users')}>
            <Users size={16} /> Manage Users ({summary?.lockedUsers ?? 0} Locked)
          </button>
        </div>
      </div>

      <section className="signal-panel admin-signal">
        <div className="signal-icon"><Sparkles size={20} /></div>
        <div>
          <strong>System Health: Outbox ({summary?.outboxPending ?? 0} pending, {summary?.outboxFailed ?? 0} failed) · {summary?.activeSseConnections ?? 0} live SSE streams</strong>
          <p>Admin manages access, lockouts, cost centers, quarterly budgets, and approval thresholds while preserving Separation of Duties.</p>
        </div>
        <button className="text-button" type="button" onClick={() => onNavigate('admin-health')}>
          Open System Health <ArrowRight size={15} />
        </button>
      </section>

      {/* 6 Real KPI Cards */}
      <div className="kpi-grid kpi-grid-6">
        <article className="kpi-actionable" onClick={() => onNavigate('admin-users')} role="button" tabIndex={0}>
          <span className="kpi-label">Enterprise Users</span>
          <strong>{summary?.totalUsers ?? 0}</strong>
          <small>{summary?.lockedUsers ?? 0} currently locked</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('admin-security')} role="button" tabIndex={0}>
          <span className="kpi-label">Locked Accounts</span>
          <strong className="amber-text">{summary?.lockedUsers ?? 0}</strong>
          <small><LockKeyhole size={13} /> Click to inspect attempts</small>
        </article>
        <article className="kpi-actionable" onClick={() => openCategoryCatalog('ALL')} role="button" tabIndex={0}>
          <span className="kpi-label">Categories &amp; Catalog</span>
          <strong>{summary?.totalCategories ?? categories.length} Cat / {summary?.totalProducts ?? products.length} Items</strong>
          <small><FileCheck size={13} /> {summary?.unverifiedProducts ?? 0} unverified · Edit / CSV Import</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('admin-config')} role="button" tabIndex={0}>
          <span className="kpi-label">PO Spend Committed</span>
          <strong>{money(summary?.totalSpendCommitted ?? 0)}</strong>
          <small>{summary?.activePurchaseOrders ?? 0} POs · {summary?.paidOrders ?? 0} paid</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('admin-health')} role="button" tabIndex={0}>
          <span className="kpi-label">Outbox Queue</span>
          <strong>{summary?.outboxPending ?? 0}</strong>
          <small><Activity size={13} /> {summary?.outboxFailed ?? 0} failed / {summary?.storageErrors ?? 0} S3 err</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('admin-config')} role="button" tabIndex={0}>
          <span className="kpi-label">Active Suppliers</span>
          <strong>{summary?.totalSuppliers ?? 0}</strong>
          <small><Sliders size={13} /> Config &amp; blacklists</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <div className="admin-analytics-column">
          <section className="content-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">Live Database Pipeline</p><h2>Procurement Approval Funnel</h2></div>
            </div>
            <div className="funnel-list">
              {funnel.map((step) => {
                const pct = Math.round((Number(step.count || 0) / maxFunnelCount) * 100)
                return (
                  <div className="funnel-row" key={step.stage}>
                    <div className="funnel-meta">
                      <strong>{step.stage}</strong>
                      <span>{step.count} records</span>
                    </div>
                    <div className="spend-progress-track">
                      <div className="spend-progress-fill" style={{ width: `${pct}%`, background: '#A63F1B' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div><p className="eyebrow">Computed from approval_history</p><h2>Average Stage Cycle Time</h2></div>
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
                        width: `${Math.min(100, Math.round((item.hours / Math.max(item.target, 1)) * 100))}%`,
                        background: item.hours > item.target ? '#B45309' : '#A63F1B',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div><p className="eyebrow">Vendor Governance</p><h2>Live Supplier Scorecards</h2></div>
            </div>
            <div className="request-table">
              <div className="table-head" style={{ gridTemplateColumns: '1.3fr 0.7fr 0.7fr 0.9fr 0.7fr' }}>
                <span>Supplier</span><span>On-Time</span><span>Rejection</span><span>PO Spend</span><span>Status</span>
              </div>
              {supplierScorecards.map((sup) => (
                <div className="table-row" key={sup.supplierId} style={{ gridTemplateColumns: '1.3fr 0.7fr 0.7fr 0.9fr 0.7fr' }}>
                  <strong>{sup.name}</strong>
                  <span>{sup.onTime}%</span>
                  <span>{sup.rejectionRate}%</span>
                  <strong>{money(sup.spend)}</strong>
                  <span className={`risk-pill ${sup.blacklisted ? 'risk-high' : 'risk-low'}`}>{sup.blacklisted ? 'BLACKLISTED' : 'ACTIVE'}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="admin-sidebar-column">
          <section className="content-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">Live Security &amp; SLA Watch</p><h2>System Alerts</h2></div>
            </div>
            <div className="anomaly-list">
              {anomalies.length === 0 ? (
                <p className="muted-copy">No active anomalies or locked accounts detected.</p>
              ) : (
                anomalies.map((a, idx) => (
                  <div className="anomaly-item" key={idx}>
                    <AlertTriangle size={16} style={{ flexShrink: 0, color: a.severity === 'HIGH' ? '#B91C1C' : '#B45309' }} />
                    <div>
                      <strong>{a.type}</strong>
                      <small style={{ display: 'block' }}>{a.message}</small>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div><p className="eyebrow">Live Department Allocations</p><h2>Spend by Department</h2></div>
            </div>
            <div className="spend-breakdown">
              {departmentSpend.map((d) => (
                <div className="spend-item" key={d.departmentId}>
                  <div className="spend-item-header">
                    <strong>{d.name}</strong>
                    <span>{money(d.amount)} <small>({d.percentage}%)</small></span>
                  </div>
                  <div className="spend-progress-track">
                    <div className="spend-progress-fill" style={{ width: `${d.percentage}%`, background: '#A63F1B' }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Master Catalog Control</p>
                <h2>Categories &amp; Products</h2>
              </div>
              <button className="primary-button sm-button" type="button" onClick={() => openCategoryCatalog('ALL')}>
                <Upload size={13} /> Manage / Import CSV
              </button>
            </div>
            {categories.length === 0 ? (
              <p className="muted-copy">No categories loaded yet. Open Categories &amp; Products to create or import CSV.</p>
            ) : (
              <div className="quick-reorder-list">
                {categories.map((cat) => {
                  const itemCount = products.filter((p) => String(p.categoryId) === String(cat.categoryId)).length
                  return (
                    <div className="quick-reorder-row" key={cat.categoryId}>
                      <div>
                        <strong>{cat.categoryName}</strong>
                        <small>{itemCount} product(s) · {cat.status || 'ACTIVE'}</small>
                      </div>
                      <button
                        type="button"
                        className="quiet-button sm-button"
                        onClick={() => openCategoryCatalog(cat.categoryId)}
                      >
                        <Package size={13} /> Manage <ArrowRight size={12} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboardPage
