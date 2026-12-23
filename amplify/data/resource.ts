import { type ClientSchema, a, defineData } from "@aws-amplify/backend";

/**
 * Amplify Data schema for Shop Day Board.
 * - ShopRequest: incoming booking, SMS, call-back, and web form requests.
 *   Public guests may create requests via the "Request a Time" form;
 *   only the authenticated shop owner can read, update, or delete records.
 * - TimeSlot: daily chair/bay slots and booking assignments.
 * - ShiftNote: handoff notes between shifts.
 * - ActivityEvent: audit trail of replies, bookings, and reminders.
 */
const schema = a.schema({
  ShopRequest: a
    .model({
      customerName: a.string().required(),
      contactLabel: a.string().required(),
      channel: a.enum(["BOOKING", "SMS", "CALLBACK", "WEB_FORM"]),
      serviceName: a.string().required(),
      estimatedPrice: a.integer().required(),
      durationMinutes: a.integer().required(),
      message: a.string().required(),
      status: a.enum(["NEEDS_REPLY", "BOOKED", "FOLLOW_UP", "SKIPPED"]),
      waitedMinutes: a.integer().required(),
      suggestedReply: a.string().required(),
      bookedSlotId: a.string(),
      reminderAt: a.string(),
      createdAtIso: a.string().required(),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.guest().to(["create"]),
    ]),

  TimeSlot: a
    .model({
      stationName: a.string().required(),
      staffName: a.string().required(),
      startLabel: a.string().required(),
      endLabel: a.string().required(),
      isBooked: a.boolean().required(),
      requestId: a.string(),
      customerName: a.string(),
      serviceName: a.string(),
      price: a.integer(),
    })
    .authorization((allow) => [allow.owner()]),

  ShiftNote: a
    .model({
      author: a.string().required(),
      shift: a.enum(["MORNING", "AFTERNOON", "CLOSING"]),
      tag: a.enum(["HEADS_UP", "SUPPLIES", "TIMING"]),
      body: a.string().required(),
      resolved: a.boolean().required(),
      createdAtLabel: a.string().required(),
    })
    .authorization((allow) => [allow.owner()]),

  ActivityEvent: a
    .model({
      requestId: a.string(),
      kind: a.enum(["REPLY_SENT", "SLOT_BOOKED", "REMINDER_SET", "REQUEST_CREATED", "SKIPPED"]),
      summary: a.string().required(),
      timestampLabel: a.string().required(),
    })
    .authorization((allow) => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    // Signed-in owners use the user pool (recommended default for allow.owner()).
    defaultAuthorizationMode: "userPool",
    // No model uses allow.publicApiKey(), so no API key provider is configured.
    // The public "Request a Time" form uses allow.guest(), which the skill notes
    // is authorized through the identity pool (authMode: "identityPool") on the client call.
  },
});
