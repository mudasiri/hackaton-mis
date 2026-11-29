import React, { createContext, useContext, useState, useEffect } from 'react';
import type { 
  Applicant, 
  ApplicationStatus, 
  ApplicantScores, 
  ImportSummary, 
  CreateTeamParams, 
  TeamMember,
  HackathonDay,
  CheckInMap,
  CheckInParticipant
} from '../types';
import { parseCSV } from '../utils/csvParser';
import { parseRowToApplicant, diffImportData } from '../utils/importer';
import { RAW_SAMPLE_CSV } from '../data/rawCsvData';
import { cloudApi } from '../services/api';

export const extractAllParticipants = (applicants: Applicant[]): CheckInParticipant[] => {
  const participants: CheckInParticipant[] = [];
  const processedKeys = new Set<string>();

  for (const app of applicants) {
    if (app.applyType === 'team') {
      const teamName = app.teamName || `${app.fullName}'s Team`;
      if (app.members && app.members.length > 0) {
        app.members.forEach((m, idx) => {
          const key = `${app.id}__m__${m.name.toLowerCase().trim().replace(/[^a-z0-9]/g, '_')}`;
          if (!processedKeys.has(key)) {
            processedKeys.add(key);
            const isLead = idx === 0 || m.name.toLowerCase() === app.fullName.toLowerCase() || (m.role && m.role.toLowerCase().includes('lead'));
            participants.push({
              key,
              applicantId: app.id,
              name: m.name,
              gender: m.gender || 'Unknown',
              teamName,
              isTeam: true,
              isLead: Boolean(isLead),
              role: m.role || (isLead ? 'Team Lead' : 'Team Member'),
              phone: m.phone || (isLead ? app.phone : ''),
              email: m.email || (isLead ? app.email : ''),
              institution: m.institution || app.institution,
              programme: m.programme || app.programme,
              level: m.level || app.level,
              studentId: (m as any).studentId || (isLead ? app.studentId : ''),
              track: app.trackFirstChoice,
              status: app.status,
              needsAccommodation: app.needsAccommodation,
              needsTravelSupport: app.needsTravelSupport,
              dietaryRequirements: app.dietaryRequirements,
              laptopAccess: app.laptopAccess
            });
          }
        });
      } else {
        const key = `${app.id}__lead`;
        if (!processedKeys.has(key)) {
          processedKeys.add(key);
          participants.push({
            key,
            applicantId: app.id,
            name: app.fullName,
            gender: app.gender,
            teamName,
            isTeam: true,
            isLead: true,
            role: 'Team Lead',
            phone: app.phone,
            email: app.email,
            institution: app.institution,
            programme: app.programme,
            level: app.level,
            studentId: app.studentId,
            track: app.trackFirstChoice,
            status: app.status,
            needsAccommodation: app.needsAccommodation,
            needsTravelSupport: app.needsTravelSupport,
            dietaryRequirements: app.dietaryRequirements,
            laptopAccess: app.laptopAccess
          });
        }
      }
    } else {
      const assignedTeam = app.assignedTeamId ? applicants.find(t => t.id === app.assignedTeamId) : null;
      const key = `${app.id}__solo`;
      if (!processedKeys.has(key)) {
        processedKeys.add(key);
        participants.push({
          key,
          applicantId: app.id,
          name: app.fullName,
          gender: app.gender,
          teamName: assignedTeam ? (assignedTeam.teamName || 'Custom Team') : 'Solo Candidate',
          isTeam: !!assignedTeam,
          isLead: false,
          role: assignedTeam ? 'Team Member' : 'Individual Candidate',
          phone: app.phone,
          email: app.email,
          institution: app.institution,
          programme: app.programme,
          level: app.level,
          studentId: app.studentId,
          track: app.trackFirstChoice,
          status: app.status,
          needsAccommodation: app.needsAccommodation,
          needsTravelSupport: app.needsTravelSupport,
          dietaryRequirements: app.dietaryRequirements,
          laptopAccess: app.laptopAccess
        });
      }
    }
  }

  return participants;
};

