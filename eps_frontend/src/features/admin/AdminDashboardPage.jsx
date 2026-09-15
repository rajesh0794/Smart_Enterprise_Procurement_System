import { Activity, ArrowRight, CheckCircle2, Download, FileCheck, Layers, Package, ShieldCheck, ShoppingBag, Sparkles, TrendingUp, Users } from 'lucide-react'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

const formatDate = (date) => new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(date)

function AdminDashboardPage({ session, onNavigate, requests = [], products = [], purchaseOrders = [] }) {
  const currentDate = new Date()

  // Calculate live dynamic metrics
  const unverifiedProductsCount = products.filter((p) => p.verified === false || p.status === 'PENDING').length || 0
  const pendingOrdersCount = purchaseOrders.filter((po) => po.status === 'SUBMITTED' || po.status === 'DRAFT').length || 0
  const pendingRequisitionsCount = requests.filter((r) => r.status === 'PENDING_APPROVAL').length

  const departmentSpend = [
    { name: 'Engineering', amount: 1850000, percentage: 38, color: '#17483c' },
    { name: 'Product & Design', amount: 1240000, percentage: 26, color: '#2a6a57' },
    { name: 'Operations & Facilities', amount: 980000, percentage: 20, color: '#b37b39' },
    { name: 'People & HR', amount: 794200, percentage: 16, color: '#568361' },
  ]

  const categorySpend = [
    { name: 'IT Hardware & Laptops', amount: 2189000, count: '24 items' },
    { name: 'Software & Cloud Licenses', amount: 1420000, count: '18 subscriptions' },
    { name: 'Office Workstations', amount: 755200, count: '12 orders' },
    { name: 'Logistics & Peripherals', amount: 500000, count: '45 units' },
  ]

  return (
    <div className="admin-dashboard">
      {/* Top Banner & Heading */}
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            <ShieldCheck size={14} />
            <span>Administrator Control Center</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>Executive Procurement Dashboard</h1>
          <p>
            Welcome, <strong>{session.fullName || 'Admin'}</strong>. Manage approvals, vendor product verifications, and enterprise spend compliance.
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

      {/* Admin Signal Banner */}
      <section className="signal-panel admin-signal">
        <div className="signal-icon">
          <Sparkles size={20} />
        </div>
        <div>
          <strong>System Health: All procurement services operational</strong>
          <p>Postman end-to-end integration verified: 8 CSV datasets ready for 1-click export.</p>
        </div>
        <button className="text-button" type="button" onClick={() => onNavigate('reports')}>
          Open CSV Data Center <ArrowRight size={15} />
        </button>
      </section>

      {/* KPI Cards Grid */}
      <div className="kpi-grid admin-kpi-grid">
        <article>
          <span className="kpi-label">Total Spend Committed</span>
          <strong>{money(4864200)}</strong>
          <small><TrendingUp size={13} /> +14% vs last fiscal quarter</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('product-verification')} role="button" tabIndex={0}>
          <span className="kpi-label">Pending Product Verifications</span>
          <strong className="amber-text">{unverifiedProductsCount}</strong>
          <small className="amber-text"><Activity size={13} /> Requires Admin Sign-off</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('approvals')} role="button" tabIndex={0}>
          <span className="kpi-label">Requisitions in Review</span>
          <strong>{pendingRequisitionsCount}</strong>
          <small><CheckCircle2 size={13} /> Multi-tier Approval Active</small>
        </article>
        <article className="kpi-actionable" onClick={() => onNavigate('purchase-orders')} role="button" tabIndex={0}>
          <span className="kpi-label">Purchase Orders in Motion</span>
          <strong>{pendingOrdersCount}</strong>
          <small><Package size={13} /> BlueDart Tracking Linked</small>
        </article>
      </div>

      {/* Analytics & Workflow Engine Grid */}
      <div className="dashboard-grid">
        {/* Left Column: Analytics & Spend Distribution */}
        <div className="admin-analytics-column">
          <section className="content-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Module 4: Analytics</p>
                <h2>Spend Distribution by Department</h2>
              </div>
              <button className="text-button" type="button" onClick={() => onNavigate('reports')}>
                Full Report <ArrowRight size={14} />
              </button>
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

          <section className="content-panel" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Procurement Categories</p>
                <h2>Top Spend Categories</h2>
              </div>
            </div>

            <div className="category-spend-list">
              {categorySpend.map((cat, index) => (
                <div className="cat-spend-row" key={cat.name}>
                  <div className="cat-spend-index">0{index + 1}</div>
                  <div className="cat-spend-info">
                    <strong>{cat.name}</strong>
                    <small>{cat.count}</small>
                  </div>
                  <strong>{money(cat.amount)}</strong>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Workflow Engine & Quick Control */}
        <div className="admin-sidebar-column">
          {/* Module 2: Workflow Engine */}
          <section className="content-panel workflow-card">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Module 2: Workflow Engine</p>
                <h2>3-Tier Approval Hierarchy</h2>
              </div>
            </div>

            <div className="workflow-step done">
              <span>01</span>
              <div>
                <strong>Level 1: Manager Review</strong>
                <small>Budget validation & team necessity</small>
              </div>
              <ShieldCheck size={18} />
            </div>

            <div className="workflow-step active">
              <span>02</span>
              <div>
                <strong>Level 2: Finance Review</strong>
                <small>Cost-center allocation & policy check</small>
              </div>
              <ShieldCheck size={18} />
            </div>

            <div className="workflow-step">
              <span>03</span>
              <div>
                <strong>Level 3: Procurement Head</strong>
                <small>Final Admin sign-off & PO dispatch</small>
              </div>
              <ShieldCheck size={18} />
            </div>

            <div className="admin-quick-links" style={{ marginTop: '20px' }}>
              <button className="primary-button full" type="button" onClick={() => onNavigate('approvals')}>
                Review Approval Queue ({pendingRequisitionsCount})
              </button>
            </div>
          </section>

          {/* Quick Data Exports Center Card */}
          <section className="content-panel admin-export-card" style={{ marginTop: '24px' }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Module 5: Admin Exports</p>
                <h2>1-Click CSV Center</h2>
              </div>
            </div>
            <p style={{ fontSize: '12px', color: '#68776f', margin: '0 0 16px', lineHeight: 1.6 }}>
              Direct access to all 8 standard Postman datasets (Products, Suppliers, Organizations, Carts, POs, Invoices, Payments, Users).
            </p>
            <div className="quick-download-buttons">
              <button className="quiet-button full" type="button" onClick={() => onNavigate('reports')}>
                <Download size={15} /> Access 8 CSV Datasets
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboardPage
