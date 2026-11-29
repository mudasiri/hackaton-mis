import React from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  Users, 
  Award, 
  Sprout, 
  DollarSign, 
  Recycle, 
  HeartHandshake, 
  MapPin, 
  TrendingUp, 
  ShieldCheck, 
  Upload, 
  FileText,
  AlertCircle,
  Building,
  Plane,
  Home
} from 'lucide-react';

export const DashboardView: React.FC = () => {
  const { applicants, setActiveTab, setIsImportModalOpen, updateStatus } = useHackathon();

  const totalApps = applicants.length;
  const individuals = applicants.filter(a => a.applyType === 'individual').length;
  const teams = applicants.filter(a => a.applyType === 'team').length;
  const totalPeople = applicants.reduce((acc, a) => acc + (a.memberCount || 1), 0);

  // Status Funnel
  const eligible = applicants.filter(a => a.status === 'Eligible' || a.status === 'Under Review').length;
  const shortlisted = applicants.filter(a => a.status === 'Shortlisted').length;
  const selected = applicants.filter(a => a.status === 'Selected / Finalist').length;
  const waitlisted = applicants.filter(a => a.status === 'Waitlisted').length;
  const disqualified = applicants.filter(a => a.status === 'Disqualified').length;

  // Track breakdown
  const agTrack = applicants.filter(a => /agriculture|agri|food/i.test(a.trackFirstChoice)).length;
  const finTrack = applicants.filter(a => /finance|market/i.test(a.trackFirstChoice)).length;
  const circularTrack = applicants.filter(a => /circular|energy|clean/i.test(a.trackFirstChoice)).length;

  // Demographics
  const femaleLeads = applicants.filter(a => /female/i.test(a.gender)).length;
  const teamsWithFemale = applicants.filter(a => a.hasFemaleMember).length;
  const firstGen = applicants.filter(a => a.firstInFamilyTertiary).length;
  const ruralOrTown = applicants.filter(a => /rural|peri-urban/i.test(a.communityType)).length;

  // Logistics
  const needsTravel = applicants.filter(a => a.needsTravelSupport).length;
  const needsAccom = applicants.filter(a => a.needsAccommodation).length;
  const needsDisability = applicants.filter(a => a.needsDisabilitySupport).length;

  // University breakdown
  const institutions = applicants.reduce((acc: Record<string, number>, a) => {
    let name = a.institution || 'Unknown';
    if (/university for development studies|uds/i.test(name)) name = 'UDS (Tamale / Nyankpala / City)';
    else if (/tamale technical university|tatu/i.test(name)) name = 'Tamale Technical Univ (TaTU)';
    else if (/technology and applied sciences|utas|navrongo/i.test(name)) name = 'UTAS (Navrongo)';
    else if (/business and integrated development studies|ubids|wa/i.test(name)) name = 'SD Dombo UBIDS (Wa)';
    else if (/knust|kwame nkrumah/i.test(name)) name = 'KNUST (Kumasi)';
    else if (/mines and technology|umat/i.test(name)) name = 'UMaT (Tarkwa / Essikado)';
    else if (/energy and natural resources|uenr/i.test(name)) name = 'UENR (Sunyani)';
    else if (/cape coast|ucc/i.test(name)) name = 'Univ of Cape Coast (UCC)';
    else if (/college of education|hygiene|nursing/i.test(name)) name = 'Colleges of Education / Nursing';
    else name = 'Other Tertiary Institutions';

    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});

  const topInstitutions = Object.entries(institutions)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // Top Ranked Applicants Preview
  const topScored = [...applicants]
    .sort((a, b) => (b.scores?.total || 0) - (a.scores?.total || 0))
    .slice(0, 5);

  return (
    <div className="dashboard-content">
      {/* Clean Slate Alert when database has 0 applicants */}
      {totalApps === 0 && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-800/80 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Database is Reset to 0 Applications</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Your database is empty and waiting for your fresh Google Form spreadsheet. Click below to upload.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="btn-primary shrink-0 text-xs"
          >
            <Upload className="w-3.5 h-3.5 mr-1.5 inline" />
            Upload Fresh Excel File
          </button>
        </div>
      )}

      {/* Welcome & Quick Action Bar */}
      <div className="section-header-row">
        <div>
          <h1 className="page-title">Executive MIS Selection Dashboard</h1>
          <p className="page-subtitle">
            Real-time pipeline analytics, applicant diversity metrics, track distributions, and logistical readiness.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button 
            type="button" 
            onClick={() => setIsImportModalOpen(true)}
            className="btn-primary"
          >
            <Upload className="w-4 h-4 mr-1.5 inline" />
            Import New Responses
          </button>
          <button 
            type="button" 
            onClick={() => setActiveTab('scoring')}
            className="btn-accent"
          >
            <Award className="w-4 h-4 mr-1.5 inline" />
            Review & Score
          </button>
        </div>
      </div>

      {/* Top Level Metric Cards */}
      <div className="kpi-grid">
        <div className="kpi-card highlight-blue">
          <div className="kpi-header">
            <span className="kpi-title">Total Applications</span>
            <Users className="w-5 h-5 text-blue-400" />
          </div>
          <div className="kpi-value">{totalApps}</div>
          <div className="kpi-meta">
            <span><strong>{individuals}</strong> Individuals</span> • <span><strong>{teams}</strong> Teams</span>
          </div>
          <div className="kpi-subtext">Representing {totalPeople} participants in total</div>
        </div>

        <div className="kpi-card highlight-emerald">
          <div className="kpi-header">
            <span className="kpi-title">Finalists & Shortlisted</span>
            <Award className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="kpi-value">{selected} <span className="text-sm font-normal text-slate-400">/ {shortlisted} Shortlisted</span></div>
          <div className="kpi-meta">
            <span>Target: 25 Teams</span> • <span>Selected: {selected}</span>
          </div>
          <div className="progress-bar-bg mt-2">
            <div 
              className="progress-bar-fill emerald" 
              style={{ width: `${Math.min(100, (selected / 25) * 100)}%` }} 
            />
          </div>
        </div>

        <div className="kpi-card highlight-purple">
          <div className="kpi-header">
            <span className="kpi-title">Female Inclusion Rate</span>
            <HeartHandshake className="w-5 h-5 text-pink-400" />
          </div>
          <div className="kpi-value">{totalApps > 0 ? Math.round((teamsWithFemale / totalApps) * 100) : 0}%</div>
          <div className="kpi-meta">
            <span><strong>{teamsWithFemale}</strong> apps with female members</span>
          </div>
          <div className="kpi-subtext"><strong>{femaleLeads}</strong> direct female applicants / leads</div>
        </div>

        <div className="kpi-card highlight-amber">
          <div className="kpi-header">
            <span className="kpi-title">Logistics Readiness</span>
            <MapPin className="w-5 h-5 text-amber-400" />
          </div>
          <div className="kpi-value">{needsAccom} <span className="text-sm font-normal text-slate-400">Need Stay</span></div>
          <div className="kpi-meta">
            <span><strong>{needsTravel}</strong> Travel Support</span> • <span><strong>{needsDisability}</strong> Disability/Accessibility</span>
          </div>
          <div className="kpi-subtext">Tamale event readiness requirement</div>
        </div>
      </div>

      {/* Main Grid: Track Distribution & Selection Funnel */}
      <div className="grid-2-col">
        {/* Challenge Track Breakdown */}
        <div className="content-card">
          <div className="card-header">
            <div className="card-title-group">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h3>Challenge Track Allocation</h3>
            </div>
            <span className="badge-pill">3 Thematic Areas</span>
          </div>

          <div className="track-bars-container">
            <div className="track-row">
              <div className="track-info">
                <div className="flex items-center gap-2">
                  <div className="track-icon-box green">
                    <Sprout className="w-4 h-4 text-emerald-300" />
                  </div>
                  <span className="font-semibold text-slate-200">Climate-Smart Agriculture & Food Systems</span>
                </div>
                <span className="track-count">{agTrack} ({totalApps > 0 ? Math.round((agTrack / totalApps) * 100) : 0}%)</span>
              </div>
              <div className="progress-bar-bg">
                <div 
                  className="progress-bar-fill emerald" 
                  style={{ width: `${totalApps > 0 ? (agTrack / totalApps) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div className="track-row">
              <div className="track-info">
                <div className="flex items-center gap-2">
                  <div className="track-icon-box blue">
                    <DollarSign className="w-4 h-4 text-blue-300" />
                  </div>
                  <span className="font-semibold text-slate-200">Digital Finance & Inclusive Markets</span>
                </div>
                <span className="track-count">{finTrack} ({totalApps > 0 ? Math.round((finTrack / totalApps) * 100) : 0}%)</span>
              </div>
              <div className="progress-bar-bg">
                <div 
                  className="progress-bar-fill blue" 
                  style={{ width: `${totalApps > 0 ? (finTrack / totalApps) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div className="track-row">
              <div className="track-info">
                <div className="flex items-center gap-2">
                  <div className="track-icon-box purple">
                    <Recycle className="w-4 h-4 text-purple-300" />
                  </div>
                  <span className="font-semibold text-slate-200">Circular Economy & Clean Energy</span>
                </div>
                <span className="track-count">{circularTrack} ({totalApps > 0 ? Math.round((circularTrack / totalApps) * 100) : 0}%)</span>
              </div>
              <div className="progress-bar-bg">
                <div 
                  className="progress-bar-fill purple" 
                  style={{ width: `${totalApps > 0 ? (circularTrack / totalApps) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>

          <div className="card-footer-stats">
            <div className="mini-stat">
              <span className="mini-label">Rural / Peri-urban Roots</span>
              <span className="mini-val">{ruralOrTown} ({totalApps > 0 ? Math.round((ruralOrTown/totalApps)*100) : 0}%)</span>
            </div>
            <div className="mini-stat">
              <span className="mini-label">1st Gen Tertiary</span>
              <span className="mini-val">{firstGen} ({totalApps > 0 ? Math.round((firstGen/totalApps)*100) : 0}%)</span>
            </div>
          </div>
        </div>

        {/* Selection Stage Pipeline Funnel */}
        <div className="content-card">
          <div className="card-header">
            <div className="card-title-group">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              <h3>Selection Stage Pipeline</h3>
            </div>
            <button 
              type="button" 
              onClick={() => setActiveTab('scoring')}
              className="text-xs text-indigo-400 hover:underline"
            >
              Open Scoring Room &rarr;
            </button>
          </div>

          <div className="funnel-container">
            <div className="funnel-step">
              <div className="step-label">1. Total Received</div>
              <div className="step-bar-wrap">
                <div className="step-bar gray" style={{ width: '100%' }}>
                  <span>{totalApps} Total</span>
                </div>
              </div>
            </div>

            <div className="funnel-step">
              <div className="step-label">2. Screened Eligible</div>
              <div className="step-bar-wrap">
                <div className="step-bar blue" style={{ width: `${totalApps > 0 ? (eligible / totalApps) * 100 : 0}%` }}>
                  <span>{eligible} Passed Criteria</span>
                </div>
              </div>
            </div>

            <div className="funnel-step">
              <div className="step-label">3. Shortlisted for Bootcamp</div>
              <div className="step-bar-wrap">
                <div className="step-bar gold" style={{ width: `${totalApps > 0 ? Math.max(15, (shortlisted / totalApps) * 100) : 0}%` }}>
                  <span>{shortlisted} Shortlisted</span>
                </div>
              </div>
            </div>

            <div className="funnel-step">
              <div className="step-label">4. Selected Finalists</div>
              <div className="step-bar-wrap">
                <div className="step-bar green" style={{ width: `${totalApps > 0 ? Math.max(12, (selected / totalApps) * 100) : 0}%` }}>
                  <span>{selected} Finalists</span>
                </div>
              </div>
            </div>

            <div className="funnel-step">
              <div className="step-label">Waitlisted / In Review</div>
              <div className="step-bar-wrap">
                <div className="step-bar slate" style={{ width: `${totalApps > 0 ? Math.max(10, (waitlisted / totalApps) * 100) : 0}%` }}>
                  <span>{waitlisted} Waitlisted</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Institutional Representation & Leaderboard Row */}
      <div className="grid-2-col">
        {/* Institutional Heatmap */}
        <div className="content-card">
          <div className="card-header">
            <div className="card-title-group">
              <Building className="w-5 h-5 text-amber-400" />
              <h3>Institutional Representation</h3>
            </div>
            <span className="text-xs text-slate-400">Applicant Institutions</span>
          </div>

          <div className="institution-list">
            {topInstitutions.map(([name, count], i) => (
              <div key={i} className="institution-item">
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="font-medium text-slate-200 truncate pr-2">{name}</span>
                  <span className="font-semibold text-emerald-400">{count} apps</span>
                </div>
                <div className="progress-bar-bg h-1.5">
                  <div 
                    className="progress-bar-fill amber" 
                    style={{ width: `${totalApps > 0 ? (count / totalApps) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Highest Ranked Innovation Proposals */}
        <div className="content-card">
          <div className="card-header">
            <div className="card-title-group">
              <Award className="w-5 h-5 text-emerald-400" />
              <h3>Top Scored Innovation Proposals</h3>
            </div>
            <button 
              type="button" 
              onClick={() => setActiveTab('applicants')} 
              className="text-xs text-emerald-400 hover:underline"
            >
              View All &rarr;
            </button>
          </div>

          <div className="top-proposals-list">
            {topScored.map((app) => (
              <div key={app.id} className="proposal-item">
                <div className="proposal-main">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-100">
                      {app.teamName || app.fullName}
                    </span>
                    <span className={`type-tag ${app.applyType}`}>
                      {app.applyType === 'team' ? `${app.memberCount} Members` : 'Individual'}
                    </span>
                  </div>
                  <p className="proposal-excerpt line-clamp-1">
                    {app.proposedSolution || app.communityProblem}
                  </p>
                  <div className="proposal-meta">
                    <span className="track-tag">{app.trackFirstChoice.split(' ')[0]}</span>
                    <span>• {app.institution.split(',')[0]}</span>
                  </div>
                </div>

                <div className="score-badge-box">
                  <span className="score-num">{app.scores?.total || 0}</span>
                  <span className="score-denom">/100</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = app.status === 'Selected / Finalist' ? 'Shortlisted' : 'Selected / Finalist';
                      updateStatus(app.id, next);
                    }}
                    className={`status-chip ${app.status.toLowerCase().replace(/[^a-z]/g, '-')}`}
                  >
                    {app.status === 'Selected / Finalist' ? 'Selected' : app.status}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
