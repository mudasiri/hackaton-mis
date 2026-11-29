import React, { useState, useRef, useEffect } from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  LayoutDashboard, 
  Users, 
  Award, 
  FileSpreadsheet, 
  Upload, 
  Download, 
  RotateCcw,
  Sparkles,
  GitMerge,
  Filter,
  ChevronDown,
  Menu,
  X,
  ClipboardCheck,
  Cloud,
  CloudOff,
  RefreshCw
} from 'lucide-react';
import { exportApplicantsToExcel, exportSelectedParticipantsToExcel, exportReportSummaryToExcel, exportCheckInReportToExcel } from '../utils/exporter';

export const Navbar: React.FC = () => {
  const { 
    applicants, 
    allParticipants, 
    checkInMap, 
    activeTab, 
    setActiveTab, 
    setIsImportModalOpen, 
    resetToSampleData, 
    isAIChatOpen, 
    setIsAIChatOpen,
    isCloudConnected,
    isCloudSyncing,
    lastCloudSync,
    triggerManualSync
  } = useHackathon();

  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalApps = applicants.length;
  const shortlistedCount = applicants.filter(a => a.status === 'Shortlisted').length;
  const finalistsCount = applicants.filter(a => a.status === 'Selected / Finalist').length;
  const femaleRepCount = applicants.filter(a => a.hasFemaleMember).length;
  const femalePct = totalApps > 0 ? Math.round((femaleRepCount / totalApps) * 100) : 0;

  return (
    <header className="navbar-container">
      {/* Top Banner */}
      <div className="navbar-top">
        <div className="brand-group">
          <div className="brand-logo">
            <Sparkles className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="brand-title">
              Northern Ghana Innovation Hackathon 2026
              <span className="badge-tag">MIS Portal</span>
            </div>
            <div className="brand-subtitle">
              Tamale, 3–5 December 2026 • EU / UNCDF / UDS Hackathon Selection & Management System
            </div>
          </div>
        </div>

        {/* Quick Highlights & Action Buttons (Desktop) */}
        <div className="navbar-actions desktop-only">
          <div className="header-stat-pill">
            <span className="label">Applications:</span>
            <span className="val">{totalApps}</span>
          </div>
          <div className="header-stat-pill highlight">
            <span className="label">Selected Finalists:</span>
            <span className="val">{finalistsCount}</span>
          </div>
          <div className="header-stat-pill female">
            <span className="label">Female Inclusion:</span>
            <span className="val">{femalePct}%</span>
          </div>

          {/* Cloud Sync Status Pill */}
          <button
            type="button"
            onClick={triggerManualSync}
            className={`cloud-sync-pill ${isCloudConnected ? 'connected' : 'offline'}`}
            title={isCloudConnected ? `Multi-computer cloud sync active (Last sync: ${lastCloudSync}). Click to sync now.` : 'Working offline. Data saved locally in browser. Click to retry connection.'}
          >
            {isCloudSyncing ? (
              <RefreshCw className="w-3 h-3 animate-spin text-emerald-400" />
            ) : isCloudConnected ? (
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <CloudOff className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span className="text-[11px] font-semibold">
              {isCloudSyncing ? 'Syncing...' : isCloudConnected ? 'Cloud Sync' : 'Offline'}
            </span>
          </button>

          <button 
            type="button" 
            onClick={() => setIsAIChatOpen(!isAIChatOpen)}
            className={`btn-ai-navbar ${isAIChatOpen ? 'active' : ''}`}
            title="Ask AI for real-time candidate insights, scores, and logistics analysis"
          >
            <Sparkles className="w-4 h-4 mr-1.5 inline text-emerald-300" />
            AI Insights
            <span className="ai-navbar-pulse" />
          </button>

          <button 
            type="button" 
            onClick={() => setIsImportModalOpen(true)}
            className="btn-primary"
            title="Import Excel or CSV with intelligent duplicate detection"
          >
            <Upload className="w-4 h-4 mr-1.5 inline" />
            Smart Excel Import
          </button>

          {/* Export Dropdown */}
          <div className="export-dropdown-container" ref={exportMenuRef}>
            <button 
              type="button" 
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              className="btn-secondary"
              title="Export database and participant rosters to Excel"
            >
              <Download className="w-4 h-4 mr-1.5 inline" />
              Export
              <ChevronDown className={`w-3 h-3 ml-1 inline opacity-70 transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isExportMenuOpen && (
              <div className="export-dropdown-menu">
                <button
                  type="button"
                  onClick={() => {
                    exportSelectedParticipantsToExcel(applicants);
                    setIsExportMenuOpen(false);
                  }}
                  className="export-dropdown-item highlight"
                >
                  <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white text-xs">Export Selected Participants (.xlsx)</div>
                    <div className="text-[10px] text-slate-400">All finalists & their assigned teams ({finalistsCount} selected)</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportApplicantsToExcel(applicants);
                    setIsExportMenuOpen(false);
                  }}
                  className="export-dropdown-item"
                >
                  <FileSpreadsheet className="w-4 h-4 text-blue-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white text-xs">Export All Applicants (.xlsx)</div>
                    <div className="text-[10px] text-slate-400">Full database with scores & rubrics ({totalApps} dossiers)</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportReportSummaryToExcel(applicants);
                    setIsExportMenuOpen(false);
                  }}
                  className="export-dropdown-item"
                >
                  <Award className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white text-xs">Export Executive Report (.xlsx)</div>
                    <div className="text-[10px] text-slate-400">Summary metrics & finalist team sheets</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportCheckInReportToExcel(allParticipants.filter(p => p.status === 'Selected / Finalist'), checkInMap);
                    setIsExportMenuOpen(false);
                  }}
                  className="export-dropdown-item highlight"
                >
                  <ClipboardCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white text-xs">Export Attendance & Check-in (.xlsx)</div>
                    <div className="text-[10px] text-slate-400">Multi-day attendance matrix & arrivals</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button 
            type="button" 
            onClick={() => {
              if (window.confirm('Reset database back to the attached Google Form responses?')) {
                resetToSampleData();
              }
            }}
            className="btn-ghost"
            title="Reset to original Google Form response dataset"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Mobile Header Action Controls */}
        <div className="navbar-mobile-actions">
          <button
            type="button"
            onClick={triggerManualSync}
            className={`cloud-sync-pill mobile-compact ${isCloudConnected ? 'connected' : 'offline'}`}
            title={`Sync status: ${isCloudConnected ? 'Cloud Active' : 'Offline Mode'}`}
          >
            {isCloudSyncing ? (
              <RefreshCw className="w-3 h-3 animate-spin text-emerald-400" />
            ) : isCloudConnected ? (
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <CloudOff className="w-3.5 h-3.5 text-amber-400" />
            )}
          </button>

          <button 
            type="button" 
            onClick={() => setIsAIChatOpen(!isAIChatOpen)}
            className={`btn-ai-navbar mobile-compact ${isAIChatOpen ? 'active' : ''}`}
            title="Ask AI Intelligence Assistant"
            aria-label="Open AI Intelligence Assistant"
          >
            <Sparkles className="w-4 h-4 text-emerald-300" />
            <span className="hidden sm:inline ml-1">AI</span>
            <span className="ai-navbar-pulse" />
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="navbar-mobile-toggle"
            aria-label="Toggle Navigation and Actions Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5 text-emerald-400" /> : <Menu className="w-5 h-5 text-slate-200" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (Collapsible) */}
      {isMobileMenuOpen && (
        <div className="navbar-mobile-drawer">
          {/* Cloud Sync Status Banner in Mobile Drawer */}
          <div className="mobile-sync-banner">
            <div className="flex items-center gap-2">
              <span className={`sync-status-dot ${isCloudConnected ? 'online' : 'offline'}`} />
              <span className="text-xs font-semibold text-slate-200">
                {isCloudConnected ? 'Cloud Sync: Active' : 'Offline Mode: Local Storage'}
              </span>
            </div>
            <button
              type="button"
              onClick={triggerManualSync}
              className="text-[11px] text-emerald-400 hover:text-white underline font-semibold"
            >
              {isCloudSyncing ? 'Syncing...' : 'Sync Now'}
            </button>
          </div>

          <div className="mobile-stats-row">
            <div className="mobile-stat-card">
              <span className="text-[10px] text-slate-400 uppercase font-bold">Applications</span>
              <span className="text-base font-bold text-white">{totalApps}</span>
            </div>
            <div className="mobile-stat-card highlight">
              <span className="text-[10px] text-emerald-400 uppercase font-bold">Finalists</span>
              <span className="text-base font-bold text-emerald-300">{finalistsCount}</span>
            </div>
            <div className="mobile-stat-card female">
              <span className="text-[10px] text-pink-400 uppercase font-bold">Female %</span>
              <span className="text-base font-bold text-pink-300">{femalePct}%</span>
            </div>
          </div>

          <div className="mobile-drawer-actions">
            <button 
              type="button" 
              onClick={() => {
                setIsImportModalOpen(true);
                setIsMobileMenuOpen(false);
              }}
              className="btn-primary w-full py-2.5 text-xs justify-center flex items-center"
            >
              <Upload className="w-4 h-4 mr-2" />
              Smart Excel / Google Form Import
            </button>

            <button
              type="button"
              onClick={() => {
                exportSelectedParticipantsToExcel(applicants);
                setIsMobileMenuOpen(false);
              }}
              className="btn-accent w-full py-2.5 text-xs justify-center flex items-center"
            >
              <Users className="w-4 h-4 mr-2" />
              Export Selected Participants (.xlsx)
            </button>

            <button
              type="button"
              onClick={() => {
                exportApplicantsToExcel(applicants);
                setIsMobileMenuOpen(false);
              }}
              className="btn-secondary w-full py-2.5 text-xs justify-center flex items-center"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Export All Applicants (.xlsx)
            </button>

            <button
              type="button"
              onClick={() => {
                exportCheckInReportToExcel(allParticipants.filter(p => p.status === 'Selected / Finalist'), checkInMap);
                setIsMobileMenuOpen(false);
              }}
              className="btn-accent w-full py-2.5 text-xs justify-center flex items-center"
            >
              <ClipboardCheck className="w-4 h-4 mr-2" />
              Export Check-in & Attendance (.xlsx)
            </button>

            <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
              <button 
                type="button" 
                onClick={() => {
                  if (window.confirm('Reset database back to the attached Google Form responses?')) {
                    resetToSampleData();
                    setIsMobileMenuOpen(false);
                  }
                }}
                className="text-slate-400 hover:text-red-400 flex items-center gap-1.5 py-1 px-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Default Data
              </button>
              <span className="text-[10px] text-slate-500">Tamale Sprint 2026</span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <nav className="navbar-nav">
        <button
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }}
        >
          <LayoutDashboard className="w-4 h-4 mr-2" />
          Executive MIS Dashboard
        </button>

        <button
          className={`nav-tab ${activeTab === 'applicants' ? 'active' : ''}`}
          onClick={() => { setActiveTab('applicants'); setIsMobileMenuOpen(false); }}
        >
          <Users className="w-4 h-4 mr-2" />
          Applicant Directory
          <span className="nav-badge">{totalApps}</span>
        </button>

        <button
          className={`nav-tab ${activeTab === 'scoring' ? 'active' : ''}`}
          onClick={() => { setActiveTab('scoring'); setIsMobileMenuOpen(false); }}
        >
          <Award className="w-4 h-4 mr-2" />
          Selection & Scoring Room
          {shortlistedCount > 0 && <span className="nav-badge gold">{shortlistedCount}</span>}
        </button>

        <button
          className={`nav-tab ${activeTab === 'teams' ? 'active' : ''}`}
          onClick={() => { setActiveTab('teams'); setIsMobileMenuOpen(false); }}
        >
          <GitMerge className="w-4 h-4 mr-2" />
          Team Balancing & Matching
        </button>

        <button
          className={`nav-tab ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => { setActiveTab('reports'); setIsMobileMenuOpen(false); }}
        >
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          Official Reports & Analytics
        </button>

        <button
          className={`nav-tab ${activeTab === 'checkin' ? 'active' : ''}`}
          onClick={() => { setActiveTab('checkin'); setIsMobileMenuOpen(false); }}
        >
          <ClipboardCheck className="w-4 h-4 mr-2 text-emerald-400" />
          Check-in & Attendance
        </button>
      </nav>
    </header>
  );
};
