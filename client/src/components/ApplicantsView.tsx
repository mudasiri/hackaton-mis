import React, { useState, useMemo } from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  Search, 
  Filter, 
  ChevronRight, 
  ChevronDown,
  ChevronUp,
  Crown,
  Award, 
  Users, 
  User, 
  UserPlus,
  MapPin, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  CheckSquare, 
  Square, 
  Download,
  Eye,
  Building,
  HeartHandshake,
  LayoutGrid,
  List,
  Upload,
  Trash2,
  RotateCcw
} from 'lucide-react';
import type { ApplicationStatus, Applicant } from '../types';
import { exportApplicantsToExcel, exportSelectedParticipantsToExcel } from '../utils/exporter';

export const ApplicantsView: React.FC = () => {
  const { 
    applicants, 
    setSelectedApplicantId, 
    updateStatus, 
    batchUpdateStatus, 
    openCreateTeamWithIndividuals,
    setIsImportModalOpen,
    resetToSampleData 
  } = useHackathon();

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrack, setSelectedTrack] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [needsTravelFilter, setNeedsTravelFilter] = useState(false);
  const [needsAccomFilter, setNeedsAccomFilter] = useState(false);
  const [hasDisabilityFilter, setHasDisabilityFilter] = useState(false);
  const [sortBy, setSortBy] = useState<'score' | 'timestamp' | 'name'>('score');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [expandedTeamIds, setExpandedTeamIds] = useState<string[]>([]);

  // Filtered applicants calculation
  const filteredApplicants = useMemo(() => {
    return applicants.filter((app) => {
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = app.fullName.toLowerCase().includes(query);
        const matchesTeam = app.teamName?.toLowerCase().includes(query);
        const matchesEmail = app.email.toLowerCase().includes(query);
        const matchesPhone = app.phone.toLowerCase().includes(query);
        const matchesInstitution = app.institution.toLowerCase().includes(query);
        const matchesProblem = app.communityProblem.toLowerCase().includes(query);
        const matchesSolution = app.proposedSolution.toLowerCase().includes(query);
        const matchesMembers = app.members?.some(m => m.name.toLowerCase().includes(query) || m.email.toLowerCase().includes(query));
        if (!matchesName && !matchesTeam && !matchesEmail && !matchesPhone && !matchesInstitution && !matchesProblem && !matchesSolution && !matchesMembers) {
          return false;
        }
      }

      // Track Filter
      if (selectedTrack !== 'all') {
        if (!app.trackFirstChoice.toLowerCase().includes(selectedTrack.toLowerCase())) {
          return false;
        }
      }

      // Status Filter
      if (selectedStatus !== 'all') {
        if (app.status !== selectedStatus) return false;
      }

      // Type Filter
      if (selectedType === 'individual') {
        if (app.applyType !== 'individual') return false;
      } else if (selectedType === 'team') {
        if (app.applyType !== 'team') return false;
      } else if (selectedType === 'custom-team') {
        const isCustom = app.applyType === 'team' && app.flags?.some(f => f.toLowerCase().includes('formed') || f.toLowerCase().includes('committee'));
        if (!isCustom) return false;
      }

      // Gender / Female Inclusion Filter
      if (selectedGender === 'female-lead') {
        if (!/female/i.test(app.gender)) return false;
      } else if (selectedGender === 'female-member') {
        if (!app.hasFemaleMember) return false;
      }

      // Logistics flags
      if (needsTravelFilter && !app.needsTravelSupport) return false;
      if (needsAccomFilter && !app.needsAccommodation) return false;
      if (hasDisabilityFilter && !app.needsDisabilitySupport) return false;

      return true;
    }).sort((a, b) => {
      if (sortBy === 'score') return (b.scores?.total || 0) - (a.scores?.total || 0);
      if (sortBy === 'timestamp') return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      return a.fullName.localeCompare(b.fullName);
    });
  }, [applicants, searchQuery, selectedTrack, selectedStatus, selectedType, selectedGender, needsTravelFilter, needsAccomFilter, hasDisabilityFilter, sortBy]);

  const selectedIndividualIds = useMemo(() => {
    return selectedIds.filter((id) => {
      const app = applicants.find((a) => a.id === id);
      return app && app.applyType === 'individual';
    });
  }, [selectedIds, applicants]);

  // Bulk selection helpers
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredApplicants.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredApplicants.map((a) => a.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBulkStatus = (status: ApplicationStatus) => {
    if (selectedIds.length === 0) return;
    batchUpdateStatus(selectedIds, status);
    setSelectedIds([]);
  };

  const toggleExpandTeam = (id: string) => {
    setExpandedTeamIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const allFilteredTeamIds = useMemo(() => {
    return filteredApplicants.filter((a) => a.applyType === 'team').map((a) => a.id);
  }, [filteredApplicants]);

  const areAllTeamsExpanded = allFilteredTeamIds.length > 0 && allFilteredTeamIds.every((id) => expandedTeamIds.includes(id));

  const toggleExpandAllTeams = () => {
    if (areAllTeamsExpanded) {
      setExpandedTeamIds([]);
    } else {
      setExpandedTeamIds(allFilteredTeamIds);
    }
  };

  return (
    <div className="applicants-container">
      {/* Header bar */}
      <div className="section-header-row">
        <div>
          <h1 className="page-title">Applicants Directory & Screening</h1>
          <p className="page-subtitle">
            Showing {filteredApplicants.length} of {applicants.length} registered candidates and teams.
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="btn-primary"
            title="Import Excel or CSV spreadsheet, or wipe to 0 applications"
          >
            <Upload className="w-4 h-4 mr-1.5 inline" />
            {applicants.length === 0 ? 'Upload Excel Spreadsheet' : 'Import Excel / Reset'}
          </button>

          <button
            type="button"
            onClick={() => openCreateTeamWithIndividuals(selectedIndividualIds)}
            className="btn-secondary"
            title="Assemble individual candidates into a new team and select them"
          >
            <UserPlus className="w-4 h-4 mr-1.5 inline" />
            Assemble Team
            {selectedIndividualIds.length > 0 && ` (${selectedIndividualIds.length})`}
          </button>

          <button
            type="button"
            onClick={() => exportSelectedParticipantsToExcel(applicants)}
            className="btn-accent"
            title="Export all selected participants (finalists) with assigned team details into Excel"
          >
            <Users className="w-4 h-4 mr-1.5 inline" />
            Export Selected
          </button>

          <button
            type="button"
            onClick={() => exportApplicantsToExcel(filteredApplicants, 'Filtered_Hackathon_Applicants.xlsx')}
            className="btn-secondary"
          >
            <Download className="w-4 h-4 mr-1.5 inline" />
            Export Filtered ({filteredApplicants.length})
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="filter-panel">
        <div className="search-box">
          <Search className="w-4 h-4 search-icon" />
          <input
            type="text"
            placeholder="Search by name, team, email, school, problem or keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-controls-row">
          {/* Track Filter */}
          <select
            value={selectedTrack}
            onChange={(e) => setSelectedTrack(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Tracks</option>
            <option value="agriculture">Climate-Smart Agriculture</option>
            <option value="finance">Digital Finance & Markets</option>
            <option value="circular">Circular Economy & Energy</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Statuses</option>
            <option value="Under Review">Under Review</option>
            <option value="Eligible">Eligible</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Selected / Finalist">Selected / Finalist</option>
            <option value="Waitlisted">Waitlisted</option>
            <option value="Rejected">Rejected</option>
            <option value="Disqualified">Disqualified</option>
          </select>

          {/* Application Type */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="filter-select"
          >
            <option value="all">Individuals & Teams</option>
            <option value="team">Team Applications</option>
            <option value="custom-team">Custom Assembled Teams</option>
            <option value="individual">Individual Applicants</option>
          </select>

          {/* Gender / Inclusion */}
          <select
            value={selectedGender}
            onChange={(e) => setSelectedGender(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Genders</option>
            <option value="female-lead">Female Lead / Solo</option>
            <option value="female-member">Teams with Female Member</option>
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'score' | 'timestamp' | 'name')}
            className="filter-select"
          >
            <option value="score">Sort by: Total Score</option>
            <option value="timestamp">Sort by: Submission Date</option>
            <option value="name">Sort by: Name (A-Z)</option>
          </select>

          {/* Logistics Toggle Pills */}
          <div className="filter-pills-group">
            <button
              type="button"
              onClick={() => setNeedsTravelFilter(!needsTravelFilter)}
              className={`pill-toggle ${needsTravelFilter ? 'active' : ''}`}
            >
              Needs Travel Support
            </button>
            <button
              type="button"
              onClick={() => setNeedsAccomFilter(!needsAccomFilter)}
              className={`pill-toggle ${needsAccomFilter ? 'active' : ''}`}
            >
              Needs Accommodation
            </button>
            <button
              type="button"
              onClick={() => setHasDisabilityFilter(!hasDisabilityFilter)}
              className={`pill-toggle ${hasDisabilityFilter ? 'active' : ''}`}
            >
              Disability Support
            </button>

            <button
              type="button"
              onClick={toggleExpandAllTeams}
              className={`pill-toggle ${areAllTeamsExpanded ? 'active' : ''}`}
              title="Expand all team member rosters"
            >
              <Users className="w-3 h-3 mr-1 inline" />
              {areAllTeamsExpanded ? 'Collapse Rosters' : 'Expand All Rosters'}
            </button>

            {/* View Mode Switcher (Table vs Mobile Cards) */}
            <div className="view-mode-toggle-group">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                title="Table View (Full multi-column layout)"
                aria-label="Table View"
              >
                <List className="w-3.5 h-3.5 mr-1 inline" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
                title="Card View (Optimized for mobile & touchscreens)"
                aria-label="Card View"
              >
                <LayoutGrid className="w-3.5 h-3.5 mr-1 inline" />
                Cards
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (Visible when items selected) */}
      {selectedIds.length > 0 && (
        <div className="bulk-actions-bar">
          <div className="bulk-count">
            <span>{selectedIds.length} applicants selected</span>
            {selectedIndividualIds.length > 0 && (
              <span className="text-[11px] text-emerald-400 font-semibold ml-2">
                ({selectedIndividualIds.length} individual{selectedIndividualIds.length === 1 ? '' : 's'})
              </span>
            )}
          </div>
          <div className="flex gap-2 items-center flex-wrap">
            {selectedIndividualIds.length >= 2 && (
              <button
                type="button"
                onClick={() => openCreateTeamWithIndividuals(selectedIndividualIds)}
                className="btn-bulk emerald-team"
                title="Assemble selected individual candidates into a new team and select them"
              >
                <Users className="w-3.5 h-3.5 mr-1 inline" />
                Assemble Team & Select ({selectedIndividualIds.length})
              </button>
            )}

            <span className="text-xs text-slate-400">Set Status:</span>
            <button
              type="button"
              onClick={() => handleBulkStatus('Shortlisted')}
              className="btn-bulk gold"
            >
              Shortlist Selected
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus('Selected / Finalist')}
              className="btn-bulk green"
            >
              Mark as Finalist
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus('Waitlisted')}
              className="btn-bulk gray"
            >
              Waitlist
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-slate-400 hover:text-white ml-2"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Main Table / Cards View */}
      {viewMode === 'table' ? (
        <div className="table-responsive content-card">
          <div className="mobile-scroll-hint no-print">← Swipe horizontally to see all columns →</div>
          <table className="custom-table">
          <thead>
            <tr>
              <th className="w-10 text-center">
                <button type="button" onClick={toggleSelectAll} className="checkbox-btn">
                  {selectedIds.length > 0 && selectedIds.length === filteredApplicants.length ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500" />
                  )}
                </button>
              </th>
              <th>Applicant / Team</th>
              <th>Track & Innovation</th>
              <th>Institution & Location</th>
              <th>Digital / Skills</th>
              <th>Score</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredApplicants.length === 0 ? (
              <tr>
                <td colSpan={8} className="empty-state-cell py-12">
                  {applicants.length === 0 ? (
                    <div className="max-w-md mx-auto text-center space-y-3 py-4">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto">
                        <Upload className="w-7 h-7" />
                      </div>
                      <h3 className="text-base font-bold text-white">Database is Reset to 0 Applications</h3>
                      <p className="text-xs text-slate-400">
                        You have a clean slate ready for your official hackathon data. Upload your Google Form Excel (.xlsx) or CSV file now.
                      </p>
                      <div className="flex justify-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setIsImportModalOpen(true)}
                          className="btn-primary"
                        >
                          <Upload className="w-4 h-4 mr-1.5 inline" />
                          Upload Fresh Excel / CSV
                        </button>
                        <button
                          type="button"
                          onClick={resetToSampleData}
                          className="btn-secondary text-xs"
                        >
                          <RotateCcw className="w-3.5 h-3.5 mr-1 inline" />
                          Load Demo Sample
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <AlertCircle className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                      <p className="text-slate-300 font-medium">No applicants found matching this filter.</p>
                      <p className="text-xs text-slate-500">Try loosening your search terms or filter criteria.</p>
                    </>
                  )}
                </td>
              </tr>
            ) : (
              filteredApplicants.map((app) => {
                const isSelected = selectedIds.includes(app.id);
                const isTeam = app.applyType === 'team';
                const isCustomTeam = isTeam && (app.flags?.some(f => f.toLowerCase().includes('formed') || f.toLowerCase().includes('committee')) || false);
                const isExpanded = expandedTeamIds.includes(app.id);
                const assignedTeam = !isTeam && app.assignedTeamId ? applicants.find(t => t.id === app.assignedTeamId) : null;

                return (
                  <React.Fragment key={app.id}>
                    <tr className={isSelected ? 'selected-row' : ''}>
                      <td className="text-center">
                        <button 
                          type="button" 
                          onClick={() => toggleSelectOne(app.id)} 
                          className="checkbox-btn"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500" />
                          )}
                        </button>
                      </td>

                      {/* Applicant / Team column */}
                      <td>
                        <div className="font-semibold text-slate-100 flex items-center gap-1.5 flex-wrap">
                          {app.teamName || app.fullName}
                          {app.hasFemaleMember && (
                            <span title="Female Inclusion / Lead" className="female-dot" />
                          )}
                          {isCustomTeam && (
                            <span className="badge-tag text-[9px] py-0.2">Custom Team</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {isTeam ? (
                            <div>
                              <span>
                                <Users className="w-3 h-3 inline mr-1 text-indigo-400" />
                                Team ({app.memberCount || app.members?.length || 1} members) • Lead: {app.fullName}
                              </span>
                              <div>
                                <button
                                  type="button"
                                  onClick={() => toggleExpandTeam(app.id)}
                                  className={`expand-roster-btn ${isExpanded ? 'active' : ''}`}
                                  title={isExpanded ? 'Hide team members' : 'View grouped members under this team'}
                                >
                                  <Users className="w-3 h-3" />
                                  <span>{isExpanded ? 'Hide Members' : `Grouped Members (${app.memberCount || app.members?.length || 1})`}</span>
                                  <ChevronDown className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <span>
                                <User className="w-3 h-3 inline mr-1 text-slate-400" />
                                Individual • {app.gender}
                              </span>
                              {assignedTeam && (
                                <div className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                                  👥 Grouped in: <strong>{assignedTeam.teamName || 'Custom Team'}</strong>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{app.email}</div>
                      </td>

                      {/* Track & Innovation */}
                      <td>
                        <span className="track-pill">
                          {app.trackFirstChoice}
                        </span>
                        <p className="text-xs text-slate-300 line-clamp-1 mt-1 max-w-xs" title={app.proposedSolution || app.communityProblem}>
                          {app.proposedSolution || app.communityProblem}
                        </p>
                      </td>

                      {/* Institution */}
                      <td>
                        <div className="text-xs font-medium text-slate-200 truncate max-w-xs">
                          {app.institution}
                        </div>
                        <div className="text-xs text-slate-400">
                          {app.programme || app.department}
                        </div>
                        <div className="text-xs text-slate-500">
                          <MapPin className="w-2.5 h-2.5 inline mr-0.5" />
                          Travel from: {app.travelCity}
                        </div>
                      </td>

                      {/* Digital Skills */}
                      <td>
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-semibold text-slate-200">Level {app.digitalSkillRating}</span>
                          <div className="skill-meter">
                            {[1, 2, 3, 4, 5].map((lvl) => (
                              <span 
                                key={lvl} 
                                className={`meter-bar ${lvl <= app.digitalSkillRating ? 'active' : ''}`}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="text-xs text-slate-400 truncate max-w-[140px] mt-0.5">
                          {app.skills.slice(0, 2).join(', ')}
                          {app.skills.length > 2 && ` +${app.skills.length - 2}`}
                        </div>
                      </td>

                      {/* Score */}
                      <td>
                        <div className="score-cell">
                          <span className="score-value">{app.scores?.total || 0}</span>
                          <span className="score-denom">/100</span>
                        </div>
                      </td>

                      {/* Status Dropdown */}
                      <td>
                        <select
                          value={app.status}
                          onChange={(e) => updateStatus(app.id, e.target.value as ApplicationStatus)}
                          className={`status-select ${app.status.toLowerCase().replace(/[^a-z]/g, '-')}`}
                        >
                          <option value="Under Review">Under Review</option>
                          <option value="Eligible">Eligible</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Selected / Finalist">Selected / Finalist</option>
                          <option value="Waitlisted">Waitlisted</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Disqualified">Disqualified</option>
                        </select>
                      </td>

                      {/* Actions */}
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedApplicantId(app.id)}
                          className="btn-view"
                          title="View Full Profile & Score Sheet"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1 inline" />
                          Evaluate
                        </button>
                      </td>
                    </tr>

                    {/* Grouped Team Members Nested Row */}
                    {isTeam && isExpanded && (
                      <tr className="team-roster-subrow">
                        <td colSpan={8}>
                          <div className={`team-roster-container ${isCustomTeam ? 'custom-formed' : ''}`}>
                            <div className="flex justify-between items-center pb-2 border-b border-slate-800 flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-xs text-white">
                                  {app.teamName} — Grouped Members Roster ({app.members?.length || app.memberCount} Participants)
                                </span>
                                {isCustomTeam && (
                                  <span className="badge-tag">Custom Assembled Team</span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400">
                                Track: <strong className="text-emerald-400">{app.trackFirstChoice}</strong> • Status: <code className="text-slate-300 font-mono">{app.status}</code>
                              </span>
                            </div>

                            <div className="roster-member-grid">
                              {app.members && app.members.length > 0 ? (
                                app.members.map((member, mIdx) => {
                                  const isLead = member.role?.toLowerCase().includes('lead') || member.name === app.fullName;
                                  const isFemale = /female/i.test(member.gender);
                                  return (
                                    <div key={mIdx} className={`roster-member-card ${isLead ? 'is-lead' : ''}`}>
                                      <div className={`assemble-cand-avatar ${isFemale ? 'female' : 'male'}`}>
                                        {member.name.charAt(0)}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="font-bold text-xs text-slate-100 truncate">{member.name}</span>
                                          <span className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${isFemale ? 'bg-pink-950 text-pink-300' : 'bg-slate-800 text-slate-400'}`}>
                                            {member.gender}
                                          </span>
                                          {isLead && (
                                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 font-bold border border-emerald-800 flex items-center gap-0.5">
                                              <Crown className="w-2.5 h-2.5 text-amber-400" />
                                              Lead
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-slate-400 mt-0.5">
                                          {member.programme} • {member.institution?.split(',')[0]}
                                        </div>
                                        <div className="text-[10px] text-slate-500 mt-0.5">
                                          {member.email} {member.phone ? `• ${member.phone}` : ''}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })
                              ) : (
                                <div className="text-xs text-slate-400 py-1">
                                  Lead: {app.fullName} ({app.gender}) • {app.email}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    ) : (
      <div className="applicant-cards-grid">
        {filteredApplicants.length === 0 ? (
          <div className="content-card empty-state-card col-span-full text-center py-12">
            {applicants.length === 0 ? (
              <div className="max-w-md mx-auto text-center space-y-3 p-6 bg-slate-900 border border-slate-800 rounded-2xl">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto">
                  <Upload className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-white">Database is Reset to 0 Applications</h3>
                <p className="text-xs text-slate-400">
                  Ready for your official dataset. Click below to upload your fresh Google Form responses spreadsheet.
                </p>
                <div className="flex justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsImportModalOpen(true)}
                    className="btn-primary"
                  >
                    <Upload className="w-4 h-4 mr-1.5 inline" />
                    Upload Fresh Excel
                  </button>
                  <button
                    type="button"
                    onClick={resetToSampleData}
                    className="btn-secondary text-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1 inline" />
                    Load Demo Sample
                  </button>
                </div>
              </div>
            ) : (
              <>
                <AlertCircle className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                <p className="text-slate-300 font-medium">No applicants found matching this filter.</p>
                <p className="text-xs text-slate-500">Try loosening your search terms or filter criteria.</p>
              </>
            )}
          </div>
        ) : (
          filteredApplicants.map((app) => {
            const isSelected = selectedIds.includes(app.id);
            const isTeam = app.applyType === 'team';
            const isCustomTeam = isTeam && (app.flags?.some(f => f.toLowerCase().includes('formed') || f.toLowerCase().includes('committee')) || false);
            const isExpanded = expandedTeamIds.includes(app.id);
            const assignedTeam = !isTeam && app.assignedTeamId ? applicants.find(t => t.id === app.assignedTeamId) : null;

            return (
              <div key={app.id} className={`applicant-mobile-card ${isSelected ? 'selected' : ''}`}>
                {/* Card Header */}
                <div className="applicant-mobile-card-header">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleSelectOne(app.id)}
                      className="checkbox-btn"
                      aria-label={`Select ${app.teamName || app.fullName}`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500" />
                      )}
                    </button>

                    <div className={`card-avatar-pill ${isTeam ? 'team' : 'individual'}`}>
                      {isTeam ? <Users className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{app.teamName || app.fullName}</span>
                        {app.hasFemaleMember && (
                          <span title="Female Inclusion / Lead" className="female-dot" />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {isTeam ? `Team • ${app.memberCount || app.members?.length || 1} members` : `Solo Applicant (${app.gender})`}
                        {assignedTeam && ` • Assigned to: ${assignedTeam.teamName}`}
                      </div>
                    </div>
                  </div>

                  <div className="score-badge-mobile">
                    <span className="val">{app.scores?.total || 0}</span>
                    <span className="denom">/100</span>
                  </div>
                </div>

                {/* Badges Row */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="track-pill text-[11px]">
                    {app.trackFirstChoice.split(' ')[0]}
                  </span>
                  {isCustomTeam && (
                    <span className="badge-tag text-[10px]">Custom Team</span>
                  )}
                  {app.needsAccommodation && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-950/60 text-blue-300 border border-blue-900">
                      Accom.
                    </span>
                  )}
                  {app.needsTravelSupport && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-900">
                      Travel
                    </span>
                  )}
                  {app.needsDisabilitySupport && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-900">
                      Accessibility
                    </span>
                  )}
                </div>

                {/* Summary Details */}
                <div className="text-xs text-slate-300 mt-2 space-y-1">
                  <div className="text-slate-400 text-[11px] flex items-center gap-1 truncate">
                    <Building className="w-3 h-3 text-slate-500 shrink-0" />
                    <span className="truncate">{app.institution}</span>
                  </div>
                  <div className="text-slate-400 text-[11px] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                    <span>{app.travelCity || app.region || 'Northern Region'}</span>
                  </div>
                  {app.proposedSolution && (
                    <p className="text-[11px] text-slate-300 line-clamp-2 mt-1 bg-slate-950/40 p-2 rounded border border-slate-800/80">
                      {app.proposedSolution}
                    </p>
                  )}
                </div>

                {/* Team Members accordion preview if team */}
                {isTeam && app.members && app.members.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => toggleExpandTeam(app.id)}
                      className="text-[11px] text-emerald-400 font-semibold flex items-center justify-between w-full"
                    >
                      <span>Team Roster ({app.members.length} members)</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {isExpanded && (
                      <div className="grid grid-cols-1 gap-1.5 mt-2">
                        {app.members.map((m, mIdx) => (
                          <div key={mIdx} className="p-1.5 rounded bg-slate-900 border border-slate-800 text-[11px] flex justify-between items-center">
                            <div>
                              <span className="font-semibold text-slate-200">{m.name}</span>
                              <span className="text-slate-400 text-[10px] block">{m.programme || 'Student'}</span>
                            </div>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                              {m.role || 'Member'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Card Actions & Status */}
                <div className="applicant-mobile-card-footer mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
                  <select
                    value={app.status}
                    onChange={(e) => updateStatus(app.id, e.target.value as ApplicationStatus)}
                    className={`status-select flex-1 text-xs ${app.status.toLowerCase().replace(/[^a-z]/g, '-')}`}
                  >
                    <option value="Under Review">Under Review</option>
                    <option value="Eligible">Eligible</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Selected / Finalist">Selected / Finalist</option>
                    <option value="Waitlisted">Waitlisted</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Disqualified">Disqualified</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setSelectedApplicantId(app.id)}
                    className="btn-view flex items-center gap-1 py-1.5 px-3"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Dossier
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    )}
    </div>
  );
};
