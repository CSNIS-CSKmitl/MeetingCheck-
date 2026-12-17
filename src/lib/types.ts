// ============================================================================
// Core Domain Types for MeetingCheck (SvelteKit + TypeScript)
// ============================================================================

export type AttendanceStatus = "present" | "late" | "leave" | "absent";

export type CheckinMode = "attend" | "leave";

export type CheckedByRole = "self" | "admin";

export type PortalRole = "member" | "president";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  username: string;
  role: PortalRole;
  roles: string[];
  isPresident: boolean;
}

// ----------------------------------------------------------------------------
// Member & Statistics
// ----------------------------------------------------------------------------

export interface Member {
  id: number;
  member_code: string;
  full_name: string;
  nickname: string;
  email: string;
  year_level: string;
  department: string;
  active: number;
  created_at: string;
}

export interface MemberStat extends Member {
  present_count: number;
  late_count: number;
  leave_count: number;
  absent_count: number;
  total_meetings: number;
  attendance_rate: number;
}

export interface CreateMemberPayload {
  member_code?: string;
  full_name: string;
  nickname: string;
  email?: string;
  year_level?: string;
  department?: string;
}

export interface UpdateMemberPayload {
  member_code?: string;
  full_name?: string;
  nickname?: string;
  email?: string;
  year_level?: string;
  department?: string;
}

// ----------------------------------------------------------------------------
// Meeting, Minutes & OTP
// ----------------------------------------------------------------------------

export interface Meeting {
  id: number;
  title: string;
  meeting_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  late_after_minutes: number;
  location: string;
  agenda: string;
  summary: string;
  action_items: string;
  recorder_name: string;
  minutes_updated_at: string;
  pin_code: string;
  otp_code: string;
  otp_expires_at: string;
  is_checkin_open: number;
  created_at: string;
}

export interface MeetingWithCounts extends Meeting {
  present_count: number;
  late_count: number;
  leave_count: number;
  total_checked: number;
  total_members: number;
  requires_pin: boolean;
}

export interface CreateMeetingPayload {
  title: string;
  meeting_date: string;
  start_time?: string;
  end_time?: string;
  late_after_minutes?: number;
  location?: string;
  agenda?: string;
  summary?: string;
  action_items?: string;
  recorder_name?: string;
  pin_code?: string;
  is_checkin_open?: boolean;
}

// ----------------------------------------------------------------------------
// Attendance & Check-in
// ----------------------------------------------------------------------------

export interface AttendanceRecord {
  id: number;
  meeting_id: number;
  member_id: number;
  status: AttendanceStatus;
  checked_in_at: string;
  note: string;
  checked_by: CheckedByRole;
}

export interface RosterItem {
  member_id: number;
  member_code: string;
  full_name: string;
  nickname: string;
  email: string;
  year_level: string;
  department: string;
  attendance_id: number | null;
  status: AttendanceStatus | null;
  checked_in_at: string | null;
  note: string | null;
  checked_by: CheckedByRole | null;
}

export interface CheckinPayload {
  meeting_id: number;
  member_id?: number | null;
  member_code?: string;
  pin_code?: string;
  mode: CheckinMode;
  note?: string;
}

export interface CheckinResponse {
  message: string;
  status: AttendanceStatus;
  checked_in_at: string;
  time_display: string;
  member: {
    id: number;
    member_code: string;
    full_name: string;
    nickname: string;
    department: string;
  };
}

// ----------------------------------------------------------------------------
// Toast Notification Types
// ----------------------------------------------------------------------------

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  durationMs: number;
}
