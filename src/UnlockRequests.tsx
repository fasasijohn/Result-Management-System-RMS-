import { useState } from "react";
import { GlassSelect } from "./GlassSelect";

export type UnlockRequest = {
  kind: "unlock-request";
  version: 1;
  id: string;
  school: "Grace Model School";
  className: "Primary 5";
  term: "2026/27 · Term 2";
  subject: "Mathematics";
  requester: string;
  reason: string;
  explanation: string;
  createdAt: string;
  status: "Pending" | "Approved" | "Declined" | "Already open";
  decidedAt?: string;
  decidedBy?: string;
  reply?: string;
};

const reasons = ["Incorrect score", "Incorrect absent mark", "Assessment mark received late", "Other"];

export function RequestUnlock({ onClose, onSend }: { onClose: () => void; onSend: (request: UnlockRequest) => void }) {
  const [name, setName] = useState("");
  const [reason, setReason] = useState(reasons[0]);
  const [explanation, setExplanation] = useState("");
  const [sent, setSent] = useState(false);

  function sendRequest() {
    if (!name.trim() || (reason === "Other" && !explanation.trim())) return;
    const request: UnlockRequest = {
      kind: "unlock-request", version: 1, id: crypto.randomUUID(),
      school: "Grace Model School", className: "Primary 5", term: "2026/27 · Term 2",
      subject: "Mathematics", requester: name.trim(), reason,
      explanation: explanation.trim(), createdAt: new Date().toISOString(), status: "Pending",
    };
    onSend(request);
    setSent(true);
  }

  return <div className="confirm-scrim"><div className="confirm-card unlock-dialog" role="dialog" aria-modal="true" aria-labelledby="request-title">
    <button type="button" className="close-dialog" aria-label="Close" onClick={onClose}>×</button>
    <h2 id="request-title">{sent ? "Request added to demo inbox" : "Request unlock"}</h2>
    {sent ? <><p>In this prototype, the class teacher can check the demo inbox in Class results. No real message was sent and the term remains locked.</p><button type="button" className="button button-primary" onClick={onClose}>Done</button></> : <>
      <p>Ask the class teacher to reopen the results. This request will not change scores.</p>
      <div className="unlock-context">Grace Model School · Primary 5<br />2026/27 · Term 2 · Mathematics</div>
      <label>Your name<input value={name} maxLength={100} onChange={e => setName(e.target.value)} autoFocus /></label>
      <div className="reason-field">
        <label htmlFor="unlock-reason">Reason</label>
        <GlassSelect id="unlock-reason" ariaLabel="Reason" value={reason} onChange={setReason}
          options={reasons.map(item => ({ id: item, label: item }))} />
      </div>
      <label>Explanation {reason === "Other" ? "(required)" : "(optional)"}<textarea value={explanation} maxLength={500} onChange={e => setExplanation(e.target.value)} rows={3} /></label>
      <p className="unlock-note">Demo only: requests stay in this browser session and are not sent over the internet. Do not include student details.</p>
      <div className="confirm-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="button" className="button button-primary" disabled={!name.trim() || (reason === "Other" && !explanation.trim())} onClick={sendRequest}>Send request (demo)</button></div>
    </>}
  </div></div>;
}

export function UnlockRequestList({ requests, locked, lastLockedAt, onDecision }: { requests: UnlockRequest[]; locked: boolean; lastLockedAt: string | null; onDecision: (id: string, decision: "Approved" | "Declined", reply: string) => void }) {
  const [selected, setSelected] = useState<UnlockRequest | null>(null);
  const [decision, setDecision] = useState<"Approved" | "Declined">("Approved");
  const [reply, setReply] = useState("");
  return <section className="panel unlock-panel"><h2>Unlock requests · {requests.filter(r => r.status === "Pending").length} pending</h2>
    <p>Demo inbox · Requests and decisions are visible only in this browser session. No internet delivery or identity verification is implemented; refreshing clears the demo.</p>
    {!requests.length && <p>No requests yet. In Entry mode, submit a demo request to see it here.</p>}
    {requests.map(r => <article className="unlock-item" key={r.id}>
      <div><strong>{r.subject} · {r.reason}</strong> <span className="tag neutral">{r.status}</span>
        <p>{r.requester} · {new Date(r.createdAt).toLocaleString()} · {r.className} · {r.term}</p>
        {r.explanation && <p>{r.explanation}</p>}
        {r.decidedAt && <p>{r.status} · {r.decidedBy} · {new Date(r.decidedAt).toLocaleString()}{r.reply ? ` · ${r.reply}` : ""}</p>}
      </div>
      {r.status === "Pending" && <div className="unlock-actions"><button type="button" className="button button-secondary" onClick={() => { setSelected(r); setDecision("Declined"); setReply(""); }}>Decline</button><button type="button" className="button button-primary" onClick={() => { setSelected(r); setDecision("Approved"); setReply(""); }}>{locked ? "Approve and unlock" : "Review request"}</button></div>}
    </article>)}
    {selected && <div className="confirm-scrim"><div className="confirm-card unlock-dialog" role="dialog" aria-modal="true" aria-labelledby="decision-title">
      <h2 id="decision-title">{decision === "Declined" ? "Decline request?" : locked ? "Approve and unlock?" : "Class is already open"}</h2>
      <p>{decision === "Declined" ? "The term stays locked if it is currently locked." : locked ? "This will reopen all results for Primary 5, Term 2. No scores will change until you edit them or import a correction." : "This request will be marked Already open. No new unlock will occur."}</p>
      {lastLockedAt && <p>Latest lock on this device: {new Date(lastLockedAt).toLocaleString()}. Check that the correction is still needed; device clocks may differ.</p>}
      {decision === "Declined" && <label>Reply (optional)<textarea rows={2} maxLength={500} value={reply} onChange={e => setReply(e.target.value)} /></label>}
      <div className="confirm-actions"><button type="button" className="button button-secondary" onClick={() => setSelected(null)}>Cancel</button><button type="button" className="button button-primary" onClick={() => { onDecision(selected.id, decision, reply.trim()); setSelected(null); }}>{decision === "Declined" ? "Decline request" : locked ? "Confirm unlock" : "Mark already open"}</button></div>
    </div></div>}
  </section>;
}
