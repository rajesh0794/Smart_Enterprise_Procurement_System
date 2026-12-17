import { useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react'
import confetti from 'canvas-confetti'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

const getSupplierByCategoryAndItem = (category = '', itemTitle = '') => {
  const normCat = String(category || '').toLowerCase()
  const normTitle = String(itemTitle || '').toLowerCase()

  // 1. Dell India Pvt Ltd (Laptops & Hardware)
  if (normCat.includes('laptop') || normTitle.includes('laptop') || normTitle.includes('dell') || normTitle.includes('latitude') || normTitle.includes('xps') || normTitle.includes('thinkpad')) {
    return {
      supplierId: 1,
      supplierName: 'Dell India Pvt Ltd',
      beneficiaryName: 'Dell India Private Limited',
      accountNumber: '987654321098',
      ifscCode: 'HDFC0001234',
      bankName: 'HDFC Bank, Koramangala',
      upiVpa: 'sales@dell.co.in',
      email: 'sales@dell.co.in',
      category: 'Laptops',
      rating: '4.9',
    }
  }

  // 2. Logitech India (Mouse, Keyboards & Peripherals)
  if (normCat.includes('mouse') || normCat.includes('peripheral') || normCat.includes('keyboard') || normTitle.includes('mouse') || normTitle.includes('keyboard') || normTitle.includes('pointer') || normTitle.includes('headset') || normTitle.includes('webcam') || normTitle.includes('monitor')) {
    return {
      supplierId: 8,
      supplierName: 'Logitech India',
      beneficiaryName: 'Logitech Electronics India Pvt Ltd',
      accountNumber: '112233445566',
      ifscCode: 'HDFC0005678',
      bankName: 'HDFC Bank, Whitefield Bengaluru',
      upiVpa: 'sales@logitech.eps',
      email: 'sales@logitech.eps',
      category: 'Mouse & Peripherals',
      rating: '4.8',
    }
  }

  // 3. Microsoft India (Software / Cloud / Office 365)
  if (normTitle.includes('microsoft') || normTitle.includes('office') || normTitle.includes('365') || normTitle.includes('windows') || normTitle.includes('azure') || normTitle.includes('teams')) {
    return {
      supplierId: 2,
      supplierName: 'Microsoft India',
      beneficiaryName: 'Microsoft Corporation India Pvt Ltd',
      accountNumber: '887766554433',
      ifscCode: 'ICIC0000002',
      bankName: 'ICICI Bank, Cyber City Gurugram',
      upiVpa: 'sales@microsoft.eps',
      email: 'sales@microsoft.eps',
      category: 'Software & Cloud',
      rating: '4.9',
    }
  }

  // 4. Adobe India (Design Software / Creative Cloud)
  if (normTitle.includes('adobe') || normTitle.includes('creative') || normTitle.includes('photoshop') || normTitle.includes('illustrator') || normTitle.includes('acrobat') || normCat.includes('design')) {
    return {
      supplierId: 3,
      supplierName: 'Adobe India',
      beneficiaryName: 'Adobe Systems India Pvt Ltd',
      accountNumber: '776655443322',
      ifscCode: 'CITI0000003',
      bankName: 'Citibank India, Noida Sector 132',
      upiVpa: 'sales@adobe.eps',
      email: 'sales@adobe.eps',
      category: 'Design Software',
      rating: '4.8',
    }
  }

  // 5. Atlassian India (Dev Tools / Jira / Confluence)
  if (normTitle.includes('atlassian') || normTitle.includes('jira') || normTitle.includes('confluence') || normTitle.includes('bitbucket') || normCat.includes('dev')) {
    return {
      supplierId: 4,
      supplierName: 'Atlassian India',
      beneficiaryName: 'Atlassian Technologies India Pvt Ltd',
      accountNumber: '665544332211',
      ifscCode: 'HSBC0560002',
      bankName: 'HSBC Bank, MG Road Bengaluru',
      upiVpa: 'sales@atlassian.eps',
      email: 'sales@atlassian.eps',
      category: 'Developer Tools & Software',
      rating: '4.9',
    }
  }

  // 6. Zoho Corporation (Business Applications / Books / CRM)
  if (normTitle.includes('zoho') || normTitle.includes('crm') || normTitle.includes('invoice') || normTitle.includes('workplace') || normTitle.includes('erp')) {
    return {
      supplierId: 5,
      supplierName: 'Zoho Corporation',
      beneficiaryName: 'Zoho Corporation Private Limited',
      accountNumber: '554433221100',
      ifscCode: 'SBIN0004567',
      bankName: 'State Bank of India, Chennai Main',
      upiVpa: 'sales@zoho.eps',
      email: 'sales@zoho.eps',
      category: 'Business Software',
      rating: '4.8',
    }
  }

  // 7. Slack Technologies (Collaboration / Communication)
  if (normTitle.includes('slack') || normTitle.includes('chat') || normTitle.includes('messaging') || normCat.includes('communication')) {
    return {
      supplierId: 6,
      supplierName: 'Slack Technologies',
      beneficiaryName: 'Slack Technologies (Salesforce India)',
      accountNumber: '443322110099',
      ifscCode: 'UTIB0000123',
      bankName: 'Axis Bank, Indiranagar Bengaluru',
      upiVpa: 'sales@slack.eps',
      email: 'sales@slack.eps',
      category: 'Collaboration Software',
      rating: '4.7',
    }
  }

  // 8. Furniture World (Tables, Desks, Chairs)
  if (normCat.includes('furniture') || normTitle.includes('table') || normTitle.includes('chair') || normTitle.includes('desk')) {
    return {
      supplierId: 7,
      supplierName: 'Furniture World',
      beneficiaryName: 'Furniture World Enterprise Solutions',
      accountNumber: '332211009988',
      ifscCode: 'KKBK0000456',
      bankName: 'Kotak Mahindra Bank, MG Road',
      upiVpa: 'furnitureworld@kotak',
      category: 'Furniture',
      rating: '4.8',
    }
  }

  // Default to Dell India Pvt Ltd
  return {
    supplierId: 1,
    supplierName: 'Dell India Pvt Ltd',
    beneficiaryName: 'Dell India Private Limited',
    accountNumber: '987654321098',
    ifscCode: 'HDFC0001234',
    bankName: 'HDFC Bank, Koramangala',
    upiVpa: 'sales@dell.co.in',
    email: 'sales@dell.co.in',
    category: 'Laptops',
    rating: '4.9',
  }
}

function SecureCheckoutPage({ order: initialOrder, onNavigate, onPaymentComplete }) {
  // Available approved orders from storage/defaults
  const [paymentMethod, setPaymentMethod] = useState('credit_card') // 'credit_card', 'debit_card', 'upi', 'qr_code'
  
  // Form fields
  const [cardForm, setCardForm] = useState({
    cardNumber: '4532 •••• •••• 8892',
    cardHolder: 'Techcraft Enterprise Admin',
    expiry: '08/29',
    cvv: '884',
  })
  const [upiId, setUpiId] = useState('admin.procure@hdfcbank')
  
  // MPIN & Workflow state
  const [isMpinStep, setIsMpinStep] = useState(false)
  const [mpin, setMpin] = useState(['', '', '', ''])
  const [mpinError, setMpinError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [receipt, setReceipt] = useState(null)

  const [approvedOrders] = useState(() => {
    let storedPos = []
    try {
      const stored = JSON.parse(localStorage.getItem('eps-approved-pos'))
      if (Array.isArray(stored)) storedPos = stored.filter((po) => po?.poId != null)
    } catch {
      storedPos = []
    }

    const fallbackOrders = [
      {
        poId: 8,
        poNumber: 'PO-2026-REQ-8',
        requestId: 8,
        title: 'Conference Table',
        category: 'Furniture',
        quantity: 3,
        unitPrice: 28000,
        grandTotal: 84000,
        status: 'APPROVED',
      },
      {
        poId: 1,
        poNumber: 'PO-2026-001',
        requestId: 1,
        title: '14-inch Business Laptop',
        category: 'Laptops',
        quantity: 3,
        unitPrice: 89900,
        grandTotal: 269700,
        status: 'APPROVED',
      },
    ]

    const allApproved = [...storedPos, ...fallbackOrders.filter(fo => !storedPos.some(sp => sp.poId === fo.poId || sp.poNumber === fo.poNumber))]
    return allApproved.filter((order) => order.status === 'APPROVED')
  })
  const [selectedOrder, setSelectedOrder] = useState(initialOrder || approvedOrders[0])
  if (!selectedOrder) return <p>No approved demo orders are available for payment.</p>

  const supplier = selectedOrder ? getSupplierByCategoryAndItem(selectedOrder.category, selectedOrder.title) : null
  const quantity = selectedOrder?.quantity || 1
  const grandTotal = Number(selectedOrder?.grandTotal || selectedOrder?.amount || 84000)
  const unitPrice = selectedOrder?.unitPrice || Math.round(grandTotal / quantity)

  const handleMpinChange = (index, value) => {
    if (!/^\d*$/.test(value)) return
    const newMpin = [...mpin]
    newMpin[index] = value.slice(-1)
    setMpin(newMpin)
    setMpinError('')

    // Auto-focus next input
    if (value && index < 3) {
      const nextInput = document.getElementById(`checkout-mpin-${index + 1}`)
      if (nextInput) nextInput.focus()
    }
  }

  const handleMpinKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !mpin[index] && index > 0) {
      const prevInput = document.getElementById(`checkout-mpin-${index - 1}`)
      if (prevInput) prevInput.focus()
    }
  }

  const handleAuthorizePayment = (e) => {
    e?.preventDefault()
    setMpinError('')
    const enteredMpin = mpin.join('')

    if (enteredMpin.length < 4) {
      setMpinError('Please enter all 4 digits of your Admin MPIN.')
      return
    }

    // Exact MPIN validation
    if (enteredMpin !== '1234') {
      setMpinError('Wrong MPIN! Authorization rejected. Enter the valid 4-digit MPIN (Demo: 1234).')
      setMpin(['', '', '', ''])
      const firstInput = document.getElementById('checkout-mpin-0')
      if (firstInput) firstInput.focus()
      return
    }

    setIsSubmitting(true)
    setTimeout(() => {
      // Only show a receipt after saving the demo payment.
      try {
        const storedPos = JSON.parse(localStorage.getItem('eps-approved-pos')) || []
        const updated = storedPos.map((p) =>
          p.poId === selectedOrder.poId || p.poNumber === selectedOrder.poNumber
            ? { ...p, status: 'PAID', tracking: 'BlueDart · Express Dispatched' }
            : p
        )
        if (!updated.some(p => p.poId === selectedOrder.poId)) {
          updated.unshift({
            ...selectedOrder,
            status: 'PAID',
            tracking: 'BlueDart · Express Dispatched',
          })
        }
        localStorage.setItem('eps-approved-pos', JSON.stringify(updated))
      } catch {
        setIsSubmitting(false)
        setMpinError('Could not save the demo payment. Check browser storage and retry.')
        return
      }

      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } })
      const receiptDetails = {
        transactionId: `TXN-${Date.now().toString(36).toUpperCase()}`,
        poNumber: selectedOrder.poNumber || `PO-2026-REQ-${selectedOrder.poId || 8}`,
        supplierName: supplier?.supplierName || 'Furniture World',
        beneficiaryAccount: supplier?.accountNumber || '554433221100',
        upiVpa: supplier?.upiVpa || 'furnitureworld@kotak',
        amount: grandTotal,
        paymentMethod: paymentMethod === 'credit_card' ? 'Credit Card (Visa Corp)' : paymentMethod === 'debit_card' ? 'Debit Card (Corporate)' : paymentMethod === 'upi' ? `UPI (${upiId})` : 'Instant QR Scan & Pay',
        date: new Date().toLocaleString('en-IN'),
        tracking: 'BlueDart · TRK-EPS-DISPATCHED · In Transit',
      }

      setReceipt(receiptDetails)
      setIsSubmitting(false)
      if (onPaymentComplete) {
        onPaymentComplete(selectedOrder, receiptDetails)
      }
    }, 1200)
  }

  return (
    <div className="secure-checkout-container">
      {/* Header */}
      <div className="checkout-page-header">
        <p className="checkout-eyebrow">INTYPROCURE PAYMENT</p>
        <h1>Secure Checkout</h1>
        <p className="checkout-subtitle">Demo checkout only. No funds will be transferred.</p>
      </div>

      {receipt ? (
        <div className="checkout-receipt-panel">
          <div className="receipt-success-badge">
            <CheckCircle2 size={42} />
          </div>
          <h2>Payment Disbursed Successfully!</h2>
          <p className="receipt-sub">
            The purchase order <strong>{receipt.poNumber}</strong> has been marked as <strong>PAID</strong> and disbursed to <strong>{receipt.supplierName}</strong>.
          </p>

          <div className="receipt-box">
            <div className="receipt-row">
              <span>Transaction Reference</span>
              <strong>{receipt.transactionId}</strong>
            </div>
            <div className="receipt-row">
              <span>PO Number</span>
              <strong>{receipt.poNumber}</strong>
            </div>
            <div className="receipt-row">
              <span>Supplier Beneficiary</span>
              <strong>{receipt.supplierName} ({receipt.upiVpa})</strong>
            </div>
            <div className="receipt-row">
              <span>Payment Channel</span>
              <strong>{receipt.paymentMethod}</strong>
            </div>
            <div className="receipt-row">
              <span>Amount Paid</span>
              <strong style={{ color: '#A63F1B', fontSize: '16px' }}>{money(receipt.amount)}</strong>
            </div>
            <div className="receipt-row">
              <span>Timestamp</span>
              <small>{receipt.date}</small>
            </div>
            <div className="receipt-row">
              <span>Logistics Status</span>
              <span className="logistics-badge"><Truck size={13} /> {receipt.tracking}</span>
            </div>
          </div>

          <div className="receipt-actions">
            <button
              className="primary-button"
              type="button"
              onClick={() => onNavigate ? onNavigate('purchase-orders') : null}
            >
              Back to Orders & Invoices
            </button>
          </div>
        </div>
      ) : (
        <div className="checkout-main-grid">
          {/* Left Column: Order Summary */}
          <section className="checkout-order-summary-card">
            <div className="order-summary-header">
              <h3>Order Summary</h3>
              <span className="status-badge-approved">Approved</span>
            </div>

            {approvedOrders.length > 1 && (
              <div className="order-selector-wrap">
                <label>Select Approved PO:</label>
                <select
                  disabled={isSubmitting}
                  value={selectedOrder?.poId || ''}
                  onChange={(e) => {
                    const match = approvedOrders.find(o => String(o.poId) === e.target.value)
                    if (match) {
                      setSelectedOrder(match)
                      setIsMpinStep(false)
                      setMpin(['', '', '', ''])
                      setMpinError('')
                    }
                  }}
                >
                  {approvedOrders.map((o) => (
                    <option key={o.poId} value={o.poId}>
                      {o.poNumber || `PO #${o.poId}`} · {o.title} · {money(o.grandTotal || o.amount)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="order-spec-list">
              <div className="order-spec-row">
                <span>Request ID</span>
                <strong>#{selectedOrder?.requestId || selectedOrder?.poId || 8}</strong>
              </div>

              <div className="order-spec-row">
                <span>Product</span>
                <strong>{selectedOrder?.title || 'Conference Table'}</strong>
              </div>

              <div className="order-spec-grid-row">
                <div>
                  <span>Quantity</span>
                  <p>{quantity}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span>Unit Price</span>
                  <p>{money(unitPrice)}</p>
                </div>
              </div>

              <div className="order-spec-row">
                <span>Supplier</span>
                <strong>{supplier?.supplierName || 'Furniture World'}</strong>
              </div>

              <div className="order-total-row">
                <span>Total</span>
                <strong>{money(grandTotal)}</strong>
              </div>
            </div>

            <div className="security-guarantee">
              <ShieldCheck size={18} />
              <div>
                <strong>Secured Payment Environment</strong>
                <p>Use sample details only. This checkout is a simulation.</p>
              </div>
            </div>
          </section>

          {/* Right Column: Payment Methods & Authorization */}
          <section className="checkout-payment-methods-card">
            <h3>Payment Methods</h3>

            {!isMpinStep ? (
              <div className="payment-methods-layout">
                {/* Left Method List */}
                <div className="method-pill-list">
                  <button
                    type="button"
                    className={`method-pill ${paymentMethod === 'credit_card' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('credit_card')}
                  >
                    <CreditCard size={17} /> Credit Card
                  </button>

                  <button
                    type="button"
                    className={`method-pill ${paymentMethod === 'debit_card' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('debit_card')}
                  >
                    <CreditCard size={17} /> Debit Card
                  </button>

                  <button
                    type="button"
                    className={`method-pill ${paymentMethod === 'upi' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('upi')}
                  >
                    <Smartphone size={17} /> UPI
                  </button>

                  <button
                    type="button"
                    className={`method-pill ${paymentMethod === 'qr_code' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('qr_code')}
                  >
                    <QrCode size={17} /> Scan & Pay
                  </button>
                </div>

                {/* Right Form Content */}
                <div className="method-detail-pane">
                  {(paymentMethod === 'credit_card' || paymentMethod === 'debit_card') && (
                    <div className="card-form-wrap">
                      <div className="card-preview-chip">
                        <span>{paymentMethod === 'credit_card' ? 'Corporate Credit Card' : 'Corporate Debit Card'}</span>
                        <strong>{cardForm.cardNumber}</strong>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginTop: '6px' }}>
                          <span>{cardForm.cardHolder}</span>
                          <span>EXP: {cardForm.expiry}</span>
                        </div>
                      </div>

                      <div className="checkout-form-group">
                        <label>Card Number</label>
                        <input
                          type="text"
                          value={cardForm.cardNumber}
                          onChange={(e) => setCardForm({ ...cardForm, cardNumber: e.target.value })}
                        />
                      </div>

                      <div className="checkout-form-row">
                        <div>
                          <label>Expiry Date</label>
                          <input
                            type="text"
                            value={cardForm.expiry}
                            onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })}
                          />
                        </div>
                        <div>
                          <label>CVV / CVC</label>
                          <input
                            type="password"
                            maxLength={4}
                            value={cardForm.cvv}
                            onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value })}
                          />
                        </div>
                      </div>

                      <button
                        className="primary-button checkout-action-btn"
                        type="button"
                        onClick={() => setIsMpinStep(true)}
                      >
                        Authorize {money(grandTotal)} with MPIN
                      </button>
                    </div>
                  )}

                  {paymentMethod === 'upi' && (
                    <div className="upi-form-wrap">
                      <div className="upi-apps-icons">
                        <span className="app-tag">GPay</span>
                        <span className="app-tag">PhonePe</span>
                        <span className="app-tag">Paytm</span>
                        <span className="app-tag">BHIM</span>
                      </div>

                      <div className="checkout-form-group">
                        <label>Enter Corporate UPI VPA / ID</label>
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="company@okhdfcbank"
                        />
                      </div>

                      <div className="beneficiary-pill-box">
                        <span>Paying Beneficiary:</span>
                        <strong>{supplier?.supplierName} ({supplier?.upiVpa})</strong>
                      </div>

                      <button
                        className="primary-button checkout-action-btn"
                        type="button"
                        onClick={() => setIsMpinStep(true)}
                      >
                        Pay {money(grandTotal)} via UPI
                      </button>
                    </div>
                  )}

                  {paymentMethod === 'qr_code' && (
                    <div className="qr-form-wrap">
                      <div className="qr-box">
                        {/* Dynamic SVG QR Code visual */}
                        <svg viewBox="0 0 100 100" width="130" height="130">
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
                      </div>
                      <p className="qr-hint">Scan with any UPI App to Pay <strong>{money(grandTotal)}</strong></p>
                      <small style={{ color: '#71645C' }}>Beneficiary: {supplier?.supplierName}</small>

                      <button
                        className="primary-button checkout-action-btn"
                        style={{ marginTop: '14px' }}
                        type="button"
                        onClick={() => setIsMpinStep(true)}
                      >
                        Confirm QR Payment with 4-Digit MPIN
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Step 2: 4-Digit MPIN Authorization */
              <div className="mpin-auth-container">
                <div className="mpin-header-box">
                  <KeyRound size={28} className="mpin-key-icon" />
                  <h4>Enter 4-Digit Corporate MPIN</h4>
                  <p>Authorize disbursement of <strong>{money(grandTotal)}</strong> to <strong>{supplier?.supplierName}</strong></p>
                  <span className="mpin-demo-hint">Demo MPIN: <strong>1234</strong></span>
                </div>

                {mpinError && (
                  <div className="mpin-error-alert" role="alert">
                    <X size={16} /> {mpinError}
                  </div>
                )}

                <div className="mpin-inputs-row">
                  {[0, 1, 2, 3].map((index) => (
                    <input
                      key={index}
                      id={`checkout-mpin-${index}`}
                      type="password"
                      maxLength={1}
                      autoFocus={index === 0}
                      value={mpin[index]}
                      onChange={(e) => handleMpinChange(index, e.target.value)}
                      onKeyDown={(e) => handleMpinKeyDown(index, e)}
                      className={`mpin-digit-box ${mpin[index] ? 'filled' : ''}`}
                    />
                  ))}
                </div>

                {/* On-screen Keypad for 1-Click Input */}
                <div className="checkout-keypad-grid">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className="checkout-keypad-btn"
                      onClick={() => {
                        const firstEmpty = mpin.findIndex((d) => d === '')
                        if (firstEmpty !== -1) {
                          handleMpinChange(firstEmpty, num)
                        }
                      }}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="checkout-keypad-btn keypad-sub"
                    onClick={() => {
                      setMpin(['', '', '', ''])
                      setMpinError('')
                    }}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="checkout-keypad-btn"
                    onClick={() => {
                      const firstEmpty = mpin.findIndex((d) => d === '')
                      if (firstEmpty !== -1) {
                        handleMpinChange(firstEmpty, '0')
                      }
                    }}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    className="checkout-keypad-btn keypad-sub"
                    onClick={() => {
                      const lastFilled = [...mpin].reverse().findIndex((d) => d !== '')
                      if (lastFilled !== -1) {
                        const actualIdx = 3 - lastFilled
                        const newM = [...mpin]
                        newM[actualIdx] = ''
                        setMpin(newM)
                        setMpinError('')
                      }
                    }}
                  >
                    ⌫
                  </button>
                </div>

                <div style={{ margin: '14px 0 18px' }}>
                  <button
                    type="button"
                    className="quiet-link"
                    style={{ fontSize: '12px', textDecoration: 'underline', color: '#A63F1B', cursor: 'pointer', background: 'none', border: 'none' }}
                    onClick={() => {
                      setMpin(['1', '2', '3', '4'])
                      setMpinError('')
                    }}
                  >
                    Auto-fill Demo MPIN (1234)
                  </button>
                </div>

                <div className="mpin-buttons-row">
                  <button
                    className="quiet-button"
                    type="button"
                    onClick={() => {
                      setIsMpinStep(false)
                      setMpinError('')
                    }}
                  >
                    <ArrowLeft size={15} /> Change Method
                  </button>

                  <button
                    className="primary-button"
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleAuthorizePayment}
                  >
                    {isSubmitting ? 'Verifying MPIN...' : `Authorize ${money(grandTotal)}`}
                  </button>
                </div>
              </div>
            )}

            {/* Back Button */}
            <div className="checkout-bottom-back">
              <button
                type="button"
                className="checkout-back-link"
                onClick={() => onNavigate ? onNavigate('purchase-orders') : window.history.back()}
              >
                ← Back
              </button>
            </div>
          </section>
        </div>
      )}

      <footer className="checkout-footer-secured">
        <Lock size={12} />
        <span>Secured Payment • Your transaction is protected</span>
      </footer>
    </div>
  )
}

export default SecureCheckoutPage
