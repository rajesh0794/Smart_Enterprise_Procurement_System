import axios from 'axios'

const baseURL = (import.meta.env?.VITE_API_URL || 'http://localhost:8080').trim().replace(/\/+$/, '')
const isDemoMode = import.meta.env?.VITE_DEMO_MODE === 'true'

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

const SESSION_STORAGE_KEY = 'eps-session'

export function readStoredSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || 'null')
  } catch {
    return null
  }
}

export function writeStoredSession(session) {
  if (!session) {
    localStorage.removeItem(SESSION_STORAGE_KEY)
    return
  }
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
}

const PUBLIC_AUTH_PATHS = [
  '/api/auth/login',
  '/api/admin/auth/login',
  '/api/auth/supplier/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/logout',
]

api.interceptors.request.use((config) => {
  const url = config.url || ''
  if (PUBLIC_AUTH_PATHS.some((path) => url.includes(path))) {
    return config
  }
  const session = readStoredSession()
  const accessToken = session?.accessToken || session?.token
  if (accessToken && !config.headers?.Authorization) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${accessToken}`
    config.sessionToken = accessToken
    config.sessionEmail = session.email
  }
  return config
})

// Share simultaneous reads (including StrictMode remounts). Never cache completed results.
const pendingReads = new Map()
function readApi(url, options) {
  const session = readStoredSession()
  const key = JSON.stringify([session?.accessToken || session?.token, url, options])
  if (!pendingReads.has(key)) {
    const request = api.get(url, options).finally(() => {
      if (pendingReads.get(key) === request) pendingReads.delete(key)
    })
    pendingReads.set(key, request)
  }
  return pendingReads.get(key)
}

let pendingRefresh

function updateSession(session) {
  writeStoredSession(session)
  window.dispatchEvent(new Event('eps-session-changed'))
}

async function refreshSession(session) {
  const token = session.accessToken || session.token
  const stillCurrent = () => {
    const current = readStoredSession()
    return (current?.accessToken || current?.token) === token
  }
  try {
    const { data } = await axios.post(
      `${baseURL}/api/auth/refresh`,
      session.refreshToken ? { refreshToken: session.refreshToken } : {},
      { withCredentials: true, timeout: 15000 },
    )
    const accessToken = data.accessToken || data.token
    if (!stillCurrent() || !accessToken || data.email !== session.email) {
      throw new Error('Session changed during refresh.')
    }
    updateSession({ ...session, ...data, token: accessToken, accessToken })
    return accessToken
  } catch (error) {
    if (stillCurrent() && [401, 403, 423].includes(error.response?.status)) updateSession(null)
    throw error
  }
}

api.interceptors.response.use(
  (response) => {
    if (response.config?.method !== 'get') pendingReads.clear()
    return response
  },
  async (error) => {
    const request = error.config
    if (error.response?.status !== 401 || !request?.sessionToken || request._retry) throw error
    const session = readStoredSession()
    const token = session?.accessToken || session?.token
    if (!token || token.startsWith('demo-')) throw error
    request._retry = true

    // Only retry within the same login, including late responses after rotation.
    if (request.sessionToken === token) {
      if (pendingRefresh?.token !== token) {
        const promise = refreshSession(session).finally(() => {
          if (pendingRefresh?.token === token) pendingRefresh = null
        })
        pendingRefresh = { token, promise }
      }
      await pendingRefresh.promise
    }
    if (request.sessionEmail !== readStoredSession()?.email) throw error
    delete request.headers.Authorization
    return api(request)
  },
)

const registeredSuppliers = {
  'sales@dell.co.in': { id: 1, supplierId: 1, fullName: 'Dell India Pvt Ltd', email: 'sales@dell.co.in', category: 'Laptops', role: 'SUPPLIER' },
  'sales@ingram.eps': { id: 9, supplierId: 9, fullName: 'Ingram Micro India', email: 'sales@ingram.eps', category: 'Laptops', role: 'SUPPLIER' },
  'sales@microsoft.eps': { id: 2, supplierId: 2, fullName: 'Microsoft India', email: 'sales@microsoft.eps', category: 'Software', role: 'SUPPLIER' },
  'sales@adobe.eps': { id: 3, supplierId: 3, fullName: 'Adobe India', email: 'sales@adobe.eps', category: 'Design Software', role: 'SUPPLIER' },
  'sales@atlassian.eps': { id: 4, supplierId: 4, fullName: 'Atlassian India', email: 'sales@atlassian.eps', category: 'Developer Tools', role: 'SUPPLIER' },
  'sales@zoho.eps': { id: 5, supplierId: 5, fullName: 'Zoho Corporation', email: 'sales@zoho.eps', category: 'Business Software', role: 'SUPPLIER' },
  'sales@slack.eps': { id: 6, supplierId: 6, fullName: 'Slack Technologies', email: 'sales@slack.eps', category: 'Collaboration Software', role: 'SUPPLIER' },
}

const offlineRoleAccounts = {
  'admin@company.com': { id: 9, fullName: 'Siddharth Sharma', email: 'admin@company.com', role: 'ADMIN', departmentId: 3, departmentName: 'Procurement' },
  'ravi.k@company.com': { id: 1, fullName: 'Ravi Kumar', email: 'ravi.k@company.com', role: 'EMPLOYEE', departmentId: 4, departmentName: 'Engineering' },
  'anita.r@company.com': { id: 2, fullName: 'Anita Rao', email: 'anita.r@company.com', role: 'MANAGER', departmentId: 4, departmentName: 'Engineering' },
  'meera.f@company.com': { id: 3, fullName: 'Meera Nair', email: 'meera.f@company.com', role: 'FINANCE', departmentId: 2, departmentName: 'Finance' },
  'kiran.f@company.com': { id: 4, fullName: 'Kiran Deshmukh', email: 'kiran.f@company.com', role: 'FINANCE', departmentId: 2, departmentName: 'Finance' },
  'head@company.com': { id: 6, fullName: 'Vikram Iyer', email: 'head@company.com', role: 'PROCUREMENT_HEAD', departmentId: 3, departmentName: 'Procurement' },
  'warehouse@company.com': { id: 7, fullName: 'Arjun Patil', email: 'warehouse@company.com', role: 'WAREHOUSE', departmentId: 1, departmentName: 'Information Technology' },
  'auditor@company.com': { id: 8, fullName: 'Priya Menon', email: 'auditor@company.com', role: 'AUDITOR', departmentId: 2, departmentName: 'Finance' },
}

export async function loginUser(credentials, accountType = 'employee') {
  const endpoint = accountType === 'admin'
    ? '/api/admin/auth/login'
    : accountType === 'supplier'
      ? '/api/auth/supplier/login'
      : '/api/auth/login'

  try {
    const response = await api.post(endpoint, credentials)
    return response.data
  } catch (err) {
    if (isDemoMode && !err?.response) {
      const emailKey = String(credentials.email || '').trim().toLowerCase()
      if (accountType === 'supplier') {
        const match = registeredSuppliers[emailKey]
        if (match && (credentials.password === 'supplier123' || credentials.password === 'password')) {
          return {
            id: match.id,
            userId: match.id,
            supplierId: match.supplierId,
            fullName: match.fullName,
            email: match.email,
            role: 'SUPPLIER',
            department: match.category,
            accessToken: 'demo-supplier-token',
            token: 'demo-supplier-token',
          }
        }
      }
      const demo = offlineRoleAccounts[emailKey]
      if (demo && (credentials.password === 'password123' || credentials.password === 'password')) {
        return {
          ...demo,
          userId: demo.id,
          accessToken: `demo-${demo.role.toLowerCase()}-token`,
          token: `demo-${demo.role.toLowerCase()}-token`,
        }
      }
    }
    throw err
  }
}

export async function changePassword(currentPassword, newPassword, tokenOverride = null) {
  const response = await api.post(
    '/api/auth/change-password',
    { currentPassword, newPassword },
    tokenOverride ? { headers: { Authorization: `Bearer ${tokenOverride}` } } : {},
  )
  return response.data
}

export async function logoutUser(refreshToken) {
  try {
    await api.post('/api/auth/logout', { refreshToken })
  } catch {
    // Best-effort server revoke
  }
}

export async function registerUser(credentials) {
  const response = await api.post('/api/auth/register', credentials)
  return response.data
}

export async function getCatalog() {
  const [categoriesResponse, productsResponse] = await Promise.all([
    readApi('/api/categories'),
    readApi('/api/products'),
  ])
  return {
    categories: Array.isArray(categoriesResponse.data) ? categoriesResponse.data : [],
    products: Array.isArray(productsResponse.data) ? productsResponse.data : [],
    fromFallback: false,
  }
}

export async function getProducts() {
  const response = await readApi('/api/products')
  return Array.isArray(response.data) ? response.data : []
}

export async function createProduct(product) {
  const response = await api.post('/api/products', product)
  return response.data
}

export async function updateProduct(productId, product) {
  const response = await api.put(`/api/products/${productId}`, product)
  return response.data
}

export async function deleteProduct(productId) {
  await api.delete(`/api/products/${productId}`)
  return true
}

export async function verifyProduct(productId, verified = true) {
  const response = await api.patch(`/api/admin/products/${productId}/verify?verified=${verified}`)
  return response.data
}

export async function importProductsCsv(csvText, defaultCategoryId = null, autoVerify = true) {
  const response = await api.post('/api/admin/control/products/import-csv', {
    csvText,
    defaultCategoryId,
    autoVerify,
  })
  return response.data
}

export async function createPurchaseRequisition(request) {
  const response = await api.post('/api/purchase-requisitions', request)
  return response.data
}

export async function createPurchaseRequisitionItem(item) {
  const response = await api.post('/api/purchase-requisition-items', item)
  return response.data
}

export async function getPurchaseRequisitionItems() {
  const response = await readApi('/api/purchase-requisition-items')
  return response.data
}

export async function getPurchaseRequisitions() {
  const response = await readApi('/api/purchase-requisitions')
  return response.data
}

export async function getMyPurchaseRequisitions(userId) {
  const response = await readApi('/api/purchase-requisitions', { params: { requestedById: userId } })
  return response.data
}

export async function updatePurchaseRequisition(id, request) {
  const response = await api.put(`/api/purchase-requisitions/${id}`, request)
  return response.data
}

export async function updatePurchaseRequisitionStatus(id, status, approvedById, comments = '', extra = null) {
  const response = await api.patch(`/api/purchase-requisitions/${id}/status`, {
    status,
    approvedById,
    comments,
    ...(extra || {}),
  })
  return response.data
}

export async function getRequisitionApprovalTrail(id) {
  const response = await readApi(`/api/purchase-requisitions/${id}/approval-trail`)
  return Array.isArray(response.data) ? response.data : []
}

export async function getRequisitionReviewContext(id) {
  const response = await readApi(`/api/purchase-requisitions/${id}/review-context`)
  return response.data
}

export async function getRequisitionComments(requestId) {
  const res = await readApi(`/api/purchase-requisitions/${requestId}/comments`)
  return Array.isArray(res.data) ? res.data : []
}

export async function addRequisitionComment(requestId, payload) {
  const res = await api.post(`/api/purchase-requisitions/${requestId}/comments`, payload)
  return res.data
}

export async function withdrawRequisition(requestId) {
  const res = await api.post(`/api/purchase-requisitions/${requestId}/withdraw`)
  return res.data
}

export async function resubmitRequisition(requestId, payload = null) {
  const res = await api.post(`/api/purchase-requisitions/${requestId}/resubmit`, payload || {})
  return res.data
}

export async function getPurchaseOrders() {
  const response = await readApi('/api/purchase-orders')
  return response.data
}

export async function createPurchaseOrder(po) {
  const response = await api.post('/api/purchase-orders', po)
  return response.data
}

export async function convertRequisitionToPo(requisitionId, payload) {
  const response = await api.post(`/api/purchase-orders/convert/${requisitionId}`, payload)
  return response.data
}

export async function respondToPurchaseOrder(poId, payload) {
  const response = await api.post(`/api/purchase-orders/${poId}/supplier-response`, payload)
  return response.data
}

export async function updatePurchaseOrderStatus(poId, status) {
  const response = await api.patch(`/api/purchase-orders/${poId}/status`, { status })
  return response.data
}

export async function getPurchaseOrderTracking(purchaseOrderId) {
  const response = await readApi(`/api/purchase-orders/${purchaseOrderId}/tracking`)
  return response.data
}

export async function updatePurchaseOrderTracking(purchaseOrderId, tracking) {
  const response = await api.put(`/api/purchase-orders/${purchaseOrderId}/tracking`, tracking)
  return response.data
}

export async function getGoodsReceiptNotes() {
  const response = await readApi('/api/goods-receipt-notes')
  return Array.isArray(response.data) ? response.data : []
}

export async function createGoodsReceiptNote(grnPayload) {
  const response = await api.post('/api/goods-receipt-notes', grnPayload)
  return response.data
}

export async function getInvoices(userId) {
  const endpoint = userId ? `/api/invoices/my?userId=${userId}` : '/api/invoices'
  const response = await readApi(endpoint)
  return response.data
}

export async function createInvoice(payload) {
  const response = await api.post('/api/invoices', payload)
  return response.data
}

export async function getInvoiceMatch(invoiceId, tolerancePercent = null) {
  const params = tolerancePercent != null ? { tolerancePercent } : {}
  const res = await readApi(`/api/invoices/${invoiceId}/match`, { params })
  return res.data
}

export async function overrideInvoiceMatch(invoiceId, reason) {
  const res = await api.post(`/api/invoices/${invoiceId}/override`, { reason })
  return res.data
}

export async function disputeInvoice(invoiceId, reason) {
  const res = await api.post(`/api/invoices/${invoiceId}/dispute`, { reason })
  return res.data
}

export async function getSuppliers() {
  const response = await readApi('/api/suppliers')
  return response.data
}

export async function getSupplier(supplierId) {
  const response = await readApi(`/api/suppliers/${supplierId}`)
  return response.data
}

export async function createSupplier(supplier) {
  const response = await api.post('/api/suppliers', supplier)
  return response.data
}

export async function getCategories() {
  const response = await readApi('/api/categories')
  return Array.isArray(response.data) ? response.data : []
}

export async function createCategory(category) {
  const response = await api.post('/api/categories', category)
  return response.data
}

export async function updateCategory(categoryId, category) {
  const response = await api.put(`/api/categories/${categoryId}`, category)
  return response.data
}

export async function deleteCategory(categoryId) {
  await api.delete(`/api/categories/${categoryId}`)
  return true
}

export async function importCategoriesCsv(csvText) {
  const response = await api.post('/api/admin/control/categories/import-csv', { csvText })
  return response.data
}

export async function getDepartments() {
  const response = await readApi('/api/departments')
  return Array.isArray(response.data) ? response.data : []
}

export async function getPayments() {
  const response = await readApi('/api/payments')
  return response.data
}

export async function getPaymentGatewayTransactions() {
  const response = await readApi('/api/payment-gateway/transactions')
  return Array.isArray(response.data) ? response.data : []
}

export async function initiatePayment(payload) {
  const response = await api.post('/api/payment-gateway/payments', payload)
  if (response.data?.status !== 'OTP_PENDING' || !response.data.transactionId) {
    throw new Error(response.data?.message || 'Payment could not be initiated.')
  }
  return response.data
}

export async function confirmPaymentOtp(transactionId, otpCode) {
  const response = await api.post(`/api/payment-gateway/payments/${transactionId}/confirm-otp`, { otp: otpCode })
  if (response.data?.status !== 'SUCCESS') {
    throw new Error(response.data?.message || 'Payment confirmation failed.')
  }
  return response.data
}

export async function uploadStorageFile(key, file) {
  if (!file.size) throw new Error('The selected file is empty.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const chunks = []
  for (let offset = 0; offset < bytes.length; offset += 32768) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 32768)))
  }
  const { data } = await api.post('/api/storage/upload', {
    key,
    base64: btoa(chunks.join('')),
    contentType: file.type || 'application/octet-stream',
  })
  if (data?.status === 'LOCAL_METADATA_SAVED') return null
  if (data?.status !== 'UPLOADED' || !data.key) throw new Error('Storage did not confirm the upload.')
  return data.key
}

export async function presignStorageGet(key) {
  const response = await api.post('/api/storage/presign-get', { key })
  return response.data
}

export async function getAuditLogs() {
  const response = await readApi('/api/audit-logs')
  return response.data
}

export async function downloadInvoiceCsv(invoiceId) {
  const response = await readApi(`/api/invoices/${invoiceId}/download`, { responseType: 'blob' })
  triggerBlobDownload(response.data, `invoice-${invoiceId}.csv`)
  return true
}

export async function downloadAdminReportCsv(dataset) {
  const response = await readApi(`/api/admin/reports/${dataset}/download`, { responseType: 'blob' })
  const filename = `${dataset}-${new Date().toISOString().slice(0, 10)}.csv`
  triggerBlobDownload(response.data, filename)
  return { success: true, filename }
}

function triggerBlobDownload(blob, filename) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.parentNode.removeChild(link)
  window.URL.revokeObjectURL(url)
}

// Role Dashboard APIs (100% live DB data)
export async function getEmployeeDashboard(userId) {
  const res = await readApi(`/api/dashboard/employee/${userId}`)
  return res.data
}

export async function getManagerDashboard(userId) {
  const res = await readApi(`/api/dashboard/manager/${userId}`)
  return res.data
}

export async function setManagerDelegation(userId, delegateEmail) {
  const res = await api.post(`/api/dashboard/manager/${userId}/delegation`, { delegateEmail })
  return res.data
}

export async function getFinanceDashboard() {
  const res = await readApi('/api/dashboard/finance/summary')
  return res.data
}

export async function getProcurementHeadDashboard() {
  const res = await readApi('/api/dashboard/head/summary')
  return res.data
}

export async function getSupplierDashboard(supplierId) {
  const res = await readApi(`/api/dashboard/supplier/${supplierId}`)
  return res.data
}

export async function getWarehouseDashboard() {
  const res = await readApi('/api/dashboard/warehouse/summary')
  return res.data
}

export async function getAuditorDashboard() {
  const res = await readApi('/api/dashboard/auditor/summary')
  return res.data
}

export async function getAdminDashboardSummary() {
  const res = await readApi('/api/dashboard/admin/summary')
  return res.data
}

export async function getAdminApprovalFunnel() {
  const res = await readApi('/api/dashboard/admin/approval-funnel')
  return res.data
}

export async function getAdminAnomalies() {
  const res = await readApi('/api/dashboard/admin/anomalies')
  return res.data
}

export async function getDepartmentBudgetUtilization(departmentId = 1) {
  const res = await readApi(`/api/budgets/department/${departmentId}/utilization`)
  return res.data
}

export async function getPayablesAging() {
  const res = await readApi('/api/finance/payables-aging')
  return res.data
}

// Admin Control APIs (Users, Login Security, Master Data, System Health)
export async function getAdminControlUsers() {
  const res = await readApi('/api/admin/control/users')
  return res.data
}

export async function createAdminUser(payload) {
  const res = await api.post('/api/admin/control/users', payload)
  return res.data
}

export async function updateAdminUser(userId, payload) {
  const res = await api.patch(`/api/admin/control/users/${userId}`, payload)
  return res.data
}

export async function unlockAdminUser(userId, reason) {
  const res = await api.post(`/api/admin/control/users/${userId}/unlock`, { reason })
  return res.data
}

export async function resetAdminUserPassword(userId, temporaryPassword = '') {
  const res = await api.post(`/api/admin/control/users/${userId}/reset-password`, { temporaryPassword })
  return res.data
}

export async function forceLogoutAdminUser(userId) {
  const res = await api.post(`/api/admin/control/users/${userId}/force-logout`)
  return res.data
}

export async function getAdminLoginAttempts() {
  const res = await readApi('/api/admin/control/login-attempts')
  return res.data
}

export async function getAdminMasterData() {
  const res = await readApi('/api/admin/control/master-data')
  return res.data
}

export async function createCostCenter(payload) {
  const res = await api.post('/api/admin/control/cost-centers', payload)
  return res.data
}

export async function updateAdminBudget(budgetId, payload) {
  const res = await api.put(`/api/admin/control/budgets/${budgetId}`, payload)
  return res.data
}

export async function updateAdminConfigs(updates) {
  const res = await api.put('/api/admin/control/configs', updates)
  return res.data
}

export async function toggleSupplierBlacklist(supplierId, blacklisted, reason = '') {
  const res = await api.post(`/api/admin/control/suppliers/${supplierId}/blacklist`, { blacklisted, reason })
  return res.data
}

export async function getAdminSystemHealth() {
  const res = await readApi('/api/admin/control/system-health')
  return res.data
}

export async function retryOutboxEvent(eventId) {
  const res = await api.post(`/api/admin/control/outbox/${eventId}/retry`)
  return res.data
}

// Search, Notifications, Health
export async function globalSearch(query) {
  try {
    const res = await readApi('/api/search', { params: { q: query } })
    return res.data
  } catch {
    return { products: [], suppliers: [], purchaseOrders: [], requisitions: [] }
  }
}

export async function getNotifications() {
  try {
    const res = await readApi('/api/notifications')
    return Array.isArray(res.data) ? res.data : []
  } catch {
    return []
  }
}

export async function getUnreadNotificationCount(userId) {
  try {
    const res = await readApi('/api/notifications/unread-count', { params: userId ? { userId } : {} })
    return res.data?.unreadCount ?? 0
  } catch {
    return 0
  }
}

export async function markNotificationRead(id) {
  const res = await api.patch(`/api/notifications/${id}/read`)
  return res.data
}

export async function getOutboxEvents() {
  try {
    const res = await readApi('/api/outbox-events')
    return Array.isArray(res.data) ? res.data : []
  } catch {
    return []
  }
}

export function getApiBaseUrl() {
  return baseURL
}

export async function checkApiHealth() {
  try {
    const res = await readApi('/api/health', { timeout: 5000 })
    return { ok: true, status: res.data?.status || 'UP', url: baseURL }
  } catch {
    return { ok: false, status: 'OFFLINE', url: baseURL }
  }
}

export function subscribeToLiveNotifications(token, onEvent) {
  if (!token || token.startsWith('demo-') || typeof EventSource === 'undefined') {
    return () => {}
  }

  let closed = false
  let controller = new AbortController()

  const connect = async () => {
    try {
      const response = await fetch(`${baseURL}/api/notifications/stream`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
        },
        credentials: 'include',
        signal: controller.signal,
      })
      if (!response.ok || !response.body) return
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (!closed) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const chunks = buffer.split('\n\n')
        buffer = chunks.pop() || ''
        for (const chunk of chunks) {
          const dataLine = chunk
            .split('\n')
            .find((line) => line.startsWith('data:'))
          if (dataLine && onEvent) {
            try {
              onEvent(JSON.parse(dataLine.slice(5).trim()))
            } catch {
              // ignore heartbeat/non-JSON
            }
          }
        }
      }
    } catch {
      // Ignore abort / network errors on unmount
    }
  }

  connect()

  return () => {
    closed = true
    controller.abort()
  }
}
