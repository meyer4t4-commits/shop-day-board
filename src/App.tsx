import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  Inbox,
  MessageSquare,
  PhoneCall,
  PlusCircle,
  RotateCcw,
  Scissors,
  Send,
  SkipForward,
  Sparkles,
  Users,
} from "lucide-react";
import type {
  BoardState,
  Channel,
  NoteTag,
  RequestStatus,
  ShiftName,
} from "./types/board";
import { SERVICE_CATALOG } from "./data/sampleData";
import {
  applyAddPublicRequest,
  applyAddShiftNote,
  applyBookSlot,
  applySendReply,
  applySetReminder,
  applySkipRequest,
  applyToggleShiftNote,
  computeMetrics,
  getPersistenceInfo,
  loadBoardState,
  resetBoardState,
  saveBoardState,
  sortQueueRequests,
} from "./services/boardStore";
import { buildFollowUpNudge, buildSuggestedReply } from "./services/replyHelper";

type ActiveTab = "TODAY" | "CHAIRS" | "FOLLOWUPS" | "CUSTOMER_FORM";

const CHANNEL_LABEL: Record<Channel, string> = {
  BOOKING: "Booking",
  SMS: "SMS",
  CALLBACK: "Call-back",
  WEB_FORM: "Web Form",
};

const STATUS_LABEL: Record<RequestStatus, string> = {
  NEEDS_REPLY: "Needs reply",
  BOOKED: "Booked",
  FOLLOW_UP: "Follow-up",
  SKIPPED: "Archived",
};

