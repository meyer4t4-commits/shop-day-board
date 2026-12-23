import type {
  BoardMetrics,
  BoardState,
  Channel,
  NoteTag,
  ShiftName,
  ShopRequest,
} from "../types/board";
import { createSampleBoardState } from "../data/sampleData";
import { buildSuggestedReply, formatTimeNow } from "./replyHelper";

const STORAGE_KEY = "shop-day-board.v1.state";

export interface PersistenceInfo {
  mode: "LOCAL_DEMO" | "AMPLIFY_GEN2";
  label: string;
}

export function getPersistenceInfo(): PersistenceInfo {
  // When deployed to AWS Amplify Gen 2 with amplify_outputs.json configured,
  // VITE_AMPLIFY_ENABLED=true activates the Amplify Data GraphQL client.
  const isAmplify = import.meta.env?.VITE_AMPLIFY_ENABLED === "true";
  return isAmplify
    ? { mode: "AMPLIFY_GEN2", label: "AWS Amplify Data" }
    : { mode: "LOCAL_DEMO", label: "Local Demo Store ($0)" };
}

export function loadBoardState(): BoardState {
  if (typeof window === "undefined") {
    return createSampleBoardState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleBoardState();
    const parsed = JSON.parse(raw) as BoardState;
    if (!parsed || !Array.isArray(parsed.requests) || !Array.isArray(parsed.slots)) {
      return createSampleBoardState();
    }
    return parsed;
  } catch {
    return createSampleBoardState();
  }
}

export function saveBoardState(state: BoardState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing mode
  }
}

export function resetBoardState(): BoardState {
  const fresh = createSampleBoardState();
  saveBoardState(fresh);
  return fresh;
}

const STATUS_PRIORITY: Record<ShopRequest["status"], number> = {
  NEEDS_REPLY: 0,
  FOLLOW_UP: 1,
  BOOKED: 2,
  SKIPPED: 3,
};

export function sortQueueRequests(requests: ShopRequest[]): ShopRequest[] {
  return [...requests].sort((a, b) => {
    const priDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (priDiff !== 0) return priDiff;
    return b.waitedMinutes - a.waitedMinutes;
  });
}

export function computeMetrics(state: BoardState): BoardMetrics {
  const totalRequests = state.requests.length;
  const needsReplyCount = state.requests.filter((r) => r.status === "NEEDS_REPLY").length;
  const bookedCount = state.requests.filter((r) => r.status === "BOOKED").length;
  const followUpCount = state.requests.filter((r) => r.status === "FOLLOW_UP").length;
  const answered = totalRequests - needsReplyCount;
  const answeredRatePct = totalRequests === 0 ? 100 : Math.round((answered / totalRequests) * 100);

  const bookedSlotsList = state.slots.filter((s) => s.isBooked);
  const bookedRevenue = bookedSlotsList.reduce((sum, s) => sum + (s.price ?? 0), 0);
  const revenueTargetPct =
    state.dailyRevenueTarget > 0
      ? Math.min(100, Math.round((bookedRevenue / state.dailyRevenueTarget) * 100))
      : 0;
  const totalSlots = state.slots.length;
  const bookedSlots = bookedSlotsList.length;
  const utilizationPct = totalSlots === 0 ? 0 : Math.round((bookedSlots / totalSlots) * 100);

  return {
    totalRequests,
    needsReplyCount,
    bookedCount,
    followUpCount,
    answeredRatePct,
    bookedRevenue,
    revenueTargetPct,
    bookedSlots,
    totalSlots,
    utilizationPct,
  };
}

export function applySendReply(
  state: BoardState,
  requestId: string,
  replyText: string
): BoardState {
  const timeLabel = formatTimeNow();
  const target = state.requests.find((r) => r.id === requestId);
  if (!target) return state;

  const updatedRequests = state.requests.map((r) => {
    if (r.id !== requestId) return r;
    return {
      ...r,
      status: (r.status === "BOOKED" ? "BOOKED" : "FOLLOW_UP") as ShopRequest["status"],
      reminderAt: r.reminderAt ?? "In 45 min",
      suggestedReply: replyText,
      thread: [
        ...r.thread,
        {
          id: `msg-${Date.now()}`,
          direction: "OUTBOUND" as const,
          body: replyText,
          timeLabel,
        },
      ],
    };
  });

  return {
    ...state,
    requests: updatedRequests,
    activity: [
      {
        id: `act-${Date.now()}`,
        requestId,
        kind: "REPLY_SENT",
        summary: `Sent demo reply to ${target.customerName}`,
        timestampLabel: timeLabel,
      },
      ...state.activity,
    ],
  };
}

