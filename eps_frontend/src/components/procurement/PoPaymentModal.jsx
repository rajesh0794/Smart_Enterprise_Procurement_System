import { useState } from 'react'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  KeyRound,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react'
import { confirmPaymentOtp, initiatePayment } from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

const deriveSupplierBankInfo = (order, supplier) => {
  const supName = supplier?.supplierName || order?.supplierName || 'Vendor Partner'
  const email = supplier?.email || order?.supplierEmail || ''
  const code = supplier?.supplierCode || order?.supplierCode || `SUP-${String(order?.supplierId || 1).padStart(3, '0')}`
  const city = supplier?.city || order?.city || 'Bengaluru'
  const idPad = String(order?.supplierId || supplier?.supplierId || 1).padStart(4, '0')
  return {
    supplierName: supName,
    upiVpa: supplier?.upiVpa || (email ? email.replace('@', '.procure@') : `${code.toLowerCase()}@okhdfc`),
    accountNumber: supplier?.accountNumber || `98765432${idPad}`,
    ifscCode: supplier?.ifscCode || `HDFC000${idPad}`,
    bankName: supplier?.bankName || `${city} Main Corporate Branch`,
  }
}

export default function PoPaymentModal({
  order,
  supplier = null,
  initiatedById,
  actorLabel = 'Procurement Head',
  onClose,
  onPaid,
}) {
  const [step, setStep] = useState('CONFIG') // CONFIG, MPIN, RECEIPT
  const [paymentMethod, setPaymentMethod] = useState('UPI') // CREDIT_CARD, DEBIT_CARD, UPI, QR_CODE, NET_BANKING
  const [mpinDigits, setMpinDigits] = useState(['', '', '', ''])
  const [upiId, setUpiId] = useState('procurement.head@hdfcbank')
  const [isProcessing, setIsProcessing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [receipt, setReceipt] = useState(null)

  if (!order) return null

  const bankInfo = deriveSupplierBankInfo(order, supplier)
  const amount = Number(order.grandTotal || order.totalAmount || 0)

  const handleMpinInput = (digit) => {
    setMpinDigits((prev) => {
      const idx = prev.findIndex((d) => d === '')
      if (idx === -1) return prev
      const next = [...prev]
      next[idx] = digit
      return next
    })
    setErrorMessage('')
  }

  const handleMpinBackspace = () => {
    setMpinDigits((prev) => {
      const revIdx = [...prev].reverse().findIndex((d) => d !== '')
      if (revIdx === -1) return prev
      const actualIdx = 3 - revIdx
      const next = [...prev]
      next[actualIdx] = ''
      return next
    })
  }

  const handleAuthorize = async () => {
    const entered = mpinDigits.join('')
    if (entered.length < 4) {
      setErrorMessage(`Please enter your complete 4-digit ${actorLabel} MPIN.`)
      return
    }
    if (entered !== '1234') {
      setErrorMessage('Wrong MPIN! Authorization rejected. Enter the valid 4-digit Demo MPIN (1234).')
      setMpinDigits(['', '', '', ''])
      return
    }

    setIsProcessing(true)
    setErrorMessage('')
    try {
      const initRes = await initiatePayment({
        purchaseOrderId: order.poId,
        initiatedById,
        paymentMethod,
        amount,
      })

      const confRes = await confirmPaymentOtp(initRes.transactionId, entered)
      if (confRes?.status && confRes.status !== 'SUCCESS') {
        throw new Error(confRes.message || 'Payment confirmation failed.')
      }

      const receiptData = {
        transactionId: confRes?.transactionId || initRes?.transactionId || `PAY-${paymentMethod}-${Date.now().toString().slice(-6)}`,
        gatewayReference: confRes?.gatewayReference || initRes?.gatewayReference || `GW-EPS-${Math.floor(100000 + Math.random() * 900000)}`,
        poId: order.poId,
        poNumber: order.poNumber || `PO-2026-${order.poId}`,
        supplierName: bankInfo.supplierName,
        upiVpa: (paymentMethod === 'UPI' || paymentMethod === 'QR_CODE') ? bankInfo.upiVpa : null,
        bankAccount: paymentMethod === 'NET_BANKING' ? `${bankInfo.accountNumber} (${bankInfo.ifscCode})` : 'Corporate Card **** 8892',
        amount,
        paymentMethod,
        paidAt: new Date().toLocaleString('en-IN'),
      }
      setReceipt(receiptData)
      setStep('RECEIPT')
      onPaid?.(receiptData)
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Payment authorization failed. Check MPIN and try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-dialog payout-modal-dialog">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="payout-icon-pill">
              <CreditCard size={18} />
            </div>
            <div>
              <h2>Supplier Payment Gateway</h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#71645C' }}>
                Purchase Order: {order.poNumber || `PO-2026-${order.poId}`} · {actorLabel}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {step === 'CONFIG' && (
          <div className="payout-modal-body">
            <div className="payout-summary-box">
              <div>
                <span className="summary-label">Payable Amount (incl. GST)</span>
                <strong className="summary-amount">{money(amount)}</strong>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className="summary-label">Supplier Beneficiary</span>
                <strong>{bankInfo.supplierName}</strong>
              </div>
            </div>

            <div className="beneficiary-preview-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <ShieldCheck size={16} style={{ color: '#A63F1B' }} />
                <strong style={{ fontSize: '12.5px', color: '#29221E' }}>Verified Beneficiary Account</strong>
              </div>
              <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#71645C' }}>
                UPI VPA: <code>{bankInfo.upiVpa}</code>
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: '#71645C' }}>
                Bank Account: <code>{bankInfo.accountNumber} (IFSC: {bankInfo.ifscCode})</code>
              </p>
            </div>

            <label style={{ display: 'block', margin: '14px 0 8px', fontSize: '12.5px', fontWeight: 500, color: '#29221E' }}>
              Select Payment Channel:
            </label>
            <div className="channel-select-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '8px' }}>
              <button
                type="button"
                className={`channel-card ${paymentMethod === 'CREDIT_CARD' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('CREDIT_CARD')}
              >
                <CreditCard size={18} />
                <strong>Credit Card</strong>
                <small>Visa / Master Corp</small>
              </button>
              <button
                type="button"
                className={`channel-card ${paymentMethod === 'DEBIT_CARD' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('DEBIT_CARD')}
              >
                <CreditCard size={18} />
                <strong>Debit Card</strong>
                <small>Corporate Debit</small>
              </button>
              <button
                type="button"
                className={`channel-card ${paymentMethod === 'UPI' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('UPI')}
              >
                <Smartphone size={18} />
                <strong>Instant UPI</strong>
                <small>GPay / PhonePe</small>
              </button>
              <button
                type="button"
                className={`channel-card ${paymentMethod === 'QR_CODE' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('QR_CODE')}
              >
                <QrCode size={18} />
                <strong>Scan &amp; Pay</strong>
                <small>Dynamic QR</small>
              </button>
              <button
                type="button"
                className={`channel-card ${paymentMethod === 'NET_BANKING' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('NET_BANKING')}
              >
                <Building2 size={18} />
                <strong>NEFT / RTGS</strong>
                <small>Bank Transfer</small>
              </button>
            </div>

            <div style={{ marginTop: '14px', padding: '14px', background: '#ffffff', border: '1px solid #EADDD0', borderRadius: '12px' }}>
              {(paymentMethod === 'CREDIT_CARD' || paymentMethod === 'DEBIT_CARD') && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <strong style={{ fontSize: '12.5px', color: '#29221E' }}>
                      {paymentMethod === 'CREDIT_CARD' ? 'Corporate Credit Card' : 'Corporate Debit Card'}
                    </strong>
                    <span style={{ fontSize: '11.5px', color: '#71645C' }}>Visa Commercial</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 500, color: '#71645C', display: 'block', marginBottom: '3px' }}>Card Number</label>
                      <input type="text" defaultValue="4532 •••• •••• 8892" style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '6px', border: '1px solid #EADDD0' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 500, color: '#71645C', display: 'block', marginBottom: '3px' }}>Expiry</label>
                      <input type="text" defaultValue="08/29" style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '6px', border: '1px solid #EADDD0' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 500, color: '#71645C', display: 'block', marginBottom: '3px' }}>CVV</label>
                      <input type="password" defaultValue="884" maxLength={4} style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '6px', border: '1px solid #EADDD0' }} />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'UPI' && (
                <div>
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                    {['GPay', 'PhonePe', 'Paytm', 'BHIM'].map((app) => (
                      <span key={app} style={{ fontSize: '11px', fontWeight: 500, background: '#FFE5B4', color: '#29221E', border: '1px solid #F2CFA0', padding: '2px 8px', borderRadius: '6px' }}>
                        {app}
                      </span>
                    ))}
                  </div>
                  <label style={{ fontSize: '11px', fontWeight: 500, color: '#71645C', display: 'block', marginBottom: '3px' }}>Payer Corporate UPI ID</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', fontSize: '13px', borderRadius: '6px', border: '1px solid #EADDD0' }}
                  />
                  <small style={{ display: 'block', marginTop: '4px', color: '#71645C', fontSize: '11.5px' }}>
                    Auto-routing to: <strong>{bankInfo.upiVpa}</strong>
                  </small>
                </div>
              )}

              {paymentMethod === 'QR_CODE' && (
                <div style={{ textAlign: 'center', padding: '4px 0' }}>
                  <svg viewBox="0 0 100 100" width="90" height="90" style={{ display: 'inline-block' }}>
                    <rect width="100" height="100" fill="#ffffff" />
                    <path d="M10,10 h24 v24 h-24 z M14,14 v16 h16 v-16 z M18,18 h8 v8 h-8 z" fill="#29221E" />
                    <path d="M66,10 h24 v24 h-24 z M70,14 v16 h16 v-16 z M74,18 h8 v8 h-8 z" fill="#29221E" />
                    <path d="M10,66 h24 v24 h-24 z M14,70 v16 h16 v-16 z M18,74 h8 v8 h-8 z" fill="#29221E" />
                    <rect x="42" y="10" width="6" height="6" fill="#29221E" />
                    <rect x="52" y="10" width="6" height="6" fill="#29221E" />
                    <rect x="42" y="24" width="16" height="6" fill="#29221E" />
                    <rect x="10" y="42" width="6" height="6" fill="#29221E" />
                    <rect x="24" y="42" width="6" height="16" fill="#29221E" />
                    <rect x="42" y="42" width="16" height="16" fill="#A63F1B" />
                    <rect x="66" y="42" width="24" height="6" fill="#29221E" />
                    <rect x="74" y="52" width="16" height="16" fill="#29221E" />
                    <rect x="42" y="66" width="6" height="24" fill="#29221E" />
                    <rect x="56" y="74" width="12" height="16" fill="#29221E" />
                  </svg>
                  <p style={{ margin: '6px 0 2px', fontSize: '12px', fontWeight: 500, color: '#29221E' }}>
                    Scan with any UPI App to Pay {money(amount)}
                  </p>
                  <small style={{ color: '#71645C', fontSize: '11px' }}>
                    Beneficiary: {bankInfo.supplierName} ({bankInfo.upiVpa})
                  </small>
                </div>
              )}

              {paymentMethod === 'NET_BANKING' && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Building2 size={14} style={{ color: '#A63F1B' }} />
                    <strong style={{ fontSize: '12.5px', color: '#29221E' }}>Direct Bank RTGS / NEFT Transfer</strong>
                  </div>
                  <div style={{ fontSize: '12px', color: '#71645C', lineHeight: 1.5 }}>
                    <div>Bank: <strong>{bankInfo.bankName}</strong></div>
                    <div>Account: <code style={{ background: '#FFE5B4', color: '#29221E', padding: '1px 5px', borderRadius: '4px' }}>{bankInfo.accountNumber}</code></div>
                    <div>IFSC: <code style={{ background: '#FFE5B4', color: '#29221E', padding: '1px 5px', borderRadius: '4px' }}>{bankInfo.ifscCode}</code></div>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions" style={{ marginTop: '22px' }}>
              <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
              <button className="primary-button" type="button" onClick={() => setStep('MPIN')}>
                Proceed to Demo MPIN <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {step === 'MPIN' && (
          <div className="payout-modal-body">
            <div className="mpin-header">
              <div className="mpin-lock-icon">
                <KeyRound size={24} />
              </div>
              <h3 style={{ margin: '0 0 6px', color: '#29221E', fontSize: '16px' }}>Enter 4-Digit Demo MPIN</h3>
              <p style={{ margin: 0, fontSize: '13px', color: '#71645C' }}>
                Authorize release of <strong>{money(amount)}</strong> via {paymentMethod.replaceAll('_', ' ')} to {bankInfo.supplierName}
              </p>
            </div>

            <div className="mpin-display">
              {mpinDigits.map((digit, index) => (
                <div key={index} className={`mpin-slot ${digit !== '' ? 'filled' : ''}`}>
                  {digit !== '' ? '●' : ''}
                </div>
              ))}
            </div>

            {errorMessage && (
              <p className="form-error" style={{ textAlign: 'center', margin: '8px 0' }}>
                {errorMessage}
              </p>
            )}

            <div className="mpin-keypad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button key={num} type="button" className="keypad-btn" onClick={() => handleMpinInput(num)} disabled={isProcessing}>
                  {num}
                </button>
              ))}
              <button type="button" className="keypad-btn text-key" onClick={() => setMpinDigits(['', '', '', ''])} disabled={isProcessing}>
                Clear
              </button>
              <button type="button" className="keypad-btn" onClick={() => handleMpinInput('0')} disabled={isProcessing}>
                0
              </button>
              <button type="button" className="keypad-btn text-key" onClick={handleMpinBackspace} disabled={isProcessing}>
                ⌫
              </button>
            </div>

            <div className="sandbox-otp-hint">
              <span>Demo MPIN Pre-configured: <code>1234</code></span>
              <button
                type="button"
                className="quiet-link"
                style={{ fontSize: '11px', textDecoration: 'underline' }}
                onClick={() => setMpinDigits(['1', '2', '3', '4'])}
              >
                Auto-fill Demo MPIN (1234)
              </button>
            </div>

            <div className="modal-actions" style={{ marginTop: '20px' }}>
              <button className="secondary-button" type="button" onClick={() => setStep('CONFIG')} disabled={isProcessing}>
                Back
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={handleAuthorize}
                disabled={isProcessing || mpinDigits.some((d) => d === '')}
              >
                {isProcessing ? 'Authorizing Payment...' : 'Authorize & Pay'}
              </button>
            </div>
          </div>
        )}

        {step === 'RECEIPT' && receipt && (
          <div className="payout-modal-body">
            <div className="receipt-container">
              <div className="receipt-badge">
                <CheckCircle2 size={32} />
              </div>
              <h3 style={{ margin: '10px 0 4px', color: '#29221E', fontSize: '18px' }}>Payment Disbursed Successfully</h3>
              <p style={{ margin: 0, fontSize: '13px', color: '#166534', fontWeight: 500 }}>
                Settled via {receipt.paymentMethod.replaceAll('_', ' ')}
              </p>

              <div className="receipt-voucher-card">
                <div className="voucher-row"><span>Transaction ID</span><strong>{receipt.transactionId}</strong></div>
                <div className="voucher-row"><span>Gateway Ref</span><strong style={{ fontFamily: 'monospace' }}>{receipt.gatewayReference}</strong></div>
                <div className="voucher-row"><span>Purchase Order</span><strong>{receipt.poNumber}</strong></div>
                <div className="voucher-row"><span>Supplier Beneficiary</span><strong>{receipt.supplierName}</strong></div>
                <div className="voucher-row"><span>VPA / Bank Destination</span><strong>{receipt.upiVpa || receipt.bankAccount}</strong></div>
                <div className="voucher-row"><span>Timestamp</span><small>{receipt.paidAt}</small></div>
                <div className="voucher-row total-row"><span>Total Amount Settled</span><strong>{money(receipt.amount)}</strong></div>
              </div>
            </div>

            <div className="modal-actions" style={{ marginTop: '18px' }}>
              <button
                className="quiet-button"
                type="button"
                onClick={() => {
                  const csvText = `transactionId,gatewayRef,poNumber,supplier,amount,method,status,date\n${receipt.transactionId},${receipt.gatewayReference},${receipt.poNumber},${receipt.supplierName},${receipt.amount},${receipt.paymentMethod},SUCCESS,${receipt.paidAt}`
                  const blob = new Blob([`\uFEFF${csvText}`], { type: 'text/csv;charset=utf-8;' })
                  const link = document.createElement('a')
                  link.href = URL.createObjectURL(blob)
                  link.download = `payment-receipt-${receipt.transactionId}.csv`
                  link.click()
                }}
              >
                <Download size={14} /> Download Receipt
              </button>
              <button className="primary-button" type="button" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
