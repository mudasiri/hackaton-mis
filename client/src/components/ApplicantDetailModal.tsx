import React, { useState } from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  X, 
  Award, 
  User, 
  Users, 
  MapPin, 
  CheckCircle, 
  AlertTriangle, 
  BookOpen, 
  Lightbulb, 
  Target, 
  Phone, 
  Mail, 
  GraduationCap, 
  HeartHandshake, 
  Laptop, 
  Car, 
  Home, 
  Save
} from 'lucide-react';
import type { ApplicationStatus } from '../types';

export const ApplicantDetailModal: React.FC = () => {
  const { selectedApplicant, setSelectedApplicantId, updateScores, updateStatus } = useHackathon();

  if (!selectedApplicant) return null;

  // Local state for score sliders
  const [problemScore, setProblemScore] = useState(selectedApplicant.scores?.problemClarity || 15);
  const [innovationScore, setInnovationScore] = useState(selectedApplicant.scores?.innovation || 15);
  const [teamScore, setTeamScore] = useState(selectedApplicant.scores?.teamSkills || 12);
  const [feasibilityScore, setFeasibilityScore] = useState(selectedApplicant.scores?.feasibility || 10);
  const [trackScore, setTrackScore] = useState(selectedApplicant.scores?.trackAlignment || 10);
  const [notes, setNotes] = useState(selectedApplicant.scores?.notes || '');
  const [activeTab, setActiveTab] = useState<'proposal' | 'team' | 'logistics' | 'evaluation'>('proposal');

  const totalScore = problemScore + innovationScore + teamScore + feasibilityScore + trackScore;

  const handleSaveEvaluation = () => {
    updateScores(selectedApplicant.id, {
      problemClarity: problemScore,
      innovation: innovationScore,
      teamSkills: teamScore,
      feasibility: feasibilityScore,
      trackAlignment: trackScore,
      total: totalScore,
      notes,
      evaluatedBy: 'Selection Committee',
      evaluatedAt: new Date().toISOString()
    });
    alert('Evaluation and scoring rubric saved successfully!');
  };

  return (
    <div className="modal-backdrop">
      <div className="detail-drawer">
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="flex items-center gap-3">
            <div className={`drawer-avatar ${selectedApplicant.applyType}`}>
              {selectedApplicant.applyType === 'team' ? <Users className="w-6 h-6" /> : <User className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">
                  {selectedApplicant.teamName || selectedApplicant.fullName}
                </h2>
                <span className={`status-badge-lg ${selectedApplicant.status.toLowerCase().replace(/[^a-z]/g, '-')}`}>
                  {selectedApplicant.status}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {selectedApplicant.institution} • {selectedApplicant.region} Region • Track: {selectedApplicant.trackFirstChoice}
              </p>
            </div>
          </div>

          <button 
            type="button" 
            onClick={() => setSelectedApplicantId(null)}
            className="drawer-close-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Nav Tabs */}
        <div className="drawer-tabs">
          <button 
            className={`drawer-tab ${activeTab === 'proposal' ? 'active' : ''}`}
            onClick={() => setActiveTab('proposal')}
          >
            <Lightbulb className="w-4 h-4 mr-1.5 inline" />
            Project Proposal & Motivation
          </button>
          {selectedApplicant.applyType === 'team' && (
            <button 
              className={`drawer-tab ${activeTab === 'team' ? 'active' : ''}`}
              onClick={() => setActiveTab('team')}
            >
              <Users className="w-4 h-4 mr-1.5 inline" />
              Team Roster ({selectedApplicant.members?.length || selectedApplicant.memberCount})
            </button>
          )}
          <button 
            className={`drawer-tab ${activeTab === 'evaluation' ? 'active' : ''}`}
            onClick={() => setActiveTab('evaluation')}
          >
            <Award className="w-4 h-4 mr-1.5 inline" />
            Evaluation Rubric ({totalScore}/100)
          </button>
          <button 
            className={`drawer-tab ${activeTab === 'logistics' ? 'active' : ''}`}
            onClick={() => setActiveTab('logistics')}
          >
            <MapPin className="w-4 h-4 mr-1.5 inline" />
            Logistics & Support
          </button>
        </div>

        {/* Modal Body */}
        <div className="drawer-body">
          {/* TAB 1: PROPOSAL */}
          {activeTab === 'proposal' && (
            <div className="space-y-6">
              {/* Proposal Cards */}
              <div className="detail-section-card">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-2">
                  <Lightbulb className="w-5 h-5" />
                  <h3>Proposed Solution & Innovation</h3>
                </div>
                <div className="narrative-box">
                  {selectedApplicant.proposedSolution || 'No solution description provided.'}
                </div>
              </div>

              <div className="detail-section-card">
                <div className="flex items-center gap-2 text-rose-400 font-semibold mb-2">
                  <Target className="w-5 h-5" />
                  <h3>Community Problem Statement</h3>
                </div>
                <div className="narrative-box">
                  {selectedApplicant.communityProblem || 'No problem statement provided.'}
                </div>
              </div>

              <div className="detail-section-card">
                <div className="flex items-center gap-2 text-blue-400 font-semibold mb-2">
                  <BookOpen className="w-5 h-5" />
                  <h3>Why Participate & Post-Hackathon Goals</h3>
                </div>
                <div className="narrative-box mb-3">
                  <strong>Motivation:</strong> {selectedApplicant.whyJoin || 'Not provided'}
                </div>
                <div>
                  <strong className="text-xs text-slate-400 block mb-1">Post-Hackathon Goals:</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedApplicant.postHackathonGoals?.map((goal, i) => (
                      <span key={i} className="skill-tag">{goal}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Prior Experience Box */}
              {selectedApplicant.hadPriorHackathon && (
                <div className="detail-section-card bg-amber-950/20 border-amber-800/40">
                  <div className="flex items-center gap-2 text-amber-400 font-semibold mb-2">
                    <Award className="w-5 h-5" />
                    <h3>Prior Hackathon & Innovation Experience</h3>
                  </div>
                  <p className="text-sm text-slate-200">
                    <strong>Event:</strong> {selectedApplicant.priorEventName || 'Not specified'}
                  </p>
                  <p className="text-sm text-slate-300 mt-1">
                    <strong>Result / Prototype:</strong> {selectedApplicant.priorResult || 'N/A'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: TEAM ROSTER */}
          {activeTab === 'team' && (
            <div className="space-y-4">
              <div className="detail-section-card">
                <h3 className="font-semibold text-slate-200 mb-2">Team Formation & Composition</h3>
                <p className="text-xs text-slate-400 mb-1"><strong>How formed:</strong> {selectedApplicant.teamFormedHow || 'Classmates / Friends'}</p>
                <p className="text-xs text-slate-400 mb-3"><strong>Member contributions:</strong> {selectedApplicant.memberContributions || 'N/A'}</p>
                <p className="text-xs text-emerald-400 font-medium">
                  {selectedApplicant.hasFemaleMember ? '✓ Includes female team representation' : '⚠ All-male team (Organizers may match a female individual)'}
                </p>
                <p className="text-xs text-slate-400">
                  Accept adding individual members: <strong>{selectedApplicant.acceptAddedMembers || 'Yes'}</strong>
                </p>
              </div>

              <div className="members-table-wrap">
                <table className="custom-table text-xs">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Full Name</th>
                      <th>Gender</th>
                      <th>Role / Strength</th>
                      <th>Programme & Level</th>
                      <th>Contact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedApplicant.members?.map((m, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td className="font-medium text-slate-200">{m.name}</td>
                        <td>{m.gender}</td>
                        <td className="text-indigo-300">{m.role}</td>
                        <td>{m.programme || 'Student'} ({m.level || 'Undergrad'})</td>
                        <td>{m.phone} <br /><span className="text-slate-500">{m.email}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: EVALUATION & SCORING */}
          {activeTab === 'evaluation' && (
            <div className="space-y-5">
              <div className="rubric-summary-banner">
                <div>
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">Candidate Evaluation Score</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-emerald-400">{totalScore}</span>
                    <span className="text-slate-400 text-sm">/ 100 points</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => updateStatus(selectedApplicant.id, 'Shortlisted')}
                    className="btn-status-action gold"
                  >
                    Shortlist
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(selectedApplicant.id, 'Selected / Finalist')}
                    className="btn-status-action green"
                  >
                    Select as Finalist
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(selectedApplicant.id, 'Waitlisted')}
                    className="btn-status-action gray"
                  >
                    Waitlist
                  </button>
                </div>
              </div>

              {/* Rubric Criteria Sliders */}
              <div className="detail-section-card space-y-4">
                {/* 1. Problem Clarity */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200">1. Problem Clarity & Northern Ghana Relevance (Max 25)</span>
                    <span className="text-emerald-400 font-bold">{problemScore} / 25 pts</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="25"
                    value={problemScore}
                    onChange={(e) => setProblemScore(Number(e.target.value))}
                    className="rubric-slider"
                  />
                  <span className="text-[11px] text-slate-400 block mt-0.5">Assesses depth of local context, severity of issue, affected target community.</span>
                </div>

                {/* 2. Innovation & Solution */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200">2. Solution Innovation & Technical Feasibility (Max 25)</span>
                    <span className="text-emerald-400 font-bold">{innovationScore} / 25 pts</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="25"
                    value={innovationScore}
                    onChange={(e) => setInnovationScore(Number(e.target.value))}
                    className="rubric-slider"
                  />
                  <span className="text-[11px] text-slate-400 block mt-0.5">Practicality of digital/green tool (USSD, mobile, solar, recycling, etc.)</span>
                </div>

                {/* 3. Team Skills */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200">3. Team Capability, Skills Balance & Diversity (Max 20)</span>
                    <span className="text-emerald-400 font-bold">{teamScore} / 20 pts</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    value={teamScore}
                    onChange={(e) => setTeamScore(Number(e.target.value))}
                    className="rubric-slider"
                  />
                  <span className="text-[11px] text-slate-400 block mt-0.5">Cross-disciplinary skill sets, gender representation, digital literacy level.</span>
                </div>

                {/* 4. Feasibility & Scalability */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200">4. Regional Feasibility & Impact Potential (Max 15)</span>
                    <span className="text-emerald-400 font-bold">{feasibilityScore} / 15 pts</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    value={feasibilityScore}
                    onChange={(e) => setFeasibilityScore(Number(e.target.value))}
                    className="rubric-slider"
                  />
                </div>

                {/* 5. Track Alignment */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200">5. Alignment with Track Theme & UNCDF/EU Mandate (Max 15)</span>
                    <span className="text-emerald-400 font-bold">{trackScore} / 15 pts</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    value={trackScore}
                    onChange={(e) => setTrackScore(Number(e.target.value))}
                    className="rubric-slider"
                  />
                </div>
              </div>

              {/* Reviewer Notes */}
              <div className="detail-section-card">
                <label className="text-xs font-semibold text-slate-200 block mb-1">Reviewer Feedback & Committee Notes:</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter comments on strengths, concerns, recommended team additions, or specific questions for bootcamp..."
                  className="w-full text-xs bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleSaveEvaluation}
                  className="btn-primary"
                >
                  <Save className="w-4 h-4 mr-1.5 inline" />
                  Save Evaluation
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: LOGISTICS & ACCESSIBILITY */}
          {activeTab === 'logistics' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="detail-section-card">
                  <h4 className="text-xs font-semibold text-slate-400 mb-2">Travel & Accommodation</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Traveling from:</span>
                      <span className="font-medium text-slate-200">{selectedApplicant.travelCity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Needs Travel Support:</span>
                      <span className={`font-semibold ${selectedApplicant.needsTravelSupport ? 'text-amber-400' : 'text-slate-400'}`}>
                        {selectedApplicant.needsTravelSupport ? 'Yes (Requested)' : 'No'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Needs Tamale Lodging:</span>
                      <span className={`font-semibold ${selectedApplicant.needsAccommodation ? 'text-amber-400' : 'text-slate-400'}`}>
                        {selectedApplicant.needsAccommodation ? 'Yes (Requested)' : 'No'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Dietary Needs:</span>
                      <span className="font-medium text-slate-200">{selectedApplicant.dietaryRequirements || 'Standard'}</span>
                    </div>
                  </div>
                </div>

                <div className="detail-section-card">
                  <h4 className="text-xs font-semibold text-slate-400 mb-2">Equipment & Availability</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Laptop Access:</span>
                      <span className="font-medium text-slate-200">{selectedApplicant.laptopAccess}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Pre-event Bootcamp:</span>
                      <span className="font-medium text-slate-200">{selectedApplicant.canAttendBootcamp}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">3-Day Full Attendance:</span>
                      <span className={`font-semibold ${selectedApplicant.canAttendAllDays ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {selectedApplicant.canAttendAllDays ? 'Yes, Confirmed' : 'No'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Disability Support Card */}
              {selectedApplicant.needsDisabilitySupport && (
                <div className="detail-section-card bg-purple-950/20 border-purple-800/40">
                  <h4 className="text-xs font-semibold text-purple-300 mb-1">Reasonable Accommodation / Disability Support Requested</h4>
                  <p className="text-xs text-slate-300">
                    <strong>Support Details:</strong> {selectedApplicant.disabilitySupportDetails || 'Support requested'}
                  </p>
                  {selectedApplicant.additionalSupportNotes && (
                    <p className="text-xs text-slate-400 mt-1">
                      <strong>Notes:</strong> {selectedApplicant.additionalSupportNotes}
                    </p>
                  )}
                </div>
              )}

              {/* Emergency Contact */}
              <div className="detail-section-card">
                <h4 className="text-xs font-semibold text-slate-400 mb-1">Emergency Contact</h4>
                <p className="text-xs text-slate-200">{selectedApplicant.emergencyContact || 'Not provided'}</p>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer Status Bar */}
        <div className="drawer-footer">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Change Status:</span>
            <select
              value={selectedApplicant.status}
              onChange={(e) => updateStatus(selectedApplicant.id, e.target.value as ApplicationStatus)}
              className={`status-select ${selectedApplicant.status.toLowerCase().replace(/[^a-z]/g, '-')}`}
            >
              <option value="Under Review">Under Review</option>
              <option value="Eligible">Eligible</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Selected / Finalist">Selected / Finalist</option>
              <option value="Waitlisted">Waitlisted</option>
              <option value="Rejected">Rejected</option>
              <option value="Disqualified">Disqualified</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setSelectedApplicantId(null)}
            className="btn-secondary text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
