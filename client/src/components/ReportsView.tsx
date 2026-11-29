import React from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  Printer, 
  Download, 
  FileSpreadsheet, 
  Users, 
  Award, 
  HeartHandshake, 
  Building, 
  MapPin, 
  Utensils, 
  Laptop, 
  CheckCircle2, 
  Sparkles,
  PieChart
} from 'lucide-react';
import { exportReportSummaryToExcel, exportApplicantsToExcel, exportSelectedParticipantsToExcel } from '../utils/exporter';

export const ReportsView: React.FC = () => {
  const { applicants } = useHackathon();

  const totalApps = applicants.length;
  const individuals = applicants.filter(a => a.applyType === 'individual').length;
  const teams = applicants.filter(a => a.applyType === 'team').length;
  const totalParticipants = applicants.reduce((acc, a) => acc + (a.memberCount || a.members?.length || 1), 0);

  // Status metrics & Headcount calculations
  const eligibleApps = applicants.filter(a => a.status === 'Eligible' || a.status === 'Under Review');
  const eligible = eligibleApps.length;
  const eligibleHeadcount = eligibleApps.reduce((acc, a) => acc + (a.memberCount || a.members?.length || 1), 0);

  const shortlistedApps = applicants.filter(a => a.status === 'Shortlisted');
  const shortlisted = shortlistedApps.length;
  const shortlistedHeadcount = shortlistedApps.reduce((acc, a) => acc + (a.memberCount || a.members?.length || 1), 0);

  const waitlistedApps = applicants.filter(a => a.status === 'Waitlisted');
  const waitlisted = waitlistedApps.length;
  const waitlistedHeadcount = waitlistedApps.reduce((acc, a) => acc + (a.memberCount || a.members?.length || 1), 0);

  const rejected = applicants.filter(a => a.status === 'Rejected').length;
  const disqualified = applicants.filter(a => a.status === 'Disqualified').length;

  // Selected Finalist metrics (Critical for Operations Planning)
  const selectedApplicants = applicants.filter(a => a.status === 'Selected / Finalist');
  const selected = selectedApplicants.length;
  const selectedTeams = selectedApplicants.filter(a => a.applyType === 'team');
  const selectedIndividuals = selectedApplicants.filter(a => a.applyType === 'individual');

  const selectedTeamMembersHeadcount = selectedTeams.reduce((acc, t) => acc + (t.memberCount || t.members?.length || 1), 0);
  const selectedIndividualHeadcount = selectedIndividuals.length;
  const totalSelectedHeadcount = selectedTeamMembersHeadcount + selectedIndividualHeadcount;

  // Selected finalists logistics planning
  const selectedAccomHeadcount = selectedApplicants
    .filter(a => a.needsAccommodation)
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  const selectedTravelHeadcount = selectedApplicants
    .filter(a => a.needsTravelSupport)
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  const selectedHalalHeadcount = selectedApplicants
    .filter(a => /halal/i.test(a.dietaryRequirements))
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  const selectedVegHeadcount = selectedApplicants
    .filter(a => /vegetarian/i.test(a.dietaryRequirements))
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  const selectedStandardDietHeadcount = Math.max(0, totalSelectedHeadcount - (selectedHalalHeadcount + selectedVegHeadcount));

  // Selected cohort track breakdown
  const selectedAgricTeams = selectedTeams.filter(t => /agriculture|agri|food/i.test(t.trackFirstChoice));
  const selectedAgricHeadcount = selectedApplicants
    .filter(a => /agriculture|agri|food/i.test(a.trackFirstChoice))
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  const selectedFinTeams = selectedTeams.filter(t => /finance|market/i.test(t.trackFirstChoice));
  const selectedFinHeadcount = selectedApplicants
    .filter(a => /finance|market/i.test(a.trackFirstChoice))
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  const selectedCircTeams = selectedTeams.filter(t => /circular|energy|clean/i.test(t.trackFirstChoice));
  const selectedCircHeadcount = selectedApplicants
    .filter(a => /circular|energy|clean/i.test(a.trackFirstChoice))
    .reduce((acc, a) => acc + (a.applyType === 'team' ? (a.memberCount || a.members?.length || 1) : 1), 0);

  // Overall track breakdown
  const agApps = applicants.filter(a => /agriculture|agri|food/i.test(a.trackFirstChoice));
  const finApps = applicants.filter(a => /finance|market/i.test(a.trackFirstChoice));
  const circApps = applicants.filter(a => /circular|energy|clean/i.test(a.trackFirstChoice));

  // Inclusivity & Diversity
  const femaleLeads = applicants.filter(a => /female/i.test(a.gender)).length;
  const femaleInclusionTeams = applicants.filter(a => a.hasFemaleMember).length;
  const firstGenTertiary = applicants.filter(a => a.firstInFamilyTertiary).length;
  const ruralBackground = applicants.filter(a => /rural/i.test(a.communityType)).length;
  const periUrbanBackground = applicants.filter(a => /peri-urban/i.test(a.communityType)).length;
  const urbanBackground = applicants.filter(a => /urban/i.test(a.communityType)).length;
  const disabilitySupportCount = applicants.filter(a => a.needsDisabilitySupport).length;

  // Logistics
  const needsTravel = applicants.filter(a => a.needsTravelSupport).length;
  const needsAccom = applicants.filter(a => a.needsAccommodation).length;
  const hasLaptop = applicants.filter(a => /yes/i.test(a.laptopAccess)).length;

  // Dietary
  const halalCount = applicants.filter(a => /halal/i.test(a.dietaryRequirements)).length;
  const vegetarianCount = applicants.filter(a => /vegetarian/i.test(a.dietaryRequirements)).length;
  const standardDietCount = totalApps - (halalCount + vegetarianCount);

  // Geographic travel origins
  const travelOrigins = applicants.reduce((acc: Record<string, number>, a) => {
    const city = a.travelCity || 'Tamale';
    acc[city] = (acc[city] || 0) + 1;
    return acc;
  }, {});

  const sortedOrigins = Object.entries(travelOrigins).sort((a, b) => b[1] - a[1]).slice(0, 8);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="reports-container">
      {/* Action Header */}
      <div className="section-header-row no-print">
        <div>
          <h1 className="page-title">Executive Selection & Programme Report</h1>
          <p className="page-subtitle">
            Comprehensive presentation-ready report on applications, candidate scoring, diversity, and event logistics.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="btn-secondary"
          >
            <Printer className="w-4 h-4 mr-1.5 inline" />
            Print / Save as PDF
          </button>

          <button
            type="button"
            onClick={() => exportSelectedParticipantsToExcel(applicants)}
            className="btn-accent"
            title="Export individual participant-level roster with assigned team names"
          >
            <Users className="w-4 h-4 mr-1.5 inline" />
            Export Selected Participants (.xlsx)
          </button>

          <button
            type="button"
            onClick={() => exportReportSummaryToExcel(applicants)}
            className="btn-primary"
          >
            <Download className="w-4 h-4 mr-1.5 inline" />
            Export Executive Excel
          </button>
        </div>
      </div>

      {/* Printable Report Document Card */}
      <div className="report-paper content-card">
        {/* Document Header */}
        <div className="report-doc-header">
          <div className="flex justify-between items-start border-b border-slate-700/60 pb-5">
            <div>
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest block mb-1">
                Official Programme Report
              </span>
              <h2 className="text-2xl font-black text-white">
                Northern Ghana Innovation Hackathon 2026
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Applications Screening, Evaluation Matrix & Selection Lifecycle Summary
              </p>
              <p className="text-[11px] text-slate-400">
                Partners: European Union (EU) • UNCDF • University for Development Studies (UDS)
              </p>
            </div>

            <div className="text-right text-xs text-slate-400">
              <div>Generated: <strong>{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</strong></div>
              <div>Event Dates: <strong>3–5 December 2026</strong></div>
              <div>Host Venue: <strong>Tamale, Northern Ghana</strong></div>
            </div>
          </div>
        </div>

        {/* Executive Summary Narrative */}
        <div className="report-section mt-6">
          <h3 className="report-section-title">1. Executive Summary & Finalist Headcount for Planning</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            The call for applications for the Northern Ghana Innovation Hackathon 2026 attracted a total of{' '}
            <strong className="text-emerald-400 font-bold">{totalApps} unique applications</strong> representing{' '}
            <strong className="text-emerald-400 font-bold">{totalParticipants} youth innovators and aspiring entrepreneurs</strong>{' '}
            across the 5 northern regions (Northern, Upper East, Upper West, Savannah, and North East) and partner technical universities.
            A strong gender-inclusive representation was achieved, with{' '}
            <strong className="text-pink-400 font-bold">{Math.round((femaleInclusionTeams / totalApps) * 100)}% of applications</strong>{' '}
            featuring female team members or direct female leadership.
          </p>

          {/* Dedicated Operations Planning Banner */}
          <div className="planning-headcount-banner">
            <div className="flex justify-between items-center border-b border-emerald-500/30 pb-2 mb-2">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-400" />
                Finalist Selection & Operations Planning Headcount Matrix
              </span>
              <span className="text-xs font-semibold text-slate-300">
                Official Hackathon Cohort Capacity
              </span>
            </div>

            <div className="planning-grid">
              <div className="planning-stat-box highlight-emerald">
                <span className="planning-stat-label">Selected Teams</span>
                <div className="planning-stat-val text-emerald-400">{selectedTeams.length} <span className="text-xs font-normal text-slate-400">Teams</span></div>
                <span className="planning-stat-desc">Representing {selectedTeamMembersHeadcount} team participants</span>
              </div>

              <div className="planning-stat-box highlight-indigo">
                <span className="planning-stat-label">Selected Solo Candidates</span>
                <div className="planning-stat-val text-indigo-300">{selectedIndividuals.length} <span className="text-xs font-normal text-slate-400">Solo</span></div>
                <span className="planning-stat-desc">Individual finalists ready for placement</span>
              </div>

              <div className="planning-stat-box highlight-emerald">
                <span className="planning-stat-label">Total Finalist Headcount</span>
                <div className="planning-stat-val text-emerald-300">{totalSelectedHeadcount} <span className="text-xs font-normal text-slate-400">People</span></div>
                <span className="planning-stat-desc">Total venue badges, chairs & catering needed</span>
              </div>

              <div className="planning-stat-box highlight-amber">
                <span className="planning-stat-label">Tamale Accommodation</span>
                <div className="planning-stat-val text-amber-400">{selectedAccomHeadcount} <span className="text-xs font-normal text-slate-400">Beds</span></div>
                <span className="planning-stat-desc">Finalist participants requesting lodging</span>
              </div>

              <div className="planning-stat-box highlight-pink">
                <span className="planning-stat-label">Travel Grant Subsidies</span>
                <div className="planning-stat-val text-pink-400">{selectedTravelHeadcount} <span className="text-xs font-normal text-slate-400">Grants</span></div>
                <span className="planning-stat-desc">Finalists traveling from outside Tamale</span>
              </div>
            </div>

            {/* Selected Dietary Planning Row */}
            <div className="mt-3 pt-2.5 border-t border-slate-700/60 flex flex-wrap justify-between items-center text-xs">
              <span className="text-slate-400">
                <Utensils className="w-3.5 h-3.5 inline mr-1 text-emerald-400" />
                <strong>Finalist Catering Breakdown (Headcount):</strong>
              </span>
              <div className="flex gap-4">
                <span className="text-slate-300">Halal: <strong className="text-emerald-400">{selectedHalalHeadcount} pax</strong></span>
                <span className="text-slate-300">Vegetarian: <strong className="text-blue-400">{selectedVegHeadcount} pax</strong></span>
                <span className="text-slate-300">Standard: <strong className="text-slate-200">{selectedStandardDietHeadcount} pax</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Key Selection Funnel Table */}
        <div className="report-section mt-6">
          <h3 className="report-section-title">2. Application & Selection Funnel (Applications vs Participant Headcount)</h3>
          <table className="custom-table text-xs">
            <thead>
              <tr>
                <th>Selection Stage</th>
                <th className="text-center">Applications / Teams</th>
                <th className="text-center">Individual Headcount</th>
                <th className="text-center">% of Total</th>
                <th>Status Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-semibold text-slate-200">1. Total Submissions Received</td>
                <td className="text-center font-bold text-slate-100">{totalApps} dossiers</td>
                <td className="text-center font-bold text-slate-100">{totalParticipants} participants</td>
                <td className="text-center font-medium">100%</td>
                <td className="text-slate-400">Total valid form entries parsed & deduplicated</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-200">2. Screened Eligible Candidates</td>
                <td className="text-center font-bold text-blue-400">{eligible} dossiers</td>
                <td className="text-center font-bold text-blue-400">{eligibleHeadcount} participants</td>
                <td className="text-center font-medium">{Math.round((eligible / totalApps) * 100)}%</td>
                <td className="text-slate-400">Age 18+, code of conduct agreed, university enrolled</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-200">3. Shortlisted for Skills Bootcamp</td>
                <td className="text-center font-bold text-amber-400">{shortlisted} dossiers</td>
                <td className="text-center font-bold text-amber-400">{shortlistedHeadcount} participants</td>
                <td className="text-center font-medium">{Math.round((shortlisted / totalApps) * 100)}%</td>
                <td className="text-slate-400">Passed initial scoring rubric cutoff (≥ 70 pts)</td>
              </tr>
              <tr className="bg-emerald-950/30 font-bold">
                <td className="text-emerald-300">4. Selected Finalists for Tamale Hackathon</td>
                <td className="text-center text-emerald-400 text-sm">
                  {selected} ({selectedTeams.length} Teams + {selectedIndividuals.length} Solo)
                </td>
                <td className="text-center text-emerald-300 text-sm">
                  {totalSelectedHeadcount} participants
                </td>
                <td className="text-center text-emerald-300">{Math.round((selected / totalApps) * 100)}%</td>
                <td className="text-emerald-300 font-normal">Firm finalists for in-person sprint (Planning target)</td>
              </tr>
              <tr>
                <td className="font-medium text-slate-400">5. Waitlisted Reserve Pool</td>
                <td className="text-center text-slate-300">{waitlisted} dossiers</td>
                <td className="text-center text-slate-300">{waitlistedHeadcount} participants</td>
                <td className="text-center text-slate-400">{Math.round((waitlisted / totalApps) * 100)}%</td>
                <td className="text-slate-400">Eligible reserves available for vacancy backfill</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 3. Thematic Challenge Tracks */}
        <div className="report-section mt-6">
          <h3 className="report-section-title">3. Thematic Challenge Track Distribution</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
              <span className="text-xs text-emerald-400 font-semibold block mb-1">
                Climate-Smart Agriculture & Food Systems
              </span>
              <div className="text-2xl font-black text-white">{agApps.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">
                {Math.round((agApps.length / totalApps) * 100)}% of total • Focus on post-harvest loss, solar irrigation, biocontrol & weather alerts.
              </p>
            </div>

            <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
              <span className="text-xs text-blue-400 font-semibold block mb-1">
                Digital Finance & Inclusive Markets
              </span>
              <div className="text-2xl font-black text-white">{finApps.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">
                {Math.round((finApps.length / totalApps) * 100)}% of total • Focus on digital Susu, USSD records, MoMo credit scores, and market link apps.
              </p>
            </div>

            <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
              <span className="text-xs text-purple-400 font-semibold block mb-1">
                Circular Economy & Clean Energy
              </span>
              <div className="text-2xl font-black text-white">{circApps.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">
                {Math.round((circApps.length / totalApps) * 100)}% of total • Focus on agro-waste briquettes, plastic recycling, and clean cookstoves.
              </p>
            </div>
          </div>
        </div>

        {/* 4. Diversity & Inclusion */}
        <div className="report-section mt-6">
          <h3 className="report-section-title">4. Inclusivity, Diversity & Social Impact</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-center">
              <span className="text-[11px] text-slate-400 block">Female Inclusion</span>
              <div className="text-xl font-bold text-pink-400 mt-1">
                {Math.round((femaleInclusionTeams / totalApps) * 100)}%
              </div>
              <span className="text-[10px] text-slate-500">{femaleInclusionTeams} Teams/Leads</span>
            </div>

            <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-center">
              <span className="text-[11px] text-slate-400 block">1st Generation Tertiary</span>
              <div className="text-xl font-bold text-emerald-400 mt-1">
                {Math.round((firstGenTertiary / totalApps) * 100)}%
              </div>
              <span className="text-[10px] text-slate-500">{firstGenTertiary} Students</span>
            </div>

            <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-center">
              <span className="text-[11px] text-slate-400 block">Rural / Peri-urban</span>
              <div className="text-xl font-bold text-amber-400 mt-1">
                {Math.round(((ruralBackground + periUrbanBackground) / totalApps) * 100)}%
              </div>
              <span className="text-[10px] text-slate-500">{ruralBackground + periUrbanBackground} Candidates</span>
            </div>

            <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-center">
              <span className="text-[11px] text-slate-400 block">Disability Support</span>
              <div className="text-xl font-bold text-indigo-400 mt-1">
                {disabilitySupportCount}
              </div>
              <span className="text-[10px] text-slate-500">Accommodations requested</span>
            </div>
          </div>
        </div>

        {/* 5. Logistics & Event Operations Budgeting */}
        <div className="report-section mt-6">
          <h3 className="report-section-title">5. Event Logistics & Operations Planning (Tamale, 3–5 Dec 2026)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="detail-section-card">
              <h4 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-400" /> Accommodation in Tamale
              </h4>
              <div className="text-2xl font-black text-amber-400">{needsAccom}</div>
              <p className="text-[11px] text-slate-400 mt-1">
                Applicants requesting residential accommodation during the 3 hackathon nights.
              </p>
            </div>

            <div className="detail-section-card">
              <h4 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-emerald-400" /> Dietary Preferences
              </h4>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Halal Certified:</span>
                  <span className="font-semibold text-emerald-400">{halalCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Vegetarian:</span>
                  <span className="font-semibold text-blue-400">{vegetarianCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Standard Catering:</span>
                  <span className="font-semibold text-slate-200">{standardDietCount}</span>
                </div>
              </div>
            </div>

            <div className="detail-section-card">
              <h4 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <Laptop className="w-4 h-4 text-blue-400" /> Technical Readiness
              </h4>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Laptop Ready:</span>
                  <span className="font-semibold text-emerald-400">{hasLaptop}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Travel Support Required:</span>
                  <span className="font-semibold text-amber-400">{needsTravel}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Travel Origin Hubs */}
          <div className="mt-4 p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
            <span className="text-xs font-semibold text-slate-300 block mb-2">Key Travel Origins:</span>
            <div className="flex flex-wrap gap-2 text-xs">
              {sortedOrigins.map(([city, count], i) => (
                <span key={i} className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 border border-slate-700">
                  {city}: <strong>{count}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 6. Selected Finalist Teams & Grouped Member Rosters */}
        <div className="report-section mt-6">
          <div className="flex justify-between items-center mb-2">
            <h3 className="report-section-title mb-0">
              6. Selected Finalist Teams & Grouped Member Rosters ({selectedTeams.length} Teams • {selectedTeamMembersHeadcount} Participants)
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs text-emerald-400 font-semibold">
                Total Finalist Headcount: {totalSelectedHeadcount}
              </span>
              <button
                type="button"
                onClick={() => exportSelectedParticipantsToExcel(applicants)}
                className="btn-secondary text-xs py-1 px-2.5 no-print"
                title="Download participant-by-participant Excel roster with assigned team names"
              >
                <Download className="w-3.5 h-3.5 mr-1 inline" />
                Download Roster (.xlsx)
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-300 mb-4">
            Official operational roster of confirmed teams and participants invited to the Tamale in-person hackathon sprint.
          </p>

          {selectedTeams.length === 0 ? (
            <div className="p-4 border border-dashed border-slate-700 rounded-lg text-center text-xs text-slate-400">
              No teams are currently marked as "Selected / Finalist". Select teams from the Selection & Scoring Room or Applicants Directory to populate this roster.
            </div>
          ) : (
            <div className="space-y-4">
              {selectedTeams.map((team, idx) => {
                const isCustom = team.flags?.some(f => f.toLowerCase().includes('formed') || f.toLowerCase().includes('committee'));
                return (
                  <div key={team.id} className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                    <div className="flex justify-between items-start pb-2 border-b border-slate-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-sm text-white">
                            #{idx + 1}. {team.teamName || team.fullName}
                          </span>
                          {isCustom && (
                            <span className="badge-tag">Custom Assembled Team</span>
                          )}
                          {team.hasFemaleMember && (
                            <span className="female-dot" title="Female inclusion" />
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Track: <strong className="text-emerald-400">{team.trackFirstChoice}</strong> • Institution: {team.institution.split(',')[0]} • Travel from: {team.travelCity}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs px-2.5 py-1 rounded bg-emerald-950 text-emerald-300 font-bold border border-emerald-800">
                          {team.memberCount || team.members?.length || 1} Headcount
                        </span>
                        <div className="text-[11px] text-slate-400 mt-1">Score: {team.scores?.total || 0}/100</div>
                      </div>
                    </div>

                    {/* Grouped Team Members List */}
                    <div className="mt-2.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Grouped Members:
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {team.members && team.members.length > 0 ? (
                          team.members.map((m, mIdx) => {
                            const isLead = m.role?.toLowerCase().includes('lead') || m.name === team.fullName;
                            const isFemale = /female/i.test(m.gender);
                            return (
                              <div key={mIdx} className={`p-2 rounded-lg border text-xs ${isLead ? 'bg-emerald-950/20 border-emerald-500/40' : 'bg-slate-950/60 border-slate-800'}`}>
                                <div className="flex items-center justify-between">
                                  <strong className="text-slate-200">{m.name}</strong>
                                  <span className={`text-[10px] px-1 rounded ${isFemale ? 'text-pink-300 bg-pink-950/60' : 'text-slate-400 bg-slate-800'}`}>
                                    {m.gender}
                                  </span>
                                </div>
                                <div className="text-[11px] text-indigo-300 mt-0.5">
                                  {isLead ? '👑 Team Lead' : m.role || 'Member'}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {m.programme || 'Student'} • {m.institution?.split(',')[0]}
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-xs text-slate-400 col-span-3">
                            Lead: {team.fullName} ({team.gender}) • {team.email}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sign-off footer */}
        <div className="report-footer mt-8 pt-6 border-t border-slate-700/60 text-xs text-slate-500 flex justify-between">
          <span>Prepared by: Hackathon Organizing Committee & Evaluation Panel</span>
          <span>Northern Ghana Innovation Hackathon MIS Portal</span>
        </div>
      </div>
    </div>
  );
};
