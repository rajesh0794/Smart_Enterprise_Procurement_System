import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from 'lucide-react'
import { loginUser, registerUser } from '../../services/authApi'
import elogo from '../../assets/elogo.png'
import './LoginPage.css'

function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [isRegistering, setIsRegistering] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isSupplier, setIsSupplier] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
    setIsSuccess(false)
  }

  const fillDemoAdmin = () => {
    setIsAdmin(true)
    setIsSupplier(false)
    setIsRegistering(false)
    setForm({ fullName: 'Techcraft', email: 'techcraftx09@gmail.com', password: 'password' })
    setError('')
  }

  const fillDemoEmployee = () => {
    setIsAdmin(false)
    setIsSupplier(false)
    setIsRegistering(false)
    setForm({ fullName: 'Rajesh Kumar', email: 'rajesh.kumar@abctech.com', password: 'password123' })
    setError('')
  }

  const fillDemoSupplier = () => {
    setIsAdmin(false)
    setIsSupplier(true)
    setIsRegistering(false)
    setForm({ fullName: 'Dell India Pvt Ltd', email: 'sales@dell.co.in', password: 'supplier123' })
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      if (isRegistering) {
        await registerUser(form)
        setIsRegistering(false)
        setIsAdmin(false)
        setError('Account created. Sign in with your new EPS account.')
        setIsSuccess(true)
      } else {
        const accountType = isAdmin ? 'admin' : isSupplier ? 'supplier' : 'employee'
        const user = await loginUser(form, accountType)
        const parsedUserId = Number(user.id)
        onLogin({
          ...user,
          role: user.role || (isAdmin ? 'ADMIN' : isSupplier ? 'SUPPLIER' : 'EMPLOYEE'),
          fullName: user.fullName || (isAdmin ? 'Techcraft' : isSupplier ? 'Supplier' : 'Rajesh Kumar'),
          userId: Number.isFinite(parsedUserId) && parsedUserId > 0 ? parsedUserId : (isAdmin ? 5 : isSupplier ? 1 : 7),
        })
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed. Check your credentials and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-ambient ambient-left" />
      <div className="login-ambient ambient-right" />
      <div className="login-layout">
        <section className="login-intro">
          <div className="brand-lockup">
            <img src={elogo} alt="EPS Logo" className="brand-logo-img" />
            <span>EPS workspace</span>
          </div>
          <div className="intro-copy">
            <p className="eyebrow">Enterprise Procurement System</p>
            <h1>Decisions made clearer.</h1>
            <p>One unified platform to move every purchase from request to authorization and resolution.</p>
          </div>

          <div className="demo-credentials-box">
            <p className="demo-title"><Sparkles size={14} /> Quick Demo Access:</p>
            <div className="demo-btn-group">
              <button type="button" className="demo-btn" onClick={fillDemoAdmin}>
                Fill Admin (techcraftx09@gmail.com)
              </button>
              <button type="button" className="demo-btn" onClick={fillDemoEmployee}>
                Fill Employee (rajesh.kumar@abctech.com)
              </button>
              <button type="button" className="demo-btn" onClick={fillDemoSupplier}>
                Fill Supplier (Dell / Microsoft / Adobe / Zoho)
              </button>
            </div>
            {isSupplier && (
              <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                <button
                  type="button"
                  style={{ fontSize: '10px', padding: '3px 7px', background: '#eaf3ed', border: '1px solid #c2decb', borderRadius: '4px', cursor: 'pointer', color: '#164837' }}
                  onClick={() => setForm({ fullName: 'Dell India Pvt Ltd', email: 'sales@dell.co.in', password: 'supplier123' })}
                >
                  💻 Dell (Laptops)
                </button>
                <button
                  type="button"
                  style={{ fontSize: '10px', padding: '3px 7px', background: '#eaf3ed', border: '1px solid #c2decb', borderRadius: '4px', cursor: 'pointer', color: '#164837' }}
                  onClick={() => setForm({ fullName: 'Microsoft India', email: 'sales@microsoft.eps', password: 'supplier123' })}
                >
                  ☁️ Microsoft (Software)
                </button>
                <button
                  type="button"
                  style={{ fontSize: '10px', padding: '3px 7px', background: '#eaf3ed', border: '1px solid #c2decb', borderRadius: '4px', cursor: 'pointer', color: '#164837' }}
                  onClick={() => setForm({ fullName: 'Adobe India', email: 'sales@adobe.eps', password: 'supplier123' })}
                >
                  🎨 Adobe (Design)
                </button>
                <button
                  type="button"
                  style={{ fontSize: '10px', padding: '3px 7px', background: '#eaf3ed', border: '1px solid #c2decb', borderRadius: '4px', cursor: 'pointer', color: '#164837' }}
                  onClick={() => setForm({ fullName: 'Atlassian India', email: 'sales@atlassian.eps', password: 'supplier123' })}
                >
                  🛠️ Atlassian (Dev Tools)
                </button>
                <button
                  type="button"
                  style={{ fontSize: '10px', padding: '3px 7px', background: '#eaf3ed', border: '1px solid #c2decb', borderRadius: '4px', cursor: 'pointer', color: '#164837' }}
                  onClick={() => setForm({ fullName: 'Zoho Corporation', email: 'sales@zoho.eps', password: 'supplier123' })}
                >
                  📊 Zoho (Business)
                </button>
                <button
                  type="button"
                  style={{ fontSize: '10px', padding: '3px 7px', background: '#eaf3ed', border: '1px solid #c2decb', borderRadius: '4px', cursor: 'pointer', color: '#164837' }}
                  onClick={() => setForm({ fullName: 'Slack Technologies', email: 'sales@slack.eps', password: 'supplier123' })}
                >
                  💬 Slack (Collaboration)
                </button>
              </div>
            )}
          </div>

          {/* <div className="intro-footer">
            <ShieldCheck size={17} />
            <span>Private workspace · Role-Based Access Control</span>
          </div> */}
        </section>

        <section className="login-card" aria-labelledby="login-title">
          <div className="login-card-heading">
            <p className="eyebrow">
              {isRegistering ? 'New team member' : isAdmin ? 'Administrator control' : isSupplier ? 'Supplier portal' : 'Welcome back'}
            </p>
            <h2 id="login-title">
              {isRegistering ? 'Create your EPS account' : isAdmin ? 'Sign in as Administrator' : isSupplier ? 'Sign in as Supplier' : 'Sign in to EPS'}
            </h2>
            <p>
              {isRegistering
                ? 'Set up your secure workspace access.'
                : isAdmin
                ? 'Access executive dashboard, product verifications, and CSV reports.'
                : isSupplier
                ? 'View the products and procurement activity available to your business.'
                : 'Enter your employee details to continue.'}
            </p>
          </div>

          {!isRegistering && (
            <div className="access-switch" role="group" aria-label="Account type">
              <button
                className={!isAdmin ? 'active' : ''}
                type="button"
                onClick={() => {
                  setIsAdmin(false)
                  setIsSupplier(false)
                  setError('')
                }}
              >
                Team member
              </button>
              <button
                className={isAdmin ? 'active' : ''}
                type="button"
                onClick={() => {
                  setIsAdmin(true)
                  setIsSupplier(false)
                  setError('')
                }}
              >
                Administrator
              </button>
              <button
                className={isSupplier ? 'active' : ''}
                type="button"
                onClick={() => {
                  setIsAdmin(false)
                  setIsSupplier(true)
                  setError('')
                }}
              >
                Supplier
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {isRegistering && (
              <>
                <label htmlFor="fullName">Full name</label>
                <div className="input-wrap">
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Your full name"
                    value={form.fullName}
                    onChange={updateField}
                    autoComplete="name"
                    required
                  />
                </div>
              </>
            )}

            <label htmlFor="email">{isAdmin ? 'Admin Email' : isSupplier ? 'Supplier Email' : 'Work Email'}</label>
            <div className="input-wrap">
              <Mail size={18} aria-hidden="true" />
              <input
                id="email"
                name="email"
                type="email"
                placeholder={isAdmin ? 'techcraftx09@gmail.com' : isSupplier ? 'sales@dell.co.in' : 'you@company.com'}
                value={form.email}
                onChange={updateField}
                autoComplete="email"
                required
              />
            </div>

            <div className="password-label">
              <label htmlFor="password">Password</label>
              {!isRegistering && (
                <button
                  type="button"
                  className="quiet-link"
                  onClick={() => setError('Please contact your EPS administrator to reset your password.')}
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="input-wrap">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={form.password}
                onChange={updateField}
                autoComplete="current-password"
                minLength={6}
                required
              />
              <button
                className="icon-button"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <p className={isSuccess ? 'form-success' : 'form-error'} role="alert">
                {error}
              </p>
            )}

            <button className="submit-button" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? (isRegistering ? 'Creating account...' : 'Signing in...')
                : (isRegistering ? 'Create account' : isAdmin ? 'Sign in as Administrator' : isSupplier ? 'Sign in as Supplier' : 'Sign in')}
              {!isSubmitting && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="login-note">
            {isRegistering ? 'Already have an account?' : 'Need an account?'}{' '}
            <button
              type="button"
              className="quiet-link"
              onClick={() => {
                setIsRegistering((registering) => !registering)
                setIsAdmin(false)
                setIsSupplier(false)
                setError('')
                setIsSuccess(false)
              }}
            >
              {isRegistering ? 'Sign in' : 'Register here'}
            </button>
          </p>
        </section>
      </div>
    </main>
  )
}

export default LoginPage