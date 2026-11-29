import React, { useState } from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  GitMerge, 
  Users, 
  User, 
  UserPlus,
  Plus, 
  CheckCircle, 
  ShieldAlert, 
  Sparkles, 
  ArrowRight,
  MapPin,
  Tag,
  CheckSquare,
  Square
} from 'lucide-react';

export const TeamMatcherModal: React.FC = () => {
  const { applicants, assignIndividualToTeam, setSelectedApplicantId, openCreateTeamWithIndividuals } = useHackathon();

  const [selectedIndividualId, setSelectedIndividualId] = useState<string>('');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [selectedSoloIds, setSelectedSoloIds] = useState<string[]>([]);

  // Individuals who are not yet assigned to a team
  const soloApplicants = applicants.filter(
    (a) => a.applyType === 'individual' && !a.assignedTeamId && a.status !== 'Disqualified'
  );

  // Teams that agreed to accept individual members
  const welcomingTeams = applicants.filter(
    (a) => a.applyType === 'team' && /yes/i.test(a.acceptAddedMembers || 'yes')
  );

  const handleMatch = () => {
    if (!selectedIndividualId || !selectedTeamId) {
      alert('Please select both an individual applicant and a recipient team.');
      return;
    }
    assignIndividualToTeam(selectedIndividualId, selectedTeamId);
    alert('Individual successfully matched into team!');
    setSelectedIndividualId('');
    setSelectedTeamId('');
  };

  const selectedIndividual = applicants.find((a) => a.id === selectedIndividualId);
  const selectedTeam = applicants.find((a) => a.id === selectedTeamId);

  return (
    <div className="team-matcher-container">
      <div className="section-header-row">
        <div>
          <h1 className="page-title">Team Balancing & Individual Matching</h1>
          <p className="page-subtitle">
            Match high-potential individual applicants into existing teams, or select individual candidates to assemble brand new teams and select them as finalists.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => openCreateTeamWithIndividuals(selectedSoloIds)}
            className="btn-primary"
            title="Assemble individual candidates into a new team and select them"
          >
            <UserPlus className="w-4 h-4 mr-1.5 inline" />
            Assemble Team from Individuals
            {selectedSoloIds.length > 0 && ` (${selectedSoloIds.length} selected)`}
          </button>
        </div>
      </div>

      {/* Matcher Working Board */}
      <div className="content-card mb-6">
        <h3 className="font-semibold text-slate-100 text-sm mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          Smart Pairing Workspace
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Solo Applicant Select */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              1. Select Individual Candidate ({soloApplicants.length} available):
            </label>
            <select
              value={selectedIndividualId}
              onChange={(e) => setSelectedIndividualId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="">-- Choose individual applicant --</option>
              {soloApplicants.map((indiv) => (
                <option key={indiv.id} value={indiv.id}>
                  {indiv.fullName} ({indiv.gender}) • {indiv.programme} ({indiv.institution.split(',')[0]}) • Skills: {indiv.skills.slice(0, 2).join(', ')}
                </option>
              ))}
            </select>

            {selectedIndividual && (
              <div className="candidate-preview-box mt-3">
                <div className="font-semibold text-slate-200">{selectedIndividual.fullName}</div>
                <div className="text-xs text-slate-400">{selectedIndividual.programme} • {selectedIndividual.institution}</div>
                <div className="text-xs text-emerald-400 mt-1">Skills: {selectedIndividual.skills.join(', ')}</div>
                <div className="text-xs text-slate-300 mt-1 line-clamp-2">
                  <strong>Idea:</strong> {selectedIndividual.proposedSolution}
                </div>
              </div>
            )}
          </div>

          {/* Team Select */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              2. Select Recipient Team ({welcomingTeams.length} open to new members):
            </label>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- Choose recipient team --</option>
              {welcomingTeams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.teamName} ({team.memberCount} members) • Track: {team.trackFirstChoice.split(' ')[0]} • Female: {team.hasFemaleMember ? 'Yes' : 'No'}
                </option>
              ))}
            </select>

            {selectedTeam && (
              <div className="candidate-preview-box mt-3 border-indigo-800/40">
                <div className="font-semibold text-indigo-300">{selectedTeam.teamName}</div>
                <div className="text-xs text-slate-400">Current size: {selectedTeam.memberCount} members • Lead: {selectedTeam.fullName}</div>
                <div className="text-xs text-slate-300 mt-1">
                  <strong>Acceptance reason:</strong> "{selectedTeam.acceptAddedMembers}"
                </div>
                <div className="text-xs text-amber-400 mt-1">
                  {selectedTeam.hasFemaleMember ? '✓ Already has female member' : '⚠ All male team - Good candidate for gender balance!'}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end mt-4 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={handleMatch}
            disabled={!selectedIndividualId || !selectedTeamId}
            className="btn-primary"
          >
            <GitMerge className="w-4 h-4 mr-1.5 inline" />
            Confirm Team Match & Merge
          </button>
        </div>
      </div>

      {/* Matching Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Teams accepting members */}
        <div className="content-card">
          <h3 className="font-semibold text-slate-100 text-sm mb-3 flex items-center justify-between">
            <span>Teams Open to Balancing</span>
            <span className="badge-pill">{welcomingTeams.length}</span>
          </h3>
          <div className="space-y-3">
            {welcomingTeams.slice(0, 8).map((team) => (
              <div key={team.id} className="team-item-card">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-semibold text-slate-100 text-xs">{team.teamName}</span>
                    <span className="text-[11px] text-slate-400 block">{team.institution.split(',')[0]}</span>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {team.memberCount} members
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-2 line-clamp-1">
                  <strong>Track:</strong> {team.trackFirstChoice}
                </div>
                {/* Grouped Members tags */}
                {team.members && team.members.length > 0 && (
                  <div className="mt-2 pt-1.5 border-t border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block font-semibold mb-1">Grouped Members:</span>
                    <div className="flex flex-wrap gap-1">
                      {team.members.map((m, mIdx) => (
                        <span key={mIdx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-1">
                          <span>{m.name}</span>
                          {m.role?.toLowerCase().includes('lead') && <span className="text-amber-400 text-[9px]">👑</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-800 text-[11px]">
                  <span className={team.hasFemaleMember ? 'text-emerald-400' : 'text-amber-400'}>
                    {team.hasFemaleMember ? 'Female member included' : 'No female member'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedApplicantId(team.id)}
                    className="text-xs text-indigo-400 hover:underline"
                  >
                    View Roster &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Individual Applicants Waiting to be Teamed */}
        <div className="content-card">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-semibold text-slate-100 text-sm flex items-center gap-2">
                <span>Individual Applicants Available</span>
                <span className="badge-pill">{soloApplicants.length}</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Check boxes below to select individual candidates and build a new team.
              </p>
            </div>

            {selectedSoloIds.length >= 2 ? (
              <button
                type="button"
                onClick={() => openCreateTeamWithIndividuals(selectedSoloIds)}
                className="btn-bulk emerald-team text-xs py-1 px-2.5"
              >
                <Users className="w-3.5 h-3.5 mr-1 inline" />
                Assemble Team ({selectedSoloIds.length})
              </button>
            ) : selectedSoloIds.length === 1 ? (
              <span className="text-[11px] text-emerald-400">Select 1+ more</span>
            ) : null}
          </div>

          <div className="space-y-3">
            {soloApplicants.slice(0, 10).map((indiv) => {
              const isChecked = selectedSoloIds.includes(indiv.id);
              return (
                <div 
                  key={indiv.id} 
                  className={`team-item-card transition ${
                    isChecked ? 'border-emerald-500/60 bg-emerald-950/20' : ''
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSoloIds((prev) =>
                            prev.includes(indiv.id)
                              ? prev.filter((id) => id !== indiv.id)
                              : [...prev, indiv.id]
                          );
                        }}
                        className="mt-0.5 text-slate-400 hover:text-emerald-400 transition"
                        title={isChecked ? 'Deselect candidate' : 'Select for team assembly'}
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-600" />
                        )}
                      </button>
                      <div>
                        <span className="font-semibold text-slate-100 text-xs block">{indiv.fullName}</span>
                        <span className="text-[11px] text-slate-400 block">{indiv.programme} • {indiv.gender}</span>
                      </div>
                    </div>
                    <span className="score-num text-xs">{indiv.scores?.total} pts</span>
                  </div>
                  <div className="text-[11px] text-indigo-300 mt-1.5 flex flex-wrap gap-1 pl-6">
                    {indiv.skills.slice(0, 3).map((s, i) => (
                      <span key={i} className="skill-tag text-[10px]">{s}</span>
                    ))}
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-800 text-[11px] pl-6">
                    <span className="text-slate-400">Rating: {indiv.digitalSkillRating}/5</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!isChecked) {
                            setSelectedSoloIds((prev) => [...prev, indiv.id]);
                          }
                          openCreateTeamWithIndividuals(
                            isChecked ? selectedSoloIds : [...selectedSoloIds, indiv.id]
                          );
                        }}
                        className="text-xs text-emerald-400 hover:underline flex items-center gap-0.5"
                      >
                        <UserPlus className="w-3 h-3" />
                        Assemble &rarr;
                      </button>
                      <span className="text-slate-600">|</span>
                      <button
                        type="button"
                        onClick={() => setSelectedIndividualId(indiv.id)}
                        className="text-xs text-indigo-400 hover:underline"
                      >
                        Match to team
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