export function applyBookSlot(
  state: BoardState,
  requestId: string,
  slotId: string,
  replyText: string
): BoardState {
  const timeLabel = formatTimeNow();
  const req = state.requests.find((r) => r.id === requestId);
  const slot = state.slots.find((s) => s.id === slotId && !s.isBooked);
  if (!req || !slot) return state;

  const updatedSlots = state.slots.map((s) =>
    s.id === slotId
      ? {
          ...s,
          isBooked: true,
          requestId: req.id,
          customerName: req.customerName,
          serviceName: req.serviceName,
          price: req.estimatedPrice,
        }
      : s
  );

  const confirmationText =
    replyText.trim() ||
    `Booked ${req.customerName} for ${slot.startLabel} with ${slot.staffName} (${slot.stationName}).`;

  const updatedRequests = state.requests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          status: "BOOKED" as const,
          bookedSlotId: slot.id,
          waitedMinutes: 0,
          suggestedReply: confirmationText,
          thread: [
            ...r.thread,
            {
              id: `msg-${Date.now()}`,
              direction: "OUTBOUND" as const,
              body: `[Booked ${slot.startLabel} · ${slot.stationName}] ${confirmationText}`,
              timeLabel,
            },
          ],
        }
      : r
  );

  return {
    ...state,
    slots: updatedSlots,
    requests: updatedRequests,
    activity: [
      {
        id: `act-${Date.now()}`,
        requestId,
        kind: "SLOT_BOOKED",
        summary: `Booked ${req.customerName} · ${req.serviceName} (${slot.startLabel}, ${slot.stationName})`,
        timestampLabel: timeLabel,
      },
      ...state.activity,
    ],
  };
}

export function applySetReminder(
  state: BoardState,
  requestId: string,
  reminderAt: string
): BoardState {
  const timeLabel = formatTimeNow();
  const req = state.requests.find((r) => r.id === requestId);
  if (!req) return state;

  return {
    ...state,
    requests: state.requests.map((r) =>
      r.id === requestId ? { ...r, status: "FOLLOW_UP" as const, reminderAt } : r
    ),
    activity: [
      {
        id: `act-${Date.now()}`,
        requestId,
        kind: "REMINDER_SET",
        summary: `Follow-up reminder (${reminderAt}) set for ${req.customerName}`,
        timestampLabel: timeLabel,
      },
      ...state.activity,
    ],
  };
}

export function applySkipRequest(state: BoardState, requestId: string): BoardState {
  const timeLabel = formatTimeNow();
  const req = state.requests.find((r) => r.id === requestId);
  if (!req) return state;

  return {
    ...state,
    requests: state.requests.map((r) =>
      r.id === requestId ? { ...r, status: "SKIPPED" as const } : r
    ),
    activity: [
      {
        id: `act-${Date.now()}`,
        requestId,
        kind: "SKIPPED",
        summary: `Archived request from ${req.customerName}`,
        timestampLabel: timeLabel,
      },
      ...state.activity,
    ],
  };
}

export function applyAddPublicRequest(
  state: BoardState,
  input: {
    customerName: string;
    contactLabel: string;
    channel: Channel;
    serviceName: string;
    estimatedPrice: number;
    durationMinutes: number;
    message: string;
  }
): { nextState: BoardState; createdId: string } {
  const timeLabel = formatTimeNow();
  const openSlot = state.slots.find((s) => !s.isBooked);
  const createdId = `req-${Date.now()}`;

  const newReq: ShopRequest = {
    id: createdId,
    customerName: input.customerName.trim(),
    contactLabel: input.contactLabel.trim(),
    channel: input.channel,
    serviceName: input.serviceName,
    estimatedPrice: input.estimatedPrice,
    durationMinutes: input.durationMinutes,
    message: input.message.trim(),
    status: "NEEDS_REPLY",
    waitedMinutes: 1,
    suggestedReply: buildSuggestedReply({
      customerName: input.customerName,
      serviceName: input.serviceName,
      channel: input.channel,
      slot: openSlot,
    }),
    createdAtIso: new Date().toISOString(),
    thread: [
      {
        id: `msg-${Date.now()}`,
        direction: "INBOUND",
        body: input.message.trim(),
        timeLabel,
      },
    ],
  };

  return {
    createdId,
    nextState: {
      ...state,
      requests: [newReq, ...state.requests],
      activity: [
        {
          id: `act-${Date.now()}`,
          requestId: createdId,
          kind: "REQUEST_CREATED",
          summary: `New ${input.channel.replace("_", " ").toLowerCase()} request from ${newReq.customerName}`,
          timestampLabel: timeLabel,
        },
        ...state.activity,
      ],
    },
  };
}

export function applyAddShiftNote(
  state: BoardState,
  input: { author: string; shift: ShiftName; tag: NoteTag; body: string }
): BoardState {
  const note = {
    id: `note-${Date.now()}`,
    author: input.author.trim() || "Owner",
    shift: input.shift,
    tag: input.tag,
    body: input.body.trim(),
    resolved: false,
    createdAtLabel: formatTimeNow(),
  };
  return {
    ...state,
    notes: [note, ...state.notes],
  };
}

export function applyToggleShiftNote(state: BoardState, noteId: string): BoardState {
  return {
    ...state,
    notes: state.notes.map((n) => (n.id === noteId ? { ...n, resolved: !n.resolved } : n)),
  };
}
