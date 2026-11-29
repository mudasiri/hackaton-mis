import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rawDataPath = path.join(__dirname, '..', '..', 'client', 'src', 'data', 'rawCsvData.ts');
const targetSeedPath = path.join(__dirname, '..', 'data', 'seed_applicants.json');

// Ensure data folder exists
const dataDir = path.dirname(targetSeedPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const fileContent = fs.readFileSync(rawDataPath, 'utf-8');

// Extract CSV text inside the backticks
const match = fileContent.match(/export const RAW_SAMPLE_CSV = `([\s\S]*?)`;/);
if (!match) {
  console.error('Could not find RAW_SAMPLE_CSV in rawCsvData.ts');
  process.exit(1);
}

const csvText = match[1];

// Robust CSV Parser
function parseCSV(text) {
  const clean = text.replace(/^\uFEFF/, '').trim();
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let insideQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const nextChar = clean[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentField);
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') i++;
      currentRow.push(currentField);
      currentField = '';
      if (currentRow.length > 0 && currentRow.some(f => f.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.trim());
  const data = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const record = {};
    for (let c = 0; c < headers.length; c++) {
      record[headers[c]] = row[c] !== undefined ? row[c].trim() : '';
    }
    data.push(record);
  }
  return data;
}

function clean(val) {
  return val ? String(val).trim() : '';
}

function normalizeKey(str) {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function autoScore(problem, solution, skills, rating, hasExp, hasFemale, isTeam) {
  let pScore = Math.min(25, Math.max(8, 12 + (problem.length > 250 ? 8 : 4) + (/tamale|farmer|water|waste|plastic|women/i.test(problem) ? 5 : 0)));
  let sScore = Math.min(25, Math.max(8, 12 + (solution.length > 250 ? 7 : 3) + (/app|mobile|ussd|recycle|briquette|ai|platform/i.test(solution) ? 6 : 0)));
  let tScore = Math.min(20, Math.max(6, 8 + (skills.length * 2) + (isTeam ? 4 : 0) + (hasFemale ? 3 : 0)));
  let fScore = Math.min(15, Math.max(4, 7 + (hasExp ? 5 : 2)));
  let trScore = Math.min(15, Math.max(5, 10 + (pScore > 18 ? 4 : 1)));
  const total = pScore + sScore + tScore + fScore + trScore;
  return {
    problemClarity: pScore,
    innovation: sScore,
    teamSkills: tScore,
    feasibility: fScore,
    trackAlignment: trScore,
    total
  };
}

const records = parseCSV(csvText);

const applicants = records.map((r, idx) => {
  const isTeam = clean(r['How are you applying?']).toLowerCase().includes('team');
  const fullName = isTeam ? clean(r['Team lead full name (as on student ID)']) : clean(r['Your full name (as on student ID)']);
  const gender = isTeam ? clean(r['Team lead gender']) : clean(r['Your gender']);
  const phone = isTeam ? clean(r['Team lead phone number (WhatsApp preferred)']) : clean(r['Your phone number (WhatsApp preferred)']);
  const email = isTeam ? clean(r['Team lead email address']) : clean(r['Your email address']);
  const institution = isTeam ? clean(r['Team lead institution (full name)']) : clean(r['Your institution (full name)']);
  const programme = isTeam ? clean(r['Programme of study 2']) : clean(r['Programme of study']);
  const level = isTeam ? clean(r['Current level of study 2']) : clean(r['Current level of study']);
  const studentId = isTeam ? clean(r['Student ID / index number 2']) : clean(r['Student ID / index number']);

  const memberCount = isTeam ? (parseInt(r['How many members are in your team, including you?'], 10) || 2) : 1;
  const members = [];

  if (isTeam) {
    // Member 1 (Lead)
    members.push({
      name: fullName,
      gender,
      is18Plus: clean(r['Is the team lead 18 years or older?']).toLowerCase().includes('yes'),
      phone,
      email,
      institution,
      programme,
      level,
      role: 'Team Lead'
    });

    // Up to member 5
    for (let m = 2; m <= 5; m++) {
      const mName = clean(r[`Member ${m} full name`]);
      if (mName) {
        members.push({
          name: mName,
          gender: clean(r[`Member ${m} gender`]),
          is18Plus: clean(r[`Is member ${m} 18 years or older?`]).toLowerCase().includes('yes'),
          phone: clean(r[`Member ${m} phone number`]),
          email: clean(r[`Member ${m} email address`]),
          institution: clean(r[`Member ${m} institution (full name)`]) || institution,
          programme: clean(r[`Member ${m} programme of study`]) || programme,
          level: clean(r[`Member ${m} current level of study`]) || level,
          role: clean(r[`Member ${m}'s main role/strength in the team`]) || 'Member'
        });
      }
    }
  }

  const problem = clean(r['Describe a real problem in your community or region related to your chosen track. Who is affected and why does it matter?']);
  const solution = clean(r['How might digital tools or green solutions help address this problem?']);
  const skills = clean(r['Which skills do you (or your team) bring? Select all that apply.']).split(',').map(s => s.trim()).filter(Boolean);
  const digitalRating = parseInt(r['How would you rate your current digital skills?'], 10) || 2;
  const hasExperience = clean(r['Have you (or any team member) taken part in a hackathon, innovation challenge or business-plan competition before?']).toLowerCase().includes('yes');
  const hasFemale = isTeam ? clean(r['Does your team include at least one female member?']).toLowerCase().includes('yes') || /female/i.test(gender) : /female/i.test(gender);

  const scores = autoScore(problem, solution, skills, digitalRating, hasExperience, hasFemale, isTeam);

  let status = 'Under Review';
  if (scores.total >= 72) status = 'Selected / Finalist';
  else if (scores.total >= 60) status = 'Shortlisted';
  else if (scores.total >= 50) status = 'Eligible';

  return {
    id: `app-${idx + 1}-${normalizeKey(fullName || 'applicant')}`,
    importHash: normalizeKey(`${email}-${phone}`),
    timestamp: clean(r['Timestamp']) || new Date().toISOString(),
    consent: clean(r['I have read the privacy notice above and agree that my information may be used for the purposes described.']).toLowerCase().includes('agree'),
    applyType: isTeam ? 'team' : 'individual',
    teamName: isTeam ? clean(r['Team name']) : undefined,
    fullName: fullName || `Participant ${idx + 1}`,
    gender: gender || 'Not specified',
    is18Plus: true,
    phone,
    email,
    institution: institution || 'Tertiary Institution',
    institutionType: clean(r['Type of institution']),
    region: clean(r['Region where the institution/campus is located']) || 'Northern',
    programme: programme || 'Degree Programme',
    department: clean(r['Department']),
    level: level || 'Level 200',
    studentId: studentId || `ID-${1000 + idx}`,
    memberCount,
    members,
    hasFemaleMember: hasFemale,
    acceptAddedMembers: clean(r['To keep teams balanced, organisers may add an individual applicant to your team or adjust team size. Do you accept this?']),
    trackFirstChoice: clean(r['Which challenge track is your first choice?']) || 'Climate-Smart Agriculture and Food Systems',
    trackSecondChoice: clean(r['Second choice track']),
    skills,
    digitalSkillRating: digitalRating,
    hadPriorHackathon: hasExperience,
    priorEventName: clean(r['Name of the event(s) and year']),
    priorResult: clean(r['What did you build or propose, and what was the result?']),
    whyJoin: clean(r['Why do you (or your team) want to take part in this hackathon?']),
    communityProblem: problem,
    proposedSolution: solution,
    postHackathonGoals: clean(r['What do you hope to do after the hackathon (e.g. internship, start a business, continue the project)?']).split(',').map(s => s.trim()).filter(Boolean),
    firstInFamilyTertiary: clean(r['Are you the first person in your immediate family to attend a tertiary institution?']).toLowerCase().includes('yes'),
    communityType: clean(r['Which best describes the community you grew up in?']) || 'Urban',
    needsDisabilitySupport: clean(r['Would you (or any team member) need disability-related support or a reasonable accommodation to take part fully?']).toLowerCase().includes('yes'),
    travelCity: clean(r['Town/city you will travel from']) || 'Tamale',
    needsTravelSupport: clean(r['Will you (or your team) need travel support to Tamale?']).toLowerCase().includes('yes'),
    needsAccommodation: clean(r['Will you (or your team) need accommodation in Tamale for the event?']).toLowerCase().includes('yes'),
    dietaryRequirements: clean(r['Dietary requirements']) || 'Standard Catering',
    laptopAccess: clean(r['Do you (and each team member) have access to a laptop you can bring?']) || 'Yes',
    status,
    scores,
    flags: []
  };
});

const payload = {
  applicants,
  checkInMap: { day1: {}, day2: {}, day3: {} },
  importHistory: [{
    fileName: 'Google_Form_Responses_Initial.csv',
    importDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    totalInFile: applicants.length,
    newImported: applicants.length,
    skippedDuplicates: 0,
    disqualifiedOrFlagged: 2,
    duplicatesList: []
  }]
};

fs.writeFileSync(targetSeedPath, JSON.stringify(payload, null, 2), 'utf-8');
console.log(`Successfully generated seed data for ${applicants.length} applicants at ${targetSeedPath}`);
