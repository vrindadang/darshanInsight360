
import React from 'react';
import { AnalysisModule, SchoolBranch, UserRole } from '../types';
import { ANALYSIS_MODULES, DARSHAN_SCHOOLS } from '../constants';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Users, 
  Wallet, 
  PieChart, 
  ArrowLeftRight, 
  Building2, 
  UserPlus, 
  UserMinus, 
  Percent, 
  Calculator, 
  ClipboardList, 
  Globe, 
  BarChart2,
  School,
  Database,
  LogOut,
  Settings,
  FileText
} from 'lucide-react';

interface SidebarProps {
  currentModule: AnalysisModule;
  onModuleChange: (m: AnalysisModule) => void;
  selectedSchool: SchoolBranch | 'ALL';
  onSchoolChange: (s: SchoolBranch | 'ALL') => void;
  onOpenDataPanel: () => void;
  onOpenSettings: () => void;
  userRole: UserRole;
  onLogout: () => void;
}

const getIcon = (module: AnalysisModule) => {
  switch (module) {
    case AnalysisModule.Home: return <LayoutDashboard size={18} />;
    case AnalysisModule.DetailedReport: return <FileText size={18} />;
    case AnalysisModule.Revenue: return <TrendingUp size={18} />;
    case AnalysisModule.Students: return <Users size={18} />;
    case AnalysisModule.Costs: return <Wallet size={18} />;
    case AnalysisModule.Profitability: return <PieChart size={18} />;
    case AnalysisModule.CashFlow: return <ArrowLeftRight size={18} />;
    case AnalysisModule.CapEx: return <Building2 size={18} />;
    case AnalysisModule.Admissions: return <UserPlus size={18} />;
    case AnalysisModule.Withdrawals: return <UserMinus size={18} />;
    case AnalysisModule.Concessions: return <Percent size={18} />;
    case AnalysisModule.UnitEconomics: return <Calculator size={18} />;
    case AnalysisModule.Scorecards: return <ClipboardList size={18} />;
    case AnalysisModule.GroupAnalysis: return <Globe size={18} />;
    case AnalysisModule.Benchmarking: return <BarChart2 size={18} />;
    default: return <LayoutDashboard size={18} />;
  }
};

const Sidebar: React.FC<SidebarProps> = ({ 
  currentModule, 
  onModuleChange, 
  selectedSchool, 
  onSchoolChange, 
  onOpenDataPanel,
  onOpenSettings,
  userRole,
  onLogout
}) => {
  
  const isPrivileged = userRole === 'admin' || userRole === 'finance';

  return (
    <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen fixed left-0 top-0 border-r border-slate-700 z-10">
      {/* Brand */}
      <div className="p-6 border-b border-slate-700">
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
           <School className="text-blue-400" />
           Insight360
        </h1>
        <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">Darshan Schools</p>
      </div>

      {/* Scope Selector (View) */}
      <div className="p-4 border-b border-slate-700 bg-slate-800/50">
        <label className="text-xs font-semibold text-slate-400 mb-2 block uppercase flex items-center gap-2">
            <Globe size={12} /> View Scope
        </label>
        <select 
          value={selectedSchool}
          onChange={(e) => onSchoolChange(e.target.value as SchoolBranch | 'ALL')}
          className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
        >
          <option value="ALL">Holistic View (All Schools)</option>
          {DARSHAN_SCHOOLS.map(school => (
            <option key={school} value={school}>{school}</option>
          ))}
        </select>
      </div>

      {/* Modules List */}
      <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
        <div className="px-4 mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Analysis Modules</span>
        </div>
        <nav className="space-y-1 px-2">
          {ANALYSIS_MODULES.map((module) => (
            <button
              key={module}
              onClick={() => onModuleChange(module)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium rounded-md transition-all duration-200 ${
                currentModule === module 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                  : 'hover:bg-slate-800 hover:text-white'
              }`}
            >
              {getIcon(module)}
              <span className="truncate">{module}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Data Management Trigger - Only for Admin/Finance */}
      {isPrivileged && (
          <div className="p-4 border-t border-slate-700 bg-slate-800/30 space-y-2">
            <button 
                onClick={onOpenDataPanel}
                className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg text-sm font-medium transition-colors border border-slate-600 shadow-lg"
            >
                <Database size={16} />
                Manage Data
            </button>
          </div>
      )}

      {/* Footer / User Profile */}
      <div className="p-4 border-t border-slate-700 bg-slate-900">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs ${userRole === 'admin' ? 'bg-indigo-500' : userRole === 'finance' ? 'bg-purple-600' : 'bg-green-600'}`}>
                    {userRole === 'admin' ? 'AD' : userRole === 'finance' ? 'FN' : 'GU'}
                </div>
                <div>
                    <p className="text-xs font-bold text-white capitalize">{userRole === 'finance' ? 'Finance Team' : userRole}</p>
                    <p className="text-[10px] text-slate-400">Connected</p>
                </div>
            </div>
            <div className="flex items-center gap-1">
                {isPrivileged && (
                    <button 
                        onClick={onOpenSettings}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                        title="Settings"
                    >
                        <Settings size={16} />
                    </button>
                )}
                <button 
                    onClick={onLogout}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                    title="Logout"
                >
                    <LogOut size={16} />
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;