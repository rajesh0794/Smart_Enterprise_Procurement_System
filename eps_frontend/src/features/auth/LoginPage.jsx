import { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Workflow,
} from 'lucide-react'
import { loginUser, registerUser } from '../../services/authApi'
import { normalizeRole } from '../../config/roles'
import logoSvg from '../../assets/logo.svg'

const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true'

const enterpriseRoles = [
  {
    key: 'EMPLOYEE',
    label: 'Employee — Requester',
    shortLabel: 'Employee',
    portal: 'employee',
    title: 'Sign in to Procure Flow',
    subtitle: 'Browse catalog, raise purchase requisitions & track live approvals.',
    emailLabel: 'Employee Email',
    placeholder: 'rajesh.kumar@abctech.com',
    demoName: 'Rajesh Kumar',
    demoEmail: 'rajesh.kumar@abctech.com',
    demoPassword: 'password123',
    stageNote: 'Employee Requester · Raise Requests & Track Orders',
  },
  {
    key: 'MANAGER',
    label: 'Manager — Level 1 Approval',
    shortLabel: 'Manager',
    portal: 'employee',
    title: 'Sign in as Manager',
    subtitle: 'Review department requests and execute Level 1 approvals.',
    emailLabel: 'Manager Email',
    placeholder: 'anitha.reddy@abctech.com',
    demoName: 'Anitha Reddy',
    demoEmail: 'anitha.reddy@abctech.com',
    demoPassword: 'password123',
    stageNote: 'Level 1 Approval · Department Manager Only',
  },
  {
    key: 'FINANCE',
    label: 'Finance — Level 2 & 3-Way Match',
    shortLabel: 'Finance',
    portal: 'employee',
    title: 'Sign in as Finance',
    subtitle: 'Reserve department budgets, verify ±2% three-way match & payables.',
    emailLabel: 'Finance Email',
    placeholder: 'rahul.verma@abctech.com',
    demoName: 'Rahul Verma',
    demoEmail: 'rahul.verma@abctech.com',
    demoPassword: 'password123',
    stageNote: 'Level 2 Approval · Budget & ±2% Three-Way Match',
  },
  {
    key: 'PROCUREMENT_HEAD',
    label: 'Procurement Head — Level 3 Final',
    shortLabel: 'Procurement Head',
    portal: 'employee',
    title: 'Sign in as Procurement Head',
    subtitle: 'Exclusive Level 3 final sign-off, contracts & high-value orders.',
    emailLabel: 'Procurement Head Email',
    placeholder: 'head@abctech.com',
    demoName: 'Meera Iyer',
    demoEmail: 'head@abctech.com',
    demoPassword: 'password123',
    stageNote: 'Level 3 Final Approval · Procurement Head Only',
  },
  {
    key: 'WAREHOUSE',
    label: 'Warehouse — GRN & Stock',
    shortLabel: 'Warehouse',
    portal: 'employee',
    title: 'Sign in as Warehouse',
    subtitle: 'Confirm incoming deliveries via QR Goods Receipt (GRN) & inventory.',
    emailLabel: 'Warehouse Email',
    placeholder: 'warehouse@abctech.com',
    demoName: 'Vikram Rao',
    demoEmail: 'warehouse@abctech.com',
    demoPassword: 'password123',
    stageNote: 'Receiving Dock · Goods Receipt (GRN)',
  },
  {
    key: 'AUDITOR',
    label: 'Auditor — Read-Only Compliance',
    shortLabel: 'Auditor',
    portal: 'employee',
    title: 'Sign in as Auditor',
    subtitle: 'Inspect audit logs, transactional outbox events & CSV exports.',
    emailLabel: 'Auditor Email',
    placeholder: 'auditor@abctech.com',
    demoName: 'Arjun Menon',
    demoEmail: 'auditor@abctech.com',
    demoPassword: 'password123',
    stageNote: 'Read-Only Compliance & Transactional Outbox Audit',
  },
  {
    key: 'ADMIN',
    label: 'Admin — System Control',
    shortLabel: 'Admin',
    portal: 'admin',
    title: 'Sign in as Admin',
    subtitle: 'Catalog verification, vendor management, payouts & analytics.',
    emailLabel: 'Admin Email',
    placeholder: 'techcraftx09@gmail.com',
    demoName: 'Techcraft Admin',
    demoEmail: 'techcraftx09@gmail.com',
    demoPassword: 'password',
    stageNote: 'System Admin · Catalog, Payouts & Reports (L3 is Proc Head only)',
  },
  {
    key: 'SUPPLIER',
    label: 'Supplier — Vendor Portal',
    shortLabel: 'Supplier',
    portal: 'supplier',
    title: 'Sign in as Supplier',
    subtitle: 'Accept purchase orders, update dispatch tracking & settlements.',
    emailLabel: 'Supplier Email',
    placeholder: 'sales@dell.co.in',
    demoName: 'Dell India Pvt Ltd',
    demoEmail: 'sales@dell.co.in',
    demoPassword: 'supplier123',
    stageNote: 'Supplier Portal · Orders & Dispatch Tracking',
  },
]

