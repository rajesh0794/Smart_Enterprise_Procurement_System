const labels = {
  PENDING_APPROVAL: 'Pending approval',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  DRAFT: 'Draft',
}

function StatusBadge({ status }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}><span />{labels[status] || status.replaceAll('_', ' ')}</span>
}

export default StatusBadge
