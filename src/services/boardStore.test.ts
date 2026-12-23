import { describe, expect, it } from "vitest";
import { createSampleBoardState } from "../data/sampleData";
import {
  applyAddPublicRequest,
  applyAddShiftNote,
  applyBookSlot,
  applySendReply,
  applySetReminder,
  computeMetrics,
  sortQueueRequests,
} from "./boardStore";
import { buildSuggestedReply } from "./replyHelper";

describe("Shop Day Board core logic", () => {
  it("sorts NEEDS_REPLY requests first by longest wait time", () => {
    const state = createSampleBoardState();
    const sorted = sortQueueRequests(state.requests);
    expect(sorted[0].status).toBe("NEEDS_REPLY");
    expect(sorted[0].waitedMinutes).toBeGreaterThanOrEqual(sorted[1].waitedMinutes);
    expect(sorted[sorted.length - 1].status).toBe("BOOKED");
  });

  it("generates deterministic slot-aware replies at $0 cost", () => {
    const state = createSampleBoardState();
    const openSlot = state.slots.find((s) => !s.isBooked)!;
    const reply = buildSuggestedReply({
      customerName: "Jordan Morales",
      serviceName: "Skin Fade & Beard Trim",
      channel: "CALLBACK",
      slot: openSlot,
    });
    expect(reply).toContain("Jordan");
    expect(reply).toContain(openSlot.startLabel);
    expect(reply).toContain(openSlot.staffName);
  });

  it("books an open slot and increases booked revenue and chair utilization", () => {
    const initial = createSampleBoardState();
    const before = computeMetrics(initial);
    const openSlot = initial.slots.find((s) => !s.isBooked)!;
    const req = initial.requests.find((r) => r.status === "NEEDS_REPLY")!;

    const next = applyBookSlot(initial, req.id, openSlot.id, "See you then!");
    const after = computeMetrics(next);

    expect(after.bookedSlots).toBe(before.bookedSlots + 1);
    expect(after.bookedRevenue).toBe(before.bookedRevenue + req.estimatedPrice);
    expect(after.needsReplyCount).toBe(before.needsReplyCount - 1);
    expect(next.requests.find((r) => r.id === req.id)?.status).toBe("BOOKED");
  });

  it("adds a customer public form request straight to the NEEDS_REPLY queue", () => {
    const initial = createSampleBoardState();
    const { nextState, createdId } = applyAddPublicRequest(initial, {
      customerName: "Taylor Reed",
      contactLabel: "(555) 017-9902",
      channel: "WEB_FORM",
      serviceName: "Classic Scissor Cut",
      estimatedPrice: 48,
      durationMinutes: 30,
      message: "Looking for an afternoon cut today.",
    });

    const created = nextState.requests.find((r) => r.id === createdId);
    expect(created).toBeDefined();
    expect(created?.status).toBe("NEEDS_REPLY");
    expect(created?.suggestedReply).toContain("Taylor");
  });

  it("records demo replies, follow-ups, and shift handoff notes", () => {
    const initial = createSampleBoardState();
    const req = initial.requests[0];
    const replied = applySendReply(initial, req.id, "Demo reply text");
    expect(replied.requests[0].status).toBe("FOLLOW_UP");
    expect(replied.requests[0].thread.at(-1)?.direction).toBe("OUTBOUND");

    const reminded = applySetReminder(replied, req.id, "4:00 PM today");
    expect(reminded.requests[0].reminderAt).toBe("4:00 PM today");

    const withNote = applyAddShiftNote(reminded, {
      author: "Devon",
      shift: "CLOSING",
      tag: "HEADS_UP",
      body: "Lock back delivery door at 6 PM.",
    });
    expect(withNote.notes[0].body).toContain("Lock back delivery door");
  });
});
