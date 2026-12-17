import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import axios from 'axios'

let respond
axios.defaults.adapter = (request) => respond(request)
const api = await import('../src/services/authApi.js')

beforeEach(() => {
  const storage = new Map()
  globalThis.localStorage = {
    getItem: (key) => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  }
  globalThis.window = new EventTarget()
  api.writeStoredSession({ email: 'buyer@example.org', accessToken: 'old', refreshToken: 'original' })
})

function unauthorized(config) {
  throw new axios.AxiosError('Expired', 'ERR_BAD_REQUEST', config, null, { status: 401 })
}

test('simultaneous 401 responses share one refresh and reuse the new token', async () => {
  let refreshCount = 0
  respond = async (request) => {
    if (request.url.endsWith('/api/auth/refresh')) {
      refreshCount++
      return { data: { email: 'buyer@example.org', accessToken: 'new', refreshToken: 'rotated' } }
    }
    if (request.headers.Authorization === 'Bearer old') unauthorized(request)
    assert.equal(request.headers.Authorization, 'Bearer new')
    return { data: [] }
  }
  await Promise.all([api.getPurchaseRequisitions(), api.getMyPurchaseRequisitions(3)])
  await api.getPurchaseOrders()
  assert.equal(refreshCount, 1)
  assert.equal(api.readStoredSession().refreshToken, 'rotated')
})

test('a rejected refresh clears the expired session', async () => {
  respond = async (request) => unauthorized(request)
  await assert.rejects(api.getPurchaseOrders())
  assert.equal(api.readStoredSession(), null)
})

test('a late refresh cannot restore a logged-out session', async () => {
  respond = async (request) => {
    if (!request.url.endsWith('/api/auth/refresh')) unauthorized(request)
    api.writeStoredSession(null)
    return { data: { email: 'buyer@example.org', accessToken: 'new' } }
  }
  await assert.rejects(api.getPurchaseOrders(), /Session changed/)
  assert.equal(api.readStoredSession(), null)
})

test('a failed gateway response cannot produce a successful receipt', async () => {
  respond = async () => ({ data: { status: 'FAILED', message: 'OTP expired' } })
  await assert.rejects(api.confirmPaymentOtp(42, '000000'), /OTP expired/)
})

test('an incomplete payment cannot be confirmed without a transaction ID', async () => {
  respond = async () => ({ data: { status: 'OTP_PENDING' } })
  await assert.rejects(api.initiatePayment({ purchaseOrderId: 4 }), /could not be initiated/)
})

test('uploads the original file bytes and returns the stored key', async () => {
  const file = new Blob([new Uint8Array([0, 1, 127, 128, 255])], { type: 'application/pdf' })
  respond = async (request) => {
    assert.deepEqual(JSON.parse(request.data), {
      key: 'quote.pdf', base64: 'AAF/gP8=', contentType: 'application/pdf',
    })
    return { data: { status: 'UPLOADED', key: 'quote.pdf' } }
  }
  assert.equal(await api.uploadStorageFile('quote.pdf', file), 'quote.pdf')
})

test('metadata-only storage never returns a file key', async () => {
  respond = async () => ({ data: { status: 'LOCAL_METADATA_SAVED', key: 'quote.pdf' } })
  assert.equal(await api.uploadStorageFile('quote.pdf', new Blob(['test'])), null)
})
