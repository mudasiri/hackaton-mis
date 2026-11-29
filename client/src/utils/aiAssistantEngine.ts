import type { Applicant } from '../types';

export interface AIResponse {
  text: string;
  applicantIds?: string[];
  suggestedPrompts?: string[];
  actionLink?: {
    tab?: string;
    label: string;
  };
}

/**
 * Local AI analytics engine that analyzes the current live applicant database in real-time.
 */
export function generateLocalInsights(query: string, applicants: Applicant[]): AIResponse {
  const q = query.toLowerCase().trim();

  const total = applicants.length;
  if (total === 0) {
    return {
      text: "The applicant database is currently empty. Please import applicants via Excel/CSV or reset to the sample Google Form responses.",
      suggestedPrompts: ["Import Sample Data", "Check Database Status"]
    };
  }

  // 1. TOP SCORERS / HIGHEST SCORES / RANKING
  if (q.includes('top') || q.includes('highest') || q.includes('score') || q.includes('rank') || q.includes('best') || q.includes('lead')) {
    const sorted = [...applicants].sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0));
    const topCountMatch = q.match(/\b(\d+)\b/);
    const limit = topCountMatch ? Math.min(Math.max(parseInt(topCountMatch[1], 10), 1), 10) : 5;
    const topList = sorted.slice(0, limit);

    const avgScore = (applicants.reduce((acc, a) => acc + (a.scores?.total || 0), 0) / total).toFixed(1);
    const above70 = applicants.filter(a => (a.scores?.total || 0) >= 70).length;

    let responseText = `### 🏆 Top ${limit} Ranked Applicants by Rubric Score\n\n`;
    responseText += `* **Average Score Across Cohort:** **${avgScore} / 100**\n`;
    responseText += `* **Scoring $\\ge$ 70 Points:** **${above70} candidates** (${Math.round((above70 / total) * 100)}%)\n\n`;
    responseText += `| Rank | Candidate / Team | Track | Score | Status |\n`;
    responseText += `| :--- | :--- | :--- | :--- | :--- |\n`;

    topList.forEach((app, idx) => {
      const name = app.applyType === 'team' ? `${app.teamName || app.fullName} (Team)` : app.fullName;
      const score = app.scores?.total || 0;
      responseText += `| **#${idx + 1}** | **${name}** | ${app.trackFirstChoice} | **${score}/100** | \`${app.status}\` |\n`;
    });

    responseText += `\n> 💡 **Tip:** Click any candidate badge below to open their detailed scoring rubric, problem statement, and committee review notes.`;

    return {
      text: responseText,
      applicantIds: topList.map(a => a.id),
      suggestedPrompts: [
        "Show shortlisted candidates",
        "Female-led teams in top scores",
        "Logistics needs for top candidates"
      ],
      actionLink: {
        tab: 'scoring',
        label: 'Open Selection & Scoring Room'
      }
    };
  }

  // 2. FEMALE INCLUSION / GENDER DIVERSITY
  if (q.includes('female') || q.includes('gender') || q.includes('women') || q.includes('girl') || q.includes('inclusion') || q.includes('diversity')) {
    const femaleRep = applicants.filter(a => a.hasFemaleMember);
    const femalePct = Math.round((femaleRep.length / total) * 100);
    const individualFemales = applicants.filter(a => a.applyType === 'individual' && a.gender?.toLowerCase() === 'female');
    const femaleLedTeams = applicants.filter(a => a.applyType === 'team' && a.gender?.toLowerCase() === 'female');
    const teamsWithFemales = applicants.filter(a => a.applyType === 'team' && a.hasFemaleMember);
    const ruralApplicants = applicants.filter(a => a.communityType === 'Rural');
    const firstGenTertiary = applicants.filter(a => a.firstInFamilyTertiary);
    const disabilitySupport = applicants.filter(a => a.needsDisabilitySupport);

    let text = `### 👩‍💼 Gender & Social Inclusion (GESI) Analysis\n\n`;
    text += `* **Female Representation Rate:** **${femalePct}%** (${femaleRep.length} of ${total} applications)\n`;
    text += `* **Female Individual Applicants:** **${individualFemales.length}**\n`;
    text += `* **Female-Led Team Applications:** **${femaleLedTeams.length}**\n`;
    text += `* **Teams with at least 1 Female Member:** **${teamsWithFemales.length}**\n\n`;
    text += `#### 🌍 Broader Equity & Inclusion Indicators:\n`;
    text += `* **Rural Background Candidates:** **${ruralApplicants.length}** (${Math.round((ruralApplicants.length / total) * 100)}%)\n`;
    text += `* **First in Family to Attend Tertiary:** **${firstGenTertiary.length}** (${Math.round((firstGenTertiary.length / total) * 100)}%)\n`;
    text += `* **Disability / Special Accommodations Needed:** **${disabilitySupport.length}** candidates\n\n`;

    const topFemales = [...femaleRep].sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0)).slice(0, 4);

    text += `#### High-Performing Female Candidates / Teams:\n`;
    topFemales.forEach(f => {
      text += `* **${f.fullName}** (${f.teamName ? f.teamName + ' • ' : ''}${f.trackFirstChoice}) — Score: **${f.scores?.total || 0}/100**\n`;
    });

    return {
      text,
      applicantIds: topFemales.map(f => f.id),
      suggestedPrompts: [
        "Unassigned female developers",
        "Disability support details",
        "Top candidates from rural communities"
      ],
      actionLink: {
        tab: 'teams',
        label: 'Open Team Balancing Room'
      }
    };
  }

  // 3. LOGISTICS / ACCOMMODATION / TRAVEL / FOOD / DIET / LAPTOPS
  if (q.includes('logistic') || q.includes('hotel') || q.includes('accommodat') || q.includes('travel') || q.includes('diet') || q.includes('food') || q.includes('laptop') || q.includes('bus') || q.includes('transport') || q.includes('budget')) {
    const needAccom = applicants.filter(a => a.needsAccommodation);
    const needTravel = applicants.filter(a => a.needsTravelSupport);
    const totalParticipantsRepresented = applicants.reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || 1) : 1), 0);
    
    // Group travel cities
    const cityCounts: Record<string, number> = {};
    applicants.filter(a => a.needsTravelSupport).forEach(a => {
      const city = a.travelCity?.trim() || 'Unspecified';
      cityCounts[city] = (cityCounts[city] || 0) + 1;
    });

    // Dietary
    const diets: Record<string, number> = {};
    applicants.forEach(a => {
      const d = a.dietaryRequirements?.trim() || 'No Restrictions / Standard';
      diets[d] = (diets[d] || 0) + 1;
    });

    // Laptops
    const ownLaptop = applicants.filter(a => a.laptopAccess?.toLowerCase().includes('own') || a.laptopAccess?.toLowerCase().includes('yes')).length;
    const needLaptopBorrow = applicants.filter(a => a.laptopAccess?.toLowerCase().includes('borrow') || a.laptopAccess?.toLowerCase().includes('need') || a.laptopAccess?.toLowerCase().includes('no')).length;

    let text = `### 🏨 Event Operations & Logistics Intelligence\n\n`;
    text += `* **Total Participants Represented:** **${totalParticipantsRepresented} individuals** across ${total} applications\n`;
    text += `* **Accommodation Headcount in Tamale:** **${needAccom.length} applicants** requested lodging (${Math.round((needAccom.length / total) * 100)}%)\n`;
    text += `* **Travel Grant Support Requests:** **${needTravel.length} applicants**\n\n`;

    text += `#### 🚌 Top Departure Cities for Travel Subsidies:\n`;
    Object.entries(cityCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .forEach(([city, count]) => {
        text += `* **${city}:** ${count} applicant requests\n`;
      });

    text += `\n#### 💻 Equipment Readiness:\n`;
    text += `* **Bringing Own Laptop:** **${ownLaptop}** (${Math.round((ownLaptop / total) * 100)}%)\n`;
    text += `* **Requires Lab / Borrowed Laptop:** **${needLaptopBorrow}** candidates\n\n`;

    text += `#### 🍽️ Dietary Requirements:\n`;
    Object.entries(diets).slice(0, 4).forEach(([diet, count]) => {
      text += `* **${diet}:** ${count} participants\n`;
    });

    return {
      text,
      suggestedPrompts: [
        "Accommodation for Selected Finalists only",
        "Travel grants budget estimate",
        "Disability support requirements"
      ],
      actionLink: {
        tab: 'reports',
        label: 'View Logistics Report'
      }
    };
  }

  // 4. THEMATIC TRACKS & INNOVATION AREAS
  if (q.includes('track') || q.includes('agric') || q.includes('farm') || q.includes('finance') || q.includes('fintech') || q.includes('energy') || q.includes('climate') || q.includes('circular') || q.includes('thematic')) {
    const trackCounts: Record<string, number> = {};
    applicants.forEach(a => {
      const track = a.trackFirstChoice || 'Unassigned';
      trackCounts[track] = (trackCounts[track] || 0) + 1;
    });

    let text = `### 🌱 Thematic Track Breakdown (UNCDF & EU Alignment)\n\n`;
    Object.entries(trackCounts).forEach(([track, count]) => {
      const pct = Math.round((count / total) * 100);
      text += `* **${track}:** **${count} applications** (${pct}%)\n`;
    });

    // Sample top projects per track
    text += `\n#### 💡 Notable Projects by Track:\n`;
    const tracks = Object.keys(trackCounts);
    const notableIds: string[] = [];
    tracks.slice(0, 3).forEach(tr => {
      const topInTrack = applicants.filter(a => a.trackFirstChoice === tr).sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0))[0];
      if (topInTrack) {
        notableIds.push(topInTrack.id);
        text += `* **${tr}:**\n`;
        text += `  * *Lead:* **${topInTrack.fullName}** (${topInTrack.teamName || 'Individual'}) — Score: **${topInTrack.scores?.total || 0} pts**\n`;
        text += `  * *Idea:* "${topInTrack.proposedSolution?.slice(0, 110)}..."\n`;
      }
    });

    return {
      text,
      applicantIds: notableIds,
      suggestedPrompts: [
        "Show Agriculture track finalists",
        "Digital Finance vs Climate Energy comparison",
        "Top scored projects in Circular Economy"
      ],
      actionLink: {
        tab: 'applicants',
        label: 'Filter Directory by Track'
      }
    };
  }

  // 5. INSTITUTIONS & UNIVERSITIES
  if (q.includes('institution') || q.includes('university') || q.includes('uds') || q.includes('tatu') || q.includes('knust') || q.includes('school') || q.includes('campus') || q.includes('college')) {
    const instCounts: Record<string, number> = {};
    applicants.forEach(a => {
      const inst = a.institution?.trim() || 'Other / Not Specified';
      instCounts[inst] = (instCounts[inst] || 0) + 1;
    });

    const sortedInst = Object.entries(instCounts).sort((a, b) => b[1] - a[1]);

    let text = `### 🎓 Institutional Representation Across Northern Ghana\n\n`;
    text += `Applications span across **${sortedInst.length} academic institutions and polytechnics**:\n\n`;

    sortedInst.slice(0, 7).forEach(([inst, count], i) => {
      const pct = Math.round((count / total) * 100);
      text += `${i + 1}. **${inst}**: **${count} applicants** (${pct}%)\n`;
    });

    return {
      text,
      suggestedPrompts: [
        "Show candidates from UDS Tamale",
        "TaTU vs UDS comparison",
        "Non-Tamale regional institutions"
      ],
      actionLink: {
        tab: 'applicants',
        label: 'View Applicant Directory'
      }
    };
  }

  // 6. TEAM MATCHING / BALANCING / UNASSIGNED INDIVIDUALS / SKILLS
  if (q.includes('match') || q.includes('balance') || q.includes('individual') || q.includes('team') || q.includes('coder') || q.includes('developer') || q.includes('programmer') || q.includes('skill')) {
    const individuals = applicants.filter(a => a.applyType === 'individual');
    const teams = applicants.filter(a => a.applyType === 'team');
    const openTeams = teams.filter(t => t.acceptAddedMembers?.toLowerCase().includes('yes'));
    const unassignedIndivs = individuals.filter(i => !i.assignedTeamId);

    // High skill individuals
    const techIndivs = unassignedIndivs.filter(i => 
      (i.digitalSkillRating >= 4) || 
      i.skills.some(s => ['Coding', 'Software', 'Data', 'Web', 'Mobile'].some(kw => s.toLowerCase().includes(kw.toLowerCase())))
    );

    let text = `### 🤝 Team Balancing & Talent Matching Insights\n\n`;
    text += `* **Individual Applicants:** **${individuals.length}**\n`;
    text += `* **Teams Registered:** **${teams.length}** (Average team size: ${(teams.reduce((a, b) => a + (b.memberCount || 1), 0) / (teams.length || 1)).toFixed(1)} members)\n`;
    text += `* **Teams Open to Receiving Members:** **${openTeams.length}** teams\n`;
    text += `* **High-Skill Tech Individuals Available:** **${techIndivs.length}** candidates (Rating 4-5/5 in digital skills)\n\n`;

    text += `#### 🌟 Recommended Individuals Ready for Team Placement:\n`;
    const recIds: string[] = [];
    techIndivs.slice(0, 4).forEach(ind => {
      recIds.push(ind.id);
      text += `* **${ind.fullName}** (${ind.institution}) — Skills: *${ind.skills.slice(0, 3).join(', ')}* (Digital Rating: **${ind.digitalSkillRating}/5**)\n`;
    });

    return {
      text,
      applicantIds: recIds,
      suggestedPrompts: [
        "Show teams needing developers",
        "Female individuals with digital skills",
        "Open Team Balancing Room"
      ],
      actionLink: {
        tab: 'teams',
        label: 'Open Team Matching Room'
      }
    };
  }

  // 7. AUDIT / ANOMALIES / FLAGGED / DISQUALIFIED / DUPLICATES
  if (q.includes('flag') || q.includes('duplicate') || q.includes('anomal') || q.includes('disqualif') || q.includes('underage') || q.includes('audit') || q.includes('eligib')) {
    const flagged = applicants.filter(a => a.flags && a.flags.length > 0);
    const disqualified = applicants.filter(a => a.status === 'Disqualified');
    const underage = applicants.filter(a => a.is18Plus === false);
    const noConsent = applicants.filter(a => !a.consent || !a.accuracyAgreed);

    let text = `### ⚠️ Data Audit & Flagged Applications\n\n`;
    text += `* **Total Flagged Candidates:** **${flagged.length}**\n`;
    text += `* **Disqualified Applications:** **${disqualified.length}**\n`;
    text += `* **Under-18 Flagged:** **${underage.length}**\n`;
    text += `* **Consent or Accuracy Incomplete:** **${noConsent.length}**\n\n`;

    if (flagged.length > 0) {
      text += `#### Flagged Records Breakdown:\n`;
      flagged.slice(0, 5).forEach(f => {
        text += `* **${f.fullName}** — Flag: \`${f.flags.join(', ')}\` (Status: ${f.status})\n`;
      });
    } else {
      text += `✅ *All active applicant records have passed basic compliance checks.*\n`;
    }

    return {
      text,
      applicantIds: flagged.slice(0, 5).map(f => f.id),
      suggestedPrompts: [
        "How does deduplication work in import?",
        "Show disqualified applicants",
        "Verify candidate consent"
      ],
      actionLink: {
        tab: 'applicants',
        label: 'View Flagged Applicants'
      }
    };
  }

  // 8. SELECTION RECOMMENDATION / CUTOFF SIMULATOR / FINALISTS
  if (q.includes('shortlist') || q.includes('finalist') || q.includes('select') || q.includes('cutoff') || q.includes('recommend') || q.includes('threshold')) {
    const finalists = applicants.filter(a => a.status === 'Selected / Finalist');
    const shortlisted = applicants.filter(a => a.status === 'Shortlisted');
    const eligible = applicants.filter(a => a.status === 'Eligible');

    // Simulate 70+ cutoff
    const scoredOver70 = applicants.filter(a => (a.scores?.total || 0) >= 70);
    const femaleIn70 = scoredOver70.filter(a => a.hasFemaleMember).length;

    let text = `### 🎯 Selection Pipeline & Finalist Recommendations\n\n`;
    text += `#### Current Selection Status:\n`;
    text += `* **Selected / Finalists:** **${finalists.length}**\n`;
    text += `* **Shortlisted:** **${shortlisted.length}**\n`;
    text += `* **Eligible / Under Review:** **${eligible.length}**\n\n`;

    text += `#### 💡 Cutoff Simulation at 70+ Points:\n`;
    text += `* **Qualifying Applications:** **${scoredOver70.length}** candidates/teams\n`;
    text += `* **Female Inclusion within this cohort:** **${scoredOver70.length > 0 ? Math.round((femaleIn70 / scoredOver70.length) * 100) : 0}%**\n\n`;

    const topRecommendations = [...applicants]
      .filter(a => a.status !== 'Disqualified' && a.status !== 'Rejected')
      .sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0))
      .slice(0, 5);

    text += `#### Recommended Finalist Candidates:\n`;
    topRecommendations.forEach((app, i) => {
      text += `${i + 1}. **${app.applyType === 'team' ? (app.teamName || app.fullName) : app.fullName}** — Score: **${app.scores?.total || 0} pts** (${app.trackFirstChoice})\n`;
    });

    return {
      text,
      applicantIds: topRecommendations.map(a => a.id),
      suggestedPrompts: [
        "Batch update 70+ scorers to Shortlisted",
        "Export final selection list to Excel",
        "Executive donor report for UNCDF"
      ],
      actionLink: {
        tab: 'scoring',
        label: 'Open Scoring & Selection Room'
      }
    };
  }

  // 8B. CHECK-IN / ATTENDANCE / WHO CAME / WHO DIDN'T
  if (q.includes('checkin') || q.includes('check-in') || q.includes('check in') || q.includes('attendance') || q.includes('who came') || q.includes('who didn') || q.includes('absent') || q.includes('present') || q.includes('arrived')) {
    const finalists = applicants.filter(a => a.status === 'Selected / Finalist');
    const totalHeadcount = finalists.reduce((acc, a) => acc + (a.memberCount || a.members?.length || 1), 0);

    let text = `### 📋 Participant Check-in & Attendance Intelligence\n\n`;
    text += `* **Confirmed Finalist Teams:** **${finalists.filter(a => a.applyType === 'team').length} teams**\n`;
    text += `* **Expected Finalist Headcount:** **${totalHeadcount} participants**\n`;
    text += `* **Tamale Sprint 3-Day Schedule:**\n`;
    text += `  - **Day 1 (3 Dec):** On-site Check-in, Registration, Team Formation & Ideation\n`;
    text += `  - **Day 2 (4 Dec):** Hack Sprint & Mentorship Session\n`;
    text += `  - **Day 3 (5 Dec):** Demo Day, Judging & Grand Awards\n\n`;
    text += `> 💡 Use the new **Check-in & Attendance** tab to manage real-time registrations, toggle check-in status per day, flag absentees for immediate phone follow-up, and download official multi-day attendance reports in Excel.\n`;

    return {
      text,
      applicantIds: finalists.slice(0, 5).map(a => a.id),
      suggestedPrompts: [
        "Open Participant Check-in Desk",
        "Export Attendance Report (.xlsx)",
        "Logistics & Accommodation Headcount"
      ],
      actionLink: {
        tab: 'checkin',
        label: 'Open Check-in & Attendance Desk'
      }
    };
  }

  // 9. SEARCH FOR SPECIFIC PERSON OR KEYWORD
  const matched = applicants.filter(a => 
    a.fullName.toLowerCase().includes(q) || 
    (a.teamName && a.teamName.toLowerCase().includes(q)) ||
    a.email.toLowerCase().includes(q) ||
    a.institution.toLowerCase().includes(q) ||
    a.skills.some(s => s.toLowerCase().includes(q))
  );

  if (matched.length > 0 && q.length > 2) {
    let text = `### 🔍 Search Results for "${query}"\n\n`;
    text += `Found **${matched.length} matching candidate(s)** in the database:\n\n`;

    matched.slice(0, 6).forEach((app, idx) => {
      text += `* **${app.fullName}** ${app.teamName ? `(*${app.teamName}*)` : ''}\n`;
      text += `  * Institution: ${app.institution} | Level: ${app.level}\n`;
      text += `  * Track: ${app.trackFirstChoice} | Status: \`${app.status}\` | Score: **${app.scores?.total || 0} pts**\n`;
    });

    return {
      text,
      applicantIds: matched.slice(0, 6).map(a => a.id),
      suggestedPrompts: [
        "Show top 5 ranked applicants",
        "Executive MIS Summary",
        "Team matching options"
      ],
      actionLink: {
        tab: 'applicants',
        label: 'Filter in Directory'
      }
    };
  }

  // 10. DEFAULT / GENERAL EXECUTIVE OVERVIEW
  const shortlistedCount = applicants.filter(a => a.status === 'Shortlisted').length;
  const finalistsCount = applicants.filter(a => a.status === 'Selected / Finalist').length;
  const femaleRepCount = applicants.filter(a => a.hasFemaleMember).length;
  const femalePct = Math.round((femaleRepCount / total) * 100);
  const avgTotal = (applicants.reduce((acc, a) => acc + (a.scores?.total || 0), 0) / total).toFixed(1);
  const needAccom = applicants.filter(a => a.needsAccommodation).length;

  let text = `### 📊 Executive MIS Overview & Insights\n\n`;
  text += `Northern Ghana Innovation Hackathon 2026 Management System Summary:\n\n`;
  text += `* **Total Candidate Dossiers:** **${total}** (Teams & Individuals)\n`;
  text += `* **Selected Finalists:** **${finalistsCount}**\n`;
  text += `* **Shortlisted Candidates:** **${shortlistedCount}**\n`;
  text += `* **Average Evaluation Score:** **${avgTotal} / 100**\n`;
  text += `* **Female Participation:** **${femalePct}%**\n`;
  text += `* **Tamale Accommodation Needed:** **${needAccom}** candidates\n\n`;
  text += `What would you like me to analyze further? Pick one of the suggested prompts below or ask any question about scores, logistics, tracks, or candidate profiles.`;

  return {
    text,
    suggestedPrompts: [
      "🏆 Show top 5 ranked applicants",
      "👩‍💼 Female leadership & inclusion",
      "🏨 Accommodation & travel needs",
      "🤝 Unmatched tech talent for teams",
      "🌱 Agriculture vs FinTech track breakdown",
      "⚠️ Flagged applications & audit"
    ]
  };
}

