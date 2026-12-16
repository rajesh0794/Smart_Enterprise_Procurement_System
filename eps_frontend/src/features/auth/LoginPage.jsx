import { useState } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react'
import { changePassword, loginUser, registerUser } from '../../services/authApi'
import { FINANCE_DEMO_ACCOUNTS, SUPPLIER_DEMO_ACCOUNTS } from '../../config/demoAccounts'
import { normalizeRole } from '../../config/roles'
import logoSvg from '../../assets/logo.svg'

const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true'

const enterpriseRoles = [
  {
    key: 'EMPLOYEE',
    label: 'Employee - Requester',
    shortLabel: 'Employee',
    portal: 'employee',
    title: 'Sign in to Procure Flow',
    subtitle: 'Browse catalog, raise purchase requisitions & track live approvals.',
    emailLabel: 'Employee Email',
    placeholder: 'ravi.k@company.com',
    demoName: 'Ravi Kumar',
    demoEmail: 'ravi.k@company.com',
    demoPassword: 'password123',
  },
  {
    key: 'MANAGER',
    label: 'Manager - Level 1 Approval',
    shortLabel: 'Manager',
    portal: 'employee',
    title: 'Sign in as Manager',
    subtitle: 'Review department requests and execute Level 1 approvals.',
    emailLabel: 'Manager Email',
    placeholder: 'anita.r@company.com',
    demoName: 'Anita Rao',
    demoEmail: 'anita.r@company.com',
    demoPassword: 'password123',
  },
  {
    key: 'FINANCE',
    label: 'Finance - Level 2, 3-Way Match & Payouts',
    shortLabel: 'Finance',
    portal: 'employee',
    title: 'Sign in as Finance',
    subtitle: 'Reserve department budgets, verify ±2% three-way match & dual-control payouts.',
    emailLabel: 'Finance Email',
    placeholder: 'meera.f@company.com',
    demoName: 'Meera Nair',
    demoEmail: 'meera.f@company.com',
    demoPassword: 'password123',
  },
  {
    key: 'PROCUREMENT_HEAD',
    label: 'Procurement Head - Level 3 & PO Issuance',
    shortLabel: 'Procurement Head',
    portal: 'employee',
    title: 'Sign in as Procurement Head',
    subtitle: 'Compare vendor quotes, verify >₹5L second quotations & convert PRs to POs.',
    emailLabel: 'Procurement Head Email',
    placeholder: 'head@company.com',
    demoName: 'Vikram Iyer',
    demoEmail: 'head@company.com',
    demoPassword: 'password123',
  },
  {
    key: 'WAREHOUSE',
    label: 'Warehouse - GRN & Stock',
    shortLabel: 'Warehouse',
    portal: 'employee',
    title: 'Sign in as Warehouse',
    subtitle: 'Log full or partial Goods Receipt Notes (GRN) & monitor safety stock.',
    emailLabel: 'Warehouse Email',
    placeholder: 'warehouse@company.com',
    demoName: 'Arjun Patil',
    demoEmail: 'warehouse@company.com',
    demoPassword: 'password123',
  },
  {
    key: 'AUDITOR',
    label: 'Auditor - Read-Only Compliance',
    shortLabel: 'Auditor',
    portal: 'employee',
    title: 'Sign in as Auditor',
    subtitle: 'Read-only compliance metrics, approval trails, 3-way match overrides & CSV exports.',
    emailLabel: 'Auditor Email',
    placeholder: 'auditor@company.com',
    demoName: 'Priya Menon',
    demoEmail: 'auditor@company.com',
    demoPassword: 'password123',
  },
  {
    key: 'ADMIN',
    label: 'Admin - Users, Config & System Health',
    shortLabel: 'Admin',
    portal: 'admin',
    title: 'Sign in as Admin',
    subtitle: 'Manage user accounts, lockouts, thresholds, master data & outbox health.',
    emailLabel: 'Admin Email',
    placeholder: 'admin@company.com',
    demoName: 'Siddharth Sharma',
    demoEmail: 'admin@company.com',
    demoPassword: 'password123',
  },
  {
    key: 'SUPPLIER',
    label: 'Supplier - Vendor Portal',
    shortLabel: 'Supplier',
    portal: 'supplier',
    title: 'Sign in as Supplier',
    subtitle: 'Respond to POs, update shipment tracking & upload invoices.',
    emailLabel: 'Supplier Email',
    placeholder: 'sales@dell.co.in',
    demoName: 'Dell India Pvt Ltd',
    demoEmail: 'sales@dell.co.in',
    demoPassword: 'supplier123',
  },
]

