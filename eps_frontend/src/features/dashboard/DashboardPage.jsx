import { Activity, ArrowRight, Plus, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react'
import RequestTable from '../../components/procurement/RequestTable'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))
const getGreeting = (hour) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening')
const formatDate = (date) => new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)

function DashboardPage({ session = {}, requests = [], onNavigate }) {
  const currentDate = new Date()
  const pending = requests.filter((request) => request.status === 'PENDING_APPROVAL').length
  const approved = requests.filter((request) => request.status === 'APPROVED').length
  const rejected = requests.filter((request) => request.status === 'REJECTED').length
  const totalAmount = requests.reduce((sum, r) => sum + Number(r.amount || 0), 0)

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{formatDate(currentDate)}</p>
          <h1>{`${getGreeting(currentDate.getHours())}, ${(session.fullName || 'Rajesh').split(' ')[0]}.`}</h1>
          <p>Keep your team moving with a clear view of every purchase in motion.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => onNavigate('raise')}>
          <Plus size={17} /> Raise request
        </button>
      </div>

      <section className="signal-panel">
        <div className="signal-icon">
          <Sparkles size={21} />
        </div>
        <div>
          <strong>Enterprise Procurement Pipeline Active</strong>
          <p>
            {pending > 0
              ? `You have ${pending} requisition${pending > 1 ? 's' : ''} awaiting Administrator approval.`
              : 'All your submitted purchase requisitions have been processed.'}
          </p>
        </div>
        <button className="text-button" type="button" onClick={() => onNavigate('requests')}>
          View requisitions <ArrowRight size={15} />
        </button>
      </section>

      <div className="kpi-grid">
        <article>
          <span className="kpi-label">Total requisitions</span>
          <strong>{requests.length}</strong>
          <small><Activity size={13} /> {money(totalAmount)} submitted</small>
        </article>
        <article>
          <span className="kpi-label">Awaiting approval</span>
          <strong className="amber-text">{pending}</strong>
          <small className="amber-text"><Activity size={13} /> In review queue</small>
        </article>
        <article>
          <span className="kpi-label">Approved</span>
          <strong style={{ color: '#17483c' }}>{approved}</strong>
          <small><ShieldCheck size={13} /> Ready for purchase order</small>
        </article>
        <article>
          <span className="kpi-label">Rejected</span>
          <strong>{rejected}</strong>
          <small>{rejected > 0 ? 'Requires adjustments' : '0 rejected'}</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Your activity</p>
              <h2>Recent requisitions</h2>
            </div>
            <button className="text-button" type="button" onClick={() => onNavigate('requests')}>
              View all <ArrowRight size={15} />
            </button>
          </div>
          <RequestTable requests={requests.slice(0, 5)} />
        </section>

        <section className="content-panel workflow-card">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">The approval path</p>
              <h2>Where requests go</h2>
            </div>
          </div>
          <div className={`workflow-step ${pending > 0 ? 'active' : 'done'}`}>
            <span>01</span>
            <div>
              <strong>Manager review</strong>
              <small>Team and budget check</small>
            </div>
            <ShieldCheck size={17} />
          </div>
          <div className={`workflow-step ${approved > 0 ? 'active' : ''}`}>
            <span>02</span>
            <div>
              <strong>Finance review</strong>
              <small>Spend policy and funds</small>
            </div>
            <ShieldCheck size={17} />
          </div>
          <div className="workflow-step">
            <span>03</span>
            <div>
              <strong>Procurement head</strong>
              <small>Final approval and PO</small>
            </div>
            <ShieldCheck size={17} />
          </div>
        </section>
      </div>
    </>
  )
}

export default DashboardPage
