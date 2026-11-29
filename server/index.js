import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { db, initDatabase } from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for development and cross-origin clients
app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Initialize DB with seed data if available
const seedFilePath = path.join(__dirname, 'data', 'seed_applicants.json');
let initialSeedData = null;

if (fs.existsSync(seedFilePath)) {
  try {
    const raw = fs.readFileSync(seedFilePath, 'utf-8');
    initialSeedData = JSON.parse(raw);
  } catch (err) {
    console.warn('[Server] Could not parse seed_applicants.json:', err.message);
  }
}

initDatabase(initialSeedData);

// ============================================================================
// API Endpoints
// ============================================================================

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    version: db.getVersion(),
    applicantsCount: db.getApplicants().length
  });
});

// Full state sync endpoint (Supports polling with ?version=X)
app.get('/api/sync', (req, res) => {
  const clientVersion = parseInt(req.query.version, 10) || 0;
  const currentSnapshot = db.getSnapshot();

  if (clientVersion && clientVersion === currentSnapshot.version) {
    // No changes on server
    return res.json({
      changed: false,
      version: currentSnapshot.version
    });
  }

  res.json({
    changed: true,
    version: currentSnapshot.version,
    applicants: currentSnapshot.applicants,
    checkInMap: currentSnapshot.checkInMap,
    importHistory: currentSnapshot.importHistory,
    lastUpdated: currentSnapshot.lastUpdated
  });
});

// Get applicants
app.get('/api/applicants', (req, res) => {
  res.json(db.getApplicants());
});

// Update applicant status
app.patch('/api/applicants/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  const success = db.updateApplicantStatus(id, status);
  if (!success) return res.status(404).json({ error: 'Applicant not found' });
  res.json({ success: true, id, status, version: db.getVersion() });
});

// Update applicant scores
app.patch('/api/applicants/:id/scores', (req, res) => {
  const { id } = req.params;
  const { scores } = req.body;
  if (!scores) return res.status(400).json({ error: 'Scores object is required' });

  const success = db.updateApplicantScores(id, scores);
  if (!success) return res.status(404).json({ error: 'Applicant not found' });
  res.json({ success: true, id, scores, version: db.getVersion() });
});

// Update applicant partial fields
app.patch('/api/applicants/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const success = db.updateApplicant(id, updates);
  if (!success) return res.status(404).json({ error: 'Applicant not found' });
  res.json({ success: true, id, updates, version: db.getVersion() });
});

// Batch update status
app.post('/api/applicants/batch-status', (req, res) => {
  const { ids, status } = req.body;
  if (!Array.isArray(ids) || !status) {
    return res.status(400).json({ error: 'ids array and status string are required' });
  }

  db.batchUpdateStatus(ids, status);
  res.json({ success: true, count: ids.length, status, version: db.getVersion() });
});

// Create custom assembled team
app.post('/api/teams', (req, res) => {
  const teamApplicant = req.body;
  if (!teamApplicant || !teamApplicant.id) {
    return res.status(400).json({ error: 'Valid team applicant object required' });
  }

  const created = db.createTeam(teamApplicant);
  res.status(201).json({ success: true, team: created, version: db.getVersion() });
});

// Assign individual to team
app.post('/api/teams/match', (req, res) => {
  const { individualId, teamId } = req.body;
  if (!individualId || !teamId) {
    return res.status(400).json({ error: 'individualId and teamId are required' });
  }

  db.assignIndividualToTeam(individualId, teamId);
  res.json({ success: true, individualId, teamId, version: db.getVersion() });
});

// Import applicants
app.post('/api/applicants/import', (req, res) => {
  const { incoming, fileName, updateExisting } = req.body;
  if (!Array.isArray(incoming)) {
    return res.status(400).json({ error: 'incoming array of applicants required' });
  }

  const currentApplicants = db.getApplicants();
  const existingMap = new Map();
  currentApplicants.forEach(a => {
    if (a.email) existingMap.set(a.email.toLowerCase().trim(), a);
  });

  const merged = [...currentApplicants];
  let newCount = 0;
  let skippedCount = 0;
  const duplicatesList = [];

  for (const item of incoming) {
    const key = (item.email || '').toLowerCase().trim();
    if (key && existingMap.has(key)) {
      if (updateExisting) {
        const idx = merged.findIndex(a => (a.email || '').toLowerCase().trim() === key);
        if (idx !== -1) merged[idx] = { ...merged[idx], ...item };
        newCount++;
      } else {
        skippedCount++;
        duplicatesList.push({ name: item.fullName, email: item.email, reason: 'Duplicate email' });
      }
    } else {
      merged.push(item);
      newCount++;
    }
  }

  const historyItem = {
    fileName: fileName || 'Uploaded_File.xlsx',
    importDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    totalInFile: incoming.length,
    newImported: newCount,
    skippedDuplicates: skippedCount,
    disqualifiedOrFlagged: 0,
    duplicatesList: duplicatesList.slice(0, 10)
  };

  db.setApplicants(merged, historyItem);
  res.json(historyItem);
});

