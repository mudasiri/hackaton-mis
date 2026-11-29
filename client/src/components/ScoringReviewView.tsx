import React, { useState, useMemo } from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  Award, 
  Sliders, 
  CheckCircle2, 
  Clock, 
  Filter, 
  Download, 
  Eye, 
  Star, 
  Check, 
  ShieldCheck, 
  Users, 
  User,
  ArrowUpDown
} from 'lucide-react';
import type { ApplicationStatus } from '../types';
import { exportApplicantsToExcel, exportSelectedParticipantsToExcel } from '../utils/exporter';

export const ScoringReviewView: React.FC = () => {
  const { applicants, updateStatus, setSelectedApplicantId, batchUpdateStatus } = useHackathon();

  const [cutoffScore, setCutoffScore] = useState<number>(70);
  const [trackFilter, setTrackFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const scoredApplicants = useMemo(() => {
    return [...applicants]
      .filter((app) => {
        if (trackFilter !== 'all' && !app.trackFirstChoice.toLowerCase().includes(trackFilter.toLowerCase())) {
          return false;
        }
        if (statusFilter !== 'all' && app.status !== statusFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0));
  }, [applicants, trackFilter, statusFilter]);

  const aboveCutoffCount = applicants.filter(a => (a.scores?.total || 0) >= cutoffScore).length;

  const handleSelectAboveCutoff = (status: ApplicationStatus) => {
    const qualifiedIds = applicants
      .filter(a => (a.scores?.total || 0) >= cutoffScore && a.status !== 'Disqualified')
      .map(a => a.id);
    
    if (window.confirm(`Are you sure you want to change status to "${status}" for all ${qualifiedIds.length} applicants scoring ≥ ${cutoffScore}?`)) {
      batchUpdateStatus(qualifiedIds, status);
    }
  };

  return (
    <div className="scoring-view-container">
      {/* Header Row */}
      <div className="section-header-row">
        <div>
          <h1 className="page-title">Selection Room & Scoring Matrix</h1>
          <p className="page-subtitle">
            Ranked leaderboard by multi-criteria evaluation rubric. Adjust cutoff thresholds and finalize selections.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => exportSelectedParticipantsToExcel(applicants)}
            className="btn-accent"
            title="Export all selected finalists and team rosters into Excel"
          >
            <Users className="w-4 h-4 mr-1.5 inline" />
            Export Selected Finalists
          </button>

          <button
            type="button"
            onClick={() => exportApplicantsToExcel(scoredApplicants, 'Scoring_Matrix_Export.xlsx')}
            className="btn-secondary"
          >
            <Download className="w-4 h-4 mr-1.5 inline" />
            Export Leaderboard
          </button>
        </div>
      </div>

      {/* Threshold & Control Panel */}
      <div className="scoring-controls-card content-card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          {/* Threshold Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-emerald-400" />
                Cutoff Score Threshold:
              </span>
              <span className="text-lg font-bold text-emerald-400">{cutoffScore} pts</span>
            </div>
            <input
              type="range"
              min="40"
              max="95"
              value={cutoffScore}
              onChange={(e) => setCutoffScore(Number(e.target.value))}
              className="rubric-slider"
            />
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Low (40)</span>
              <span>Target Cutoff: 70</span>
              <span>Strict (95)</span>
            </div>
          </div>

          {/* Qualified Stat Box */}
          <div className="cutoff-stat-box">
            <div className="text-xs text-slate-400">Candidates Meeting Cutoff (≥ {cutoffScore}):</div>
            <div className="text-2xl font-black text-white mt-1">
              {aboveCutoffCount} <span className="text-sm font-normal text-slate-400">of {applicants.length}</span>
            </div>
            <span className="text-[11px] text-emerald-400">
              {Math.round((aboveCutoffCount / applicants.length) * 100)}% pass rate at this cutoff
            </span>
          </div>

          {/* Fast Bulk Action */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-300">Quick Selection Actions:</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleSelectAboveCutoff('Shortlisted')}
                className="btn-status-action gold flex-1 py-2 text-xs"
              >
                Shortlist Top {aboveCutoffCount}
              </button>
              <button
                type="button"
                onClick={() => handleSelectAboveCutoff('Selected / Finalist')}
                className="btn-status-action green flex-1 py-2 text-xs"
              >
                Select as Finalists
              </button>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex gap-3 pt-4 border-t border-slate-800 mt-4 text-xs">
          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            className="filter-select text-xs"
          >
            <option value="all">All Tracks</option>
            <option value="agriculture">Climate-Smart Agriculture</option>
            <option value="finance">Digital Finance & Markets</option>
            <option value="circular">Circular Economy & Clean Energy</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="Under Review">Under Review</option>
            <option value="Eligible">Eligible</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Selected / Finalist">Selected / Finalist</option>
          </select>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="table-responsive content-card">
        <table className="custom-table text-xs">
          <thead>
            <tr>
              <th className="w-12 text-center">Rank</th>
              <th>Applicant / Team</th>
              <th>Track</th>
              <th className="text-center" title="Problem Clarity (0-25)">Problem (/25)</th>
              <th className="text-center" title="Solution Innovation (0-25)">Innovation (/25)</th>
              <th className="text-center" title="Team Skills (0-20)">Team (/20)</th>
              <th className="text-center" title="Feasibility (0-15)">Feasibility (/15)</th>
              <th className="text-center" title="Track Alignment (0-15)">Track (/15)</th>
              <th className="text-center font-bold text-slate-100">Total Score</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {scoredApplicants.map((app, index) => {
              const meetsCutoff = (app.scores?.total || 0) >= cutoffScore;
              return (
                <tr key={app.id} className={meetsCutoff ? 'highlight-rank-row' : ''}>
                  <td className="text-center font-bold">
                    <span className={`rank-badge ${index < 3 ? 'top-three' : ''}`}>
                      #{index + 1}
                    </span>
                  </td>

                  <td>
                    <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                      {app.teamName || app.fullName}
                      {index < 5 && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {app.applyType === 'team' ? `Team (${app.memberCount} members)` : `Individual (${app.gender})`} • {app.institution.split(',')[0]}
                    </div>
                  </td>

                  <td>
                    <span className="track-tag text-[11px]">
                      {app.trackFirstChoice.split(' ')[0]}
                    </span>
                  </td>

                  <td className="text-center text-slate-300 font-medium">{app.scores?.problemClarity || 0}</td>
                  <td className="text-center text-slate-300 font-medium">{app.scores?.innovation || 0}</td>
                  <td className="text-center text-slate-300 font-medium">{app.scores?.teamSkills || 0}</td>
                  <td className="text-center text-slate-300 font-medium">{app.scores?.feasibility || 0}</td>
                  <td className="text-center text-slate-300 font-medium">{app.scores?.trackAlignment || 0}</td>

                  <td className="text-center">
                    <div className="score-cell justify-center">
                      <span className={`score-value ${meetsCutoff ? 'text-emerald-400' : 'text-slate-300'}`}>
                        {app.scores?.total || 0}
                      </span>
                    </div>
                  </td>

                  <td>
                    <span className={`status-pill ${app.status.toLowerCase().replace(/[^a-z]/g, '-')}`}>
                      {app.status}
                    </span>
                  </td>

                  <td className="text-right">
                    <div className="flex gap-1 justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const next = app.status === 'Selected / Finalist' ? 'Shortlisted' : 'Selected / Finalist';
                          updateStatus(app.id, next);
                        }}
                        className={`action-icon-btn ${app.status === 'Selected / Finalist' ? 'selected' : ''}`}
                        title={app.status === 'Selected / Finalist' ? 'Selected as Finalist' : 'Mark as Finalist'}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedApplicantId(app.id)}
                        className="btn-view"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1 inline" />
                        Evaluate
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
