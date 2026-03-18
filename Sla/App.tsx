import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ActiveCase from './components/ActiveCase';
import VeoStudio from './components/VeoStudio';
import LiveAgent from './components/LiveAgent';
import { View, Case } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);

  const handleViewCase = (c: Case) => {
    setSelectedCase(c);
    setCurrentView(View.ACTIVE_CASE);
  };

  const handleViewChange = (view: View) => {
    // Reset selected case when manually changing views via sidebar
    if (view === View.ACTIVE_CASE) {
      setSelectedCase(null);
    }
    setCurrentView(view);
  };

  const renderView = () => {
    switch (currentView) {
      case View.DASHBOARD:
        return <Dashboard 
          onViewCase={handleViewCase} 
          onCreateCase={() => handleViewChange(View.ACTIVE_CASE)} 
        />;
      case View.ACTIVE_CASE:
        return <ActiveCase initialCase={selectedCase} />;
      case View.VEO_STUDIO:
        return <VeoStudio />;
      case View.LIVE_SUPERVISOR:
        return <LiveAgent />;
      case View.KNOWLEDGE_BASE:
        return (
            <div className="flex flex-col items-center justify-center h-full bg-slate-50 text-slate-500">
                <h2 className="text-2xl font-bold mb-2">Knowledge Base</h2>
                <p>Use the 'Active Case' view to access Search & Maps grounding features.</p>
            </div>
        );
      default:
        return <Dashboard 
          onViewCase={handleViewCase} 
          onCreateCase={() => handleViewChange(View.ACTIVE_CASE)} 
        />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50">
      <Sidebar currentView={currentView} onViewChange={handleViewChange} />
      <main className="flex-1 h-full relative">
        {renderView()}
      </main>
    </div>
  );
};

export default App;