interface HackathonContextType {
  applicants: Applicant[];
  selectedApplicant: Applicant | null;
  activeTab: string;
  importHistory: ImportSummary[];
  isImportModalOpen: boolean;
  selectedApplicantId: string | null;
  isAIChatOpen: boolean;
  isCreateTeamModalOpen: boolean;
  initialTeamIndividualIds: string[];
  checkInMap: CheckInMap;
  allParticipants: CheckInParticipant[];
  setActiveTab: (tab: string) => void;
  setSelectedApplicantId: (id: string | null) => void;
  setIsImportModalOpen: (open: boolean) => void;
  setIsAIChatOpen: (open: boolean) => void;
  setIsCreateTeamModalOpen: (open: boolean) => void;
  openCreateTeamWithIndividuals: (ids: string[]) => void;
  createTeamFromIndividuals: (params: CreateTeamParams) => Applicant;
  updateStatus: (id: string, status: ApplicationStatus) => void;
  updateScores: (id: string, scores: ApplicantScores) => void;
  updateApplicant: (id: string, updates: Partial<Applicant>) => void;
  batchUpdateStatus: (ids: string[], status: ApplicationStatus) => void;
  importApplicants: (incoming: Applicant[], fileName: string, updateExisting: boolean) => ImportSummary;
  resetToSampleData: () => void | Promise<void>;
  clearAllData: () => void | Promise<void>;
  assignIndividualToTeam: (individualId: string, teamId: string) => void;
  toggleCheckIn: (participantKey: string, day: HackathonDay, notes?: string) => void;
  batchCheckInTeam: (applicantId: string, day: HackathonDay, checkedIn: boolean) => void;
  batchCheckInAll: (participantKeys: string[], day: HackathonDay, checkedIn: boolean) => void;
  resetCheckIns: (day?: HackathonDay) => void;
  isCloudConnected: boolean;
  isCloudSyncing: boolean;
  lastCloudSync: string;
  triggerManualSync: () => Promise<void>;
}

const STORAGE_KEY = 'hackathon_mis_applicants_v2';
const HISTORY_KEY = 'hackathon_mis_import_history_v2';
const CHECKIN_STORAGE_KEY = 'hackathon_mis_checkins_v2';

const HackathonContext = createContext<HackathonContextType | undefined>(undefined);

