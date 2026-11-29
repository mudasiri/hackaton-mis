import React, { useState, useEffect, useMemo } from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  X, 
  Users, 
  UserPlus, 
  UserCheck, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  GraduationCap, 
  Search,
  Crown,
  Trash2,
  ArrowRight,
  CheckSquare,
  Square,
  Award
} from 'lucide-react';
import type { ApplicationStatus } from '../types';

export const CreateTeamModal: React.FC = () => {
  const { 
    applicants, 
    isCreateTeamModalOpen, 
    setIsCreateTeamModalOpen, 
    initialTeamIndividualIds, 
    createTeamFromIndividuals,
    setSelectedApplicantId
  } = useHackathon();

  // Selected individuals in draft team
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [leadId, setLeadId] = useState<string>('');
  const [teamName, setTeamName] = useState<string>('');
  const [selectedTrack, setSelectedTrack] = useState<string>('Climate-Smart Agriculture & Food Systems');
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus>('Selected / Finalist');
  const [solutionSummary, setSolutionSummary] = useState<string>('');

  // Search & Filter state for left-hand candidate picker
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilterChip, setActiveFilterChip] = useState<'all' | 'female' | 'tech' | 'agric' | 'high_score'>('all');
  const [mobileStep, setMobileStep] = useState<'picker' | 'roster'>('picker');

  // All solo applicants available for teaming
  const soloApplicants = useMemo(() => {
    return applicants.filter(
      (a) => a.applyType === 'individual' && !a.assignedTeamId && a.status !== 'Disqualified'
    );
  }, [applicants]);

  // Sync initial ids when modal opens
  useEffect(() => {
    if (isCreateTeamModalOpen) {
      const validInitialIds = initialTeamIndividualIds.filter((id) =>
        applicants.some((a) => a.id === id)
      );
      
      setSelectedMemberIds(validInitialIds);
      if (validInitialIds.length > 0) {
        setLeadId(validInitialIds[0]);
      } else {
        setLeadId('');
      }
      setSearchQuery('');
      setActiveFilterChip('all');
    }
  }, [isCreateTeamModalOpen, initialTeamIndividualIds, applicants]);

  // Selected applicant objects
  const selectedMembers = useMemo(() => {
    return selectedMemberIds
      .map((id) => applicants.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
  }, [selectedMemberIds, applicants]);

  // Auto-generate name suggestion & track & solution when members change
  useEffect(() => {
    if (selectedMembers.length > 0) {
      // Suggest name if currently blank or default
      if (!teamName || teamName.startsWith('Team ')) {
        const leadCandidate = selectedMembers.find(m => m.id === leadId) || selectedMembers[0];
        const trackShort = (leadCandidate?.trackFirstChoice || 'Innovation').split(' ')[0];
        const schoolShort = (leadCandidate?.institution || 'Northern').split(' ')[0].replace(/,/g, '');
        setTeamName(`Team ${schoolShort} ${trackShort} Pioneers`);
      }

      // Track recommendation based on lead
      if (selectedMembers[0]?.trackFirstChoice) {
        setSelectedTrack(selectedMembers[0].trackFirstChoice);
      }

      // Draft combined solution summary if empty
      if (!solutionSummary) {
        const ideas = selectedMembers
          .map(m => m.proposedSolution)
          .filter(Boolean)
          .slice(0, 2)
          .join(' Combined with: ');
        setSolutionSummary(ideas ? `Integrated Initiative: ${ideas}` : '');
      }
    }
  }, [selectedMemberIds.length, leadId]);

  // Filtered candidate list for the search pane
  const filteredCandidates = useMemo(() => {
    return soloApplicants.filter((cand) => {
      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = cand.fullName.toLowerCase().includes(q);
        const matchesInst = cand.institution.toLowerCase().includes(q);
        const matchesProg = cand.programme.toLowerCase().includes(q);
        const matchesSkills = cand.skills.some((s) => s.toLowerCase().includes(q));
        const matchesTrack = cand.trackFirstChoice.toLowerCase().includes(q);
        if (!matchesName && !matchesInst && !matchesProg && !matchesSkills && !matchesTrack) {
          return false;
        }
      }

      // Filter chips
      if (activeFilterChip === 'female') {
        if (!/female/i.test(cand.gender)) return false;
      } else if (activeFilterChip === 'tech') {
        const isTech = cand.digitalSkillRating >= 4 || cand.skills.some((s) => 
          ['code', 'coding', 'software', 'web', 'dev', 'data', 'mobile', 'python', 'javascript'].some(kw => s.toLowerCase().includes(kw))
        );
        if (!isTech) return false;
      } else if (activeFilterChip === 'agric') {
        if (!cand.trackFirstChoice.toLowerCase().includes('agri')) return false;
      } else if (activeFilterChip === 'high_score') {
        if ((cand.scores?.total || 0) < 70) return false;
      }

      return true;
    }).sort((a, b) => {
      // Put currently selected candidates on top, then sort by score
      const aSelected = selectedMemberIds.includes(a.id);
      const bSelected = selectedMemberIds.includes(b.id);
      if (aSelected && !bSelected) return -1;
      if (!aSelected && bSelected) return 1;
      return (b.scores?.total || 0) - (a.scores?.total || 0);
    });
  }, [soloApplicants, searchQuery, activeFilterChip, selectedMemberIds]);

  if (!isCreateTeamModalOpen) return null;

  // Toggle candidate selection
  const handleToggleCandidate = (id: string) => {
    if (selectedMemberIds.includes(id)) {
      setSelectedMemberIds((prev) => prev.filter((mId) => mId !== id));
      if (leadId === id) {
        const remaining = selectedMemberIds.filter((mId) => mId !== id);
        setLeadId(remaining[0] || '');
      }
    } else {
      setSelectedMemberIds((prev) => [...prev, id]);
      if (!leadId) setLeadId(id);
    }
  };

  // Submit and create team
  const handleCreateTeam = () => {
    if (selectedMemberIds.length < 2) {
      alert('Please select at least 2 individual applicants to assemble a team.');
      return;
    }
    if (!teamName.trim()) {
      alert('Please provide a Team Name.');
      return;
    }

    try {
      const newTeam = createTeamFromIndividuals({
        individualIds: selectedMemberIds,
        teamName: teamName.trim(),
        leadId: leadId || selectedMemberIds[0],
        track: selectedTrack,
        solutionSummary: solutionSummary.trim(),
        status: selectedStatus
      });

      setIsCreateTeamModalOpen(false);
      setSelectedApplicantId(newTeam.id);
    } catch (err: unknown) {
      console.error(err);
      alert('Failed to assemble team. Please check the selected members.');
    }
  };

  // Diversity & Score calculations
  const hasFemale = selectedMembers.some((m) => /female/i.test(m.gender));
  const femaleCount = selectedMembers.filter((m) => /female/i.test(m.gender)).length;
  const femalePct = selectedMembers.length > 0 ? Math.round((femaleCount / selectedMembers.length) * 100) : 0;
  
  const allSkills = Array.from(new Set(selectedMembers.flatMap((m) => m.skills)));
  const avgScore = selectedMembers.length > 0
    ? Math.round(selectedMembers.reduce((acc, m) => acc + (m.scores?.total || 0), 0) / selectedMembers.length)
    : 0;

  const nameSuggestions = [
    'Northern AgroTech Collective',
    'Savannah Green Pioneers',
    'Tamale FinTech League',
    'UDS Innovation Vanguard',
    'Circular Horizon Tamale'
  ];

  return (
    <div className="modal-backdrop">
      <div className="team-assemble-modal">
        {/* Modal Header */}
        <div className="team-assemble-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.4))',
              border: '1px solid #10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#34d399'
            }}>
              <Users style={{ width: '20px', height: '20px' }} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>
                  Team Assembly Studio
                </h2>
                <span className="badge-tag">Search & Select</span>
              </div>
              <p style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                Search available solo applicants, assemble them into a balanced team, and select them as finalists.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateTeamModalOpen(false)}
            className="drawer-close-btn"
            title="Close modal"
          >
            <X style={{ width: '20px', height: '20px' }} />
          </button>
        </div>

        {/* Mobile Step Switcher */}
        <div className="mobile-assemble-tabs">
          <button
            type="button"
            onClick={() => setMobileStep('picker')}
            className={`mobile-assemble-tab ${mobileStep === 'picker' ? 'active' : ''}`}
          >
            1. Candidates ({filteredCandidates.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileStep('roster')}
            className={`mobile-assemble-tab ${mobileStep === 'roster' ? 'active' : ''}`}
          >
            2. Team Setup ({selectedMembers.length})
          </button>
        </div>

        {/* Modal Split Content */}
        <div className="team-assemble-split">
          {/* =========================================================
              LEFT COLUMN: Search & Select Candidates
             ========================================================= */}
          <div className={`assemble-picker-col ${mobileStep !== 'picker' ? 'mobile-hidden' : ''}`}>
            <div className="assemble-picker-header">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f8fafc', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  1. Candidate Search & Select
                </span>
                <span style={{ fontSize: '0.7rem', color: '#34d399', fontWeight: 600 }}>
                  {filteredCandidates.length} available
                </span>
              </div>

              {/* Search Bar */}
              <div className="assemble-search-box">
                <Search style={{ width: '15px', height: '15px', color: '#64748b', flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder="Search by name, university, skills, or track..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="assemble-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{ background: 'transparent', color: '#64748b', padding: '0 4px', fontSize: '11px' }}
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Filter Chips */}
              <div className="assemble-chips-row">
                <button
                  type="button"
                  onClick={() => setActiveFilterChip('all')}
                  className={`assemble-chip-btn ${activeFilterChip === 'all' ? 'active' : ''}`}
                >
                  All Solo ({soloApplicants.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilterChip('female')}
                  className={`assemble-chip-btn ${activeFilterChip === 'female' ? 'active' : ''}`}
                >
                  👩 Female Candidates
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilterChip('tech')}
                  className={`assemble-chip-btn ${activeFilterChip === 'tech' ? 'active' : ''}`}
                >
                  💻 Tech & Devs
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilterChip('agric')}
                  className={`assemble-chip-btn ${activeFilterChip === 'agric' ? 'active' : ''}`}
                >
                  🌱 Agric Track
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilterChip('high_score')}
                  className={`assemble-chip-btn ${activeFilterChip === 'high_score' ? 'active' : ''}`}
                >
                  ⭐ Score 70+
                </button>
              </div>
            </div>

            {/* Scrollable Candidate List */}
            <div className="assemble-cand-list">
              {filteredCandidates.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b', fontSize: '0.8rem' }}>
                  <Users style={{ width: '32px', height: '32px', margin: '0 auto 0.5rem auto', opacity: 0.4 }} />
                  <p>No individual applicants matched your search filter.</p>
                </div>
              ) : (
                filteredCandidates.map((cand) => {
                  const isSelected = selectedMemberIds.includes(cand.id);
                  const isFemale = /female/i.test(cand.gender);
                  return (
                    <div
                      key={cand.id}
                      onClick={() => handleToggleCandidate(cand.id)}
                      className={`assemble-cand-card ${isSelected ? 'selected' : ''}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: 1 }}>
                        <div style={{ color: isSelected ? '#10b981' : '#475569', display: 'flex', alignItems: 'center' }}>
                          {isSelected ? (
                            <CheckSquare style={{ width: '18px', height: '18px', color: '#34d399' }} />
                          ) : (
                            <Square style={{ width: '18px', height: '18px' }} />
                          )}
                        </div>

                        <div className={`assemble-cand-avatar ${isFemale ? 'female' : 'male'}`}>
                          {cand.fullName.charAt(0)}
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.78rem', color: '#f8fafc' }}>
                              {cand.fullName}
                            </span>
                            <span style={{
                              fontSize: '0.62rem',
                              padding: '0.1rem 0.4rem',
                              borderRadius: '9999px',
                              background: isFemale ? 'rgba(236, 72, 153, 0.15)' : 'rgba(51, 65, 85, 0.6)',
                              color: isFemale ? '#f472b6' : '#94a3b8',
                              border: isFemale ? '1px solid rgba(236, 72, 153, 0.3)' : '1px solid #334155'
                            }}>
                              {cand.gender}
                            </span>
                            <span style={{
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              fontFamily: 'monospace',
                              padding: '0.1rem 0.35rem',
                              borderRadius: '4px',
                              background: '#064e3b',
                              color: '#34d399'
                            }}>
                              {cand.scores?.total || 0} pts
                            </span>
                          </div>

                          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {cand.programme} • {cand.institution.split(',')[0]}
                          </div>

                          <div style={{ display: 'flex', gap: '0.3rem', marginTop: '3px', flexWrap: 'wrap' }}>
                            {cand.skills.slice(0, 3).map((sk, sIdx) => (
                              <span key={sIdx} className="skill-tag" style={{ fontSize: '0.62rem', padding: '0.1rem 0.35rem' }}>
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '0.25rem 0.55rem',
                          borderRadius: '6px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          background: isSelected ? '#064e3b' : '#1e293b',
                          color: isSelected ? '#34d399' : '#94a3b8',
                          border: isSelected ? '1px solid #059669' : '1px solid #334155'
                        }}>
                          {isSelected ? '✓ In Team' : '+ Add'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* =========================================================
              RIGHT COLUMN: Roster & Team Configuration
             ========================================================= */}
          <div className={`assemble-roster-col ${mobileStep !== 'roster' ? 'mobile-hidden' : ''}`}>
            <div className="assemble-roster-content">
              {/* Roster Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f8fafc', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <UserCheck style={{ width: '15px', height: '15px', color: '#10b981' }} />
                  2. Assembled Team Roster
                </span>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px',
                  background: selectedMembers.length >= 2 ? '#064e3b' : '#451a03',
                  color: selectedMembers.length >= 2 ? '#34d399' : '#fbbf24',
                  border: selectedMembers.length >= 2 ? '1px solid #059669' : '1px solid #b45309'
                }}>
                  {selectedMembers.length} / 5 Members
                </span>
              </div>

              {/* Members List */}
              {selectedMembers.length === 0 ? (
                <div style={{
                  padding: '2rem',
                  border: '1px dashed #334155',
                  borderRadius: '12px',
                  background: 'rgba(15, 23, 42, 0.4)',
                  textAlign: 'center',
                  color: '#94a3b8',
                  fontSize: '0.78rem'
                }}>
                  <Users style={{ width: '32px', height: '32px', margin: '0 auto 0.5rem auto', color: '#475569' }} />
                  <strong style={{ color: '#f8fafc', display: 'block', marginBottom: '0.25rem' }}>No candidates added yet</strong>
                  Click candidate names on the left to add them to this team draft.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {selectedMembers.map((member) => {
                    const isLead = member.id === leadId;
                    const isFemale = /female/i.test(member.gender);
                    return (
                      <div
                        key={member.id}
                        className={`assemble-member-item ${isLead ? 'is-lead' : ''}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: 1 }}>
                          <div className={`assemble-cand-avatar ${isFemale ? 'female' : 'male'}`}>
                            {member.fullName.charAt(0)}
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <span style={{ fontWeight: 700, fontSize: '0.78rem', color: '#fff' }}>
                                {member.fullName}
                              </span>
                              {isLead && (
                                <span style={{
                                  fontSize: '0.65rem',
                                  padding: '0.1rem 0.4rem',
                                  borderRadius: '9999px',
                                  background: '#064e3b',
                                  color: '#34d399',
                                  fontWeight: 700,
                                  border: '1px solid #059669',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem'
                                }}>
                                  <Crown style={{ width: '10px', height: '10px', color: '#fbbf24' }} />
                                  Lead
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '2px' }}>
                              {member.programme} • {member.institution.split(',')[0]}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                          {!isLead && (
                            <button
                              type="button"
                              onClick={() => setLeadId(member.id)}
                              style={{
                                fontSize: '0.68rem',
                                padding: '0.25rem 0.5rem',
                                borderRadius: '6px',
                                background: '#1e293b',
                                color: '#cbd5e1',
                                border: '1px solid #334155',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}
                              title="Set as Team Lead"
                            >
                              <Crown style={{ width: '11px', height: '11px', color: '#fbbf24' }} />
                              Make Lead
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleCandidate(member.id)}
                            style={{
                              background: 'transparent',
                              color: '#64748b',
                              padding: '0.35rem',
                              borderRadius: '6px',
                              cursor: 'pointer'
                            }}
                            title="Remove member"
                          >
                            <Trash2 style={{ width: '14px', height: '14px' }} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Team Composition & Diversity Metrics */}
              <div className="assemble-meter-grid">
                <div className={`assemble-meter-card ${hasFemale ? 'positive' : 'warning'}`}>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem', color: hasFemale ? '#34d399' : '#fbbf24' }}>
                    {hasFemale ? <CheckCircle2 style={{ width: '13px', height: '13px' }} /> : <AlertTriangle style={{ width: '13px', height: '13px' }} />}
                    <span>Gender Balance</span>
                  </div>
                  <span style={{ color: '#cbd5e1', lineHeight: '1.3' }}>
                    {hasFemale ? `${femaleCount} Female (${femalePct}%)` : 'All male draft'}
                  </span>
                </div>

                <div className="assemble-meter-card">
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#38bdf8' }}>
                    <Sparkles style={{ width: '13px', height: '13px' }} />
                    <span>Projected Score</span>
                  </div>
                  <span style={{ color: '#cbd5e1' }}>
                    <strong style={{ color: '#34d399', fontSize: '0.85rem' }}>{avgScore}</strong> / 100 avg
                  </span>
                </div>

                <div className="assemble-meter-card">
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#a855f7' }}>
                    <GraduationCap style={{ width: '13px', height: '13px' }} />
                    <span>Skills Pool</span>
                  </div>
                  <span style={{ color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {allSkills.length > 0 ? allSkills.slice(0, 3).join(', ') : 'Add members'}
                  </span>
                </div>
              </div>

              {/* Team Details Form */}
              <div className="assemble-form-section">
                {/* Team Name */}
                <div className="assemble-form-group">
                  <label className="assemble-form-label">
                    <span>Team Name <strong style={{ color: '#10b981' }}>*</strong></span>
                  </label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="e.g. Northern AgroTech Collective"
                    className="assemble-input"
                  />
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                    <span style={{ fontSize: '0.65rem', color: '#64748b', alignSelf: 'center' }}>Suggestions:</span>
                    {nameSuggestions.map((sug, sIdx) => (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => setTeamName(sug)}
                        style={{
                          fontSize: '0.65rem',
                          padding: '0.15rem 0.45rem',
                          borderRadius: '9999px',
                          background: '#131c31',
                          color: '#94a3b8',
                          border: '1px solid #1e293b',
                          cursor: 'pointer'
                        }}
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Challenge Track & Selection Status */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="assemble-form-group">
                    <label className="assemble-form-label">Thematic Challenge Track</label>
                    <select
                      value={selectedTrack}
                      onChange={(e) => setSelectedTrack(e.target.value)}
                      className="assemble-select"
                    >
                      <option value="Climate-Smart Agriculture & Food Systems">Climate-Smart Agriculture</option>
                      <option value="Digital Finance & Inclusive Markets">Digital Finance & Markets</option>
                      <option value="Circular Economy & Clean Energy">Circular Economy & Energy</option>
                    </select>
                  </div>

                  <div className="assemble-form-group">
                    <label className="assemble-form-label">Selection Decision</label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value as ApplicationStatus)}
                      className="assemble-select"
                      style={{ color: '#34d399', fontWeight: 700 }}
                    >
                      <option value="Selected / Finalist">★ Selected / Finalist</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Eligible">Eligible / Under Review</option>
                    </select>
                  </div>
                </div>

                {/* Combined Project Solution */}
                <div className="assemble-form-group">
                  <label className="assemble-form-label">Combined Project Concept / Problem</label>
                  <textarea
                    value={solutionSummary}
                    onChange={(e) => setSolutionSummary(e.target.value)}
                    rows={2}
                    placeholder="Briefly state the combined hackathon solution this newly formed team will work on..."
                    className="assemble-textarea"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="assemble-footer">
          <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
            {selectedMembers.length >= 2 ? (
              <span>
                Assembling <strong style={{ color: '#fff' }}>{selectedMembers.length} individual candidates</strong> into <strong style={{ color: '#34d399' }}>{teamName || 'New Team'}</strong> with status <code style={{ color: '#34d399', background: '#064e3b', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>{selectedStatus}</code>.
              </span>
            ) : (
              <span style={{ color: '#fbbf24' }}>
                Please select at least 2 candidates to assemble a team.
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setIsCreateTeamModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateTeam}
              disabled={selectedMembers.length < 2 || !teamName.trim()}
              className="btn-primary"
              style={{
                opacity: (selectedMembers.length < 2 || !teamName.trim()) ? 0.4 : 1,
                cursor: (selectedMembers.length < 2 || !teamName.trim()) ? 'not-allowed' : 'pointer'
              }}
            >
              <Users style={{ width: '15px', height: '15px', marginRight: '6px', display: 'inline' }} />
              Assemble Team & Select Finalists
              <ArrowRight style={{ width: '14px', height: '14px', marginLeft: '6px', display: 'inline' }} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
