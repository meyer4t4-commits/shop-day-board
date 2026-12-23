export type Channel = "BOOKING" | "SMS" | "CALLBACK" | "WEB_FORM";
export type RequestStatus = "NEEDS_REPLY" | "BOOKED" | "FOLLOW_UP" | "SKIPPED";
export type ShiftName = "MORNING" | "AFTERNOON" | "CLOSING";
export type NoteTag = "HEADS_UP" | "SUPPLIES" | "TIMING";

export interface MessageLogItem {
  id: string;
  direction: "INBOUND" | "OUTBOUND" | "CALL_NOTE";
  body: string;
  timeLabel: string;
}

export interface ShopRequest {
  id: string;
  customerName: string;
  contactLabel: string;
  channel: Channel;
  serviceName: string;
  estimatedPrice: number;
  durationMinutes: number;
  message: string;
  status: RequestStatus;
  waitedMinutes: number;
  suggestedReply: string;
  bookedSlotId?: string;
  reminderAt?: string;
  createdAtIso: string;
  thread: MessageLogItem[];
}

export interface TimeSlot {
  id: string;
  stationName: string;
  staffName: string;
  startLabel: string;
  endLabel: string;
  isBooked: boolean;
  requestId?: string;
  customerName?: string;
  serviceName?: string;
  price?: number;
}

export interface ShiftNote {
  id: string;
  author: string;
  shift: ShiftName;
  tag: NoteTag;
  body: string;
  resolved: boolean;
  createdAtLabel: string;
}

export interface ActivityEvent {
  id: string;
  requestId?: string;
  kind: "REPLY_SENT" | "SLOT_BOOKED" | "REMINDER_SET" | "REQUEST_CREATED" | "SKIPPED";
  summary: string;
  timestampLabel: string;
}

export interface BoardState {
  shopName: string;
  shopDateLabel: string;
  dailyRevenueTarget: number;
  requests: ShopRequest[];
  slots: TimeSlot[];
  notes: ShiftNote[];
  activity: ActivityEvent[];
}

export interface BoardMetrics {
  totalRequests: number;
  needsReplyCount: number;
  bookedCount: number;
  followUpCount: number;
  answeredRatePct: number;
  bookedRevenue: number;
  revenueTargetPct: number;
  bookedSlots: number;
  totalSlots: number;
  utilizationPct: number;
}