// ============================================================================
// Check-In API Endpoints
// ============================================================================

// Get checkins
app.get('/api/checkins', (req, res) => {
  res.json(db.getCheckIns());
});

// Toggle check-in for a single participant
app.post('/api/checkins/toggle', (req, res) => {
  const { participantKey, day, notes } = req.body;
  if (!participantKey || !day) {
    return res.status(400).json({ error: 'participantKey and day are required' });
  }

  const entry = db.toggleCheckIn(participantKey, day, notes);
  res.json({ success: true, participantKey, day, entry, version: db.getVersion() });
});

// Batch check-in for a team
app.post('/api/checkins/team', (req, res) => {
  const { applicantId, day, checkedIn } = req.body;
  if (!applicantId || !day || checkedIn === undefined) {
    return res.status(400).json({ error: 'applicantId, day, and checkedIn boolean are required' });
  }

  // Find all members belonging to this applicant
  const applicants = db.getApplicants();
  const target = applicants.find(a => a.id === applicantId);
  const memberKeys = [];

  if (target) {
    if (target.applyType === 'team' && target.members && target.members.length > 0) {
      target.members.forEach(m => {
        const key = `${target.id}__m__${m.name.toLowerCase().trim().replace(/[^a-z0-9]/g, '_')}`;
        memberKeys.push(key);
      });
    } else {
      memberKeys.push(`${target.id}__lead`);
      memberKeys.push(`${target.id}__solo`);
    }
  }

  const updatedDay = db.batchCheckInTeam(applicantId, day, checkedIn, memberKeys);
  res.json({ success: true, applicantId, day, checkedIn, updatedDay, version: db.getVersion() });
});

// Batch check-in for arbitrary keys
app.post('/api/checkins/batch', (req, res) => {
  const { keys, day, checkedIn } = req.body;
  if (!Array.isArray(keys) || !day || checkedIn === undefined) {
    return res.status(400).json({ error: 'keys array, day, and checkedIn are required' });
  }

  const updatedDay = db.batchCheckInAll(keys, day, checkedIn);
  res.json({ success: true, count: keys.length, day, checkedIn, updatedDay, version: db.getVersion() });
});

// Reset check-ins
app.post('/api/checkins/reset', (req, res) => {
  const { day } = req.body;
  const result = db.resetCheckIns(day || null);
  res.json({ success: true, day: day || 'all', result, version: db.getVersion() });
});

// Clear entire database to 0 applicants, empty check-ins, and clear import history
app.post('/api/clear', (req, res) => {
  const cleared = db.clearAll();
  console.log(`[Server] Database wiped clean to 0 applications. New version: ${cleared.version}`);
  res.json({
    success: true,
    message: 'Database cleared to 0 applicants',
    version: cleared.version,
    applicantsCount: 0
  });
});

// Reset database to default Google Form seed dataset or clear
app.post('/api/reset', (req, res) => {
  const { clear, mode } = req.body || {};
  if (clear || mode === 'empty' || mode === 'clear') {
    const cleared = db.clearAll();
    console.log(`[Server] Database wiped clean to 0 applications. New version: ${cleared.version}`);
    return res.json({
      success: true,
      message: 'Database cleared to 0 applicants',
      version: cleared.version,
      applicantsCount: 0
    });
  }

  let seedApplicants = [];
  if (initialSeedData && Array.isArray(initialSeedData.applicants)) {
    seedApplicants = initialSeedData.applicants;
  }
  const resetDb = db.resetToDefault(seedApplicants);
  console.log(`[Server] Database reset to default seed (${seedApplicants.length} applicants). New version: ${resetDb.version}`);
  res.json({ 
    success: true, 
    message: `Database reset to default seed with ${seedApplicants.length} applicants`, 
    version: resetDb.version,
    applicantsCount: seedApplicants.length 
  });
});

// ============================================================================
// Static Assets & Production Serving
// ============================================================================

const clientDistPath = path.join(__dirname, '..', 'client', 'dist');

if (fs.existsSync(clientDistPath)) {
  console.log(`[Server] Serving production static assets from ${clientDistPath}`);
  app.use(express.static(clientDistPath));

  // Catch-all route to support client-side routing
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  console.log(`[Server] client/dist not found. Running in standalone API mode.`);
  app.get('/', (req, res) => {
    res.json({
      message: 'Northern Ghana Innovation Hackathon 2026 MIS Cloud API is running.',
      healthCheck: '/api/health',
      syncEndpoint: '/api/sync'
    });
  });
}

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`=================================================================`);
  console.log(`🚀 Hackathon MIS Cloud Server active on http://0.0.0.0:${PORT}`);
  console.log(`📡 Ready for multi-computer connections and cloud hosting.`);
  console.log(`=================================================================`);
});
