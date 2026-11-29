import type { Applicant, TeamMember, ApplicationStatus, ApplicantScores } from '../types';

// Helper to clean and trim strings
export const cleanStr = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  return String(val).trim();
};

export const normalizeKey = (str: string): string => {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
};

// Generates an intelligent initial score rubric based on application depth
export const calculateAutoScore = (
  problem: string,
  solution: string,
  skills: string[],
  digitalRating: number,
  hasExperience: boolean,
  hasFemale: boolean,
  isTeam: boolean
): ApplicantScores => {
  // Problem clarity: 0-25
  let problemScore = 12;
  const pLen = problem.length;
  if (pLen > 250) problemScore += 8;
  else if (pLen > 100) problemScore += 5;
  if (/northern|tamale|farmer|water|waste|plastic|community|women|youth/i.test(problem)) problemScore += 5;
  problemScore = Math.min(25, Math.max(8, problemScore));

  // Innovation & Solution: 0-25
  let solutionScore = 12;
  const sLen = solution.length;
  if (sLen > 250) solutionScore += 7;
  else if (sLen > 100) solutionScore += 4;
  if (/app|solar|mobile|ussd|recycle|briquette|ai|sensor|platform/i.test(solution)) solutionScore += 6;
  solutionScore = Math.min(25, Math.max(8, solutionScore));

  // Team Skills: 0-20
  let teamSkillsScore = 8;
  if (skills.length >= 3) teamSkillsScore += 5;
  else if (skills.length >= 1) teamSkillsScore += 3;
  if (digitalRating >= 4) teamSkillsScore += 4;
  else if (digitalRating >= 2) teamSkillsScore += 2;
  if (hasFemale) teamSkillsScore += 3; // gender equity bonus
  teamSkillsScore = Math.min(20, Math.max(6, teamSkillsScore));

  // Feasibility & Northern Ghana context: 0-15
  let feasibilityScore = 9;
  if (hasExperience) feasibilityScore += 3;
  if (isTeam) feasibilityScore += 2;
  feasibilityScore = Math.min(15, Math.max(5, feasibilityScore));

  // Track Alignment: 0-15
  const trackAlignment = 12;

  const total = problemScore + solutionScore + teamSkillsScore + feasibilityScore + trackAlignment;

  return {
    problemClarity: problemScore,
    innovation: solutionScore,
    teamSkills: teamSkillsScore,
    feasibility: feasibilityScore,
    trackAlignment: trackAlignment,
    total: Math.min(100, Math.max(0, total))
  };
};