export function App() {
  const [board, setBoard] = useState<BoardState>(() => loadBoardState());
  const [activeTab, setActiveTab] = useState<ActiveTab>("TODAY");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "ALL">("ALL");
  const [selectedRequestId, setSelectedRequestId] = useState<string>(() => {
    const initial = loadBoardState();
    return sortQueueRequests(initial.requests)[0]?.id ?? "";
  });
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [replyDraft, setReplyDraft] = useState<string>("");
  const [toast, setToast] = useState<string>("");

  // Shift note form state
  const [noteAuthor, setNoteAuthor] = useState("Devon");
  const [noteShift, setNoteShift] = useState<ShiftName>("AFTERNOON");
  const [noteTag, setNoteTag] = useState<NoteTag>("HEADS_UP");
  const [noteBody, setNoteBody] = useState("");

  // Public "Request a Time" form state
  const [custName, setCustName] = useState("");
  const [custContact, setCustContact] = useState("");
  const [custChannel, setCustChannel] = useState<Channel>("WEB_FORM");
  const [custService, setCustService] = useState<string>(SERVICE_CATALOG[0].name);
  const [custMessage, setCustMessage] = useState("");

  const persistence = useMemo(() => getPersistenceInfo(), []);
  const metrics = useMemo(() => computeMetrics(board), [board]);
  const sortedRequests = useMemo(() => sortQueueRequests(board.requests), [board.requests]);
  const openSlots = useMemo(() => board.slots.filter((s) => !s.isBooked), [board.slots]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === "ALL") return sortedRequests;
    return sortedRequests.filter((r) => r.status === statusFilter);
  }, [sortedRequests, statusFilter]);

  const selectedRequest = useMemo(
    () => board.requests.find((r) => r.id === selectedRequestId) ?? sortedRequests[0],
    [board.requests, selectedRequestId, sortedRequests]
  );

  useEffect(() => {
    saveBoardState(board);
  }, [board]);

  useEffect(() => {
    if (!selectedRequest) return;
    setReplyDraft(selectedRequest.suggestedReply);
    const defaultSlot = openSlots[0]?.id ?? "";
    setSelectedSlotId(defaultSlot);
  }, [selectedRequest?.id]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? "" : prev));
    }, 4000);
  }

  function handleSelectSlot(slotId: string) {
    setSelectedSlotId(slotId);
    if (!selectedRequest) return;
    const slot = board.slots.find((s) => s.id === slotId);
    if (!slot) return;
    setReplyDraft(
      buildSuggestedReply({
        customerName: selectedRequest.customerName,
        serviceName: selectedRequest.serviceName,
        channel: selectedRequest.channel,
        slot,
      })
    );
  }

  function handleSendDemoReply() {
    if (!selectedRequest || !replyDraft.trim()) return;
    setBoard((prev) => applySendReply(prev, selectedRequest.id, replyDraft.trim()));
    flash(`Demo mode: recorded reply to ${selectedRequest.customerName} (no real SMS sent).`);
  }

  function handleBookSlot() {
    if (!selectedRequest || !selectedSlotId) return;
    const slot = board.slots.find((s) => s.id === selectedSlotId);
    setBoard((prev) => applyBookSlot(prev, selectedRequest.id, selectedSlotId, replyDraft.trim()));
    flash(
      `Booked ${selectedRequest.customerName} on ${slot?.stationName ?? "Chair"} at ${slot?.startLabel ?? "selected time"}.`
    );
  }

  function handleSetReminder() {
    if (!selectedRequest) return;
    setBoard((prev) => applySetReminder(prev, selectedRequest.id, "In 1 hour"));
    flash(`Moved ${selectedRequest.customerName} to Follow-ups (reminder set for 1 hour).`);
  }

  function handleSkip() {
    if (!selectedRequest) return;
    setBoard((prev) => applySkipRequest(prev, selectedRequest.id));
    flash(`Archived request from ${selectedRequest.customerName}.`);
  }

  function handleResetSample() {
    const fresh = resetBoardState();
    setBoard(fresh);
    setSelectedRequestId(sortQueueRequests(fresh.requests)[0]?.id ?? "");
    flash("Reset to fresh sample data.");
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteBody.trim()) return;
    setBoard((prev) =>
      applyAddShiftNote(prev, {
        author: noteAuthor,
        shift: noteShift,
        tag: noteTag,
        body: noteBody,
      })
    );
    setNoteBody("");
    flash("Added shift handoff note.");
  }

  function handlePublicSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!custName.trim() || !custContact.trim() || !custMessage.trim()) return;
    const service =
      SERVICE_CATALOG.find((s) => s.name === custService) ?? SERVICE_CATALOG[0];
    const { nextState, createdId } = applyAddPublicRequest(board, {
      customerName: custName,
      contactLabel: custContact,
      channel: custChannel,
      serviceName: service.name,
      estimatedPrice: service.price,
      durationMinutes: service.durationMinutes,
      message: custMessage,
    });
    setBoard(nextState);
    setSelectedRequestId(createdId);
    setCustName("");
    setCustContact("");
    setCustMessage("");
    setActiveTab("TODAY");
    setStatusFilter("ALL");
    flash(`New request from ${custName.trim()} landed at the top of Today's queue!`);
  }

  const chairs = useMemo(() => {
    const names = ["Chair 1", "Chair 2", "Chair 3"];
    return names.map((station) => {
      const stationSlots = board.slots.filter((s) => s.stationName === station);
      const staff = stationSlots[0]?.staffName ?? "";
      const revenue = stationSlots.reduce((sum, s) => sum + (s.isBooked ? s.price ?? 0 : 0), 0);
      return { station, staff, slots: stationSlots, revenue };
    });
  }, [board.slots]);

  const followUps = useMemo(
    () => board.requests.filter((r) => r.status === "FOLLOW_UP"),
    [board.requests]
  );

  return (
    <div className="app-shell">
      <div className="demo-banner">
        <div className="demo-banner-left">
          <span className="demo-pill">Sample Data · Demo Mode</span>
          <span>
            Fictional shop ({board.shopName}). No real SMS, emails, or calls are ever sent.
          </span>
        </div>
        <div className="demo-banner-right">
          <span className="store-badge">{persistence.label}</span>
          <button type="button" className="btn-link-light" onClick={handleResetSample}>
            <RotateCcw size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />
            Reset sample data
          </button>
        </div>
      </div>

      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <Scissors size={19} />
            </div>
            <div>
              <h1>Shop Day Board</h1>
              <div className="brand-sub">{board.shopName} · {board.shopDateLabel}</div>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Primary sections">
            <button
              type="button"
              className={`nav-tab ${activeTab === "TODAY" ? "active" : ""}`}
              onClick={() => setActiveTab("TODAY")}
            >
              <Inbox size={15} />
              Today Queue
              {metrics.needsReplyCount > 0 && (
                <span className="tab-count">{metrics.needsReplyCount}</span>
              )}
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "CHAIRS" ? "active" : ""}`}
              onClick={() => setActiveTab("CHAIRS")}
            >
              <Users size={15} />
              Chairs & Handoff
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "FOLLOWUPS" ? "active" : ""}`}
              onClick={() => setActiveTab("FOLLOWUPS")}
            >
              <Bell size={15} />
              Follow-ups
              {metrics.followUpCount > 0 && (
                <span className="tab-count">{metrics.followUpCount}</span>
              )}
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "CUSTOMER_FORM" ? "active" : ""}`}
              onClick={() => setActiveTab("CUSTOMER_FORM")}
            >
              <PlusCircle size={15} />
              Public Request Form
            </button>
          </nav>
        </div>
      </header>

      <main className="main-container">
        {toast && (
          <div className="toast" role="status">
            <span>{toast}</span>
          </div>
        )}

        <section className="kpi-grid" aria-label="Daily performance summary">
          <div className="kpi-card">
            <div className="kpi-label">
              <span>Needs Reply</span>
              <Clock size={14} />
            </div>
            <div className="kpi-value">{metrics.needsReplyCount}</div>
            <div className="kpi-sub">
              {metrics.answeredRatePct}% of {metrics.totalRequests} requests answered
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Booked Revenue</span>
              <DollarSign size={14} />
            </div>
            <div className="kpi-value">${metrics.bookedRevenue}</div>
            <div className="kpi-sub">
              {metrics.revenueTargetPct}% of ${board.dailyRevenueTarget} daily goal
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${metrics.revenueTargetPct}%` }}
              />
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Chair Utilization</span>
              <CalendarCheck size={14} />
            </div>
            <div className="kpi-value">{metrics.utilizationPct}%</div>
            <div className="kpi-sub">
              {metrics.bookedSlots} of {metrics.totalSlots} slots booked ({openSlots.length} open)
            </div>
            <div className="progress-track">
              <div
                className="progress-fill amber"
                style={{ width: `${metrics.utilizationPct}%` }}
              />
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Shift Handoff</span>
              <ClipboardList size={14} />
            </div>
            <div className="kpi-value">
              {board.notes.filter((n) => !n.resolved).length} open
            </div>
            <div className="kpi-sub">
              {board.notes.length} total notes across 3 chairs
            </div>
          </div>
        </section>

        {activeTab === "TODAY" && (
          <div className="board-split">
            <section className="panel" aria-label="Incoming request queue">
              <div className="panel-header">
                <h2 className="panel-title">Today&apos;s Queue</h2>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  Sorted by wait time
                </span>
              </div>

              <div className="filter-pills">
                {(["ALL", "NEEDS_REPLY", "FOLLOW_UP", "BOOKED"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`filter-pill ${statusFilter === st ? "active" : ""}`}
                    onClick={() => setStatusFilter(st)}
                  >
                    {st === "ALL" ? "All" : STATUS_LABEL[st]}
                  </button>
                ))}
              </div>

              <div className="queue-list">
                {filteredRequests.map((req) => (
                  <button
                    key={req.id}
                    type="button"
                    className={`queue-item ${selectedRequest?.id === req.id ? "selected" : ""}`}
                    onClick={() => setSelectedRequestId(req.id)}
                  >
                    <div className="queue-top">
                      <span className="customer-name">{req.customerName}</span>
                      {req.status === "NEEDS_REPLY" && (
                        <span className="wait-badge">{req.waitedMinutes}m wait</span>
                      )}
                    </div>
                    <div className="queue-meta">
                      <span className="badge badge-channel">
                        {req.channel === "CALLBACK" ? <PhoneCall size={11} /> : <MessageSquare size={11} />}
                        {CHANNEL_LABEL[req.channel]}
                      </span>
                      <span
                        className={`badge ${
                          req.status === "NEEDS_REPLY"
                            ? "badge-needs"
                            : req.status === "BOOKED"
                            ? "badge-booked"
                            : req.status === "FOLLOW_UP"
                            ? "badge-followup"
                            : "badge-skipped"
                        }`}
                      >
                        {STATUS_LABEL[req.status]}
                      </span>
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {req.serviceName} · ${req.estimatedPrice}
                      </span>
                    </div>
                    <p className="queue-snippet">{req.message}</p>
                  </button>
                ))}
              </div>
            </section>

            <section className="panel" aria-label="Selected request detail">
              {selectedRequest ? (
                <div className="detail-body">
                  <div className="detail-head">
                    <div>
                      <h2>{selectedRequest.customerName}</h2>
                      <div className="contact-line">
                        {selectedRequest.contactLabel} · {CHANNEL_LABEL[selectedRequest.channel]} ·{" "}
                        {selectedRequest.serviceName} ({selectedRequest.durationMinutes} min)
                      </div>
                    </div>
                    <div className="price-tag">${selectedRequest.estimatedPrice}</div>
                  </div>

                  <div>
                    <div className="section-label">Simulated SMS / Call Log Preview</div>
                    <div className="thread-box">
                      {selectedRequest.thread.map((msg) => (
                        <div
                          key={msg.id}
                          className={`msg-bubble ${
                            msg.direction === "OUTBOUND"
                              ? "msg-outbound"
                              : msg.direction === "CALL_NOTE"
                              ? "msg-call"
                              : "msg-inbound"
                          }`}
                        >
                          <div>{msg.body}</div>
                          <div className="msg-time">
                            {msg.direction === "OUTBOUND"
                              ? "You (Demo)"
                              : msg.direction === "CALL_NOTE"
                              ? "Voicemail Note"
                              : selectedRequest.customerName}{" "}
                            · {msg.timeLabel}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="section-label">
                      Pick an Open Chair Slot ({openSlots.length} available today)
                    </div>
                    <div className="slot-grid">
                      {openSlots.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          className={`slot-btn ${selectedSlotId === slot.id ? "selected" : ""}`}
                          onClick={() => handleSelectSlot(slot.id)}
                        >
                          <div className="slot-time">{slot.startLabel}</div>
                          <div className="slot-staff">
                            {slot.stationName} · {slot.staffName}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="section-label">
                      <Sparkles size={11} style={{ verticalAlign: "-1px", marginRight: 4 }} />
                      Suggested Next-Step Reply (Template + Slot Logic · $0)
                    </div>
                    <textarea
                      className="reply-textarea"
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      aria-label="Suggested reply"
                    />
                  </div>

                  <div className="action-row">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleBookSlot}
                      disabled={!selectedSlotId || selectedRequest.status === "BOOKED"}
                    >
                      <CalendarCheck size={15} />
                      Book Selected Slot
                    </button>
                    <button
                      type="button"
                      className="btn btn-dark"
                      onClick={handleSendDemoReply}
                    >
                      <Send size={15} />
                      Send Reply (Demo)
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleSetReminder}
                    >
                      <Bell size={15} />
                      Remind Later
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleSkip}
                    >
                      <SkipForward size={15} />
                      Skip
                    </button>
                  </div>
                </div>
              ) : (
                <div className="detail-body">Select a request from the queue.</div>
              )}
            </section>
          </div>
        )}

        {activeTab === "CHAIRS" && (
          <div className="two-col">
            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Chair Utilization & Daily Schedule</h2>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {metrics.bookedSlots}/{metrics.totalSlots} booked · ${metrics.bookedRevenue}
                </span>
              </div>
              <div className="chair-grid">
                {chairs.map((chair) => (
                  <div key={chair.station} className="chair-col">
                    <div className="chair-head">
                      <div>
                        <div className="chair-title">{chair.station}</div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {chair.staff}
                        </div>
                      </div>
                      <span className="badge badge-booked">${chair.revenue}</span>
                    </div>
                    {chair.slots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`slot-card ${slot.isBooked ? "booked" : "open"}`}
                      >
                        <div style={{ fontWeight: 700 }}>
                          {slot.startLabel} – {slot.endLabel}
                        </div>
                        {slot.isBooked ? (
                          <div style={{ marginTop: 3, color: "var(--text-muted)" }}>
                            {slot.customerName} · {slot.serviceName} (${slot.price})
                          </div>
                        ) : (
                          <div style={{ marginTop: 3, color: "var(--accent-hover)" }}>
                            Open slot — ready to assign
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>

            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Shift Handoff Notes</h2>
                </div>
                <form
                  onSubmit={handleAddNote}
                  style={{
                    padding: 14,
                    borderBottom: "1px solid var(--border)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    background: "#faf9f7",
                  }}
                >
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                    <input
                      value={noteAuthor}
                      onChange={(e) => setNoteAuthor(e.target.value)}
                      placeholder="Staff name"
                      aria-label="Staff name"
                      style={{ padding: "7px 9px", borderRadius: 7, border: "1px solid var(--border)" }}
                    />
                    <select
                      value={noteShift}
                      onChange={(e) => setNoteShift(e.target.value as ShiftName)}
                      aria-label="Shift"
                      style={{ padding: "7px 9px", borderRadius: 7, border: "1px solid var(--border)" }}
                    >
                      <option value="MORNING">Morning</option>
                      <option value="AFTERNOON">Afternoon</option>
                      <option value="CLOSING">Closing</option>
                    </select>
                    <select
                      value={noteTag}
                      onChange={(e) => setNoteTag(e.target.value as NoteTag)}
                      aria-label="Tag"
                      style={{ padding: "7px 9px", borderRadius: 7, border: "1px solid var(--border)" }}
                    >
                      <option value="HEADS_UP">Heads Up</option>
                      <option value="SUPPLIES">Supplies</option>
                      <option value="TIMING">Timing</option>
                    </select>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      placeholder="Add a quick note for the next shift..."
                      aria-label="Shift handoff note"
                      style={{
                        flex: 1,
                        padding: "8px 10px",
                        borderRadius: 7,
                        border: "1px solid var(--border)",
                      }}
                    />
                    <button type="submit" className="btn btn-dark">
                      Add
                    </button>
                  </div>
                </form>

                <div className="note-list">
                  {board.notes.map((note) => (
                    <div
                      key={note.id}
                      className={`note-card ${note.resolved ? "resolved" : ""}`}
                    >
                      <div>
                        <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 4 }}>
                          <span className="badge badge-channel">{note.shift}</span>
                          <span className="badge badge-needs">{note.tag.replace("_", " ")}</span>
                          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            {note.author} · {note.createdAtLabel}
                          </span>
                        </div>
                        <div style={{ fontSize: 13 }}>{note.body}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: "6px 10px", fontSize: 12 }}
                        onClick={() => setBoard((prev) => applyToggleShiftNote(prev, note.id))}
                      >
                        <CheckCircle2 size={13} />
                        {note.resolved ? "Reopen" : "Done"}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Recent Board Activity</h2>
                </div>
                <div className="activity-list">
                  {board.activity.slice(0, 6).map((act) => (
                    <div key={act.id} className="activity-row">
                      <span>{act.summary}</span>
                      <span className="activity-time">{act.timestampLabel}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {activeTab === "FOLLOWUPS" && (
          <div className="two-col">
            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Waiting on Customer ({followUps.length})</h2>
              </div>
              <div className="note-list">
                {followUps.length === 0 ? (
                  <div style={{ color: "var(--text-muted)", fontSize: 14 }}>
                    No pending follow-ups right now.
                  </div>
                ) : (
                  followUps.map((req) => (
                    <div key={req.id} className="note-card">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {req.customerName} · {req.serviceName} (${req.estimatedPrice})
                        </div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                          Reminder: {req.reminderAt ?? "Later today"} · {req.contactLabel}
                        </div>
                        <div style={{ fontSize: 13, marginTop: 6 }}>{req.message}</div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="btn btn-dark"
                          style={{ padding: "7px 11px", fontSize: 12 }}
                          onClick={() => {
                            const nudge = buildFollowUpNudge(req.customerName, req.serviceName);
                            setBoard((prev) => applySendReply(prev, req.id, nudge));
                            flash(`Sent demo follow-up nudge to ${req.customerName}.`);
                          }}
                        >
                          Send Nudge
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: "7px 11px", fontSize: 12 }}
                          onClick={() => {
                            setSelectedRequestId(req.id);
                            setActiveTab("TODAY");
                          }}
                        >
                          Open
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">End-of-Day Summary</h2>
              </div>
              <div className="detail-body">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="kpi-card" style={{ boxShadow: "none" }}>
                    <div className="kpi-label">Came In Today</div>
                    <div className="kpi-value">{metrics.totalRequests}</div>
                  </div>
                  <div className="kpi-card" style={{ boxShadow: "none" }}>
                    <div className="kpi-label">Booked Confirmed</div>
                    <div className="kpi-value">{metrics.bookedCount}</div>
                  </div>
                  <div className="kpi-card" style={{ boxShadow: "none" }}>
                    <div className="kpi-label">Still Needs Reply</div>
                    <div className="kpi-value">{metrics.needsReplyCount}</div>
                  </div>
                  <div className="kpi-card" style={{ boxShadow: "none" }}>
                    <div className="kpi-label">Projected Revenue</div>
                    <div className="kpi-value">${metrics.bookedRevenue}</div>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                  Every request, reply, and slot booking is logged in one place so nothing slips
                  through the cracks between the front desk, phone, and website.
                </p>
              </div>
            </section>
          </div>
        )}

        {activeTab === "CUSTOMER_FORM" && (
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Public &ldquo;Request a Time&rdquo; Form (Customer View)</h2>
              <span className="badge badge-channel">Live Demo Sync</span>
            </div>
            <form className="form-grid" onSubmit={handlePublicSubmit}>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                Try submitting a sample request as a customer. It lands directly at the top of the
                owner&apos;s Today Queue with an open chair suggestion and pre-written reply.
              </p>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="cust-name">Your name</label>
                  <input
                    id="cust-name"
                    required
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="e.g., Alex Rivera"
                  />
                </div>
                <div className="field">
                  <label htmlFor="cust-contact">Phone or email (sample only)</label>
                  <input
                    id="cust-contact"
                    required
                    value={custContact}
                    onChange={(e) => setCustContact(e.target.value)}
                    placeholder="e.g., (555) 010-4422"
                  />
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="cust-service">Service requested</label>
                  <select
                    id="cust-service"
                    value={custService}
                    onChange={(e) => setCustService(e.target.value)}
                  >
                    {SERVICE_CATALOG.map((svc) => (
                      <option key={svc.name} value={svc.name}>
                        {svc.name} — ${svc.price} ({svc.durationMinutes} min)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="cust-channel">Incoming channel</label>
                  <select
                    id="cust-channel"
                    value={custChannel}
                    onChange={(e) => setCustChannel(e.target.value as Channel)}
                  >
                    <option value="WEB_FORM">Website Form</option>
                    <option value="BOOKING">Booking Request</option>
                    <option value="SMS">SMS Message</option>
                    <option value="CALLBACK">Call-back Note</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="cust-msg">Preferred time & notes</label>
                <textarea
                  id="cust-msg"
                  required
                  rows={3}
                  value={custMessage}
                  onChange={(e) => setCustMessage(e.target.value)}
                  placeholder="e.g., Looking for an opening after 3 PM today if possible."
                />
              </div>

              <div>
                <button type="submit" className="btn btn-primary">
                  <PlusCircle size={15} />
                  Submit Request to Shop Board
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
