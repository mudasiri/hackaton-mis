import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let inMemoryDb = {
  applicants: [],
  checkInMap: { day1: {}, day2: {}, day3: {} },
  importHistory: [],
  version: 1,
  lastUpdated: new Date().toISOString()
};

/**
 * Persists the in-memory database to disk atomically
 */
function persistToDisk() {
  inMemoryDb.version = (inMemoryDb.version || 0) + 1;
  inMemoryDb.lastUpdated = new Date().toISOString();

  const tempFile = `${DB_FILE}.tmp`;
  try {
    fs.writeFileSync(tempFile, JSON.stringify(inMemoryDb, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
  } catch (err) {
    console.error('Failed to write database to disk:', err);
  }
}

/**
 * Initializes the database, loading existing data or seeding from baseline
 */
export function initDatabase(initialSeedData = null) {
  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && Array.isArray(parsed.applicants)) {
        inMemoryDb = {
          applicants: parsed.applicants || [],
          checkInMap: parsed.checkInMap || { day1: {}, day2: {}, day3: {} },
          importHistory: parsed.importHistory || [],
          version: parsed.version || 1,
          lastUpdated: parsed.lastUpdated || new Date().toISOString()
        };
        console.log(`[Database] Loaded ${inMemoryDb.applicants.length} applicants from ${DB_FILE} (Version ${inMemoryDb.version})`);
        return;
      }
    } catch (e) {
      console.error('[Database] Failed to read database.json, resetting to seed:', e);
    }
  }

  // If no file exists or invalid, seed with initial data
  if (initialSeedData) {
    inMemoryDb = {
      applicants: initialSeedData.applicants || [],
      checkInMap: initialSeedData.checkInMap || { day1: {}, day2: {}, day3: {} },
      importHistory: initialSeedData.importHistory || [{
        fileName: 'Google_Form_Responses_Initial.csv',
        importDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        totalInFile: (initialSeedData.applicants || []).length,
        newImported: (initialSeedData.applicants || []).length,
        skippedDuplicates: 0,
        disqualifiedOrFlagged: 2,
        duplicatesList: []
      }],
      version: 1,
      lastUpdated: new Date().toISOString()
    };
    persistToDisk();
    console.log(`[Database] Initialized new database with ${inMemoryDb.applicants.length} seed applicants.`);
  }
}

export const db = {
  getSnapshot() {
    return { ...inMemoryDb };
  },

  getVersion() {
    return inMemoryDb.version;
  },

  getApplicants() {
    return inMemoryDb.applicants;
  },

  setApplicants(newApplicants, newImportHistoryItem = null) {
    inMemoryDb.applicants = newApplicants;
    if (newImportHistoryItem) {
      inMemoryDb.importHistory = [newImportHistoryItem, ...inMemoryDb.importHistory];
    }
    persistToDisk();
    return inMemoryDb.applicants;
  },

  updateApplicantStatus(id, status) {
    let found = false;
    inMemoryDb.applicants = inMemoryDb.applicants.map((a) => {
      if (a.id === id) {
        found = true;
        return { ...a, status };
      }
      return a;
    });
    if (found) persistToDisk();
    return found;
  },

  updateApplicantScores(id, scores) {
    let found = false;
    inMemoryDb.applicants = inMemoryDb.applicants.map((a) => {
      if (a.id === id) {
        found = true;
        return { ...a, scores };
      }
      return a;
    });
    if (found) persistToDisk();
    return found;
  },

  updateApplicant(id, updates) {
    let found = false;
    inMemoryDb.applicants = inMemoryDb.applicants.map((a) => {
      if (a.id === id) {
        found = true;
        return { ...a, ...updates };
      }
      return a;
    });
    if (found) persistToDisk();
    return found;
  },

  batchUpdateStatus(ids, status) {
    const idSet = new Set(ids);
    inMemoryDb.applicants = inMemoryDb.applicants.map((a) => {
      if (idSet.has(a.id)) {
        return { ...a, status };
      }
      return a;
    });
    persistToDisk();
    return true;
  },

  createTeam(teamApplicant) {
    inMemoryDb.applicants = [teamApplicant, ...inMemoryDb.applicants];
    persistToDisk();
    return teamApplicant;
  },

  assignIndividualToTeam(individualId, teamId) {
    inMemoryDb.applicants = inMemoryDb.applicants.map((a) => {
      if (a.id === individualId) {
        return { ...a, assignedTeamId: teamId };
      }
      return a;
    });
    persistToDisk();
    return true;
  },

  getCheckIns() {
    return inMemoryDb.checkInMap;
  },

  toggleCheckIn(participantKey, day, notes = undefined) {
    const dayData = inMemoryDb.checkInMap[day] || {};
    const current = dayData[participantKey];
    const nextState = !current?.checkedIn;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    inMemoryDb.checkInMap[day] = {
      ...dayData,
      [participantKey]: {
        checkedIn: nextState,
        checkedInAt: nextState ? nowTime : undefined,
        notes: notes !== undefined ? notes : current?.notes
      }
    };
    persistToDisk();
    return inMemoryDb.checkInMap[day][participantKey];
  },

  batchCheckInTeam(applicantId, day, checkedIn, memberKeys = []) {
    const dayData = { ...(inMemoryDb.checkInMap[day] || {}) };
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    for (const key of memberKeys) {
      dayData[key] = {
        checkedIn,
        checkedInAt: checkedIn ? nowTime : undefined,
        notes: dayData[key]?.notes
      };
    }
    inMemoryDb.checkInMap[day] = dayData;
    persistToDisk();
    return inMemoryDb.checkInMap[day];
  },

  batchCheckInAll(keys, day, checkedIn) {
    const dayData = { ...(inMemoryDb.checkInMap[day] || {}) };
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    for (const key of keys) {
      dayData[key] = {
        checkedIn,
        checkedInAt: checkedIn ? nowTime : undefined,
        notes: dayData[key]?.notes
      };
    }
    inMemoryDb.checkInMap[day] = dayData;
    persistToDisk();
    return inMemoryDb.checkInMap[day];
  },

  resetCheckIns(day = null) {
    if (day) {
      inMemoryDb.checkInMap[day] = {};
    } else {
      inMemoryDb.checkInMap = { day1: {}, day2: {}, day3: {} };
    }
    persistToDisk();
    return inMemoryDb.checkInMap;
  },

  clearAll() {
    inMemoryDb = {
      applicants: [],
      checkInMap: { day1: {}, day2: {}, day3: {} },
      importHistory: [],
      version: (inMemoryDb.version || 0) + 1,
      lastUpdated: new Date().toISOString()
    };
    persistToDisk();
    return inMemoryDb;
  },

  resetToDefault(seedApplicants) {
    inMemoryDb = {
      applicants: seedApplicants || [],
      checkInMap: { day1: {}, day2: {}, day3: {} },
      importHistory: [{
        fileName: 'Google_Form_Responses_Initial.csv',
        importDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        totalInFile: (seedApplicants || []).length,
        newImported: (seedApplicants || []).length,
        skippedDuplicates: 0,
        disqualifiedOrFlagged: 2,
        duplicatesList: []
      }],
      version: (inMemoryDb.version || 0) + 1,
      lastUpdated: new Date().toISOString()
    };
    persistToDisk();
    return inMemoryDb;
  }
};