const supplierQuickAccounts = [
  { label: 'Dell India Pvt Ltd (Laptops)', fullName: 'Dell India Pvt Ltd', email: 'sales@dell.co.in' },
  { label: 'Microsoft India (Software)', fullName: 'Microsoft India', email: 'sales@microsoft.eps' },
  { label: 'Adobe India (Design)', fullName: 'Adobe India', email: 'sales@adobe.eps' },
  { label: 'Atlassian India (Dev)', fullName: 'Atlassian India', email: 'sales@atlassian.eps' },
  { label: 'Zoho Corporation (Business)', fullName: 'Zoho Corporation', email: 'sales@zoho.eps' },
  { label: 'Slack Technologies (Collab)', fullName: 'Slack Technologies', email: 'sales@slack.eps' },
]

const procurementFlowSteps = [
  { step: '01', actor: 'Employee', action: 'Selects catalog items & raises requisition' },
  { step: '02', actor: 'Manager (L1)', action: 'Validates team necessity (SoD locked)' },
  { step: '03', actor: 'Finance (L2)', action: 'Reserves dept budget & verifies ±2% match' },
  { step: '04', actor: 'Proc Head (L3)', action: 'Exclusive final sign-off -> PO issued' },
  { step: '05', actor: 'Supplier & Warehouse', action: 'Updates dispatch -> QR Goods Receipt (GRN)' },
  { step: '06', actor: 'Payout & Outbox', action: 'Disburses settlement, emails & SSE alerts' },
]

