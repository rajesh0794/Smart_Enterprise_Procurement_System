const labels = {
  PENDING_APPROVAL: 'Pending approval',
  IN_REVIEW: 'In review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
  DRAFT: 'Draft',
  ORDERED: 'Ordered',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  PAID: 'Paid',
}

const tokenMap = {
  PENDING_APPROVAL: 'st-pending',
  IN_REVIEW: 'st-in-review',
  APPROVED: 'st-approved',
  REJECTED: 'st-rejected',
  WITHDRAWN: 'st-draft',
  DRAFT: 'st-draft',
  ORDERED: 'st-ordered',
  SHIPPED: 'st-shipped',
  DELIVERED: 'st-delivered',
  PAID: 'st-paid',
}

function StatusBadge({ status }) {
  const key = String(status || 'DRAFT').toUpperCase()
  const tokenClass = tokenMap[key] || 'st-draft'
  return (
    <span className={`badge ${tokenClass} status-badge status-${key.toLowerCase()}`}>
      {labels[key] || key.replaceAll('_', ' ')}
    </span>
  )
}

export default StatusBadge
