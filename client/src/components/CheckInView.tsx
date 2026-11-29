import React, { useState, useMemo } from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  ClipboardCheck, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Users, 
  User, 
  Calendar, 
  Clock, 
  Download, 
  RotateCcw, 
  Phone, 
  Mail, 
  Building, 
  Sparkles, 
  AlertTriangle, 
  Check, 
  Filter, 
  ChevronRight,
  TrendingUp,
  HeartHandshake,
  Layers,
  ArrowRight,
  UserCheck,
  UserX
} from 'lucide-react';
import type { HackathonDay, CheckInParticipant } from '../types';
import { exportCheckInReportToExcel } from '../utils/exporter';

export const CheckInView: React.FC = () => {
  const { applicants, allParticipants, checkInMap, toggleCheckIn, batchCheckInTeam, batchCheckInAll, resetCheckIns } = useHackathon();

  // Active Day State
  const [activeDay, setActiveDay] = useState<HackathonDay | 'matrix'>('day1');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [cohortFilter, setCohortFilter] = useState<'finalists' | 'all'>('finalists');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [trackFilter, setTrackFilter] = useState<string>('all');
  const [viewGrouping, setViewGrouping] = useState<'teams' | 'participants'>('teams');

  // Filter cohort participants (Finalists vs All)
  const baseParticipants = useMemo(() => {
    if (cohortFilter === 'finalists') {
      return allParticipants.filter((p) => p.status === 'Selected / Finalist');
    }
    return allParticipants;
  }, [allParticipants, cohortFilter]);

  // Filtered participants by search and filters
  const filteredParticipants = useMemo(() => {
    return baseParticipants.filter((p) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches = 
          p.name.toLowerCase().includes(q) ||
          p.teamName.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          p.studentId.toLowerCase().includes(q) ||
          p.institution.toLowerCase().includes(q);
        if (!matches) return false;
      }

      // Track Filter
      if (trackFilter !== 'all') {
        const pTrack = p.track.toLowerCase();
        if (trackFilter === 'agriculture' && !/agriculture|agri|food/i.test(pTrack)) return false;
        if (trackFilter === 'finance' && !/finance|market/i.test(pTrack)) return false;
        if (trackFilter === 'circular' && !/circular|energy|clean/i.test(pTrack)) return false;
      }

      // Attendance Filter for single-day mode
      if (activeDay !== 'matrix' && attendanceFilter !== 'all') {
        const isPresent = Boolean(checkInMap[activeDay]?.[p.key]?.checkedIn);
        if (attendanceFilter === 'present' && !isPresent) return false;
        if (attendanceFilter === 'absent' && isPresent) return false;
      }

      return true;
    });
  }, [baseParticipants, searchQuery, trackFilter, attendanceFilter, activeDay, checkInMap]);

  // Group participants by Team
  const groupedByTeam = useMemo(() => {
    const map = new Map<string, { teamName: string; applicantId: string; track: string; members: CheckInParticipant[] }>();

    for (const p of filteredParticipants) {
      const teamKey = p.applicantId;
      if (!map.has(teamKey)) {
        map.set(teamKey, {
          teamName: p.teamName,
          applicantId: p.applicantId,
          track: p.track,
          members: []
        });
      }
      map.get(teamKey)!.members.push(p);
    }

    return Array.from(map.values());
  }, [filteredParticipants]);

  // Statistics for current day
  const currentDayStats = useMemo(() => {
    if (activeDay === 'matrix') {
      const day1Present = baseParticipants.filter(p => checkInMap.day1?.[p.key]?.checkedIn).length;
      const day2Present = baseParticipants.filter(p => checkInMap.day2?.[p.key]?.checkedIn).length;
      const day3Present = baseParticipants.filter(p => checkInMap.day3?.[p.key]?.checkedIn).length;
      const perfectAttendance = baseParticipants.filter(p => 
        checkInMap.day1?.[p.key]?.checkedIn && 
        checkInMap.day2?.[p.key]?.checkedIn && 
        checkInMap.day3?.[p.key]?.checkedIn
      ).length;

      return {
        expected: baseParticipants.length,
        day1Present,
        day2Present,
        day3Present,
        perfectAttendance
      };
    }

    const expected = baseParticipants.length;
    const presentParticipants = baseParticipants.filter(p => checkInMap[activeDay]?.[p.key]?.checkedIn);
    const present = presentParticipants.length;
    const absent = Math.max(0, expected - present);
    const rate = expected > 0 ? Math.round((present / expected) * 100) : 0;
    const femalePresent = presentParticipants.filter(p => /female/i.test(p.gender)).length;

    return {
      expected,
      present,
      absent,
      rate,
      femalePresent
    };
  }, [baseParticipants, activeDay, checkInMap]);

  const dayLabels: Record<HackathonDay, { title: string; date: string; desc: string }> = {
    day1: {
      title: 'Day 1',
      date: 'Thursday, 3 Dec 2026',
      desc: 'Arrival, Team Registration & Hackathon Ideation'
    },
    day2: {
      title: 'Day 2',
      date: 'Friday, 4 Dec 2026',
      desc: 'Intensive Sprint, Tech Mentorship & Prototype Build'
    },
    day3: {
      title: 'Day 3',
      date: 'Saturday, 5 Dec 2026',
      desc: 'Demo Day, Final Pitches, Judging & Awards'
    }
  };

  const handleQuickCheckInAllVisible = () => {
    if (activeDay === 'matrix') return;
    if (window.confirm(`Mark all ${filteredParticipants.length} visible participants as Checked In for ${dayLabels[activeDay].title}?`)) {
      const keys = filteredParticipants.map(p => p.key);
      batchCheckInAll(keys, activeDay, true);
    }
  };

  const handleResetDay = () => {
    if (activeDay === 'matrix') return;
    if (window.confirm(`Are you sure you want to reset all check-in entries for ${dayLabels[activeDay].title}?`)) {
      resetCheckIns(activeDay);
    }
  };

  return (
    <div className="checkin-container">
      {/* Header Row */}
      <div className="section-header-row">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="page-title">Participant Check-in & Attendance Tracker</h1>
            <span className="badge-tag">Tamale Sprint 2026</span>
          </div>
          <p className="page-subtitle">
            Daily physical attendance desk. Record live participant check-ins, manage team arrivals, and monitor daily engagement.
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => exportCheckInReportToExcel(baseParticipants, checkInMap)}
            className="btn-accent"
            title="Download multi-day attendance sheet and absentees list in Excel"
          >
            <Download className="w-4 h-4 mr-1.5 inline" />
            Export Attendance (.xlsx)
          </button>
        </div>
      </div>

      {/* Day Selector Navigation Pills */}
      <div className="checkin-days-bar content-card mb-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
              Select Sprint Day:
            </span>
            {(['day1', 'day2', 'day3'] as HackathonDay[]).map((d) => {
              const info = dayLabels[d];
              const isSelected = activeDay === d;
              const count = baseParticipants.filter(p => checkInMap[d]?.[p.key]?.checkedIn).length;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDay(d)}
                  className={`checkin-day-pill ${isSelected ? 'active' : ''}`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <div>
                    <span className="font-bold">{info.title}</span>
                    <span className="text-[10px] ml-1.5 opacity-80">({count}/{baseParticipants.length})</span>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveDay('matrix')}
              className={`checkin-day-pill matrix-tab ${activeDay === 'matrix' ? 'active' : ''}`}
              title="Compare all 3 days side-by-side"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Multi-Day Matrix</span>
            </button>
          </div>

          {activeDay !== 'matrix' && (
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{dayLabels[activeDay].date} • {dayLabels[activeDay].desc}</span>
            </div>
          )}
        </div>
      </div>

      {/* Top Level Metric Cards for Active Day */}
      {activeDay !== 'matrix' ? (
        <div className="kpi-grid mb-6">
          <div className="kpi-card highlight-blue">
            <div className="kpi-header">
              <span className="kpi-title">Expected Participants</span>
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div className="kpi-value">{currentDayStats.expected}</div>
            <div className="kpi-subtext">
              {cohortFilter === 'finalists' ? 'Confirmed Finalists & Team Members' : 'All Registered Applicants'}
            </div>
          </div>

          <div className="kpi-card highlight-emerald">
            <div className="kpi-header">
              <span className="kpi-title">Checked In (Present)</span>
              <UserCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="kpi-value text-emerald-400">
              {currentDayStats.present}
              <span className="text-sm font-normal text-slate-400 ml-2">({currentDayStats.rate}%)</span>
            </div>
            <div className="progress-bar-bg mt-2">
              <div 
                className="progress-bar-fill emerald" 
                style={{ width: `${currentDayStats.rate}%` }} 
              />
            </div>
            <div className="kpi-subtext mt-1.5">
              Includes {currentDayStats.femalePresent} female participants
            </div>
          </div>

          <div className="kpi-card highlight-amber">
            <div className="kpi-header">
              <span className="kpi-title">Absent / Not Arrived</span>
              <UserX className="w-5 h-5 text-amber-400" />
            </div>
            <div className="kpi-value text-amber-400">{currentDayStats.absent}</div>
            <div className="kpi-subtext">
              {currentDayStats.absent === 0 ? '🎉 Full attendance recorded!' : 'Pending verification at check-in desk'}
            </div>
          </div>

          <div className="kpi-card highlight-purple">
            <div className="kpi-header">
              <span className="kpi-title">Catering & Logistics</span>
              <Sparkles className="w-5 h-5 text-purple-400" />
            </div>
            <div className="kpi-value text-purple-300">
              {baseParticipants.filter(p => checkInMap[activeDay]?.[p.key]?.checkedIn && /halal/i.test(p.dietaryRequirements)).length}
              <span className="text-xs font-normal text-slate-400 ml-1.5">Halal Meals</span>
            </div>
            <div className="kpi-subtext">
              {baseParticipants.filter(p => checkInMap[activeDay]?.[p.key]?.checkedIn && p.needsAccommodation).length} require Tamale lodging
            </div>
          </div>
        </div>
      ) : (
        <div className="kpi-grid mb-6">
          <div className="kpi-card highlight-blue">
            <div className="kpi-header">
              <span className="kpi-title">Total Expected Cohort</span>
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div className="kpi-value">{currentDayStats.expected}</div>
            <div className="kpi-subtext">Participants across all teams</div>
          </div>

          <div className="kpi-card highlight-emerald">
            <div className="kpi-header">
              <span className="kpi-title">Day 1 Attendance</span>
              <Calendar className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="kpi-value text-emerald-400">
              {currentDayStats.day1Present}
              <span className="text-xs font-normal text-slate-400 ml-1">
                ({Math.round(((currentDayStats.day1Present || 0) / (currentDayStats.expected || 1)) * 100)}%)
              </span>
            </div>
            <div className="kpi-subtext">3 Dec (Registration & Ideation)</div>
          </div>

          <div className="kpi-card highlight-emerald">
            <div className="kpi-header">
              <span className="kpi-title">Day 2 Attendance</span>
              <Calendar className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="kpi-value text-emerald-400">
              {currentDayStats.day2Present}
              <span className="text-xs font-normal text-slate-400 ml-1">
                ({Math.round(((currentDayStats.day2Present || 0) / (currentDayStats.expected || 1)) * 100)}%)
              </span>
            </div>
            <div className="kpi-subtext">4 Dec (Sprint & Prototype)</div>
          </div>

          <div className="kpi-card highlight-purple">
            <div className="kpi-header">
              <span className="kpi-title">Day 3 (Finals)</span>
              <Calendar className="w-5 h-5 text-purple-400" />
            </div>
            <div className="kpi-value text-purple-400">
              {currentDayStats.day3Present}
              <span className="text-xs font-normal text-slate-400 ml-1">
                ({Math.round(((currentDayStats.day3Present || 0) / (currentDayStats.expected || 1)) * 100)}%)
              </span>
            </div>
            <div className="kpi-subtext">5 Dec (Demo Day & Awards)</div>
          </div>
        </div>
      )}

      {/* Control & Search Bar */}
      <div className="filter-panel mb-4">
        <div className="search-box">
          <Search className="w-4 h-4 search-icon" />
          <input
            type="text"
            placeholder="Search participant name, team, student ID, email, phone or school..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-controls-row">
          {/* Cohort filter */}
          <select
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value as any)}
            className="filter-select"
          >
            <option value="finalists">Selected Finalists Only ({allParticipants.filter(p => p.status === 'Selected / Finalist').length})</option>
            <option value="all">All Registered Applicants ({allParticipants.length})</option>
          </select>

          {/* Attendance status filter (only when on specific day) */}
          {activeDay !== 'matrix' && (
            <select
              value={attendanceFilter}
              onChange={(e) => setAttendanceFilter(e.target.value as any)}
              className="filter-select"
            >
              <option value="all">All Attendance Statuses</option>
              <option value="present">✓ Checked In (Present Only)</option>
              <option value="absent">✗ Absent / Not Arrived</option>
            </select>
          )}

          {/* Track filter */}
          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Thematic Tracks</option>
            <option value="agriculture">Climate-Smart Agriculture</option>
            <option value="finance">Digital Finance & Markets</option>
            <option value="circular">Circular Economy & Energy</option>
          </select>

          {/* Grouping Toggle */}
          {activeDay !== 'matrix' && (
            <div className="view-mode-toggle-group">
              <button
                type="button"
                onClick={() => setViewGrouping('teams')}
                className={`view-toggle-btn ${viewGrouping === 'teams' ? 'active' : ''}`}
              >
                <Users className="w-3.5 h-3.5 mr-1" />
                Group by Team
              </button>
              <button
                type="button"
                onClick={() => setViewGrouping('participants')}
                className={`view-toggle-btn ${viewGrouping === 'participants' ? 'active' : ''}`}
              >
                <User className="w-3.5 h-3.5 mr-1" />
                Individual List
              </button>
            </div>
          )}

          {/* Bulk Desk Actions */}
          {activeDay !== 'matrix' && (
            <div className="flex gap-2 ml-auto flex-wrap">
              <button
                type="button"
                onClick={handleQuickCheckInAllVisible}
                className="btn-secondary text-xs py-1.5 px-3"
                title="Mark all participants currently visible in list as checked in"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-400 inline" />
                Check In All Visible ({filteredParticipants.length})
              </button>

              <button
                type="button"
                onClick={handleResetDay}
                className="text-xs text-slate-400 hover:text-red-400 py-1.5 px-2.5 rounded bg-slate-900 border border-slate-800"
                title="Clear all check-in entries for this day"
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
                Reset Day
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area: Single Day Check-in Desk OR Multi-Day Matrix */}
      {activeDay !== 'matrix' ? (
        viewGrouping === 'teams' ? (
          /* ========================================================
             1. Group by Team View
             ======================================================== */
          <div className="space-y-4">
            {groupedByTeam.length === 0 ? (
              <div className="content-card text-center py-10">
                <AlertTriangle className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                <p className="text-slate-300 font-semibold">No participants found matching your criteria.</p>
                <p className="text-xs text-slate-500 mt-1">Try loosening the search or changing the filter.</p>
              </div>
            ) : (
              groupedByTeam.map((group) => {
                const checkedInCount = group.members.filter(m => checkInMap[activeDay]?.[m.key]?.checkedIn).length;
                const isAllCheckedIn = checkedInCount === group.members.length && group.members.length > 0;
                const isPartiallyCheckedIn = checkedInCount > 0 && checkedInCount < group.members.length;

                return (
                  <div key={group.applicantId} className="checkin-team-card content-card">
                    {/* Team Header */}
                    <div className="checkin-team-header">
                      <div className="flex items-center gap-2.5 flex-wrap min-w-0 flex-1">
                        <div className="checkin-team-avatar">
                          <Users className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-sm text-white">
                              {group.teamName}
                            </h3>
                            <span className="track-pill text-[10px]">
                              {group.track.split(' ')[0]}
                            </span>
                          </div>
                          <span className="text-xs text-slate-400">
                            Headcount: {group.members.length} participants
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`checkin-status-badge ${isAllCheckedIn ? 'complete' : isPartiallyCheckedIn ? 'partial' : 'none'}`}>
                          {checkedInCount} of {group.members.length} Present
                        </span>

                        <button
                          type="button"
                          onClick={() => batchCheckInTeam(group.applicantId, activeDay, !isAllCheckedIn)}
                          className={`btn-checkin-team ${isAllCheckedIn ? 'undo' : 'checkin'}`}
                        >
                          {isAllCheckedIn ? (
                            <>
                              <RotateCcw className="w-3.5 h-3.5 mr-1 inline" />
                              Undo Team
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5 mr-1 inline" />
                              Check In All
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Member Rosters */}
                    <div className="checkin-members-list mt-3">
                      {group.members.map((member) => {
                        const checkInEntry = checkInMap[activeDay]?.[member.key];
                        const isCheckedIn = Boolean(checkInEntry?.checkedIn);
                        const isFemale = /female/i.test(member.gender);

                        return (
                          <div
                            key={member.key}
                            className={`checkin-member-row ${isCheckedIn ? 'checked-in' : 'absent'}`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className={`member-status-dot ${isCheckedIn ? 'present' : 'absent'}`} />

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <strong className="text-sm text-white">{member.name}</strong>
                                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${member.isLead ? 'bg-amber-950/80 text-amber-300 border border-amber-800' : 'bg-slate-800 text-slate-300'}`}>
                                    {member.isLead ? '👑 Team Lead' : member.role}
                                  </span>
                                  <span className={`text-[10px] px-1 rounded ${isFemale ? 'bg-pink-950/60 text-pink-300' : 'bg-slate-800 text-slate-400'}`}>
                                    {member.gender}
                                  </span>
                                  {member.studentId && (
                                    <span className="text-[10px] font-mono text-slate-400">
                                      ID: {member.studentId}
                                    </span>
                                  )}
                                </div>

                                <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3 flex-wrap">
                                  <span>{member.programme} • {member.institution.split(',')[0]}</span>
                                  {member.phone && (
                                    <a href={`tel:${member.phone}`} className="text-slate-300 hover:text-emerald-400 flex items-center gap-1">
                                      <Phone className="w-3 h-3 text-slate-500" />
                                      {member.phone}
                                    </a>
                                  )}
                                  {member.email && (
                                    <a href={`mailto:${member.email}`} className="text-slate-400 hover:text-blue-400 flex items-center gap-1">
                                      <Mail className="w-3 h-3 text-slate-500" />
                                      {member.email}
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Action Button */}
                            <div className="flex items-center gap-2">
                              {isCheckedIn ? (
                                <button
                                  type="button"
                                  onClick={() => toggleCheckIn(member.key, activeDay)}
                                  className="btn-checked-in"
                                  title="Click to undo check-in"
                                >
                                  <Check className="w-4 h-4 text-emerald-400" />
                                  <span>Present</span>
                                  <span className="checkin-time-pill">{checkInEntry?.checkedInAt || 'Checked in'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => toggleCheckIn(member.key, activeDay)}
                                  className="btn-mark-present"
                                >
                                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                                  Check In
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* ========================================================
             2. Individual List View
             ======================================================== */
          <div className="table-responsive content-card">
            <div className="mobile-scroll-hint no-print">← Swipe horizontally to see all columns →</div>
            <table className="custom-table text-xs">
              <thead>
                <tr>
                  <th className="w-10">Status</th>
                  <th>Participant Name</th>
                  <th>Assigned Team</th>
                  <th>Track</th>
                  <th>Institution & Student ID</th>
                  <th>Contact Info</th>
                  <th>Check-In Time</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredParticipants.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-state-cell text-center py-8">
                      No participants found matching this filter.
                    </td>
                  </tr>
                ) : (
                  filteredParticipants.map((p) => {
                    const checkInEntry = checkInMap[activeDay]?.[p.key];
                    const isCheckedIn = Boolean(checkInEntry?.checkedIn);

                    return (
                      <tr key={p.key} className={isCheckedIn ? 'bg-emerald-950/10' : ''}>
                        <td className="text-center">
                          {isCheckedIn ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" />
                          ) : (
                            <XCircle className="w-4 h-4 text-slate-500 mx-auto" />
                          )}
                        </td>
                        <td>
                          <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                            {p.name}
                            {p.isLead && <span className="text-[10px] text-amber-400">👑 Lead</span>}
                          </div>
                          <div className="text-[11px] text-slate-400">{p.gender} • {p.role}</div>
                        </td>
                        <td>
                          <span className="font-medium text-slate-200">{p.teamName}</span>
                        </td>
                        <td>
                          <span className="track-pill text-[10px]">{p.track.split(' ')[0]}</span>
                        </td>
                        <td>
                          <div className="text-slate-300">{p.institution.split(',')[0]}</div>
                          <div className="text-[10px] text-slate-400">{p.studentId || p.programme}</div>
                        </td>
                        <td>
                          <div className="text-slate-300">{p.phone}</div>
                          <div className="text-[10px] text-slate-400">{p.email}</div>
                        </td>
                        <td>
                          {isCheckedIn ? (
                            <span className="text-emerald-400 font-semibold">{checkInEntry?.checkedInAt || 'Checked In'}</span>
                          ) : (
                            <span className="text-slate-500">Not arrived</span>
                          )}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() => toggleCheckIn(p.key, activeDay)}
                            className={isCheckedIn ? 'btn-checked-in text-xs py-1 px-2.5' : 'btn-mark-present text-xs py-1 px-2.5'}
                          >
                            {isCheckedIn ? 'Undo' : 'Check In'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* ========================================================
           3. Multi-Day Matrix View
           ======================================================== */
        <div className="table-responsive content-card">
          <div className="mobile-scroll-hint no-print">← Swipe horizontally to see all columns →</div>
          <table className="custom-table text-xs">
            <thead>
              <tr>
                <th className="w-10">No.</th>
                <th>Participant Name</th>
                <th>Assigned Team</th>
                <th>Track</th>
                <th className="text-center">Day 1 (3 Dec)</th>
                <th className="text-center">Day 2 (4 Dec)</th>
                <th className="text-center">Day 3 (5 Dec)</th>
                <th className="text-center">Total Present</th>
                <th className="text-center">Attendance %</th>
                <th>Phone</th>
              </tr>
            </thead>
            <tbody>
              {filteredParticipants.map((p, idx) => {
                const day1Present = Boolean(checkInMap.day1?.[p.key]?.checkedIn);
                const day2Present = Boolean(checkInMap.day2?.[p.key]?.checkedIn);
                const day3Present = Boolean(checkInMap.day3?.[p.key]?.checkedIn);

                let daysAttended = 0;
                if (day1Present) daysAttended++;
                if (day2Present) daysAttended++;
                if (day3Present) daysAttended++;

                const attendanceRate = Math.round((daysAttended / 3) * 100);

                return (
                  <tr key={p.key} className={daysAttended === 3 ? 'bg-emerald-950/15' : daysAttended === 0 ? 'bg-rose-950/10' : ''}>
                    <td className="text-slate-500 text-center">{idx + 1}</td>
                    <td>
                      <strong className="text-slate-100">{p.name}</strong>
                      <div className="text-[10px] text-slate-400">{p.role} • {p.gender}</div>
                    </td>
                    <td>
                      <span className="text-slate-200">{p.teamName}</span>
                    </td>
                    <td>
                      <span className="track-pill text-[10px]">{p.track.split(' ')[0]}</span>
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        onClick={() => toggleCheckIn(p.key, 'day1')}
                        className={`matrix-toggle-badge ${day1Present ? 'present' : 'absent'}`}
                        title="Click to toggle Day 1 check-in"
                      >
                        {day1Present ? '✓ Present' : '✗ Absent'}
                      </button>
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        onClick={() => toggleCheckIn(p.key, 'day2')}
                        className={`matrix-toggle-badge ${day2Present ? 'present' : 'absent'}`}
                        title="Click to toggle Day 2 check-in"
                      >
                        {day2Present ? '✓ Present' : '✗ Absent'}
                      </button>
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        onClick={() => toggleCheckIn(p.key, 'day3')}
                        className={`matrix-toggle-badge ${day3Present ? 'present' : 'absent'}`}
                        title="Click to toggle Day 3 check-in"
                      >
                        {day3Present ? '✓ Present' : '✗ Absent'}
                      </button>
                    </td>
                    <td className="text-center font-bold text-slate-200">
                      {daysAttended}/3
                    </td>
                    <td className="text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${daysAttended === 3 ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : daysAttended > 0 ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-rose-950 text-rose-300 border border-rose-800'}`}>
                        {attendanceRate}%
                      </span>
                    </td>
                    <td>
                      <a href={`tel:${p.phone}`} className="text-slate-400 hover:text-white">
                        {p.phone || 'N/A'}
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
