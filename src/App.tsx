import React from 'react';
import { ClassRescueProvider, useClassRescue } from './context/ClassRescueContext';
import { Layout } from './components/Layout';
import { OverviewPage } from './pages/OverviewPage';
import { LiveTimetablePage } from './pages/LiveTimetablePage';
import { DisruptionCentrePage } from './pages/DisruptionCentrePage';
import { ChangeHistoryPage } from './pages/ChangeHistoryPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';

const AppContent: React.FC = () => {
  const { activePage } = useClassRescue();

  return (
    <Layout>
      {activePage === 'overview' && <OverviewPage />}
      {activePage === 'timetable' && <LiveTimetablePage />}
      {activePage === 'disruption-centre' && <DisruptionCentrePage />}
      {activePage === 'history' && <ChangeHistoryPage />}
      {activePage === 'notifications' && <NotificationsPage />}
      {activePage === 'settings' && <SettingsPage />}
    </Layout>
  );
};

export default function App() {
  return (
    <ClassRescueProvider>
      <AppContent />
    </ClassRescueProvider>
  );
}
