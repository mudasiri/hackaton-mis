import * as XLSX from 'xlsx';
import type { Applicant } from '../types';

export const exportApplicantsToExcel = (applicants: Applicant[], filename = 'Northern_Ghana_Hackathon_Applicants.xlsx') => {
  const data = applicants.map((app, index) => ({
    'No.': index + 1,
    'Application ID': app.id,
    'Timestamp': app.timestamp,
    'Application Type': app.applyType === 'team' ? 'Team' : 'Individual',
    'Team Name': app.teamName || 'N/A',
    'Lead / Applicant Name': app.fullName,
    'Gender': app.gender,
    'Age 18+': app.is18Plus ? 'Yes' : 'No',
    'Phone': app.phone,
    'Email': app.email,
    'Institution': app.institution,
    'Institution Type': app.institutionType,
    'Region': app.region,
    'Programme': app.programme,
    'Department': app.department,
    'Level': app.level,
    'Student ID': app.studentId,
    'Team Members Count': app.memberCount,
    'Has Female Member': app.hasFemaleMember ? 'Yes' : 'No',
    'First Choice Track': app.trackFirstChoice,
    'Second Choice Track': app.trackSecondChoice || 'None',
    'Digital Skill Rating (1-5)': app.digitalSkillRating,
    'Skills': app.skills.join(', '),
    'Prior Hackathon Exp': app.hadPriorHackathon ? 'Yes' : 'No',
    'Prior Event': app.priorEventName || 'N/A',
    'Status': app.status,
    'Total Score (/100)': app.scores.total,
    'Problem Score (/25)': app.scores.problemClarity,
    'Innovation Score (/25)': app.scores.innovation,
    'Team Skills Score (/20)': app.scores.teamSkills,
    'Feasibility Score (/15)': app.scores.feasibility,
    'Track Alignment (/15)': app.scores.trackAlignment,
    'Reviewer Notes': app.reviewerNotes || '',
    'Travel Origin': app.travelCity,
    'Needs Travel Support': app.needsTravelSupport ? 'Yes' : 'No',
    'Needs Tamale Accommodation': app.needsAccommodation ? 'Yes' : 'No',
    'Dietary': app.dietaryRequirements,
    'Laptop Access': app.laptopAccess,
    'Disability Support Needed': app.needsDisabilitySupport ? 'Yes' : 'No',
    'Disability Details': app.disabilitySupportDetails || 'N/A',
    'First in Family Tertiary': app.firstInFamilyTertiary ? 'Yes' : 'No',
    'Community Background': app.communityType,
    'Problem Summary': app.communityProblem,
    'Solution Summary': app.proposedSolution
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Applicants');

  // Generate buffer and trigger download
  XLSX.writeFile(workbook, filename);
};

export const exportReportSummaryToExcel = (applicants: Applicant[]) => {
  const total = applicants.length;
  const individuals = applicants.filter(a => a.applyType === 'individual').length;
  const teams = applicants.filter(a => a.applyType === 'team').length;
  const totalPeople = applicants.reduce((acc, a) => acc + (a.memberCount || 1), 0);
  const femaleLeads = applicants.filter(a => /female/i.test(a.gender)).length;
  const femaleRep = applicants.filter(a => a.hasFemaleMember).length;
  const shortlisted = applicants.filter(a => a.status === 'Shortlisted').length;
  
  // Selected metrics
  const selectedApps = applicants.filter(a => a.status === 'Selected / Finalist');
  const selectedTeams = selectedApps.filter(a => a.applyType === 'team');
  const selectedSolo = selectedApps.filter(a => a.applyType === 'individual');
  const selectedTeamMembersCount = selectedTeams.reduce((acc, t) => acc + (t.memberCount || t.members?.length || 1), 0);
  const totalSelectedHeadcount = selectedTeamMembersCount + selectedSolo.length;

  const selectedAccomHeadcount = selectedApps
    .filter(a => a.needsAccommodation)
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  const selectedTravelHeadcount = selectedApps
    .filter(a => a.needsTravelSupport)
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  const travelNeed = applicants.filter(a => a.needsTravelSupport).length;
  const accomNeed = applicants.filter(a => a.needsAccommodation).length;

  const summaryData = [
    { 'Metric': 'Total Applications', 'Value': total },
    { 'Metric': 'Total Individuals Represented in Pipeline', 'Value': totalPeople },
    { 'Metric': 'Individual Applications', 'Value': individuals },
    { 'Metric': 'Team Applications', 'Value': teams },
    { 'Metric': 'Female Applicants / Leads', 'Value': `${femaleLeads} (${Math.round((femaleLeads/total)*100)}%)` },
    { 'Metric': 'Teams with Female Representation', 'Value': `${femaleRep} (${Math.round((femaleRep/total)*100)}%)` },
    { 'Metric': 'Shortlisted Candidates', 'Value': shortlisted },
    { 'Metric': '--- FINALIST OPERATIONS PLANNING ---', 'Value': '------------------------' },
    { 'Metric': 'Selected Teams Count', 'Value': selectedTeams.length },
    { 'Metric': 'Selected Solo Individuals Count', 'Value': selectedSolo.length },
    { 'Metric': 'Total Selected Participant Headcount', 'Value': totalSelectedHeadcount },
    { 'Metric': 'Selected Participants Needing Tamale Accommodation', 'Value': selectedAccomHeadcount },
    { 'Metric': 'Selected Participants Needing Travel Grants', 'Value': selectedTravelHeadcount },
    { 'Metric': '--- OVERALL COHORT LOGISTICS ---', 'Value': '------------------------' },
    { 'Metric': 'Overall Travel Support Requested', 'Value': travelNeed },
    { 'Metric': 'Overall Tamale Accommodation Requested', 'Value': accomNeed }
  ];

  const ws = XLSX.utils.json_to_sheet(summaryData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Executive Summary');

  // Selected Finalist Teams with Grouped Members Roster Sheet
  const rosterRows: any[] = [];
  selectedApps.forEach((app, appIdx) => {
    const isTeam = app.applyType === 'team';
    const isCustom = isTeam && (app.flags?.some(f => f.toLowerCase().includes('formed')) || false);

    if (isTeam && app.members && app.members.length > 0) {
      app.members.forEach((m, mIdx) => {
        rosterRows.push({
          'Team #': appIdx + 1,
          'Team Name': app.teamName || app.fullName,
          'Team Type': isCustom ? 'Custom Assembled Team' : 'Direct Team Application',
          'Track': app.trackFirstChoice,
          'Member Role': m.role || (m.name === app.fullName ? 'Team Lead' : 'Member'),
          'Member Name': m.name,
          'Gender': m.gender,
          'Programme': m.programme,
          'Institution': m.institution,
          'Email': m.email,
          'Phone': m.phone,
          'Team Score': app.scores.total,
          'Needs Accommodation': app.needsAccommodation ? 'Yes' : 'No',
          'Travel Origin': app.travelCity
        });
      });
    } else {
      rosterRows.push({
        'Team #': appIdx + 1,
        'Team Name': app.teamName || 'Solo Finalist',
        'Team Type': 'Individual Finalist',
        'Track': app.trackFirstChoice,
        'Member Role': 'Individual Lead',
        'Member Name': app.fullName,
        'Gender': app.gender,
        'Programme': app.programme,
        'Institution': app.institution,
        'Email': app.email,
        'Phone': app.phone,
        'Team Score': app.scores.total,
        'Needs Accommodation': app.needsAccommodation ? 'Yes' : 'No',
        'Travel Origin': app.travelCity
      });
    }
  });

  if (rosterRows.length > 0) {
    const rosterWs = XLSX.utils.json_to_sheet(rosterRows);
    XLSX.utils.book_append_sheet(wb, rosterWs, 'Selected Finalist Roster');
  }

  XLSX.writeFile(wb, 'Hackathon_Executive_Report_Summary.xlsx');
};

/**
 * Exports all selected participants with their assigned team name, role, and comprehensive contact/logistics info to Excel.
 */
export const exportSelectedParticipantsToExcel = (
  applicants: Applicant[],
  filename = 'Selected_Hackathon_Participants_Roster.xlsx'
) => {
  const selectedApps = applicants.filter(a => a.status === 'Selected / Finalist');
  
  if (selectedApps.length === 0) {
    alert('No applicants are currently marked as "Selected / Finalist". Please mark teams or applicants as finalists first.');
    return;
  }

  const selectedTeams = selectedApps.filter(a => a.applyType === 'team');
  const selectedSolo = selectedApps.filter(a => a.applyType === 'individual' && !a.assignedTeamId);

  // Track already included participant emails/phones to prevent any duplicate rows
  const includedKeys = new Set<string>();
  const participantRows: any[] = [];
  let counter = 1;

  // 1. Process all selected teams and their grouped members
  selectedTeams.forEach((team) => {
    const isCustom = team.flags?.some(f => f.toLowerCase().includes('formed') || f.toLowerCase().includes('committee'));
    const teamType = isCustom ? 'Custom Assembled Team' : 'Direct Team Application';
    const teamName = team.teamName || team.fullName;

    if (team.members && team.members.length > 0) {
      team.members.forEach((m) => {
        const uniqueKey = (m.email?.toLowerCase().trim()) || (m.phone?.trim()) || `${m.name}-${team.id}`;
        if (uniqueKey && includedKeys.has(uniqueKey)) return;
        if (uniqueKey) includedKeys.add(uniqueKey);

        // Find individual record if available in applicants database
        const indivRecord = applicants.find(a => 
          (a.email && m.email && a.email.toLowerCase().trim() === m.email.toLowerCase().trim()) ||
          (a.assignedTeamId === team.id && a.fullName.toLowerCase().trim() === m.name.toLowerCase().trim()) ||
          (a.phone && m.phone && a.phone.replace(/\D/g, '') === m.phone.replace(/\D/g, ''))
        );

        const isLead = m.role?.toLowerCase().includes('lead') || m.name.toLowerCase() === team.fullName.toLowerCase();

        participantRows.push({
          'No.': counter++,
          'Participant Full Name': m.name,
          'Assigned Team Name': teamName,
          'Team Role': isLead ? 'Team Lead' : (m.role || 'Team Member'),
          'Team Formation Type': teamType,
          'Thematic Track': team.trackFirstChoice,
          'Gender': m.gender || indivRecord?.gender || 'Not specified',
          'Age 18+': (m.is18Plus !== undefined ? (m.is18Plus ? 'Yes' : 'No') : (indivRecord ? (indivRecord.is18Plus ? 'Yes' : 'No') : 'Yes')),
          'Academic Institution': m.institution || indivRecord?.institution || team.institution,
          'Programme of Study': m.programme || indivRecord?.programme || 'Undergraduate',
          'Department': m.department || indivRecord?.department || 'N/A',
          'Academic Level': m.level || indivRecord?.level || 'Undergraduate',
          'Student ID / Index': indivRecord?.studentId || 'N/A',
          'Email Address': m.email || indivRecord?.email || team.email,
          'Phone Number': m.phone || indivRecord?.phone || team.phone,
          'Tamale Accommodation Required': (indivRecord ? indivRecord.needsAccommodation : team.needsAccommodation) ? 'Yes' : 'No',
          'Travel Support Required': (indivRecord ? indivRecord.needsTravelSupport : team.needsTravelSupport) ? 'Yes' : 'No',
          'Travel Departure City': indivRecord?.travelCity || team.travelCity || 'Tamale',
          'Dietary Requirements': indivRecord?.dietaryRequirements || team.dietaryRequirements || 'Standard Catering',
          'Laptop Access': indivRecord?.laptopAccess || team.laptopAccess || 'Yes',
          'Disability / Special Needs': (indivRecord?.needsDisabilitySupport || team.needsDisabilitySupport) ? (indivRecord?.disabilitySupportDetails || 'Yes - Support Needed') : 'None',
          'Digital Skill Rating (1-5)': indivRecord?.digitalSkillRating || team.digitalSkillRating || 3,
          'Skills & Strengths': (indivRecord?.skills || team.skills || []).join(', '),
          'Emergency Contact': indivRecord?.emergencyContact || team.emergencyContact || 'N/A',
          'Selection Status': team.status,
          'Team Rubric Score (/100)': team.scores?.total || 0,
          'Problem Clarity (/25)': team.scores?.problemClarity || 0,
          'Solution Innovation (/25)': team.scores?.innovation || 0,
          'Team Diversity & Skills (/20)': team.scores?.teamSkills || 0,
          'Feasibility (/15)': team.scores?.feasibility || 0,
          'Track Alignment (/15)': team.scores?.trackAlignment || 0,
          'Reviewer & Committee Notes': team.reviewerNotes || team.scores?.notes || ''
        });
      });
    } else {
      // Team without separate members array
      const uniqueKey = (team.email?.toLowerCase().trim()) || team.id;
      if (!includedKeys.has(uniqueKey)) {
        includedKeys.add(uniqueKey);
        participantRows.push({
          'No.': counter++,
          'Participant Full Name': team.fullName,
          'Assigned Team Name': teamName,
          'Team Role': 'Team Lead',
          'Team Formation Type': teamType,
          'Thematic Track': team.trackFirstChoice,
          'Gender': team.gender,
          'Age 18+': team.is18Plus ? 'Yes' : 'No',
          'Academic Institution': team.institution,
          'Programme of Study': team.programme,
          'Department': team.department || 'N/A',
          'Academic Level': team.level || 'Undergraduate',
          'Student ID / Index': team.studentId || 'N/A',
          'Email Address': team.email,
          'Phone Number': team.phone,
          'Tamale Accommodation Required': team.needsAccommodation ? 'Yes' : 'No',
          'Travel Support Required': team.needsTravelSupport ? 'Yes' : 'No',
          'Travel Departure City': team.travelCity || 'Tamale',
          'Dietary Requirements': team.dietaryRequirements || 'Standard Catering',
          'Laptop Access': team.laptopAccess || 'Yes',
          'Disability / Special Needs': team.needsDisabilitySupport ? (team.disabilitySupportDetails || 'Yes - Support Needed') : 'None',
          'Digital Skill Rating (1-5)': team.digitalSkillRating || 3,
          'Skills & Strengths': (team.skills || []).join(', '),
          'Emergency Contact': team.emergencyContact || 'N/A',
          'Selection Status': team.status,
          'Team Rubric Score (/100)': team.scores?.total || 0,
          'Problem Clarity (/25)': team.scores?.problemClarity || 0,
          'Solution Innovation (/25)': team.scores?.innovation || 0,
          'Team Diversity & Skills (/20)': team.scores?.teamSkills || 0,
          'Feasibility (/15)': team.scores?.feasibility || 0,
          'Track Alignment (/15)': team.scores?.trackAlignment || 0,
          'Reviewer & Committee Notes': team.reviewerNotes || team.scores?.notes || ''
        });
      }
    }
  });

  // 2. Process individual applicants who have assignedTeamId but whose team wasn't in selectedTeams
  const assignedIndividuals = selectedApps.filter(a => a.applyType === 'individual' && a.assignedTeamId);
  assignedIndividuals.forEach((indiv) => {
    const uniqueKey = (indiv.email?.toLowerCase().trim()) || indiv.id;
    if (includedKeys.has(uniqueKey)) return;
    includedKeys.add(uniqueKey);

    const parentTeam = applicants.find(t => t.id === indiv.assignedTeamId);
    const teamName = parentTeam ? (parentTeam.teamName || parentTeam.fullName) : 'Custom Assembled Team';

    participantRows.push({
      'No.': counter++,
      'Participant Full Name': indiv.fullName,
      'Assigned Team Name': teamName,
      'Team Role': 'Matched Team Member',
      'Team Formation Type': 'Custom Assembled Team',
      'Thematic Track': indiv.trackFirstChoice,
      'Gender': indiv.gender,
      'Age 18+': indiv.is18Plus ? 'Yes' : 'No',
      'Academic Institution': indiv.institution,
      'Programme of Study': indiv.programme,
      'Department': indiv.department || 'N/A',
      'Academic Level': indiv.level || 'Undergraduate',
      'Student ID / Index': indiv.studentId || 'N/A',
      'Email Address': indiv.email,
      'Phone Number': indiv.phone,
      'Tamale Accommodation Required': indiv.needsAccommodation ? 'Yes' : 'No',
      'Travel Support Required': indiv.needsTravelSupport ? 'Yes' : 'No',
      'Travel Departure City': indiv.travelCity || 'Tamale',
      'Dietary Requirements': indiv.dietaryRequirements || 'Standard Catering',
      'Laptop Access': indiv.laptopAccess || 'Yes',
      'Disability / Special Needs': indiv.needsDisabilitySupport ? (indiv.disabilitySupportDetails || 'Yes') : 'None',
      'Digital Skill Rating (1-5)': indiv.digitalSkillRating || 3,
      'Skills & Strengths': (indiv.skills || []).join(', '),
      'Emergency Contact': indiv.emergencyContact || 'N/A',
      'Selection Status': indiv.status,
      'Team Rubric Score (/100)': indiv.scores?.total || 0,
      'Problem Clarity (/25)': indiv.scores?.problemClarity || 0,
      'Solution Innovation (/25)': indiv.scores?.innovation || 0,
      'Team Diversity & Skills (/20)': indiv.scores?.teamSkills || 0,
      'Feasibility (/15)': indiv.scores?.feasibility || 0,
      'Track Alignment (/15)': indiv.scores?.trackAlignment || 0,
      'Reviewer & Committee Notes': indiv.reviewerNotes || indiv.scores?.notes || ''
    });
  });

  // 3. Process genuinely solo finalists (if any)
  selectedSolo.forEach((solo) => {
    const uniqueKey = (solo.email?.toLowerCase().trim()) || solo.id;
    if (includedKeys.has(uniqueKey)) return;
    includedKeys.add(uniqueKey);

    participantRows.push({
      'No.': counter++,
      'Participant Full Name': solo.fullName,
      'Assigned Team Name': 'Solo Finalist (Unassigned)',
      'Team Role': 'Individual Finalist',
      'Team Formation Type': 'Individual Finalist',
      'Thematic Track': solo.trackFirstChoice,
      'Gender': solo.gender,
      'Age 18+': solo.is18Plus ? 'Yes' : 'No',
      'Academic Institution': solo.institution,
      'Programme of Study': solo.programme,
      'Department': solo.department || 'N/A',
      'Academic Level': solo.level || 'Undergraduate',
      'Student ID / Index': solo.studentId || 'N/A',
      'Email Address': solo.email,
      'Phone Number': solo.phone,
      'Tamale Accommodation Required': solo.needsAccommodation ? 'Yes' : 'No',
      'Travel Support Required': solo.needsTravelSupport ? 'Yes' : 'No',
      'Travel Departure City': solo.travelCity || 'Tamale',
      'Dietary Requirements': solo.dietaryRequirements || 'Standard Catering',
      'Laptop Access': solo.laptopAccess || 'Yes',
      'Disability / Special Needs': solo.needsDisabilitySupport ? (solo.disabilitySupportDetails || 'Yes') : 'None',
      'Digital Skill Rating (1-5)': solo.digitalSkillRating || 3,
      'Skills & Strengths': (solo.skills || []).join(', '),
      'Emergency Contact': solo.emergencyContact || 'N/A',
      'Selection Status': solo.status,
      'Team Rubric Score (/100)': solo.scores?.total || 0,
      'Problem Clarity (/25)': solo.scores?.problemClarity || 0,
      'Solution Innovation (/25)': solo.scores?.innovation || 0,
      'Team Diversity & Skills (/20)': solo.scores?.teamSkills || 0,
      'Feasibility (/15)': solo.scores?.feasibility || 0,
      'Track Alignment (/15)': solo.scores?.trackAlignment || 0,
      'Reviewer & Committee Notes': solo.reviewerNotes || solo.scores?.notes || ''
    });
  });

  // 4. Build Excel workbook with both sheets
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Detailed Participant Roster
  const participantWs = XLSX.utils.json_to_sheet(participantRows);
  XLSX.utils.book_append_sheet(workbook, participantWs, 'Selected Participants Roster');

  // Sheet 2: Teams Summary Table
  const teamsSummaryRows = selectedTeams.map((team, idx) => {
    const isCustom = team.flags?.some(f => f.toLowerCase().includes('formed') || f.toLowerCase().includes('committee'));
    return {
      'No.': idx + 1,
      'Team Name': team.teamName || team.fullName,
      'Formation Type': isCustom ? 'Custom Assembled Team' : 'Direct Team Application',
      'First Choice Track': team.trackFirstChoice,
      'Team Lead Name': team.fullName,
      'Lead Phone': team.phone,
      'Lead Email': team.email,
      'Primary Institution': team.institution,
      'Total Member Headcount': team.memberCount || team.members?.length || 1,
      'Has Female Member': team.hasFemaleMember ? 'Yes' : 'No',
      'Needs Tamale Accommodation': team.needsAccommodation ? 'Yes' : 'No',
      'Needs Travel Grant': team.needsTravelSupport ? 'Yes' : 'No',
      'Travel Origin City': team.travelCity,
      'Total Evaluation Score (/100)': team.scores?.total || 0,
      'Status': team.status
    };
  });

  if (teamsSummaryRows.length > 0) {
    const teamsWs = XLSX.utils.json_to_sheet(teamsSummaryRows);
    XLSX.utils.book_append_sheet(workbook, teamsWs, 'Selected Teams Overview');
  }

  XLSX.writeFile(workbook, filename);
};

export const exportCheckInReportToExcel = (
  participants: import('../types').CheckInParticipant[],
  checkInMap: import('../types').CheckInMap,
  filename: string = 'Hackathon_Daily_CheckIn_Attendance_Report.xlsx'
) => {
  const workbook = XLSX.utils.book_new();

  const days: { key: import('../types').HackathonDay; label: string }[] = [
    { key: 'day1', label: 'Day 1 (3 Dec)' },
    { key: 'day2', label: 'Day 2 (4 Dec)' },
    { key: 'day3', label: 'Day 3 (5 Dec)' }
  ];

  // Sheet 1: Master Attendance Matrix
  const matrixRows = participants.map((p, idx) => {
    const day1Status = checkInMap.day1?.[p.key];
    const day2Status = checkInMap.day2?.[p.key];
    const day3Status = checkInMap.day3?.[p.key];

    let attendedCount = 0;
    if (day1Status?.checkedIn) attendedCount++;
    if (day2Status?.checkedIn) attendedCount++;
    if (day3Status?.checkedIn) attendedCount++;

    return {
      'No.': idx + 1,
      'Participant Name': p.name,
      'Assigned Team Name': p.teamName,
      'Role': p.role,
      'Gender': p.gender,
      'Track': p.track,
      'Institution': p.institution,
      'Programme & Level': `${p.programme} (${p.level})`,
      'Phone Number': p.phone,
      'Email Address': p.email,
      'Day 1 (3 Dec)': day1Status?.checkedIn ? `Present (${day1Status.checkedInAt || 'Checked in'})` : 'Absent',
      'Day 2 (4 Dec)': day2Status?.checkedIn ? `Present (${day2Status.checkedInAt || 'Checked in'})` : 'Absent',
      'Day 3 (5 Dec)': day3Status?.checkedIn ? `Present (${day3Status.checkedInAt || 'Checked in'})` : 'Absent',
      'Total Days Attended': `${attendedCount}/3`,
      'Attendance Rate': `${Math.round((attendedCount / 3) * 100)}%`,
      'Accommodation Needed': p.needsAccommodation ? 'Yes' : 'No',
      'Dietary Requirements': p.dietaryRequirements || 'Standard Catering',
      'Status in MIS': p.status
    };
  });

  const matrixWs = XLSX.utils.json_to_sheet(matrixRows);
  XLSX.utils.book_append_sheet(workbook, matrixWs, 'All Days Attendance Matrix');

  // Sheet 2: Daily Attendance Summary Metrics
  const dailySummary = days.map((day) => {
    const presentCount = participants.filter((p) => checkInMap[day.key]?.[p.key]?.checkedIn).length;
    const absentCount = participants.length - presentCount;
    const rate = participants.length > 0 ? Math.round((presentCount / participants.length) * 100) : 0;

    return {
      'Day': day.label,
      'Expected Headcount': participants.length,
      'Present / Checked In': presentCount,
      'Absent / Pending': absentCount,
      'Attendance Rate': `${rate}%`
    };
  });

  const summaryWs = XLSX.utils.json_to_sheet(dailySummary);
  XLSX.utils.book_append_sheet(workbook, summaryWs, 'Daily Attendance Summary');

  // Individual Day Sheets
  days.forEach((day) => {
    const dayRows = participants
      .filter((p) => checkInMap[day.key]?.[p.key]?.checkedIn)
      .map((p, i) => ({
        'No.': i + 1,
        'Participant Name': p.name,
        'Team': p.teamName,
        'Role': p.role,
        'Check-In Time': checkInMap[day.key]?.[p.key]?.checkedInAt || 'N/A',
        'Phone': p.phone,
        'Email': p.email,
        'Track': p.track,
        'Institution': p.institution,
        'Dietary': p.dietaryRequirements
      }));

    if (dayRows.length > 0) {
      const dayWs = XLSX.utils.json_to_sheet(dayRows);
      XLSX.utils.book_append_sheet(workbook, dayWs, `${day.label} Present`);
    }
  });

  XLSX.writeFile(workbook, filename);
};
