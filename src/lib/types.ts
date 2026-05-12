/**
 * @fileOverview Core type definitions for the application.
 */

import { type Timestamp } from 'firebase/firestore';

export const progressCategories = [
  'Association',
  'Book Reading',
  'Chanting',
  'Devotional Service (or) Deity Darshan (or) Diet',
  'Expedition',
] as const;

export type ProgressCategoryName = (typeof progressCategories)[number];

export type ProgressLevelAnswers = {
  l1: string;
  l2: string;
  l3: string;
  l1_remark?: string;
  l2_remark?: string;
  l3_remark?: string;
};

export type ChecklistItem = {
  question: string;
  levels: [string, string, string]; // Goals for L1, L2, L3
  link?: string;
  answers: ProgressLevelAnswers;
};

export type ProgressCategory = {
  name: ProgressCategoryName;
  items: ChecklistItem[];
};

export const customFieldTypes = ['text', 'textarea', 'number', 'date', 'boolean', 'dropdown'] as const;
export type CustomFieldType = (typeof customFieldTypes)[number];

export type OccupationStatus = string;
export type StayingWithOption = string;

export const callStatuses = [
    'A1 - Coming',
    'A2 - Not Interested',
    'A3 - Next Week/Upcoming week',
    'A4 - Tentative',
    'B - Not Answering',
    'C - Busy',
    'D - Wrong Number',
    'E - Switched Off',
    'F - Not Reachable',
    'G - Completely Shifted to Another city',
    'Y2 - Call me later',
    'Y3 - Next Month',
    'Z - Already Attended',
] as const;
export type CallStatus = (typeof callStatuses)[number];

export const folkStages = [
    'Fresh Lead',
    'Interested (Visited Residency or Temple)',
    '21 Days Challenge',
    'SG-S',
    'SG-W',
    'FRP',
    'FRJ',
    'Diamond-club 16',
    'Club 16 - Inactive',
] as const;
export type FolkStage = (typeof folkStages)[number];

export type CallLog = {
  calledAt: string | Date | Timestamp;
  remark?: string;
  status: CallStatus;
  event?: string;
  sg?: string;
  ma?: string;
  frp?: string;
  nextFollowUpAt?: string;
  callerId: string;
  callerName: string;
  callerPhotoUrl?: string;
  sessionCreatorId?: string; // ID of the user who assigned the co-enabler
};

export type CallingReportDetail = {
    count: number;
    event: string;
    callerName: string;
};

export type CallingReport = {
  totalCalls: number;
  picked: number;
  notPicked: number;
  eliminated: number;
  percentages: {
    picked: number;
    notPicked: number;
    eliminated: number;
  };
  daily: Record<
    string,
    {
      total: number;
      picked: number;
    }
  >;
  byEnabler: Record<
    string,
    {
      total: number;
      picked: number;
      isCoEnabler?: boolean;
    }
  >;
  subCategories: Record<string, number>;
  detailedBreakdown: Record<string, Record<string, CallingReportDetail>>;
};

export type AttendanceEntry = {
  groupId: string;
  groupName: string;
  date: string; // ISO Date string (YYYY-MM-DD)
  timestamp: string; // Full ISO string
};

export type Person = {
  id: string;
  fullName: string;
  phone: string;
  photoUrl: string;
  age: number;
  location: string;
  stayingWith: StayingWithOption;
  occupation: OccupationStatus;
  organisation: string;
  rentDetails?: number;
  nativePlace: string;
  sgRating: number;
  contactSource: string[];
  chantingStatus: number;
  fromOtherCamp: boolean;
  enablerInTouchWith: string;
  folkGuide?: string;
  folkGuideId?: string;
  folkId?: string;
  progress: ProgressCategory[];
  customData?: { [key: string]: any };
  generalRemarks?: string;
  createdAt?: any;
  lastCallRemark?: string;
  lastCallAt?: any;
  lastCallStatus?: CallStatus;
  callHistory?: CallLog[];
  attendanceHistory?: AttendanceEntry[];
  lastSg?: string;
  lastMa?: string;
  lastFrp?: string;
  nextFollowUpAt?: string;
  reminderSetName?: string; // Name of the user who set the follow-up
  coEnablerId?: string;
  coEnablerName?: string;
  activeCoEnablerSessionId?: string;
  coEnablerExpiry?: string;
  fullName_lowercase?: string;
  currentFolkStage?: FolkStage;
  searchTokens?: string[];
  reminderAt?: string;
  reminderNote?: string;
  relationshipStatus: 'Single' | 'Married';
  verifiedByFg: 'Yes' | 'No';
  isDeleted?: boolean;
  deletedAt?: any;
};

export type CoEnablerSession = {
  id: string;
  name: string;
  task: string;
  type: 'external' | 'existing';
  userId?: string;
  expiresAt: string;
  peopleIds: string[];
  creatorId: string;
  creatorName: string;
};

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'alarm' | 'info';
  personId?: string;
  isRead: boolean;
  senderName?: string;
};

export const userRoles = ['Admin', 'Folk Guide', 'Folk Enabler'] as const;
export type UserRole = (typeof userRoles)[number];

export type AppUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole[];
  createdAt: any;
  fgCode?: string;
  reportsTo?: {
    guideId: string;
    guideName: string;
    guideFgCode: string;
  };
  lastAssignedEnablerIndex?: number;
  photoUrl?: string;
  pausedCallingSession?: {
    event: string;
    peopleIds: string[];
    currentIndex: number;
    assignedById?: string; // ID of the person who assigned this work
    assignedByName?: string; // Name of the person who assigned this work
    historyId?: string; // ID of the persistent session record
    coEnablerIds?: string[]; // IDs of co-enablers involved
  } | null;
  whatsAppTemplate?: string;
};

export type Group = {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  peopleIds: string[];
  createdBy?: string;
  createdByName?: string; 
  creatorRole?: UserRole[];
  visibility: UserRole[];
  sharedWithUserIds?: string[]; // Explicit user sharing for private groups
  isDynamic?: boolean;
  color?: string;
  filteredMemberCount?: number;
  myMemberCount?: number;
  expiresAt?: string;
  photoUrl?: string;
  task?: string; // Metadata for automated calling sessions
  assignedBy?: string; // The user who assigned this group to a co-enabler
  assignedByName?: string; 
  assignedToName?: string | null;
};

export type CallingSessionRecord = {
  id: string;
  name: string;
  peopleIds: string[];
  currentIndex: number;
  status: 'active' | 'paused' | 'completed';
  createdBy: string;
  creatorName: string;
  lastActivity: any;
  assignedById?: string;
  assignedByName?: string;
  folkGuideId?: string;
  createdAt: any;
  coEnablerIds?: string[];
};

export type CustomField = {
  id: string;
  label: string;
  type: CustomFieldType;
  options?: string[];
};

export type AuditLog = {
    id: string;
    timestamp: any;
    userId: string;
    userName: string;
    action: string;
    details: string;
};

export type ActivityFieldLabels = {
    sg: string;
    ma: string;
    frp: string;
};

export type DashboardData = {
  stats: {
    myContactsCount: number;
    totalContactsCount: number;
    myNewInRange: number;
    allNewInRange: number;
    byEnabler: Record<string, number>;
    byYear: Record<string, number>;
  };
  callingReportMy: CallingReport;
  callingReportAll: CallingReport;
  isPrivileged: boolean;
};
