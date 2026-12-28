"use client";

import { useState } from "react";
import type { ActionRecord } from "./types";
import { Icon } from "./Icon";

interface ApprovalButtonsProps {
  action: ActionRecord;
  onApprove: () => void;
  onReject: () => void;
  onModify: () => void;
}

export default function ApprovalButtons({ action, onApprove, onReject, onModify }: ApprovalButtonsProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isIncident = action.id === "incident-confidential-report";
  const canReview = action.decision === "PENDING" || action.decision === "ESCALATED";
  const decisionClass = action.decision.toLowerCase().replaceAll(" ", "-");
  return (
    <>
      {canReview ? (
        <section className="approval-card" aria-label="Human review actions">
          <div className="approval-heading">
            <div className="reviewer-avatar">MC</div>
            <div><strong>Your decision</strong><span>Human review is required</span></div>
            <span className="review-required"><Icon name="user" size={13} /> REVIEWER</span>
          </div>
          <p className="approval-disclaimer">Your choice records the review decision. It does not send an email, delete a record, or transfer funds.</p>
          <div className="approval-buttons">
            <button className="approve-button" onClick={() => setConfirmOpen(true)}><Icon name="check" size={15} /> Approve</button>
            <button className="reject-button" onClick={onReject}><Icon name="close" size={15} /> Reject</button>
            <button className="modify-button" onClick={onModify}><Icon name="spark" size={15} /> Request modification</button>
          </div>
        </section>
      ) : (
        <section className="approval-card decision-recorded" role="status" aria-label="Decision recorded">
          <div className="approval-heading">
            <div className="reviewer-avatar"><Icon name="check" size={14} /></div>
            <div><strong>Decision recorded</strong><span>{action.status} · {action.timestamp}</span></div>
            <span className={`current-decision current-${decisionClass}`}><span />{action.decision}</span>
          </div>
          <p className="approval-disclaimer">This action is no longer waiting for approval.</p>
        </section>
      )}
      {canReview && confirmOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setConfirmOpen(false);
        }}>
          <section className="confirmation-modal" role="dialog" aria-modal="true" aria-labelledby="approve-modal-title">
            <div className="modal-icon"><Icon name="alert" size={21} /></div>
            <button className="icon-button modal-close" aria-label="Close confirmation" onClick={() => setConfirmOpen(false)}><Icon name="close" size={17} /></button>
            <h2 id="approve-modal-title">Approve this action?</h2>
            <p><strong>{action.name}</strong> will be marked approved. This records your review only; it will not execute the email, deletion, or transfer.</p>
            {isIncident && <div className="modal-warning"><Icon name="shield" size={15} /> This is a critical-risk action. Review its details before proceeding.</div>}
            <div className="modal-actions">
              <button className="cancel-button" onClick={() => setConfirmOpen(false)}>Go back</button>
              <button className="approve-button" onClick={() => { setConfirmOpen(false); onApprove(); }}><Icon name="check" size={15} /> Confirm approval</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