function LoginPage({ onLogin }) {
  const [selectedRoleKey, setSelectedRoleKey] = useState('EMPLOYEE')
  const [selectedSupplierEmail, setSelectedSupplierEmail] = useState(supplierQuickAccounts[0].email)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [isRegistering, setIsRegistering] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)

  const activeRole = enterpriseRoles.find((r) => r.key === selectedRoleKey) || enterpriseRoles[0]

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
    setIsSuccess(false)
  }

  const handleRoleChange = (event) => {
    const nextKey = event.target.value
    const nextRole = enterpriseRoles.find((r) => r.key === nextKey) || enterpriseRoles[0]
    setSelectedRoleKey(nextRole.key)
    setIsRegistering(false)
    setError('')
    setIsSuccess(false)
    if (isDemoMode) {
      setForm({
        fullName: nextRole.demoName,
        email: nextRole.demoEmail,
        password: nextRole.demoPassword,
      })
      if (nextRole.key === 'SUPPLIER') {
        setSelectedSupplierEmail(nextRole.demoEmail)
      }
    } else {
      setForm({ fullName: '', email: '', password: '' })
    }
  }

  const fillActiveDemoCredentials = () => {
    if (!isDemoMode) return
    setIsRegistering(false)
    setForm({
      fullName: activeRole.demoName,
      email: activeRole.demoEmail,
      password: activeRole.demoPassword,
    })
    setError('')
    setIsSuccess(false)
  }

  const handleSupplierPresetChange = (event) => {
    const email = event.target.value
    setSelectedSupplierEmail(email)
    if (!isDemoMode) return
    const sup = supplierQuickAccounts.find((s) => s.email === email) || supplierQuickAccounts[0]
    setForm({ fullName: sup.fullName, email: sup.email, password: 'supplier123' })
    setError('')
    setIsSuccess(false)
  }

  const toggleRegisterMode = () => {
    setIsRegistering((current) => !current)
    setSelectedRoleKey('EMPLOYEE')
    setShowPassword(false)
    setError('')
    setIsSuccess(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedEmail = String(form.email || '').trim()
    const trimmedName = String(form.fullName || '').trim()

    if (isRegistering && !trimmedName) {
      setError('Please enter your full name to create an account.')
      return
    }
    if (!trimmedEmail) {
      setError('Please enter your email address.')
      return
    }
    if (!form.password) {
      setError('Please enter your password.')
      return
    }

    setIsSubmitting(true)
    setError('')
    setIsSuccess(false)

    try {
      const payload = {
        fullName: trimmedName,
        email: trimmedEmail,
        password: form.password,
      }

      if (isRegistering) {
        await registerUser(payload)
        setIsRegistering(false)
        setSelectedRoleKey('EMPLOYEE')
        setForm((current) => ({ ...current, fullName: trimmedName, email: trimmedEmail }))
        setError('Account created! Click Continue to sign in with your new account.')
        setIsSuccess(true)
      } else {
        const user = await loginUser(payload, activeRole.portal)
        const parsedUserId = Number(user.id)
        const normalizedRole = normalizeRole(user.role || activeRole.key)
        onLogin({
          ...user,
          role: normalizedRole,
          accessToken: user.accessToken || user.token,
          refreshToken: user.refreshToken || '',
          token: user.accessToken || user.token,
          fullName: user.fullName || activeRole.demoName,
          userId: Number.isFinite(parsedUserId) && parsedUserId > 0 ? parsedUserId : (activeRole.key === 'ADMIN' ? 5 : activeRole.key === 'SUPPLIER' ? 1 : 7),
        })
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          (isRegistering
            ? 'Registration failed. Please check your details and try again.'
            : 'Login failed. Check your credentials and try again.')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page entry-landing-page">
      <div className="entry-split-shell">
        {/* Left Hero: How Procure Flow Works & Flow Diagram */}
        <section className="entry-showcase" aria-label="Platform Overview and Flow">
          <div className="entry-eyebrow-pill">
            <Workflow size={14} />
            <span>Smart Enterprise Procurement System · EPS v2</span>
          </div>

          <h2 className="entry-headline">
            End-to-end corporate procurement with stage-enforced governance.
          </h2>
          <p className="entry-lead">
            <strong>Procure Flow</strong> replaces scattered email and spreadsheet requests with a
            unified, role-isolated pipeline. Every requisition moves through strict
            Separation-of-Duties approvals, automated budget reservation, and ±2% three-way
            invoice matching backed by Neon PostgreSQL and S3 storage.
          </p>

          <div className="entry-flow-card">
            <div className="entry-flow-head">
              <strong>Live Procurement Pipeline Flow</strong>
              <span>6 Audited Stages</span>
            </div>
            <div className="entry-flow-grid">
              {procurementFlowSteps.map((item) => (
                <div className="entry-flow-step" key={item.step}>
                  <span className="flow-step-num">{item.step}</span>
                  <div>
                    <strong>{item.actor}</strong>
                    <small>{item.action}</small>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="entry-highlights">
            <div className="entry-highlight-item">
              <ShieldCheck size={16} />
              <span>JWT RBAC &amp; HttpOnly Refresh</span>
            </div>
            <div className="entry-highlight-item">
              <Database size={16} />
              <span>Neon Postgres + S3 + Outbox</span>
            </div>
            <div className="entry-highlight-item">
              <CheckCircle2 size={16} />
              <span>8 Specialized Role Portals</span>
            </div>
          </div>
        </section>

        {/* Right Column: Clean Login Card with Select Role Dropdown */}
        <div className="login-panel-col">
          <section className="login-card" aria-labelledby="login-title">
            <div className="login-logo-header">
              <img src={logoSvg} alt="Procure Flow Enterprise Platform" className="login-brand-svg" />
            </div>

            <div className="login-card-heading">
              <h1 id="login-title">
                {isRegistering ? 'Create your account' : activeRole.title}
              </h1>
              <p>
                {isRegistering
                  ? 'Set up your employee workspace access in seconds.'
                  : activeRole.subtitle}
              </p>
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              {!isRegistering && (
                <div className="login-field">
                  <div className="password-label">
                    <label htmlFor="enterprise-role">Select Role</label>
                    {isDemoMode && (
                      <button
                        type="button"
                        className="demo-fill-inline-btn"
                        onClick={fillActiveDemoCredentials}
                      >
                        <Sparkles size={12} /> Demo Fill
                      </button>
                    )}
                  </div>
                  <select
                    id="enterprise-role"
                    className="form-select role-select-input"
                    value={selectedRoleKey}
                    onChange={handleRoleChange}
                  >
                    {enterpriseRoles.map((roleCfg) => (
                      <option key={roleCfg.key} value={roleCfg.key}>
                        {roleCfg.label}
                      </option>
                    ))}
                  </select>

                  {isDemoMode && selectedRoleKey === 'SUPPLIER' && (
                    <select
                      className="form-select role-select-input"
                      style={{ marginTop: '8px' }}
                      aria-label="Choose demo supplier"
                      value={selectedSupplierEmail}
                      onChange={handleSupplierPresetChange}
                    >
                      {supplierQuickAccounts.map((sup) => (
                        <option key={sup.email} value={sup.email}>
                          {sup.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <p className="login-role-hint" role="status">
                    {activeRole.stageNote}
                  </p>
                </div>
              )}

              {isRegistering && (
                <div className="login-field">
                  <label htmlFor="fullName">Full name</label>
                  <div className="input-wrap">
                    <User size={17} aria-hidden="true" />
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      placeholder="Rajesh Kumar"
                      value={form.fullName}
                      onChange={updateField}
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="login-field">
                <label htmlFor="email">{isRegistering ? 'Work Email' : activeRole.emailLabel}</label>
                <div className="input-wrap">
                  <Mail size={17} aria-hidden="true" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder={activeRole.placeholder}
                    value={form.email}
                    onChange={updateField}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="login-field">
                <div className="password-label">
                  <label htmlFor="password">Password</label>
                  {!isRegistering && (
                    <button
                      type="button"
                      className="quiet-link"
                      onClick={() => {
                        setIsSuccess(false)
                        setError('Contact your EPS administrator to reset your password.')
                      }}
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <div className="input-wrap">
                  <LockKeyhole size={17} aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={isRegistering ? 'Create a password (min 6 chars)' : 'Enter your password'}
                    value={form.password}
                    onChange={updateField}
                    autoComplete={isRegistering ? 'new-password' : 'current-password'}
                    minLength={isRegistering ? 6 : undefined}
                    required
                  />
                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {error && (
                <p className={isSuccess ? 'form-success' : 'form-error'} role="alert">
                  {error}
                </p>
              )}

              <button className="submit-button" type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? (isRegistering ? 'Creating account...' : 'Signing in...')
                  : (isRegistering ? 'Create account' : `Continue as ${activeRole.shortLabel}`)}
                {!isSubmitting && <ArrowRight size={17} />}
              </button>
            </form>
          </section>

          <footer className="login-below-footer">
            <p className="login-note">
              {isRegistering ? 'Already have an account?' : 'No account yet?'}{' '}
              <button type="button" className="quiet-link" onClick={toggleRegisterMode}>
                {isRegistering ? 'Sign in' : 'Create one'}
              </button>
            </p>
            <p className="login-subnote">
              <ShieldCheck size={14} /> JWT RBAC · Separation of Duties Active
            </p>
          </footer>
        </div>
      </div>
    </main>
  )
}

export default LoginPage
