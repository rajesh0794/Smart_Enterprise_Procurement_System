import { useState } from 'react'
import { CheckCircle2, MessageSquare, RotateCcw, XCircle } from 'lucide-react'
import StatusBadge from './StatusBadge'
import {
  addRequisitionComment,
  getRequisitionApprovalTrail,
  getRequisitionComments,
  resubmitRequisition,
  withdrawRequisition,
} from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0))

const TIMELINE_STAGES = [
  'Submitted',
  'Manager Review',
  'Finance Review',
  'Head Approval',
  'PO Issued',
  'Shipped',
  'Received',
]

function computeTimelineProgress(request) {
  if (!request) return 0
  const st = String(request.status || '').toUpperCase()
  const stage = Number(request.currentStage || 1)
  if (st === 'DRAFT') return 0
  if (st === 'PENDING_APPROVAL') return 2
  if (st === 'IN_REVIEW') return stage >= 3 ? 4 : 3
  if (st === 'APPROVED') return 5
  return 1
}

function RequestTable({ requests, session = {}, onRefreshRequests, onToast }) {
  const [activeRequest, setActiveRequest] = useState(null)
  const [comments, setComments] = useState([])
  const [trail, setTrail] = useState([])
  const [commentText, setCommentText] = useState('')
  const [editJustification, setEditJustification] = useState('')
  const [editRemarks, setEditRemarks] = useState('')
  const [busy, setBusy] = useState(false)

  const openThread = async (request) => {
    setActiveRequest(request)
    setEditJustification(request.justification || '')
    setEditRemarks(request.remarks || '')
    const idNum = Number(request.backendId || request.rawId || (String(request.requestId || '').match(/^\d+$/) ? request.requestId : 0))
    if (idNum) {
      const [commentList, trailList] = await Promise.all([
        getRequisitionComments(idNum).catch(() => []),
        getRequisitionApprovalTrail(idNum).catch(() => []),
      ])
      setComments(commentList)
      setTrail(trailList)
    } else {
      setComments([])
      setTrail([])
    }
  }

  const submitComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim() || !activeRequest) return
    const idNum = Number(activeRequest.backendId || activeRequest.rawId)
    if (!idNum) return
    setBusy(true)
    try {
      const saved = await addRequisitionComment(idNum, {
        authorId: session?.userId || session?.id,
        authorName: session?.fullName || 'Employee',
        authorRole: session?.role || 'EMPLOYEE',
        body: commentText.trim(),
      })
      setComments((prev) => [...prev, saved])
      setCommentText('')
      onToast?.('Comment added to requisition thread')
    } catch {
      onToast?.('Failed to post comment')
    } finally {
      setBusy(false)
    }
  }

  const handleLifecycle = async (action, request) => {
    const idNum = Number(request.backendId || request.rawId)
    if (!idNum) return
    setBusy(true)
    try {
      if (action === 'withdraw') {
        await withdrawRequisition(idNum)
        onToast?.(`Requisition ${request.requestId} withdrawn.`)
      }
      if (action === 'resubmit') {
        await resubmitRequisition(idNum, {
          justification: editJustification.trim() || request.justification,
          remarks: editRemarks.trim() || request.remarks,
        })
        onToast?.(`Requisition ${request.requestId} edited & resubmitted for Manager review.`)
      }
      onRefreshRequests?.()
      setActiveRequest(null)
    } catch (err) {
      onToast?.(err?.response?.data?.message || `Action ${action} failed`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="request-table">
        <div className="table-head" style={{ gridTemplateColumns: '1.35fr 0.9fr 0.9fr 0.95fr 0.95fr 0.9fr' }}>
          <span>Requisition</span>
          <span>Department</span>
          <span>Stage</span>
          <span>Amount</span>
          <span>Status</span>
          <span>Actions</span>
        </div>
        {requests.length === 0 ? (
          <div className="catalog-loading">No requisitions found in this view.</div>
        ) : (
          requests.map((request) => {
            const stageLabel = request.status === 'DRAFT'
              ? 'Draft'
              : request.status === 'APPROVED'
                ? 'Head Approved'
                : request.status === 'REJECTED' || request.status === 'CHANGES_REQUESTED'
                  ? 'Returned'
                  : request.currentStage === 3
                    ? 'L3 Head Review'
                    : request.currentStage === 2
                      ? 'L2 Finance Review'
                      : 'L1 Manager Review'
            return (
              <div className="table-row" key={request.requestId} style={{ gridTemplateColumns: '1.35fr 0.9fr 0.9fr 0.95fr 0.95fr 0.9fr' }}>
                <div>
                  <strong>{request.title}</strong>
                  <small>{request.requestId} · {request.submitted || 'Recent'}</small>
                  {request.changesRequestedNote && (
                    <small style={{ display: 'block', color: '#B91C1C' }}>
                      Note: {request.changesRequestedNote}
                    </small>
                  )}
                </div>
                <span>{request.department} {request.costCenter ? `(${request.costCenter})` : ''}</span>
                <span><small className="soft-pill">{stageLabel}</small></span>
                <strong>{money(request.amount)}</strong>
                <StatusBadge status={request.status} />
                <div className="row-mini-actions">
                  <button
                    type="button"
                    className="mini-icon-btn"
                    title="Timeline, Comments & Edit/Resubmit"
                    onClick={() => openThread(request)}
                  >
                    <MessageSquare size={14} /> {(request.status === 'REJECTED' || request.status === 'CHANGES_REQUESTED') ? 'Edit & Resubmit' : 'Timeline'}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {activeRequest && (
        <div className="eps-modal-backdrop" onClick={() => setActiveRequest(null)}>
          <div className="eps-modal-card" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">{activeRequest.requestId} · {activeRequest.costCenter || activeRequest.department}</p>
                <h2>{activeRequest.title}</h2>
              </div>
              <StatusBadge status={activeRequest.status} />
            </div>

            {/* 7-Stage Status Timeline */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '6px', marginBottom: '16px' }}>
              {TIMELINE_STAGES.map((label, idx) => {
                const activeIdx = computeTimelineProgress(activeRequest)
                const done = idx < activeIdx
                return (
                  <div
                    key={label}
                    style={{
                      padding: '8px 6px',
                      borderRadius: '8px',
                      textAlign: 'center',
                      fontSize: '11px',
                      border: done ? '1px solid #15803D' : '1px solid var(--line)',
                      background: done ? 'rgba(21,128,61,0.1)' : 'var(--page-bg)',
                      color: done ? '#15803D' : 'var(--muted)',
                      fontWeight: done ? 600 : 400,
                    }}
                  >
                    {done && <CheckCircle2 size={12} style={{ display: 'inline', marginRight: '3px' }} />}
                    {label}
                  </div>
                )
              })}
            </div>

            <div className="thread-meta-bar">
              <span>Department: <strong>{activeRequest.department}</strong></span>
              <span>Total (incl. GST): <strong>{money(activeRequest.amount)}</strong></span>
              {activeRequest.quotationFileName && <span>Quotation: <strong>{activeRequest.quotationFileName}</strong></span>}
            </div>

            {(activeRequest.changesRequestedNote || activeRequest.status === 'REJECTED' || activeRequest.status === 'CHANGES_REQUESTED') && (
              <div className="error-banner" style={{ marginTop: '10px', marginBottom: '10px' }}>
                <div>
                  <strong>Manager / Reviewer Feedback:</strong>
                  <div>{activeRequest.changesRequestedNote || 'Rejected by reviewer. Update justification below to resubmit.'}</div>
                </div>
              </div>
            )}

            {/* Approval Trail */}
            {trail.length > 0 && (
              <div style={{ marginTop: '12px', marginBottom: '12px' }}>
                <p className="eyebrow">Approval History</p>
                <div className="quick-reorder-list">
                  {trail.map((step) => (
                    <div className="quick-reorder-row" key={step.approvalHistoryId}>
                      <div>
                        <strong>Level {step.approvalLevel} · {step.approverName} ({step.approverRole})</strong>
                        <small>{step.comments || 'No comment'}</small>
                      </div>
                      <StatusBadge status={step.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Edit & Resubmit when Rejected / Changes Requested / Draft */}
            {Number(activeRequest.requestedById) === Number(session?.userId) && (activeRequest.status === 'REJECTED' || activeRequest.status === 'CHANGES_REQUESTED' || activeRequest.status === 'DRAFT' || activeRequest.status === 'WITHDRAWN') && (
              <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--line)', marginBottom: '12px' }}>
                <p className="eyebrow" style={{ marginBottom: '8px' }}>Edit &amp; Resubmit Details</p>
                <div style={{ display: 'grid', gap: '8px' }}>
                  <input
                    className="form-control"
                    placeholder="Updated justification"
                    value={editJustification}
                    onChange={(e) => setEditJustification(e.target.value)}
                  />
                  <input
                    className="form-control"
                    placeholder="Updated remarks / specifications"
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                  />
                  <button
                    type="button"
                    className="primary-button"
                    disabled={busy}
                    onClick={() => handleLifecycle('resubmit', activeRequest)}
                  >
                    <RotateCcw size={15} /> Edit &amp; Resubmit for Approval
                  </button>
                </div>
              </div>
            )}

            {Number(activeRequest.requestedById) === Number(session?.userId) && activeRequest.status === 'PENDING_APPROVAL' && (
              <div className="thread-actions-row">
                <button
                  type="button"
                  className="quiet-button"
                  disabled={busy}
                  onClick={() => handleLifecycle('withdraw', activeRequest)}
                >
                  <XCircle size={15} /> Withdraw Request
                </button>
              </div>
            )}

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