function LoginPage({ onLogin }) {
  const [selectedRoleKey, setSelectedRoleKey] = useState('EMPLOYEE')
  const [selectedSupplierEmail, setSelectedSupplierEmail] = useState(SUPPLIER_DEMO_ACCOUNTS[0].email)
  const [selectedFinanceEmail, setSelectedFinanceEmail] = useState(FINANCE_DEMO_ACCOUNTS[0].email)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [isRegistering, setIsRegistering] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)
  const [pendingSession, setPendingSession] = useState(null)
  const [newPassword, setNewPassword] = useState('')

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
      if (nextRole.key === 'SUPPLIER') setSelectedSupplierEmail(nextRole.demoEmail)
      if (nextRole.key === 'FINANCE') setSelectedFinanceEmail(nextRole.demoEmail)
    } else {
      setForm({ fullName: '', email: '', password: '' })
    }
  }

  const handleSupplierPresetChange = (event) => {
    const email = event.target.value
    setSelectedSupplierEmail(email)
    if (!isDemoMode) return
    const sup = SUPPLIER_DEMO_ACCOUNTS.find((s) => s.email === email) || SUPPLIER_DEMO_ACCOUNTS[0]
    setForm({ fullName: sup.fullName, email: sup.email, password: 'supplier123' })
    setError('')
    setIsSuccess(false)
  }

  const handleFinancePresetChange = (event) => {
    const email = event.target.value
    setSelectedFinanceEmail(email)
    if (!isDemoMode) return
    const fin = FINANCE_DEMO_ACCOUNTS.find((f) => f.email === email) || FINANCE_DEMO_ACCOUNTS[0]
    setForm({ fullName: fin.fullName, email: fin.email, password: 'password123' })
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

  const handleForcePasswordSubmit = async (e) => {
    e.preventDefault()
    if (!newPassword || newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }
    setIsSubmitting(true)
    setError('')
    try {
      await changePassword(form.password, newPassword.trim(), pendingSession.accessToken)
      const finalized = { ...pendingSession, mustChangePassword: false }
      setPendingSession(null)
      onLogin(finalized)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update password.')
    } finally {
      setIsSubmitting(false)
    }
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
        const sessionObj = {
          ...user,
          role: normalizedRole,
          accessToken: user.accessToken || user.token,
          refreshToken: user.refreshToken || '',
          token: user.accessToken || user.token,
          fullName: user.fullName || activeRole.demoName,
          userId: Number.isFinite(parsedUserId) && parsedUserId > 0 ? parsedUserId : 1,
        }
        if (user.mustChangePassword) {
          setPendingSession(sessionObj)
        } else {
          onLogin(sessionObj)
        }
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

  if (pendingSession) {
    return (
      <main className="login-page">
        <div className="login-shell">
          <section className="login-card">
            <div className="login-logo-header">
              <img src={logoSvg} alt="Procure Flow Enterprise Platform" className="login-brand-svg" />
            </div>
            <div className="login-card-heading">
              <h1>Set New Password</h1>
              <p>An administrator reset your password. Please set a new password to continue as <strong>{pendingSession.fullName}</strong>.</p>
            </div>
            <form className="login-form" onSubmit={handleForcePasswordSubmit}>
              <div className="login-field">
                <label htmlFor="newPassword">New Password (min 6 chars)</label>
                <div className="input-wrap">
                  <LockKeyhole size={17} />
                  <input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    minLength={6}
                    required
                  />
                </div>
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="submit-button" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Save Password & Continue'} <ArrowRight size={17} />
              </button>
            </form>
          </section>
        </div>
      </main>
    )
  }

  return (
    <main className="login-page">
      <div className="login-shell">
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

                {isDemoMode && selectedRoleKey === 'FINANCE' && (
                  <select
                    className="form-select role-select-input"
                    style={{ marginTop: '8px' }}
                    aria-label="Choose demo finance account"
                    value={selectedFinanceEmail}
                    onChange={handleFinancePresetChange}
                  >
                    {FINANCE_DEMO_ACCOUNTS.map((fin) => (
                      <option key={fin.email} value={fin.email}>
                        {fin.label}
                      </option>
                    ))}
                  </select>
                )}

                {isDemoMode && selectedRoleKey === 'SUPPLIER' && (
                  <select
                    className="form-select role-select-input"
                    style={{ marginTop: '8px' }}
                    aria-label="Choose demo supplier"
                    value={selectedSupplierEmail}
                    onChange={handleSupplierPresetChange}
                  >
                    {SUPPLIER_DEMO_ACCOUNTS.map((sup) => (
                      <option key={sup.email} value={sup.email}>
                        {sup.label}
                      </option>
                    ))}
                  </select>
                )}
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
                    placeholder="Ravi Kumar"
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
    </main>
  )
}

export default LoginPage