export const HackathonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [applicants, setApplicants] = useState<Applicant[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load applicants from localStorage', e);
    }
    // Initial load from sample CSV
    const parsedRows = parseCSV(RAW_SAMPLE_CSV);
    return parsedRows.map((row, idx) => parseRowToApplicant(row, idx));
  });

  const [importHistory, setImportHistory] = useState<ImportSummary[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [{
      fileName: 'Google_Form_Responses_Initial.csv',
      importDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      totalInFile: 55,
      newImported: 55,
      skippedDuplicates: 0,
      disqualifiedOrFlagged: 2,
      duplicatesList: []
    }];
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedApplicantId, setSelectedApplicantId] = useState<string | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isAIChatOpen, setIsAIChatOpen] = useState<boolean>(false);
  const [isCreateTeamModalOpen, setIsCreateTeamModalOpen] = useState<boolean>(false);
  const [initialTeamIndividualIds, setInitialTeamIndividualIds] = useState<string[]>([]);

  // Cloud Synchronization state
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(true);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);
  const [lastCloudSync, setLastCloudSync] = useState<string>('Just now');
  const [serverVersion, setServerVersion] = useState<number>(0);

  const [checkInMap, setCheckInMap] = useState<CheckInMap>(() => {
    try {
      const saved = localStorage.getItem(CHECKIN_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load check-ins', e);
    }
    return {
      day1: {},
      day2: {},
      day3: {}
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify(checkInMap));
    } catch (e) {
      console.error('Failed to save check-ins', e);
    }
  }, [checkInMap]);

  const allParticipants = extractAllParticipants(applicants);

  const toggleCheckIn = (participantKey: string, day: HackathonDay, notes?: string) => {
    setCheckInMap((prev) => {
      const dayData = prev[day] || {};
      const currentEntry = dayData[participantKey];
      const nextCheckedIn = !currentEntry?.checkedIn;
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      return {
        ...prev,
        [day]: {
          ...dayData,
          [participantKey]: {
            checkedIn: nextCheckedIn,
            checkedInAt: nextCheckedIn ? nowTime : undefined,
            notes: notes !== undefined ? notes : currentEntry?.notes
          }
        }
      };
    });
    cloudApi.toggleCheckIn(participantKey, day, notes).catch(() => {});
  };

  const batchCheckInTeam = (applicantId: string, day: HackathonDay, checkedIn: boolean) => {
    const teamParticipants = allParticipants.filter((p) => p.applicantId === applicantId);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setCheckInMap((prev) => {
      const dayData = { ...(prev[day] || {}) };
      for (const p of teamParticipants) {
        dayData[p.key] = {
          checkedIn,
          checkedInAt: checkedIn ? nowTime : undefined,
          notes: dayData[p.key]?.notes
        };
      }
      return {
        ...prev,
        [day]: dayData
      };
    });
    cloudApi.batchCheckInTeam(applicantId, day, checkedIn).catch(() => {});
  };

  const batchCheckInAll = (participantKeys: string[], day: HackathonDay, checkedIn: boolean) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setCheckInMap((prev) => {
      const dayData = { ...(prev[day] || {}) };
      for (const key of participantKeys) {
        dayData[key] = {
          checkedIn,
          checkedInAt: checkedIn ? nowTime : undefined,
          notes: dayData[key]?.notes
        };
      }
      return {
        ...prev,
        [day]: dayData
      };
    });
    cloudApi.batchCheckInAll(participantKeys, day, checkedIn).catch(() => {});
  };

  const resetCheckIns = (day?: HackathonDay) => {
    if (day) {
      setCheckInMap((prev) => ({
        ...prev,
        [day]: {}
      }));
    } else {
      setCheckInMap({
        day1: {},
        day2: {},
        day3: {}
      });
    }
    cloudApi.resetCheckIns(day).catch(() => {});
  };

  // Background Cloud Sync & Auto-polling
  const performCloudSync = async (force = false) => {
    setIsCloudSyncing(true);
    try {
      const result = await cloudApi.getFullSync(force ? 0 : serverVersion);
      if (result) {
        setIsCloudConnected(true);
        setLastCloudSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        if (result.changed) {
          setServerVersion(result.version);
          if (Array.isArray(result.applicants) && result.applicants.length > 0) {
            setApplicants(result.applicants);
          }
          if (result.checkInMap) {
            setCheckInMap(result.checkInMap);
          }
          if (Array.isArray(result.importHistory) && result.importHistory.length > 0) {
            setImportHistory(result.importHistory);
          }
        }
      } else {
        setIsCloudConnected(false);
      }
    } catch {
      setIsCloudConnected(false);
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const triggerManualSync = async () => {
    await performCloudSync(true);
  };

  useEffect(() => {
    performCloudSync(true);
    const interval = setInterval(() => {
      performCloudSync(false);
    }, 12000);
    return () => clearInterval(interval);
  }, [serverVersion]);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applicants));
    } catch (e) {
      console.error('Failed to save applicants', e);
    }
  }, [applicants]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(importHistory));
    } catch (e) {
      console.error('Failed to save import history', e);
    }
  }, [importHistory]);

  const selectedApplicant = applicants.find((a) => a.id === selectedApplicantId) || null;

  const updateStatus = (id: string, status: ApplicationStatus) => {
    setApplicants((prev) =>
      prev.map((app) => (app.id === id ? { ...app, status } : app))
    );
    cloudApi.updateStatus(id, status).catch(() => {});
  };

  const updateScores = (id: string, scores: ApplicantScores) => {
    setApplicants((prev) =>
      prev.map((app) => (app.id === id ? { ...app, scores } : app))
    );
    cloudApi.updateScores(id, scores).catch(() => {});
  };

  const updateApplicant = (id: string, updates: Partial<Applicant>) => {
    setApplicants((prev) =>
      prev.map((app) => (app.id === id ? { ...app, ...updates } : app))
    );
    cloudApi.updateApplicant(id, updates).catch(() => {});
  };

  const batchUpdateStatus = (ids: string[], status: ApplicationStatus) => {
    setApplicants((prev) =>
      prev.map((app) => (ids.includes(app.id) ? { ...app, status } : app))
    );
    cloudApi.batchUpdateStatus(ids, status).catch(() => {});
  };

  const assignIndividualToTeam = (individualId: string, teamId: string) => {
    setApplicants((prev) => {
      const team = prev.find((a) => a.id === teamId);
      const individual = prev.find((a) => a.id === individualId);
      if (!team || !individual) return prev;

      return prev.map((app) => {
        if (app.id === individualId) {
          return {
            ...app,
            assignedTeamId: teamId,
            flags: [...app.flags.filter(f => f !== 'Assigned to Team'), `Assigned to ${team.teamName || 'Team'}`]
          };
        }
        if (app.id === teamId) {
          const newMember = {
            name: individual.fullName,
            gender: individual.gender,
            is18Plus: individual.is18Plus,
            phone: individual.phone,
            email: individual.email,
            institution: individual.institution,
            programme: individual.programme,
            department: individual.department,
            level: individual.level,
            role: 'Matched Member'
          };
          const alreadyIn = app.members.some(m => m.email === individual.email);
          return {
            ...app,
            memberCount: alreadyIn ? app.memberCount : app.memberCount + 1,
            members: alreadyIn ? app.members : [...app.members, newMember]
          };
        }
        return app;
      });
    });
    cloudApi.assignIndividualToTeam(individualId, teamId).catch(() => {});
  };

  const openCreateTeamWithIndividuals = (ids: string[]) => {
    setInitialTeamIndividualIds(ids);
    setIsCreateTeamModalOpen(true);
  };

  const createTeamFromIndividuals = (params: CreateTeamParams): Applicant => {
    const { individualIds, teamName, leadId, track, solutionSummary, status = 'Selected / Finalist' } = params;
    const selected = applicants.filter((a) => individualIds.includes(a.id));
    if (selected.length === 0) {
      throw new Error('No applicants found for team formation');
    }

    const lead = selected.find((a) => a.id === leadId) || selected[0];
    const teamId = `team-formed-${Date.now()}`;
    const timestamp = new Date().toISOString();

    const members: TeamMember[] = selected.map((indiv) => ({
      name: indiv.fullName,
      gender: indiv.gender,
      is18Plus: indiv.is18Plus,
      phone: indiv.phone,
      email: indiv.email,
      institution: indiv.institution,
      programme: indiv.programme,
      department: indiv.department,
      level: indiv.level,
      role: indiv.id === lead.id ? 'Team Lead' : 'Team Member'
    }));

    const allSkills = Array.from(new Set(selected.flatMap((s) => s.skills || [])));
    const avgDigitalRating = Math.round(
      selected.reduce((acc, curr) => acc + (curr.digitalSkillRating || 3), 0) / selected.length
    );
    const hasFemale = selected.some((s) => /female/i.test(s.gender || ''));

    // Combined rubric score with diversity and team bonus
    const avgProblem = Math.round(selected.reduce((acc, c) => acc + (c.scores?.problemClarity || 15), 0) / selected.length);
    const avgInnovation = Math.round(selected.reduce((acc, c) => acc + (c.scores?.innovation || 15), 0) / selected.length);
    const teamBonus = Math.min(20, Math.round(selected.reduce((acc, c) => acc + (c.scores?.teamSkills || 12), 0) / selected.length) + (selected.length >= 3 ? 3 : 1));
    const avgFeasibility = Math.round(selected.reduce((acc, c) => acc + (c.scores?.feasibility || 10), 0) / selected.length);
    const avgAlignment = Math.round(selected.reduce((acc, c) => acc + (c.scores?.trackAlignment || 10), 0) / selected.length);
    const totalScore = avgProblem + avgInnovation + teamBonus + avgFeasibility + avgAlignment;

    const newTeam: Applicant = {
      id: teamId,
      importHash: `formed-${teamId}`,
      timestamp,
      consent: true,
      applyType: 'team',
      teamName,
      fullName: lead.fullName,
      gender: lead.gender,
      is18Plus: true,
      phone: lead.phone,
      email: lead.email,
      institution: lead.institution,
      institutionType: lead.institutionType,
      region: lead.region,
      programme: lead.programme,
      department: lead.department,
      level: lead.level,
      studentId: lead.studentId,
      memberCount: selected.length,
      members,
      teamFormedHow: 'Formed from Individual Applicants by Selection Committee',
      hasFemaleMember: hasFemale,
      memberContributions: selected.map((m) => `${m.fullName} (${m.programme}): ${m.skills.slice(0, 3).join(', ')}`).join('; '),
      acceptAddedMembers: 'No - Team Complete',
      allMembersAgreed: 'Yes',
      trackFirstChoice: track || lead.trackFirstChoice,
      trackSecondChoice: lead.trackSecondChoice || 'Digital Finance & Inclusive Markets',
      skills: allSkills,
      digitalSkillRating: avgDigitalRating,
      hadPriorHackathon: selected.some((s) => s.hadPriorHackathon),
      whyJoin: selected.map((s) => `${s.fullName}: ${s.whyJoin}`).join('\n'),
      communityProblem: lead.communityProblem || selected.map((s) => s.communityProblem).filter(Boolean).join('; '),
      proposedSolution: solutionSummary || lead.proposedSolution || selected.map((s) => s.proposedSolution).filter(Boolean).join('; '),
      postHackathonGoals: Array.from(new Set(selected.flatMap((s) => s.postHackathonGoals || []))),
      firstInFamilyTertiary: selected.some((s) => s.firstInFamilyTertiary),
      communityType: lead.communityType,
      needsDisabilitySupport: selected.some((s) => s.needsDisabilitySupport),
      disabilitySupportDetails: selected.map((s) => s.disabilitySupportDetails).filter(Boolean).join('; '),
      travelCity: lead.travelCity,
      needsTravelSupport: selected.some((s) => s.needsTravelSupport),
      needsAccommodation: selected.some((s) => s.needsAccommodation),
      dietaryRequirements: Array.from(new Set(selected.map((s) => s.dietaryRequirements).filter(Boolean))).join(', ') || 'Standard',
      laptopAccess: `${selected.filter((s) => s.laptopAccess?.toLowerCase().includes('own') || s.laptopAccess?.toLowerCase().includes('yes')).length}/${selected.length} possess laptop`,
      canAttendBootcamp: 'Yes',
      canAttendAllDays: true,
      emergencyContact: lead.emergencyContact,
      howHeard: lead.howHeard,
      codeOfConductAgreed: true,
      accuracyAgreed: true,
      mediaConsent: true,
      followUpAgreed: true,
      status,
      scores: {
        problemClarity: avgProblem,
        innovation: avgInnovation,
        teamSkills: teamBonus,
        feasibility: avgFeasibility,
        trackAlignment: avgAlignment,
        total: totalScore,
        notes: `Assembled from ${selected.length} individual applicants: ${selected.map((s) => s.fullName).join(', ')}. Status set to ${status}.`,
        evaluatedBy: 'Selection Committee',
        evaluatedAt: timestamp
      },
      reviewerNotes: `Team created by committee from individuals: ${selected.map((s) => s.fullName).join(', ')}.`,
      flags: ['Committee Formed Team', status === 'Selected / Finalist' ? 'Selected Finalist' : 'Formed Team']
    };

    setApplicants((prev) => {
      // Update individual candidates to reflect their assignment to this team and their new status
      const updatedList = prev.map((app) => {
        if (individualIds.includes(app.id)) {
          return {
            ...app,
            assignedTeamId: teamId,
            status,
            flags: [...app.flags.filter((f) => !f.startsWith('Formed into Team:')), `Formed into Team: ${teamName}`]
          };
        }
        return app;
      });

      return [newTeam, ...updatedList];
    });

    cloudApi.createTeam(newTeam).catch(() => {});
    return newTeam;
  };

  const importApplicants = (
    incoming: Applicant[],
    fileName: string,
    updateExisting: boolean
  ): ImportSummary => {
    const diff = diffImportData(incoming, applicants);

    let updatedList: Applicant[];
    if (updateExisting) {
      // Update matched existing entries with new incoming data, and append genuinely new entries
      const duplicateIncomingMap = new Map(diff.duplicates.map(d => [d.existingMatch.id, d.applicant]));
      updatedList = applicants.map(app => {
        if (duplicateIncomingMap.has(app.id)) {
          const fresh = duplicateIncomingMap.get(app.id)!;
          return {
            ...fresh,
            id: app.id, // keep steady id
            status: app.status, // preserve previous review status
            scores: app.scores // preserve evaluator scores
          };
        }
        return app;
      });
      updatedList = [...updatedList, ...diff.newApplicants];
    } else {
      // Import ONLY new ones (the core requirement)
      updatedList = [...applicants, ...diff.newApplicants];
    }

    setApplicants(updatedList);
    cloudApi.importApplicants(incoming, fileName, updateExisting).catch(() => {});

    const summary: ImportSummary = {
      fileName,
      importDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      totalInFile: incoming.length,
      newImported: diff.newApplicants.length,
      skippedDuplicates: diff.duplicates.length,
      disqualifiedOrFlagged: diff.newApplicants.filter(a => a.status === 'Disqualified' || !a.is18Plus).length,
      duplicatesList: diff.duplicates.map(d => ({
        name: d.applicant.fullName,
        email: d.applicant.email,
        reason: `Matched existing candidate: ${d.existingMatch.fullName} via ${d.matchedBy}`
      }))
    };

    setImportHistory((prev) => [summary, ...prev]);
    return summary;
  };

  const resetToSampleData = async () => {
    const parsedRows = parseCSV(RAW_SAMPLE_CSV);
    const sampleApps = parsedRows.map((row, idx) => parseRowToApplicant(row, idx));
    setApplicants(sampleApps);
    setCheckInMap({ day1: {}, day2: {}, day3: {} });
    setImportHistory([{
      fileName: 'Google_Form_Responses_Initial.csv',
      importDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      totalInFile: sampleApps.length,
      newImported: sampleApps.length,
      skippedDuplicates: 0,
      disqualifiedOrFlagged: 2,
      duplicatesList: []
    }]);
    setSelectedApplicantId(null);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('ng_hackathon_checkins_2026');
    localStorage.removeItem('ng_hackathon_imports_2026');
    await cloudApi.resetToSampleData().catch(() => {});
  };

  const clearAllData = async () => {
    setApplicants([]);
    setCheckInMap({ day1: {}, day2: {}, day3: {} });
    setImportHistory([]);
    setSelectedApplicantId(null);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('ng_hackathon_checkins_2026');
    localStorage.removeItem('ng_hackathon_imports_2026');
    await cloudApi.clearAllApplications().catch(() => {});
  };

  return (
    <HackathonContext.Provider
      value={{
        applicants,
        selectedApplicant,
        activeTab,
        importHistory,
        isImportModalOpen,
        selectedApplicantId,
        isAIChatOpen,
        isCreateTeamModalOpen,
        initialTeamIndividualIds,
        setActiveTab,
        setSelectedApplicantId,
        setIsImportModalOpen,
        setIsAIChatOpen,
        setIsCreateTeamModalOpen,
        openCreateTeamWithIndividuals,
        createTeamFromIndividuals,
        updateStatus,
        updateScores,
        updateApplicant,
        batchUpdateStatus,
        importApplicants,
        resetToSampleData,
        clearAllData,
        assignIndividualToTeam,
        checkInMap,
        allParticipants,
        toggleCheckIn,
        batchCheckInTeam,
        batchCheckInAll,
        resetCheckIns,
        isCloudConnected,
        isCloudSyncing,
        lastCloudSync,
        triggerManualSync
      }}
    >
      {children}
    </HackathonContext.Provider>
  );
};

export const useHackathon = () => {
  const context = useContext(HackathonContext);
  if (!context) {
    throw new Error('useHackathon must be used within a HackathonProvider');
  }
  return context;
};
