import React from 'react';
import { HackathonProvider, useHackathon } from './context/HackathonContext';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { ApplicantsView } from './components/ApplicantsView';
import { ScoringReviewView } from './components/ScoringReviewView';
import { TeamMatcherModal } from './components/TeamMatcherModal';
import { ReportsView } from './components/ReportsView';
import { CheckInView } from './components/CheckInView';
import { ApplicantDetailModal } from './components/ApplicantDetailModal';
import { ImportModal } from './components/ImportModal';
import { CreateTeamModal } from './components/CreateTeamModal';
import { AIChatAssistant } from './components/AIChatAssistant';
import './App.css';

const MainAppContent: React.FC = () => {
  const { activeTab } = useHackathon();

  return (
    <div className="app-layout">
      <Navbar />

      <main className="main-content">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'applicants' && <ApplicantsView />}
        {activeTab === 'scoring' && <ScoringReviewView />}
        {activeTab === 'teams' && <TeamMatcherModal />}
        {activeTab === 'reports' && <ReportsView />}
        {activeTab === 'checkin' && <CheckInView />}
      </main>

      {/* Global Modals & AI Assistant */}
      <ApplicantDetailModal />
      <ImportModal />
      <CreateTeamModal />
      <AIChatAssistant />
    </div>
  );
};

export default function App() {
  return (
    <HackathonProvider>
      <MainAppContent />
    </HackathonProvider>
  );
}
