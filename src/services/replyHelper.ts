import type { Channel, TimeSlot } from "../types/board";

export function firstNameOf(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0];
}

export function buildSuggestedReply(params: {
  customerName: string;
  serviceName: string;
  channel: Channel;
  slot?: TimeSlot;
}): string {
  const first = firstNameOf(params.customerName);
  const service = params.serviceName.toLowerCase();

  if (params.slot) {
    const slotText = `${params.slot.startLabel} with ${params.slot.staffName} (${params.slot.stationName})`;
    if (params.channel === "CALLBACK") {
      return `Hi ${first} — sorry we missed your call! We have ${slotText} open today for a ${service}. Reply YES to lock it in or let us know a better time.`;
    }
    return `Hi ${first}, thanks for reaching out! We can fit you in for a ${service} today at ${slotText}. Want us to hold that spot for you?`;
  }

  if (params.channel === "CALLBACK") {
    return `Hi ${first} — saw your call-back note about a ${service}. What time window works best for you today or tomorrow?`;
  }
  return `Hi ${first}, thanks for messaging Cedar Street! We'd love to get you in for a ${service}. Do you prefer late afternoon today or tomorrow morning?`;
}

export function buildFollowUpNudge(customerName: string, serviceName: string): string {
  const first = firstNameOf(customerName);
  return `Hi ${first}, quick check-in from Cedar Street — we still have a spot open for your ${serviceName.toLowerCase()} if you'd like us to hold it.`;
}

export function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
