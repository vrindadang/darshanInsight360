import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import AIChat from './components/AIChat';
import DataManagementPanel from './components/DataManagementPanel';
import SettingsModal from './components/SettingsModal';
import LoginPage from './components/LoginPage';
import { AnalysisModule, SchoolBranch, SchoolPerformance, UserRole } from './types';
import { AVAILABLE_YEARS, generateMockData } from './constants';
import { Calendar, ArrowRight } from 'lucide-react';
import { parseSchoolData, parseStructuredFinanceData, parseStructuredAdmissionData } from './utils/parser';

const STORAGE_KEY = 'darshan_insight_data_v3';
const AUTH_KEY = 'darshan_auth_session';

const App: React.FC = () => {
  const [userRole, setUserRole] = useState<UserRole | null>(() => {
    const savedRole = localStorage.getItem(AUTH_KEY);
    return savedRole ? (savedRole as UserRole) : null;
  });

  const [currentModule, setCurrentModule] = useState<AnalysisModule>(AnalysisModule.Home);
  const [selectedSchool, setSelectedSchool] = useState<SchoolBranch | 'ALL'>('ALL');
  const [fromYear, setFromYear] = useState<string>(AVAILABLE_YEARS[0]);
  const [toYear, setToYear] = useState<string>(AVAILABLE_YEARS[4]);

  const [data, setData] = useState<SchoolPerformance[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : generateMockData();
    } catch (e) {
      console.error("Failed to load persisted data:", e);
      return generateMockData();
    }
  });

  const [isDataPanelOpen, setIsDataPanelOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [canGuestDownload, setCanGuestDownload] = useState(true);

  useEffect(() => {
    const checkPermissions = () => {
        const savedConfig = localStorage.getItem('darshan_auth_config');
        if (savedConfig) {
            const parsed = JSON.parse(savedConfig);
            setCanGuestDownload(parsed.guestDownload !== false);
        }
    };
    checkPermissions();
    window.addEventListener('auth-config-changed', checkPermissions);
    return () => window.removeEventListener('auth-config-changed', checkPermissions);
  }, []);

  const canDownload = useMemo(() => {
    if (userRole === 'admin' || userRole === 'finance') return true;
    return canGuestDownload;
  }, [userRole, canGuestDownload]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Failed to save data to local storage:", e);
    }
  }, [data]);

  const handleLogin = (role: UserRole) => {
    setUserRole(role);
    localStorage.setItem(AUTH_KEY, role);
  };

  const handleLogout = () => {
    setUserRole(null);
    localStorage.removeItem(AUTH_KEY);
    setIsDataPanelOpen(false);
    setIsSettingsOpen(false);
  };

  const updateDatasets = (newItems: SchoolPerformance[]) => {
      setData(prev => {
        const itemIds = new Set(newItems.map(ni => ni.id));
        const filtered = prev.filter(item => !itemIds.has(item.id));
        return [...filtered, ...newItems];
      });
      if (newItems.length > 0) {
        setSelectedSchool(newItems[0].name);
        const years = newItems.map(ni => ni.year);
        const minYear = years.reduce((a, b) => a < b ? a : b);
        const maxYear = years.reduce((a, b) => a > b ? a : b);
        if (minYear < fromYear) setFromYear(minYear);
        if (maxYear > toYear) setToYear(maxYear);
      }
  };

  const handleDataUpload = async (school: SchoolBranch, year: string, file: File, type: 'Finance' | 'Admission') => {
    setLoading(true);
    try {
      const newItems = await parseSchoolData(school, year, file, type);
      updateDatasets(newItems);
    } catch (error) {
      console.error("Upload failed", error);
      alert("Failed to parse the uploaded file.");
    } finally {
      setLoading(false);
    }
  };

  const handleStructuredImport = async (school: SchoolBranch, year: string, tables: { revenue: string[][], expense: string[][], assets: string[][], liabilities: string[][] }) => {
    setLoading(true);
    try {
        const newItems = await parseStructuredFinanceData(school, year, tables);
        if (newItems.length === 0) {
            alert("⚠️ Warning: No data found. Ensure your pasted columns are formatted correctly.");
        } else {
            updateDatasets(newItems);
        }
    } catch (error) {
        console.error("Structured import failed", error);
        alert("Failed to process the tables.");
    } finally {
        setLoading(false);
    }
  };

  const handleAdmissionImport = async (school: SchoolBranch, year: string, gridData: string[][]) => {
      setLoading(true);
      try {
          const newItems = await parseStructuredAdmissionData(school, year, gridData);
          if (newItems.length === 0) {
              alert("⚠️ Warning: No data found. Check your pasted columns.");
          } else {
              updateDatasets(newItems);
          }
      } catch (error) {
          console.error("Admission import failed", error);
          alert("Failed to process admission data.");
      } finally {
          setLoading(false);
      }
  };

  const handleDeleteData = (id: string) => {
    setData(prev => prev.filter(item => item.id !== id));
  };

  const handleUpdateData = (id: string, newSchool: SchoolBranch, newYear: string, newType: 'Finance' | 'Admission') => {
    setData(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          id: `${newSchool}-${newYear}`,
          name: newSchool,
          year: newYear,
          type: newType
        };
      }
      return item;
    }));
  };

  const filteredData = useMemo(() => {
    return data.filter(item => {
        const schoolMatch = selectedSchool === 'ALL' || item.name === selectedSchool;
        const yearMatch = item.year >= fromYear && item.year <= toYear;
        return schoolMatch && yearMatch;
    });
  }, [data, selectedSchool, fromYear, toYear]);

  useEffect(() => {
      if (fromYear > toYear) {
          setToYear(fromYear);
      }
  }, [fromYear, toYear]);

  if (!userRole) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const isPrivileged = userRole === 'admin' || userRole === 'finance';

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      <Sidebar 
        currentModule={currentModule} 
        onModuleChange={setCurrentModule}
        selectedSchool={selectedSchool}
        onSchoolChange={setSelectedSchool}
        onOpenDataPanel={() => setIsDataPanelOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        userRole={userRole}
        onLogout={handleLogout}
      />

      <div className="flex-1 ml-64 flex flex-col h-screen overflow-hidden">
        <main className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
               <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
               <p>Processing Data...</p>
            </div>
          ) : (
            <div className="max-w-7xl mx-auto">
                <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                            {currentModule}
                        </h1>
                        <p className="text-slate-500 mt-1">
                            Viewing data for: <span className="font-semibold text-slate-700">{selectedSchool === 'ALL' ? 'Darshan Group (Holistic)' : selectedSchool}</span>
                        </p>
                    </div>
                    
                    <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-2 px-2 border-r border-slate-200 pr-3 mr-1">
                            <Calendar size={16} className="text-blue-600" />
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Period</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                            <select 
                                value={fromYear} 
                                onChange={(e) => setFromYear(e.target.value)}
                                className="bg-transparent text-slate-900 font-semibold text-sm focus:outline-none cursor-pointer hover:bg-slate-50 rounded px-1"
                            >
                                {AVAILABLE_YEARS.map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                            <ArrowRight size={14} className="text-slate-400" />
                            <select 
                                value={toYear} 
                                onChange={(e) => setToYear(e.target.value)}
                                className="bg-transparent text-slate-900 font-semibold text-sm focus:outline-none cursor-pointer hover:bg-slate-50 rounded px-1"
                            >
                                {AVAILABLE_YEARS.map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
                
                {data.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl border border-slate-200 border-dashed animate-in zoom-in duration-300">
                      <div className="p-4 bg-slate-50 rounded-full mb-4">
                        <Calendar size={32} className="text-slate-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-800">No Data Available</h3>
                      <p className="text-slate-500 mt-2 max-w-md text-center">
                        {isPrivileged 
                            ? 'Please click "Manage Data" in the sidebar to upload a financial report (Excel) or paste data to begin.'
                            : 'No reports have been published by the administration yet.'}
                      </p>
                      {isPrivileged && (
                         <button 
                            onClick={() => setIsDataPanelOpen(true)}
                            className="mt-6 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-900/20"
                         >
                            Import Data
                         </button>
                      )}
                  </div>
                ) : filteredData.length === 0 && selectedSchool !== 'ALL' ? (
                   <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl border border-slate-200 border-dashed animate-in zoom-in duration-300">
                      <p className="text-slate-500 font-medium">No data found for {selectedSchool} in range {fromYear} to {toYear}.</p>
                      {isPrivileged && (
                        <button 
                            onClick={() => setIsDataPanelOpen(true)}
                            className="mt-4 text-blue-600 hover:text-blue-700 font-medium text-sm"
                        >
                            Upload Data
                        </button>
                      )}
                   </div>
                ) : (
                  <Dashboard 
                      module={currentModule} 
                      scope={selectedSchool} 
                      data={filteredData} 
                      canDownload={canDownload}
                  />
                )}
            </div>
          )}
        </main>
      </div>

      {isPrivileged && (
          <DataManagementPanel 
            isOpen={isDataPanelOpen}
            onClose={() => setIsDataPanelOpen(false)}
            datasets={data}
            onUpload={handleDataUpload}
            onImportStructured={handleStructuredImport}
            onImportAdmission={handleAdmissionImport}
            onDelete={handleDeleteData}
            onUpdate={handleUpdateData}
          />
      )}

      <SettingsModal 
          isOpen={isSettingsOpen} 
          onClose={() => setIsSettingsOpen(false)} 
          userRole={userRole} 
      />

      <AIChat 
        data={filteredData} 
        scope={`${selectedSchool} (${fromYear}-${toYear})`} 
      />
    </div>
  );
};

export default App;