/**
 * Optional Gemini API caller when an API key is provided in settings.
 */
export async function queryGeminiAPI(
  apiKey: string,
  userPrompt: string,
  applicants: Applicant[],
  chatHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = []
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  // Build a concise data summary so Gemini has deep grounded context of the hackathon database
  const total = applicants.length;
  const femaleCount = applicants.filter(a => a.hasFemaleMember).length;
  const finalists = applicants.filter(a => a.status === 'Selected / Finalist').length;
  const shortlisted = applicants.filter(a => a.status === 'Shortlisted').length;
  const needAccom = applicants.filter(a => a.needsAccommodation).length;
  const needTravel = applicants.filter(a => a.needsTravelSupport).length;

  const topScorers = [...applicants]
    .sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0))
    .slice(0, 10)
    .map(a => ({
      name: a.fullName,
      team: a.teamName || 'Individual',
      track: a.trackFirstChoice,
      score: a.scores?.total || 0,
      gender: a.gender,
      institution: a.institution,
      status: a.status,
      solution: a.proposedSolution?.slice(0, 100)
    }));

  const systemContext = `
You are the AI Intelligence Advisor for the Northern Ghana Innovation Hackathon 2026 (supported by EU, UNCDF, and UDS in Tamale, Ghana).
You assist the Steering Committee, evaluators, and logistics managers.

Current Live Application State:
- Total Applications: ${total}
- Female Inclusion: ${Math.round((femaleCount / total) * 100)}% (${femaleCount}/${total})
- Selected Finalists: ${finalists}
- Shortlisted: ${shortlisted}
- Accommodation Requests: ${needAccom}
- Travel Subsidy Requests: ${needTravel}

Top Ranked Candidates:
${JSON.stringify(topScorers, null, 2)}

Provide clear, professional, structured, data-grounded insights. Use markdown tables, bold highlights, and actionable recommendations.
`;

  const contents = [
    {
      role: 'user',
      parts: [{ text: `[System Context: ${systemContext}]\n\nUser Question: ${userPrompt}` }]
    }
  ];

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const textOutput = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textOutput) {
    throw new Error('No response returned from Gemini API.');
  }

  return textOutput;
}