export const parseRowToApplicant = (row: Record<string, unknown>, index: number): Applicant => {
  // Extract values by header name variations
  const getCol = (patterns: RegExp[]): string => {
    for (const key of Object.keys(row)) {
      for (const pat of patterns) {
        if (pat.test(key)) {
          return cleanStr(row[key]);
        }
      }
    }
    return '';
  };

  const timestamp = getCol([/^timestamp/i]);
  const consentRaw = getCol([/privacy notice/i, /^consent/i]);
  const consent = !/do not agree|no/i.test(consentRaw) && consentRaw.length > 0;

  const applyTypeRaw = getCol([/how are you applying/i]);
  const isTeam = /team/i.test(applyTypeRaw);
  const applyType: 'individual' | 'team' = isTeam ? 'team' : 'individual';

  // Lead / Individual fields
  const indivName = getCol([/your full name/i]);
  const teamLeadName = getCol([/team lead full name/i]);
  const fullName = isTeam ? (teamLeadName || indivName) : (indivName || teamLeadName);

  const teamName = getCol([/team name/i]);

  const indivGender = getCol([/your gender/i]);
  const teamLeadGender = getCol([/team lead gender/i]);
  const gender = isTeam ? (teamLeadGender || indivGender) : (indivGender || teamLeadGender);

  const indiv18 = getCol([/are you 18/i]);
  const teamLead18 = getCol([/is the team lead 18/i]);
  const is18Plus = !/under 18|no/i.test(isTeam ? (teamLead18 || indiv18) : (indiv18 || teamLead18));

  const indivPhone = getCol([/your phone number/i]);
  const teamLeadPhone = getCol([/team lead phone/i]);
  const phone = isTeam ? (teamLeadPhone || indivPhone) : (indivPhone || teamLeadPhone);

  const indivEmail = getCol([/your email/i]);
  const teamLeadEmail = getCol([/team lead email/i]);
  const email = isTeam ? (teamLeadEmail || indivEmail) : (indivEmail || teamLeadEmail);

  const indivInst = getCol([/your institution/i]);
  const teamLeadInst = getCol([/team lead institution/i]);
  const institution = isTeam ? (teamLeadInst || indivInst) : (indivInst || teamLeadInst);

  const institutionType = getCol([/type of institution/i]);
  const region = getCol([/region where the institution/i]);

  const indivProg = getCol([/programme of study$/i, /^programme of study/i]);
  const teamLeadProg = getCol([/programme of study 2/i]);
  const programme = isTeam ? (teamLeadProg || indivProg) : (indivProg || teamLeadProg);

  const indivDept = getCol([/department$/i, /^department/i]);
  const teamLeadDept = getCol([/department 2/i]);
  const department = isTeam ? (teamLeadDept || indivDept) : (indivDept || teamLeadDept);

  const indivLevel = getCol([/current level of study$/i, /^current level/i]);
  const teamLeadLevel = getCol([/current level of study 2/i]);
  const level = isTeam ? (teamLeadLevel || indivLevel) : (indivLevel || teamLeadLevel);

  const indivId = getCol([/student id.*index/i]);
  const teamLeadId = getCol([/student id.*index number 2/i]);
  const studentId = isTeam ? (teamLeadId || indivId) : (indivId || teamLeadId);

  // Parse Team Members 2 to 5
  const members: TeamMember[] = [];
  const memberCountRaw = parseInt(getCol([/how many members are in your team/i])) || (isTeam ? 2 : 1);

  if (isTeam) {
    // Add lead as first member record in members array for easy display
    members.push({
      name: fullName,
      gender: gender,
      is18Plus: is18Plus,
      phone: phone,
      email: email,
      institution: institution,
      programme: programme,
      department: department,
      level: level,
      role: 'Team Lead'
    });

    for (let m = 2; m <= 5; m++) {
      const mName = getCol([new RegExp(`member ${m} full name`, 'i')]);
      if (mName && mName.length > 1) {
        members.push({
          name: mName,
          gender: getCol([new RegExp(`member ${m} gender`, 'i')]),
          is18Plus: !/under 18|no/i.test(getCol([new RegExp(`is member ${m} 18`, 'i')])),
          phone: getCol([new RegExp(`member ${m} phone`, 'i')]),
          email: getCol([new RegExp(`member ${m} email`, 'i')]),
          institution: getCol([new RegExp(`member ${m} institution`, 'i')]) || institution,
          programme: getCol([new RegExp(`member ${m} programme`, 'i')]),
          department: getCol([new RegExp(`member ${m} department`, 'i')]),
          level: getCol([new RegExp(`member ${m} current level`, 'i')]),
          role: getCol([new RegExp(`member ${m}'s main role`, 'i')]) || 'Member'
        });
      }
    }
  }

  const teamFormedHow = getCol([/how was your team formed/i]);
  const femaleQ = getCol([/does your team include at least one female/i]);
  const hasFemaleMember = isTeam 
    ? (/yes/i.test(femaleQ) || members.some(m => /female/i.test(m.gender)))
    : /female/i.test(gender);

  const memberContributions = getCol([/what each member brings/i]);
  const acceptAddedMembers = getCol([/organisers may add an individual/i]);
  const allMembersAgreed = getCol([/all members listed have agreed/i]);

  const trackFirstChoice = getCol([/challenge track is your first choice/i]) || 'Unassigned Track';
  const trackSecondChoice = getCol([/second choice track/i]);

  const skillsRaw = getCol([/which skills do you/i]);
  const skills = skillsRaw ? skillsRaw.split(',').map(s => s.trim()).filter(Boolean) : [];

  const digitalRating = parseInt(getCol([/rate your current digital skills/i])) || 3;
  const hadPriorHackathon = /yes/i.test(getCol([/taken part in a hackathon/i]));
  const priorEventName = getCol([/name of the event/i]);
  const priorResult = getCol([/what did you build or propose/i]);

  const whyJoin = getCol([/why do you.*want to take part/i]);
  const communityProblem = getCol([/describe a real problem in your community/i]);
  const proposedSolution = getCol([/how might digital tools or green solutions/i]);

  const postGoalsRaw = getCol([/hope to do after the hackathon/i]);
  const postHackathonGoals = postGoalsRaw ? postGoalsRaw.split(',').map(g => g.trim()).filter(Boolean) : [];

  const firstInFamilyTertiary = /yes/i.test(getCol([/first person in your immediate family/i]));
  const communityType = getCol([/community you grew up in/i]) || 'Not specified';
  const needsDisabilitySupport = /yes/i.test(getCol([/need disability-related support/i]));
  const disabilitySupportDetails = getCol([/what kind of support would help/i]);
  const additionalSupportNotes = getCol([/describe anything else we should know/i]);

  const travelCity = getCol([/town\/city you will travel from/i]) || 'Tamale';
  const needsTravelSupport = /yes/i.test(getCol([/need travel support to tamale/i]));
  const needsAccommodation = /yes/i.test(getCol([/need accommodation in tamale/i]));
  const dietaryRequirements = getCol([/dietary requirements/i]) || 'Standard';
  const laptopAccess = getCol([/access to a laptop/i]) || 'Not specified';
  const canAttendBootcamp = getCol([/attend the free online skills bootcamp/i]) || 'Yes';
  const canAttendAllDays = /yes/i.test(getCol([/commit to attending all three days/i]));
  const emergencyContact = getCol([/emergency contact/i]);
  const howHeard = getCol([/how did you hear/i]);

  const codeOfConductAgreed = /agree|confirm/i.test(getCol([/code of conduct/i]));
  const accuracyAgreed = /confirm|agree/i.test(getCol([/accuracy:/i]));
  const mediaConsent = /consent|yes/i.test(getCol([/photography and media/i]));
  const followUpAgreed = /yes|agree/i.test(getCol([/follow-up/i]));

  // Flags & Initial status
  const flags: string[] = [];
  if (!consent) flags.push('No Consent');
  if (!is18Plus) flags.push('Under 18');
  if (needsDisabilitySupport) flags.push('Disability Support Needed');
  if (needsTravelSupport) flags.push('Travel Support Needed');
  if (needsAccommodation) flags.push('Accommodation Needed');
  if (hasFemaleMember) flags.push('Female Representation');
  if (hadPriorHackathon) flags.push('Experienced Innovator');

  let status: ApplicationStatus = 'Under Review';
  if (!consent || (!fullName && !email)) {
    status = 'Disqualified';
  } else if (!is18Plus) {
    status = 'Under Review';
  } else {
    status = 'Eligible';
  }

  // Generate composite deduplication key
  const normEmail = normalizeKey(email);
  const normPhone = normalizeKey(phone);
  const normStudentId = normalizeKey(studentId);
  const normName = normalizeKey(fullName);
  const importHash = normEmail || normStudentId || normPhone || `${normName}_${normalizeKey(timestamp)}`;

  const scores = calculateAutoScore(
    communityProblem,
    proposedSolution,
    skills,
    digitalRating,
    hadPriorHackathon,
    hasFemaleMember,
    isTeam
  );

  return {
    id: `app_${index + 1}_${importHash.slice(0, 8)}`,
    importHash,
    timestamp,
    consent,
    applyType,
    teamName: isTeam ? (teamName || 'Unnamed Team') : undefined,
    fullName: fullName || (isTeam ? teamName : 'Unnamed Applicant'),
    gender,
    is18Plus,
    phone,
    email,
    institution: institution || 'Unknown Institution',
    institutionType,
    region: region || 'Northern',
    programme,
    department,
    level,
    studentId,
    memberCount: isTeam ? Math.max(members.length, memberCountRaw) : 1,
    members,
    teamFormedHow,
    hasFemaleMember,
    memberContributions,
    acceptAddedMembers,
    allMembersAgreed,
    trackFirstChoice,
    trackSecondChoice,
    skills,
    digitalSkillRating: digitalRating,
    hadPriorHackathon,
    priorEventName,
    priorResult,
    whyJoin,
    communityProblem,
    proposedSolution,
    postHackathonGoals,
    firstInFamilyTertiary,
    communityType,
    needsDisabilitySupport,
    disabilitySupportDetails,
    additionalSupportNotes,
    travelCity,
    needsTravelSupport,
    needsAccommodation,
    dietaryRequirements,
    laptopAccess,
    canAttendBootcamp,
    canAttendAllDays,
    emergencyContact,
    howHeard,
    codeOfConductAgreed,
    accuracyAgreed,
    mediaConsent,
    followUpAgreed,
    status,
    scores,
    flags
  };
};

