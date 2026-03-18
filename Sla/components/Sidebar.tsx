import React from 'react';
import { View } from '../types';
import { LayoutDashboard, PhoneCall, Video, Bot, BookOpen, Settings } from 'lucide-react';

interface SidebarProps {
  currentView: View;
  onViewChange: (view: View) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const NavItem = ({ view, icon: Icon, label }: { view: View; icon: React.ElementType; label: string }) => (
    <button
      onClick={() => onViewChange(view)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors duration-200 ${
        currentView === view
          ? 'bg-brand-primary text-white shadow-md'
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <aside className="w-64 bg-slate-900 h-screen flex flex-col border-r border-slate-800 shrink-0">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <span className="w-8 h-8 bg-brand-primary rounded-md flex items-center justify-center">S</span>
          SLAQ
        </h1>
        <p className="text-xs text-slate-500 mt-1">AI Orchestration System</p>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        <NavItem view={View.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
        <NavItem view={View.ACTIVE_CASE} icon={PhoneCall} label="Active Case" />
        <div className="pt-4 pb-2">
           <p className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">AI Tools</p>
        </div>
        <NavItem view={View.LIVE_SUPERVISOR} icon={Bot} label="AI Supervisor (Live)" />
        <NavItem view={View.VEO_STUDIO} icon={Video} label="Veo Studio" />
        <NavItem view={View.KNOWLEDGE_BASE} icon={BookOpen} label="Knowledge Base" />
      </nav>

      <div className="p-4 border-t border-slate-800">
        <button className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white w-full">
          <Settings size={20} />
          <span>Settings</span>
        </button>
        <div className="mt-4 px-4 py-2 bg-slate-800 rounded-lg">
          <div className="text-xs text-slate-400">Status</div>
          <div className="text-sm font-semibold text-green-400 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-400"></span> Online
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;