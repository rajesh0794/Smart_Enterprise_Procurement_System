import { useState } from 'react'
import { MessageSquare, RotateCcw, XCircle } from 'lucide-react'
import StatusBadge from './StatusBadge'
import { getSupplierByCategoryAndItem } from '../../features/admin/SecureCheckoutPage'
import {
  addRequisitionComment,
  getRequisitionComments,
  resubmitRequisition,
  withdrawRequisition,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))

function RequestTable({ requests, session = {}, onRefreshRequests, onToast }) {
  const [activeRequest, setActiveRequest] = useState(null)
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [busy, setBusy] = useState(false)

  const openThread = async (request) => {
    setActiveRequest(request)
    const idNum = Number(String(request.requestId || '').replace(/\D/g, '')) || request.backendId
    if (idNum) {
      const list = await getRequisitionComments(idNum)
      setComments(list)
    } else {
      setComments([])
    }
  }

  const submitComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim() || !activeRequest) return
    const idNum = Number(String(activeRequest.requestId || '').replace(/\D/g, '')) || activeRequest.backendId
    setBusy(true)
    try {
      if (idNum) {
        const saved = await addRequisitionComment(idNum, {
          authorId: session?.userId || session?.id || 20,
          authorName: session?.fullName || 'Employee',
          authorRole: session?.role || 'EMPLOYEE',
          body: commentText.trim(),
        })
        setComments((prev) => [...prev, saved])
      } else {
        setComments((prev) => [
          ...prev,
          { commentId: Date.now(), authorName: session?.fullName || 'You', authorRole: session?.role || 'EMPLOYEE', body: commentText.trim() },
        ])
      }
      setCommentText('')
      onToast?.('Comment added to requisition thread')
    } catch {
      setComments((prev) => [
        ...prev,
        { commentId: Date.now(), authorName: session?.fullName || 'You', authorRole: session?.role || 'EMPLOYEE', body: commentText.trim() },
      ])
      setCommentText('')
    } finally {
      setBusy(false)
    }
  }

  const handleLifecycle = async (action, request) => {
    const idNum = Number(String(request.requestId || '').replace(/\D/g, '')) || request.backendId
    setBusy(true)
    try {
      if (idNum) {
        if (action === 'withdraw') await withdrawRequisition(idNum)
        if (action === 'resubmit') await resubmitRequisition(idNum)
      }
      onToast?.(action === 'withdraw' ? `Requisition ${request.requestId} withdrawn.` : `Requisition ${request.requestId} resubmitted.`)
      onRefreshRequests?.()
      setActiveRequest(null)
    } catch {
      onToast?.(`Action ${action} queued in workspace`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="request-table">
        <div className="table-head" style={{ gridTemplateColumns: '1.35fr 0.9fr 1.15fr 0.9fr 0.95fr 0.85fr' }}>
          <span>Request</span>
          <span>Department</span>
          <span>Fixed Supplier</span>
          <span>Amount</span>
          <span>Status</span>
          <span>Actions</span>
        </div>
        {requests.map((request) => {
          const sup = request.supplierName ? { supplierName: request.supplierName, category: request.category } : getSupplierByCategoryAndItem(request.category, request.title)
          return (
            <div className="table-row" key={request.requestId} style={{ gridTemplateColumns: '1.35fr 0.9fr 1.15fr 0.9fr 0.95fr 0.85fr' }}>
              <div>
                <strong>{request.title}</strong>
                <small>{request.requestId} · {request.submitted || 'Recent'}</small>
              </div>
              <span>{request.department}</span>
              <div>
                <strong style={{ color: '#A63F1B', fontSize: '13.5px' }}>{sup.supplierName}</strong>
                <small style={{ display: 'block', color: '#71645C', fontSize: '12px' }}>{sup.category || request.category || 'Vendor'}</small>
              </div>
              <strong>{money(request.amount)}</strong>
              <StatusBadge status={request.status} />
              <div className="row-mini-actions">
                <button
                  type="button"
                  className="mini-icon-btn"
                  title="Comments & Lifecycle"
                  onClick={() => openThread(request)}
                >
                  <MessageSquare size={14} /> Thread
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {activeRequest && (
        <div className="eps-modal-backdrop" onClick={() => setActiveRequest(null)}>
          <div className="eps-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">{activeRequest.requestId}</p>
                <h2>{activeRequest.title}</h2>
              </div>
              <StatusBadge status={activeRequest.status} />
            </div>

            <div className="thread-meta-bar">
              <span>Department: <strong>{activeRequest.department}</strong></span>
              <span>Estimated: <strong>{money(activeRequest.amount)}</strong></span>
            </div>

            <div className="thread-actions-row">
              {activeRequest.status === 'PENDING_APPROVAL' && (
                <button
                  type="button"
                  className="quiet-button"
                  disabled={busy}
                  onClick={() => handleLifecycle('withdraw', activeRequest)}
                >
                  <XCircle size={15} /> Withdraw Request
                </button>
              )}
              {(activeRequest.status === 'REJECTED' || activeRequest.status === 'WITHDRAWN' || activeRequest.status === 'DRAFT') && (
                <button
                  type="button"
                  className="primary-button"
                  disabled={busy}
                  onClick={() => handleLifecycle('resubmit', activeRequest)}
                >
                  <RotateCcw size={15} /> Resubmit for Approval
                </button>
              )}
            </div>

            <div className="comment-thread-list">
              {comments.length === 0 ? (
                <p className="muted-copy">No comments yet. Start an audit-logged discussion with your approver.</p>
              ) : (
                comments.map((c, idx) => (
                  <div className="comment-bubble" key={c.commentId || idx}>
                    <div className="comment-bubble-head">
                      <strong>{c.authorName || 'Approver'}</strong>
                      <small>{c.authorRole || 'USER'}</small>
                    </div>
                    <p>{c.body}</p>
                  </div>
                ))
              )}
            </div>

            <form className="comment-compose" onSubmit={submitComment}>
              <input
                type="text"
                placeholder="Write a justification note or reply..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <button className="primary-button" type="submit" disabled={busy}>
                Post
              </button>
              <button className="quiet-button" type="button" onClick={() => setActiveRequest(null)}>
                Close
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default RequestTable
