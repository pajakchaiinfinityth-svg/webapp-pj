import React, { useEffect, useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { ArrowUpRight, ArrowDownRight, Users, Clock, AlertTriangle, CheckCircle, ArrowLeft, Search, Filter, ArrowUp, ArrowDown, ArrowUpDown, Plus, X, FileText, Wand2, ChevronRight, MessageSquare } from 'lucide-react';
import { CaseStatus, CasePriority, Case, TranscriptLine } from '../types';

const data = [
  { name: '08:00', calls: 12, sla: 98 },
  { name: '09:00', calls: 24, sla: 96 },
  { name: '10:00', calls: 35, sla: 92 },
  { name: '11:00', calls: 48, sla: 88 },
  { name: '12:00', calls: 30, sla: 94 },
  { name: '13:00', calls: 42, sla: 91 },
  { name: '14:00', calls: 55, sla: 85 },
];

const StatCard = ({ title, value, sub, trend, icon: Icon, color }: any) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-slate-500 text-sm font-medium">{title}</p>
        <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
      </div>
      <div className={`p-2 rounded-lg ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
    </div>
    <div className="mt-4 flex items-center text-sm">
      <span className={trend === 'up' ? 'text-green-600 flex items-center' : 'text-red-600 flex items-center'}>
        {trend === 'up' ? <ArrowUpRight size={16} className="mr-1" /> : <ArrowDownRight size={16} className="mr-1" />}
        {sub}
      </span>
      <span className="text-slate-400 ml-2">vs last hour</span>
    </div>
  </div>
);

const CaseDetailModal = ({ caseData, onClose, onOpenWorkspace }: { caseData: Case; onClose: () => void; onOpenWorkspace: (c: Case) => void }) => {
  if (!caseData) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="p-6 border-b border-slate-200 flex justify-between items-start bg-slate-50">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-2xl font-bold text-slate-900">{caseData.id}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                 caseData.status === CaseStatus.NEW ? 'bg-blue-100 text-blue-700' :
                 caseData.status === CaseStatus.IN_PROGRESS ? 'bg-purple-100 text-purple-700' :
                 caseData.status === CaseStatus.RESOLVED ? 'bg-green-100 text-green-700' :
                 'bg-orange-100 text-orange-700'
              }`}>
                {caseData.status}
              </span>
            </div>
            <p className="text-slate-500 text-sm flex items-center gap-2">
              <Clock size={14} /> Created: {new Date(caseData.timestamp).toLocaleString()}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition">
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Details & Transcript */}
            <div className="lg:col-span-2 space-y-6">
                
                {/* Key Info Cards */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                        <p className="text-xs font-bold text-slate-400 uppercase mb-1">Customer</p>
                        <p className="font-semibold text-slate-900">{caseData.customerName}</p>
                        <p className="text-xs text-slate-500">{caseData.customerTier} Tier</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                        <p className="text-xs font-bold text-slate-400 uppercase mb-1">Priority</p>
                        <div className="flex items-center gap-2">
                            <span className={`font-bold ${
                                caseData.priority === CasePriority.CRITICAL ? 'text-red-600' :
                                caseData.priority === CasePriority.HIGH ? 'text-orange-600' :
                                'text-slate-700'
                            }`}>{caseData.priority}</span>
                            {caseData.priority === CasePriority.CRITICAL && <AlertTriangle size={16} className="text-red-500" />}
                        </div>
                    </div>
                </div>

                {/* Summary */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <FileText size={16} className="text-brand-primary" /> Case Summary
                    </h3>
                    <p className="text-slate-700 leading-relaxed text-sm">
                        {caseData.summary || "No summary available."}
                    </p>
                </div>

                {/* Transcript */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col h-96">
                    <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <MessageSquare size={16} className="text-brand-primary" /> Transcript
                    </h3>
                    <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                        {caseData.transcript && caseData.transcript.length > 0 ? (
                            caseData.transcript.map((line, i) => (
                                <div key={i} className="text-sm p-3 bg-slate-50 rounded-lg border border-slate-100 text-slate-700">
                                    {typeof line === 'string' ? line : line.text}
                                </div>
                            ))
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 italic">
                                No transcript data recorded.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Right Column: AI Analysis */}
            <div className="space-y-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
                    <h3 className="text-sm font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <Wand2 size={16} className="text-brand-accent" /> AI Insights
                    </h3>

                    {caseData.aiAnalysis ? (
                        <div className="space-y-6">
                            <div>
                                <p className="text-xs text-slate-500 mb-1">Sentiment Analysis</p>
                                <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${
                                        caseData.aiAnalysis.sentiment.toLowerCase().includes('positive') ? 'bg-green-500' : 
                                        caseData.aiAnalysis.sentiment.toLowerCase().includes('negative') ? 'bg-red-500' : 'bg-yellow-500'
                                    }`}></div>
                                    <span className="font-medium text-slate-900">{caseData.aiAnalysis.sentiment}</span>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-slate-100">
                                <p className="text-xs text-slate-500 mb-2">Suggested Resolution</p>
                                <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                                    {caseData.aiAnalysis.suggestedAction}
                                </p>
                            </div>

                             <div className="pt-4 border-t border-slate-100">
                                <p className="text-xs text-slate-500 mb-2">Compliance Check</p>
                                <div className={`flex items-start gap-2 text-sm p-3 rounded-lg ${
                                    caseData.aiAnalysis.complianceCheck ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                                }`}>
                                    {caseData.aiAnalysis.complianceCheck ? <CheckCircle size={16} className="mt-0.5 shrink-0" /> : <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
                                    <span>{caseData.aiAnalysis.complianceNotes}</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-12 text-slate-400">
                            <Wand2 size={32} className="mx-auto mb-2 opacity-30" />
                            <p className="text-sm">No AI analysis generated for this case.</p>
                        </div>
                    )}
                </div>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-slate-200 bg-white flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition"
          >
            Close
          </button>
          <button 
            onClick={() => onOpenWorkspace(caseData)}
            className="px-6 py-2.5 bg-brand-primary text-white font-medium rounded-lg hover:bg-blue-700 transition flex items-center gap-2 shadow-lg shadow-blue-500/20"
          >
            Open in Workspace <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

interface DashboardProps {
  onViewCase: (c: Case) => void;
  onCreateCase: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onViewCase, onCreateCase }) => {
  const [cases, setCases] = useState<Case[]>([]);
  const [showAllCases, setShowAllCases] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Case; direction: 'asc' | 'desc' } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);

  useEffect(() => {
    // Load persisted cases
    const localCases = JSON.parse(localStorage.getItem('slaq-cases') || '[]');
    
    // Default mock data adapted to Case interface
    const mockCases: Case[] = [
      { id: 'CSE-2942', customerName: 'Alice Wong', customerTier: 'Gold', timestamp: new Date(Date.now() - 2 * 60000).toISOString(), status: CaseStatus.IN_PROGRESS, priority: CasePriority.HIGH, summary: 'Billing Dispute', transcript: [] },
      { id: 'CSE-2943', customerName: 'Bob Smith', customerTier: 'Silver', timestamp: new Date(Date.now() - 5 * 60000).toISOString(), status: CaseStatus.NEW, priority: CasePriority.CRITICAL, summary: 'Network Outage', transcript: [] },
      { id: 'CSE-2941', customerName: 'Charlie Davis', customerTier: 'Standard', timestamp: new Date(Date.now() - 12 * 60000).toISOString(), status: CaseStatus.RESOLVED, priority: CasePriority.LOW, summary: 'Plan Upgrade', transcript: [] },
      { id: 'CSE-2940', customerName: 'Diana Prince', customerTier: 'Platinum', timestamp: new Date(Date.now() - 15 * 60000).toISOString(), status: CaseStatus.PENDING_APPROVAL, priority: CasePriority.MEDIUM, summary: 'Roaming Issue', transcript: [] },
    ];

    // Merge: local cases first (newest)
    // Remove duplicates based on ID if mock data conflicts with local storage
    const localIds = new Set(localCases.map((c: Case) => c.id));
    const uniqueMockCases = mockCases.filter(c => !localIds.has(c.id));
    
    setCases([...localCases, ...uniqueMockCases]);
  }, []);

  const handleSort = (key: keyof Case) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredCases = useMemo(() => {
    if (!searchQuery) return cases;
    const lowerQuery = searchQuery.toLowerCase();
    return cases.filter(c => 
      c.id.toLowerCase().includes(lowerQuery) ||
      c.customerName.toLowerCase().includes(lowerQuery) ||
      (c.summary && c.summary.toLowerCase().includes(lowerQuery))
    );
  }, [cases, searchQuery]);

  const sortedCases = useMemo(() => {
    let sortableItems = [...filteredCases];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        // Priority Sort Weight
        if (sortConfig.key === 'priority') {
            const priorityWeight: Record<string, number> = {
                [CasePriority.CRITICAL]: 3,
                [CasePriority.HIGH]: 2,
                [CasePriority.MEDIUM]: 1,
                [CasePriority.LOW]: 0
            };
            const valA = priorityWeight[a.priority] ?? 0;
            const valB = priorityWeight[b.priority] ?? 0;
            return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
        }

        // Status Sort Weight
        if (sortConfig.key === 'status') {
             const statusWeight: Record<string, number> = {
                [CaseStatus.NEW]: 0,
                [CaseStatus.IN_PROGRESS]: 1,
                [CaseStatus.PENDING_APPROVAL]: 2,
                [CaseStatus.RESOLVED]: 3
            };
            const valA = statusWeight[a.status] ?? 0;
            const valB = statusWeight[b.status] ?? 0;
            return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
        }

        // Default String/Date Sort
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];
        
        if (aValue === undefined && bValue === undefined) return 0;
        if (aValue === undefined) return sortConfig.direction === 'asc' ? -1 : 1;
        if (bValue === undefined) return sortConfig.direction === 'asc' ? 1 : -1;

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filteredCases, sortConfig]);

  const getSortIcon = (key: keyof Case) => {
      if (sortConfig?.key !== key) return <ArrowUpDown size={14} className="text-slate-300" />;
      if (sortConfig.direction === 'asc') return <ArrowUp size={14} className="text-brand-primary" />;
      return <ArrowDown size={14} className="text-brand-primary" />;
  };

  const formatTimeAgo = (isoString: string) => {
    const diff = Date.now() - new Date(isoString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return '1d+ ago';
  };

  const formatDateTime = (isoString: string) => {
    return new Date(isoString).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  // Helper function to highlight matching text
  const highlightText = (text: string, query: string) => {
    if (!query || !text) return text;
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedQuery})`, 'gi');
    return text.split(regex).map((part, i) => 
        part.toLowerCase() === query.toLowerCase() 
            ? <mark key={i} className="bg-yellow-200 text-slate-900 rounded px-0.5 font-semibold">{part}</mark> 
            : part
    );
  };

  if (showAllCases) {
    return (
      <div className="p-8 h-full overflow-y-auto bg-slate-50 relative">
        <CaseDetailModal 
            caseData={selectedCase!} 
            onClose={() => setSelectedCase(null)} 
            onOpenWorkspace={(c) => {
                setSelectedCase(null);
                onViewCase(c);
            }} 
        />

        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
                onClick={() => setShowAllCases(false)}
                className="p-2 rounded-full hover:bg-slate-200 transition text-slate-600"
            >
                <ArrowLeft size={24} />
            </button>
            <div>
                <h2 className="text-3xl font-bold text-slate-900">All Cases</h2>
                <p className="text-slate-500">Manage and review all customer support cases.</p>
            </div>
          </div>
          <button 
            onClick={onCreateCase}
            className="flex items-center gap-2 bg-brand-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition shadow-sm"
          >
            <Plus size={20} /> New Case
          </button>
        </header>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Filters Bar */}
          <div className="p-4 border-b border-slate-200 flex gap-4 items-center bg-slate-50/50">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search by ID, Name, or Summary..." 
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
              <Filter size={16} /> Filter
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                  <th className="p-4 font-semibold border-b border-slate-200 cursor-pointer select-none hover:bg-slate-100 transition" onClick={() => handleSort('id')}>
                    <div className="flex items-center gap-2">Case ID {getSortIcon('id')}</div>
                  </th>
                  <th className="p-4 font-semibold border-b border-slate-200 cursor-pointer select-none hover:bg-slate-100 transition" onClick={() => handleSort('customerName')}>
                     <div className="flex items-center gap-2">Customer {getSortIcon('customerName')}</div>
                  </th>
                  <th className="p-4 font-semibold border-b border-slate-200 cursor-pointer select-none hover:bg-slate-100 transition" onClick={() => handleSort('status')}>
                     <div className="flex items-center gap-2">Status {getSortIcon('status')}</div>
                  </th>
                  <th className="p-4 font-semibold border-b border-slate-200 cursor-pointer select-none hover:bg-slate-100 transition" onClick={() => handleSort('priority')}>
                     <div className="flex items-center gap-2">Priority {getSortIcon('priority')}</div>
                  </th>
                  <th className="p-4 font-semibold border-b border-slate-200 w-1/3">Summary</th>
                  <th className="p-4 font-semibold border-b border-slate-200 cursor-pointer select-none hover:bg-slate-100 transition" onClick={() => handleSort('timestamp')}>
                     <div className="flex items-center gap-2">Date {getSortIcon('timestamp')}</div>
                  </th>
                  <th className="p-4 font-semibold border-b border-slate-200">Action</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {sortedCases.map((c) => (
                  <tr 
                    key={c.id} 
                    onClick={() => setSelectedCase(c)}
                    className="hover:bg-blue-50/50 transition border-b border-slate-100 last:border-0 cursor-pointer group"
                  >
                    <td className="p-4 font-medium text-slate-900 group-hover:text-brand-primary transition-colors">{highlightText(c.id, searchQuery)}</td>
                    <td className="p-4 text-slate-700">
                      <div className="font-medium">{c.customerName}</div>
                      <div className="text-xs text-slate-400">{c.customerTier}</div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                        c.status === CaseStatus.NEW ? 'bg-blue-100 text-blue-700' :
                        c.status === CaseStatus.IN_PROGRESS ? 'bg-purple-100 text-purple-700' :
                        c.status === CaseStatus.RESOLVED ? 'bg-green-100 text-green-700' :
                        'bg-orange-100 text-orange-700'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="p-4">
                       <span className={`text-xs font-bold ${
                        c.priority === CasePriority.CRITICAL ? 'text-red-600' :
                        c.priority === CasePriority.HIGH ? 'text-orange-600' :
                        'text-slate-600'
                      }`}>
                        {c.priority}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600 truncate max-w-xs" title={c.summary}>
                      {c.summary}
                    </td>
                    <td className="p-4 text-slate-500">
                      {formatDateTime(c.timestamp)}
                    </td>
                    <td className="p-4">
                      <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCase(c);
                        }}
                        className="text-brand-primary hover:text-blue-700 font-medium text-xs bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded transition"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
                {sortedCases.length === 0 && (
                   <tr className="border-b border-slate-100">
                       <td colSpan={7} className="p-8 text-center text-slate-400">
                           No cases found matching "{searchQuery}"
                       </td>
                   </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 h-full overflow-y-auto bg-slate-50">
      <header className="mb-8 flex justify-between items-end">
        <div>
            <h2 className="text-3xl font-bold text-slate-900">Operations Dashboard</h2>
            <p className="text-slate-500">Real-time overview of call center performance and SLA adherence.</p>
        </div>
        <button 
            onClick={onCreateCase}
            className="flex items-center gap-2 bg-brand-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition shadow-sm"
        >
            <Plus size={20} /> New Case
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard title="Active Calls" value="34" sub="+12%" trend="up" icon={Users} color="bg-brand-primary" />
        <StatCard title="Avg Handle Time" value="4m 12s" sub="-5%" trend="up" icon={Clock} color="bg-indigo-500" />
        <StatCard title="SLA Breaches" value="3" sub="+2" trend="down" icon={AlertTriangle} color="bg-brand-alert" />
        <StatCard title="Satisfaction" value="4.8/5" sub="+0.1" trend="up" icon={CheckCircle} color="bg-brand-accent" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Call Volume vs SLA</h3>
          <div className="h-64">
             <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip />
                  <Line type="monotone" dataKey="calls" stroke="#2563eb" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                  <Line type="monotone" dataKey="sla" stroke="#0d9488" strokeWidth={3} dot={{r: 4}} />
                </LineChart>
             </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">Recent Cases</h3>
              <button 
                onClick={onCreateCase} 
                className="text-brand-primary hover:bg-blue-50 p-1 rounded transition"
                title="Create New Case"
              >
                  <Plus size={18} />
              </button>
          </div>
          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {cases.slice(0, 5).map((c) => (
              <div 
                key={c.id} 
                onClick={() => onViewCase(c)}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 cursor-pointer transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{c.customerName}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      c.priority === CasePriority.CRITICAL ? 'bg-red-100 text-red-700' :
                      c.priority === CasePriority.HIGH ? 'bg-orange-100 text-orange-700' :
                      'bg-green-100 text-green-700'
                    }`}>{c.priority}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 truncate max-w-[180px]">{c.summary} • {c.id}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-medium text-slate-400 whitespace-nowrap block">{formatTimeAgo(c.timestamp)}</span>
                  <span className="text-[10px] text-brand-primary font-medium hover:underline">View</span>
                </div>
              </div>
            ))}
          </div>
          <button 
            onClick={() => setShowAllCases(true)}
            className="w-full mt-6 py-2 text-sm text-brand-primary font-medium hover:bg-slate-50 rounded-lg"
          >
            View All Cases
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
