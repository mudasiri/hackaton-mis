export interface TeamMember {
  name: string;
  gender: string;
  is18Plus: boolean;
  phone: string;
  email: string;
  institution: string;
  programme: string;
  department?: string;
  level: string;
  role: string;
}

export type ApplicationStatus = 
  | 'Under Review' 
  | 'Eligible' 
  | 'Shortlisted' 
  | 'Selected / Finalist' 
  | 'Waitlisted' 
  | 'Rejected' 
  | 'Disqualified';

export interface ApplicantScores {
  problemClarity: number; // 0 - 25
  innovation: number;     // 0 - 25
  teamSkills: number;     // 0 - 20
  feasibility: number;    // 0 - 15
  trackAlignment: number; // 0 - 15
  total: number;          // 0 - 100
  notes?: string;
  evaluatedBy?: string;
  evaluatedAt?: string;
}

export interface Applicant {
  id: string; // unique hash or normalized key
  importHash: string; // for deduplication: e.g. email or timestamp+phone
  timestamp: string;
  consent: boolean;
  applyType: 'individual' | 'team';
  teamName?: string;
  
  // Lead / Individual Info
  fullName: string;
  gender: string;
  is18Plus: boolean;
  phone: string;
  email: string;
  institution: string;
  institutionType: string;
  region: string;
  programme: string;
  department: string;
  level: string;
  studentId: string;

  // Team Details (if applicable)
  memberCount: number;
  members: TeamMember[];
  teamFormedHow?: string;
  hasFemaleMember: boolean;
  memberContributions?: string;
  acceptAddedMembers?: string;
  allMembersAgreed?: string;

  // Track & Skills
  trackFirstChoice: string;
  trackSecondChoice: string;
  skills: string[];
  digitalSkillRating: number; // 1 to 5
  hadPriorHackathon: boolean;
  priorEventName?: string;
  priorResult?: string;

  // Hackathon Project & Motivation
  whyJoin: string;
  communityProblem: string;
  proposedSolution: string;
  postHackathonGoals: string[];

  // Diversity & Inclusion
  firstInFamilyTertiary: boolean;
  communityType: string; // 'Rural' | 'Peri-urban / small town' | 'Urban' | 'Prefer not to say'
  needsDisabilitySupport: boolean;
  disabilitySupportDetails?: string;
  additionalSupportNotes?: string;

  // Logistics
  travelCity: string;
  needsTravelSupport: boolean;
  needsAccommodation: boolean;
  dietaryRequirements: string;
  laptopAccess: string;
  canAttendBootcamp: string;
  canAttendAllDays: boolean;
  emergencyContact: string;
  howHeard: string;

  // Consents & Compliance
  codeOfConductAgreed: boolean;
  accuracyAgreed: boolean;
  mediaConsent: boolean;
  followUpAgreed: boolean;

  // Selection Workflow
  status: ApplicationStatus;
  scores: ApplicantScores;
  reviewerNotes?: string;
  assignedTeamId?: string;
  flags: string[]; // e.g., 'Duplicate Candidate', 'Underage', 'No Consent', 'High Score', 'Needs Travel'
}

export interface ImportSummary {
  fileName: string;
  importDate: string;
  totalInFile: number;
  newImported: number;
  skippedDuplicates: number;
  disqualifiedOrFlagged: number;
  duplicatesList: { name: string; email: string; reason: string }[];
}

export interface CreateTeamParams {
  individualIds: string[];
  teamName: string;
  leadId?: string;
  track?: string;
  solutionSummary?: string;
  status?: ApplicationStatus;
}

export type HackathonDay = 'day1' | 'day2' | 'day3';

export interface CheckInEntry {
  checkedIn: boolean;
  checkedInAt?: string;
  notes?: string;
}

export type CheckInMap = {
  [day in HackathonDay]?: {
    [participantKey: string]: CheckInEntry;
  };
};

export interface CheckInParticipant {
  key: string;
  applicantId: string;
  name: string;
  gender: string;
  teamName: string;
  isTeam: boolean;
  isLead: boolean;
  role: string;
  phone: string;
  email: string;
  institution: string;
  programme: string;
  level: string;
  studentId: string;
  track: string;
  status: ApplicationStatus;
  needsAccommodation: boolean;
  needsTravelSupport: boolean;
  dietaryRequirements: string;
  laptopAccess: string;
}
