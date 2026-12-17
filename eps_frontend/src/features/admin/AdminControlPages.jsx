import LoadingSkeleton from '../../components/common/LoadingSkeleton'
import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LockKeyhole,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Unlock,
  Users,
} from 'lucide-react'
import {
  createAdminUser,
  createCostCenter,
  forceLogoutAdminUser,
  getAdminControlUsers,
  getAdminLoginAttempts,
  getAdminMasterData,
  getAdminSystemHealth,
  resetAdminUserPassword,
  retryOutboxEvent,
  toggleSupplierBlacklist,
  unlockAdminUser,
  updateAdminBudget,
  updateAdminConfigs,
  updateAdminUser,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))

export function AdminUsersPage() {
  const [users, setUsers] = useState(null)
  const [roles, setRoles] = useState([])
  const [departments, setDepartments] = useState([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [unlockModal, setUnlockModal] = useState(null)
  const [unlockReason, setUnlockReason] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [newUser, setNewUser] = useState({ firstName: '', lastName: '', email: '', roleName: 'EMPLOYEE', departmentId: '', designation: '' })

  const [reloadTick, setReloadTick] = useState(0)

  const load = () => setReloadTick((t) => t + 1)

  useEffect(() => {
    let active = true
    getAdminControlUsers()
      .then((data) => {
        if (!active) return
        setUsers(data.users || [])
        setRoles(data.roles || [])
        setDepartments(data.departments || [])
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'Unable to load user directory.')
      })
    return () => { active = false }
  }, [reloadTick])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await createAdminUser({
        ...newUser,
        departmentId: newUser.departmentId ? Number(newUser.departmentId) : null,
      })
      setShowCreate(false)
      setNewUser({ firstName: '', lastName: '', email: '', roleName: 'EMPLOYEE', departmentId: '', designation: '' })
      setNotice('User created with temporary password (password123). Password change required on first login.')
      load()
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to create user.')
    }
  }

  const handleUpdate = async (userId, patch, msg) => {
    setError('')
    try {
      await updateAdminUser(userId, patch)
      setNotice(msg)
      load()
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update user.')
    }
  }

  const submitUnlock = async (e) => {
    e.preventDefault()
    if (!unlockReason.trim()) {
      setError('Mandatory reason is required to unlock account.')
      return
    }
    try {
      await unlockAdminUser(unlockModal.userId, unlockReason.trim())
      setNotice(`Unlocked ${unlockModal.email} (${unlockReason.trim()}).`)
      setUnlockModal(null)
      setUnlockReason('')
      load()
    } catch (e) {
      setError(e.response?.data?.message || 'Unlock failed.')
    }
  }

  const handleResetPassword = async (u) => {
    try {
      const res = await resetAdminUserPassword(u.userId)
      setNotice(`Password reset for ${u.email}. Temporary password: ${res.temporaryPassword} (change forced on next login).`)
    } catch (e) {
      setError(e.response?.data?.message || 'Password reset failed.')
    }
  }

  const handleForceLogout = async (u) => {
    try {
      const res = await forceLogoutAdminUser(u.userId)
      setNotice(`Forced logout for ${u.email}: revoked ${res.revokedTokens} active refresh token(s).`)
    } catch (e) {
      setError(e.response?.data?.message || 'Force logout failed.')
    }
  }

  if (!users) return error ? <p className="error-banner" role="alert">{error}</p> : <LoadingSkeleton variant="list" label="Loading users" />

  const managers = users.filter((u) => u.roleName === 'MANAGER')

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><Users size={14} /> Admin Access Control (No Approval Rights)</span>
          <h1 style={{ marginTop: '8px' }}>User Management, Roles &amp; Lockouts</h1>
          <p>Create users, assign departments/managers/roles, unlock locked accounts with reason, reset passwords, or revoke active sessions.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => setShowCreate((v) => !v)}>
          <Plus size={16} /> Create User
        </button>
      </div>

      {notice && <div className="success-banner"><CheckCircle2 size={16} /><span>{notice}</span></div>}
      {error && <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>}

      {showCreate && (
        <section className="content-panel" style={{ marginBottom: '20px' }}>
          <h2 style={{ marginBottom: '12px' }}>Create Enterprise User</h2>
          <form onSubmit={handleCreate} className="form-grid">
            <input className="form-control" placeholder="First Name" value={newUser.firstName} onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })} required />
            <input className="form-control" placeholder="Last Name" value={newUser.lastName} onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })} />
            <input className="form-control" type="email" placeholder="user@company.com" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} required />
            <select className="form-select" value={newUser.roleName} onChange={(e) => setNewUser({ ...newUser, roleName: e.target.value })}>
              {roles.map((r) => <option key={r.roleId} value={r.roleName}>{r.roleName}</option>)}
            </select>
            <select className="form-select" value={newUser.departmentId} onChange={(e) => setNewUser({ ...newUser, departmentId: e.target.value })}>
              <option value="">Select Department</option>
              {departments.map((d) => <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>)}
            </select>
            <input className="form-control" placeholder="Designation" value={newUser.designation} onChange={(e) => setNewUser({ ...newUser, designation: e.target.value })} />
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px' }}>
              <button className="primary-button" type="submit">Save User</button>
              <button className="quiet-button" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      <section className="content-panel">
        <div className="table-responsive">
          <table className="table table-hover">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Department</th>
                <th>Manager</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isLocked = u.lockedUntil && new Date(u.lockedUntil) > new Date()
                return (
                  <tr key={u.userId}>
                    <td>
                      <strong>{u.firstName} {u.lastName}</strong>
                      <small style={{ display: 'block', color: 'var(--muted)' }}>{u.email}</small>
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={u.roleName || ''}
                        onChange={(e) => handleUpdate(u.userId, { roleName: e.target.value }, `Updated role for ${u.email} to ${e.target.value}`)}
                      >
                        {roles.map((r) => <option key={r.roleId} value={r.roleName}>{r.roleName}</option>)}
                      </select>
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={u.departmentId || ''}
                        onChange={(e) => handleUpdate(u.userId, { departmentId: Number(e.target.value) }, `Updated department for ${u.email}`)}
                      >
                        {departments.map((d) => <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>)}
                      </select>
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={u.managerId || ''}
                        onChange={(e) => handleUpdate(u.userId, { managerId: e.target.value ? Number(e.target.value) : null }, `Updated manager for ${u.email}`)}
                      >
                        <option value="">None</option>
                        {managers.map((m) => <option key={m.userId} value={m.userId}>{m.firstName} {m.lastName}</option>)}
                      </select>
                    </td>
                    <td>
                      {isLocked ? (
                        <span className="risk-pill risk-high">🔒 Locked ({u.failedAttempts}/5)</span>
                      ) : (
                        <span className={`badge ${u.status === 'ACTIVE' ? 'st-approved' : 'st-rejected'}`}>{u.status}</span>
                      )}
                    </td>
                    <td><small>{u.lastLogin ? new Date(u.lastLogin).toLocaleString('en-IN') : 'Never'}</small></td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {isLocked && (
                          <button type="button" className="primary-button sm-button" onClick={() => setUnlockModal(u)}>
                            <Unlock size={13} /> Unlock
                          </button>
                        )}
                        <button type="button" className="quiet-button sm-button" onClick={() => handleResetPassword(u)}>
                          <KeyRound size={13} /> Reset Pwd
                        </button>
                        <button type="button" className="quiet-button sm-button" onClick={() => handleForceLogout(u)}>
                          <LogOut size={13} /> Force Logout
                        </button>
                        <button
                          type="button"
                          className="quiet-button sm-button"
                          onClick={() => handleUpdate(u.userId, { status: u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }, `Toggled status for ${u.email}`)}
                        >
                          {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {unlockModal && (
        <div className="eps-modal-backdrop" onClick={() => setUnlockModal(null)}>
          <div className="eps-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Unlock Account: {unlockModal.email}</h2>
            <p className="muted-copy">Locked after {unlockModal.failedAttempts} failed attempts. Enter mandatory audit reason:</p>
            <form onSubmit={submitUnlock} style={{ display: 'grid', gap: '12px', marginTop: '12px' }}>
              <input
                className="form-control"
                placeholder="Reason (e.g., Verified employee identity via IT helpdesk)"
                value={unlockReason}
                onChange={(e) => setUnlockReason(e.target.value)}
                required
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="primary-button" type="submit">Confirm Unlock</button>
                <button className="quiet-button" type="button" onClick={() => setUnlockModal(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export function AdminSecurityPage() {
  const [attempts, setAttempts] = useState(null)
  const [suspiciousIps, setSuspiciousIps] = useState([])

  useEffect(() => {
    getAdminLoginAttempts().then((data) => {
      setAttempts(data.attempts || [])
      setSuspiciousIps(data.suspiciousIps || [])
    }).catch(() => setAttempts(false))
  }, [])

  if (attempts === null) return <LoadingSkeleton variant="list" label="Loading login activity" />
  if (!attempts) return <p className="error-banner" role="alert">Unable to load login activity.</p>
  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><LockKeyhole size={14} /> Authentication Audit</span>
          <h1 style={{ marginTop: '8px' }}>Login Attempt Log &amp; Suspicious IP Watch</h1>
          <p>Real-time login history, 5-attempt auto-lockout events, and multi-account failure bursts per IP.</p>
        </div>
      </div>

      {suspiciousIps.length > 0 && (
        <section className="content-panel" style={{ marginBottom: '20px' }}>
          <div className="panel-heading">
            <div><p className="eyebrow">Anomaly Detection</p><h2>Suspicious IP Bursts</h2></div>
          </div>
          <div className="quick-reorder-list">
            {suspiciousIps.map((ip) => (
              <div className="quick-reorder-row" key={ip.ipAddress}>
                <div>
                  <strong><ShieldAlert size={14} style={{ display: 'inline', marginRight: '6px', color: '#B91C1C' }} />IP {ip.ipAddress}</strong>
                  <small>{ip.distinctFailedAccounts} distinct accounts failed: {(ip.accounts || []).join(', ')}</small>
                </div>
                <span className="risk-pill risk-high">SUSPICIOUS</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="content-panel">
        <div className="table-responsive">
          <table className="table table-hover">
            <thead>
              <tr>
                <th>Time</th>
                <th>Email</th>
                <th>IP Address</th>
                <th>Result</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.attemptId}>
                  <td><small>{a.attemptedAt ? new Date(a.attemptedAt).toLocaleString('en-IN') : '-'}</small></td>
                  <td><strong>{a.email}</strong></td>
                  <td className="mono">{a.ipAddress}</td>
                  <td><span className={`badge ${a.success ? 'st-approved' : 'st-rejected'}`}>{a.success ? 'SUCCESS' : 'FAILED'}</span></td>
                  <td>{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export function AdminConfigPage() {
  const [data, setData] = useState(null)
  const [configDraft, setConfigDraft] = useState({})
  const [newCc, setNewCc] = useState({ code: '', name: '', departmentId: '' })
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const [reloadTick, setReloadTick] = useState(0)

  const load = () => setReloadTick((t) => t + 1)

  useEffect(() => {
    let active = true
    getAdminMasterData()
      .then((res) => {
        if (!active) return
        setData(res)
        const map = {}
        ;(res.configs || []).forEach((c) => { map[c.configKey] = c.configValue })
        setConfigDraft(map)
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'Unable to load master configuration.')
      })
    return () => { active = false }
  }, [reloadTick])

  if (!data) return error ? <p className="error-banner" role="alert">{error}</p> : <LoadingSkeleton variant="list" label="Loading configuration" />

  const saveConfigs = async (e) => {
    e.preventDefault()
    try {
      await updateAdminConfigs(configDraft)
      setNotice('Updated approval thresholds, tolerance, and lockout policy.')
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save config.')
    }
  }

  const addCostCenter = async (e) => {
    e.preventDefault()
    try {
      await createCostCenter({ ...newCc, departmentId: newCc.departmentId ? Number(newCc.departmentId) : null })
      setNewCc({ code: '', name: '', departmentId: '' })
      setNotice('Cost center saved.')
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save cost center.')
    }
  }

  const updateBudgetAmt = async (budgetId, amount) => {
    try {
      await updateAdminBudget(budgetId, { allocatedAmount: Number(amount) })
      setNotice('Department quarterly budget updated.')
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Budget update failed.')
    }
  }

  const toggleBlacklist = async (sup) => {
    const next = !sup.blacklisted
    const reason = next ? window.prompt(`Reason for blacklisting ${sup.supplierName}:`, 'Compliance / delivery violation') : 'Cleared by Admin'
    if (next && !reason) return
    try {
      await toggleSupplierBlacklist(sup.supplierId, next, reason)
      setNotice(`${sup.supplierName} ${next ? 'blacklisted' : 'reactivated'}.`)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Supplier update failed.')
    }
  }

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><Sliders size={14} /> Master Data &amp; Governance Rules</span>
          <h1 style={{ marginTop: '8px' }}>Budgets, Cost Centers, Thresholds &amp; Suppliers</h1>
          <p>Configure approval thresholds (₹50K / ₹5L), ±2% match tolerance, cost centers, quarterly budgets, and supplier blacklisting.</p>
        </div>
      </div>

      {notice && <div className="success-banner"><CheckCircle2 size={16} /><span>{notice}</span></div>}
      {error && <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>}

      <div className="dashboard-grid">
        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Policy Engine</p><h2>Approval &amp; Match Thresholds</h2></div></div>
          <form onSubmit={saveConfigs} style={{ display: 'grid', gap: '10px' }}>
            {(data.configs || []).map((cfg) => (
              <label key={cfg.configKey} style={{ display: 'grid', gap: '4px' }}>
                <small><strong>{cfg.configKey}</strong> — {cfg.description}</small>
                <input
                  className="form-control"
                  value={configDraft[cfg.configKey] ?? ''}
                  onChange={(e) => setConfigDraft({ ...configDraft, [cfg.configKey]: e.target.value })}
                />
              </label>
            ))}
            <button className="primary-button" type="submit">Save Thresholds &amp; Policy</button>
          </form>
        </section>

        <section className="content-panel">
          <div className="panel-heading"><div><p className="eyebrow">Accounting</p><h2>Cost Centers</h2></div></div>
          <form onSubmit={addCostCenter} className="comment-compose" style={{ marginBottom: '14px' }}>
            <input placeholder="Code (CC-ENG-402)" value={newCc.code} onChange={(e) => setNewCc({ ...newCc, code: e.target.value })} required />
            <input placeholder="Cost Center Name" value={newCc.name} onChange={(e) => setNewCc({ ...newCc, name: e.target.value })} required />
            <button className="primary-button" type="submit">Add</button>
          </form>
          <div className="quick-reorder-list">
            {(data.costCenters || []).map((cc) => (
              <div className="quick-reorder-row" key={cc.costCenterId}>
                <div><strong>{cc.code} · {cc.name}</strong><small>{cc.departmentName || 'General'}</small></div>
                <span className="badge st-approved">{cc.status}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="content-panel" style={{ marginTop: '20px' }}>
        <div className="panel-heading"><div><p className="eyebrow">Quarterly Allocations</p><h2>Department Budgets</h2></div></div>
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr><th>Department</th><th>Quarter</th><th>Allocated</th><th>Utilized</th><th>Adjust Allocation</th></tr></thead>
            <tbody>
              {(data.budgets || []).map((b) => (
                <tr key={b.budgetId}>
                  <td><strong>{b.departmentName}</strong></td>
                  <td>{b.quarter} {b.fiscalYear}</td>
                  <td>{money(b.allocatedAmount)}</td>
                  <td>{money(b.utilizedAmount)}</td>
                  <td>
                    <button
                      type="button"
                      className="quiet-button sm-button"
                      onClick={() => {
                        const val = window.prompt(`New allocated INR budget for ${b.departmentName}:`, b.allocatedAmount)
                        if (val) updateBudgetAmt(b.budgetId, val)
                      }}
                    >
                      Update Budget
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="content-panel" style={{ marginTop: '20px' }}>
        <div className="panel-heading"><div><p className="eyebrow">Vendor Governance</p><h2>Supplier Onboarding &amp; Blacklisting</h2></div></div>
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr><th>Supplier</th><th>Email</th><th>On-Time %</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {(data.suppliers || []).map((s) => (
                <tr key={s.supplierId}>
                  <td><strong>{s.supplierName}</strong><small style={{ display: 'block', color: 'var(--muted)' }}>{s.blacklistReason || s.city}</small></td>
                  <td>{s.email}</td>
                  <td>{s.onTimeDeliveryPct ?? 96}%</td>
                  <td><span className={`badge ${s.blacklisted ? 'st-rejected' : 'st-approved'}`}>{s.blacklisted ? 'BLACKLISTED' : s.status}</span></td>
                  <td>
                    <button type="button" className="quiet-button sm-button" onClick={() => toggleBlacklist(s)}>
                      {s.blacklisted ? 'Reactivate' : 'Blacklist'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export function AdminHealthPage() {
  const [health, setHealth] = useState(null)
  const [notice, setNotice] = useState('')

  const load = async () => {
    getAdminSystemHealth().then(setHealth).catch(() => setHealth(false))
  }

  useEffect(() => { load() }, [])

  if (health === null) return <LoadingSkeleton label="Loading system health" />
  if (!health) return <p className="error-banner" role="alert">Unable to load system health.</p>

  const handleRetry = async (eventId) => {
    await retryOutboxEvent(eventId)
    setNotice(`Retried outbox event ${eventId}.`)
    load()
  }

  return (
    <div className="role-dashboard">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><Activity size={14} /> Operational Telemetry</span>
          <h1 style={{ marginTop: '8px' }}>Outbox Queue, SSE, Email &amp; S3 Health</h1>
          <p>Inspect transactional outbox queue counts, manually retry failed events, monitor active SSE clients and S3 errors.</p>
        </div>
        <button type="button" className="quiet-button" onClick={load}><RefreshCw size={15} /> Refresh</button>
      </div>

      {notice && <div className="success-banner"><CheckCircle2 size={16} /><span>{notice}</span></div>}

      <div className="kpi-grid kpi-grid-5">
        <article><span className="kpi-label">Outbox Pending</span><strong>{health?.outboxPending ?? 0}</strong><small>Awaiting relay</small></article>
        <article><span className="kpi-label">Outbox Sent</span><strong style={{ color: '#15803D' }}>{health?.outboxSent ?? 0}</strong><small>Delivered to consumers</small></article>
        <article><span className="kpi-label">Dead Letter / Failed</span><strong className="amber-text">{health?.outboxFailed ?? 0}</strong><small>Retry manually below</small></article>
        <article><span className="kpi-label">Active SSE Streams</span><strong>{health?.activeSseConnections ?? 0}</strong><small>Live browser pushes</small></article>
        <article><span className="kpi-label">S3 Storage</span><strong>{health?.s3Configured ? 'CONFIGURED' : 'LOCAL META'}</strong><small>{(health?.storageErrors || []).length} error(s) logged</small></article>
      </div>

      <section className="content-panel" style={{ marginTop: '20px' }}>
        <div className="panel-heading"><div><p className="eyebrow">Transactional Outbox</p><h2>Outbox Event Queue</h2></div></div>
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr><th>Topic</th><th>Aggregate</th><th>Status</th><th>Retries</th><th>Last Error</th><th>Action</th></tr></thead>
            <tbody>
              {(health?.outboxEvents || []).map((evt) => (
                <tr key={evt.eventId}>
                  <td><strong>{evt.topic}</strong></td>
                  <td>{evt.aggregateType} #{evt.aggregateId}</td>
                  <td><span className={`badge ${evt.status === 'SENT' ? 'st-approved' : evt.status === 'DEAD_LETTER' ? 'st-rejected' : 'st-pending'}`}>{evt.status}</span></td>
                  <td>{evt.retryCount ?? 0}</td>
                  <td><small>{evt.lastError || '-'}</small></td>
                  <td>
                    {evt.status !== 'SENT' && (
                      <button type="button" className="quiet-button sm-button" onClick={() => handleRetry(evt.eventId)}>
                        <RefreshCw size={13} /> Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