/**
 * Intelligent Import Diffing
 * Compares incoming rows with existing database of applicants.
 * Detects duplicates by Email, Student ID, Phone, or Timestamp+Name.
 */
export const diffImportData = (
  incomingApplicants: Applicant[],
  existingApplicants: Applicant[]
) => {
  const existingHashMap = new Map<string, Applicant>();
  const existingEmailMap = new Map<string, Applicant>();
  const existingPhoneMap = new Map<string, Applicant>();
  const existingStudentIdMap = new Map<string, Applicant>();

  existingApplicants.forEach((app) => {
    if (app.importHash) existingHashMap.set(app.importHash, app);
    if (app.email) existingEmailMap.set(normalizeKey(app.email), app);
    if (app.phone && app.phone.length > 5) existingPhoneMap.set(normalizeKey(app.phone), app);
    if (app.studentId && app.studentId.length > 3) existingStudentIdMap.set(normalizeKey(app.studentId), app);
  });

  const newApplicants: Applicant[] = [];
  const duplicates: {
    applicant: Applicant;
    existingMatch: Applicant;
    matchedBy: string;
  }[] = [];

  incomingApplicants.forEach((app) => {
    let matched: Applicant | undefined;
    let matchedBy = '';

    const normEmail = normalizeKey(app.email);
    const normPhone = normalizeKey(app.phone);
    const normStudentId = normalizeKey(app.studentId);

    if (app.importHash && existingHashMap.has(app.importHash)) {
      matched = existingHashMap.get(app.importHash);
      matchedBy = 'Unique Record Hash';
    } else if (normEmail && existingEmailMap.has(normEmail)) {
      matched = existingEmailMap.get(normEmail);
      matchedBy = `Email (${app.email})`;
    } else if (normStudentId && normStudentId.length > 3 && existingStudentIdMap.has(normStudentId)) {
      matched = existingStudentIdMap.get(normStudentId);
      matchedBy = `Student ID (${app.studentId})`;
    } else if (normPhone && normPhone.length > 5 && existingPhoneMap.has(normPhone)) {
      matched = existingPhoneMap.get(normPhone);
      matchedBy = `Phone Number (${app.phone})`;
    }

    if (matched) {
      duplicates.push({ applicant: app, existingMatch: matched, matchedBy });
    } else {
      newApplicants.push(app);
      // add to maps so we also prevent duplicates WITHIN the same imported file
      if (app.importHash) existingHashMap.set(app.importHash, app);
      if (normEmail) existingEmailMap.set(normEmail, app);
      if (normPhone && normPhone.length > 5) existingPhoneMap.set(normPhone, app);
      if (normStudentId && normStudentId.length > 3) existingStudentIdMap.set(normStudentId, app);
    }
  });

  return {
    newApplicants,
    duplicates,
    totalIncoming: incomingApplicants.length
  };
};
