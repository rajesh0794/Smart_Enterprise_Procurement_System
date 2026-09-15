import StatusBadge from './StatusBadge'
import { getSupplierByCategoryAndItem } from '../../features/admin/SecureCheckoutPage'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))

function RequestTable({ requests }) {
  return (
    <div className="request-table">
      <div className="table-head" style={{ gridTemplateColumns: '1.4fr 1fr 1.2fr 1fr 1fr' }}>
        <span>Request</span>
        <span>Department</span>
        <span>Fixed Supplier</span>
        <span>Amount</span>
        <span>Status</span>
      </div>
      {requests.map((request) => {
        const sup = request.supplierName ? { supplierName: request.supplierName, category: request.category } : getSupplierByCategoryAndItem(request.category, request.title)
        return (
          <div className="table-row" key={request.requestId} style={{ gridTemplateColumns: '1.4fr 1fr 1.2fr 1fr 1fr' }}>
            <div>
              <strong>{request.title}</strong>
              <small>{request.requestId} · {request.submitted || 'Recent'}</small>
            </div>
            <span>{request.department}</span>
            <div>
              <strong style={{ color: '#17483c', fontSize: '12px' }}>{sup.supplierName}</strong>
              <small style={{ display: 'block', color: '#688275', fontSize: '10px' }}>{sup.category || request.category || 'Vendor'}</small>
            </div>
            <strong>{money(request.amount)}</strong>
            <StatusBadge status={request.status} />
          </div>
        )
      })}
    </div>
  )
}

export default RequestTable
