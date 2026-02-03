import React, { useState, useRef, useMemo } from 'react';
import { 
  X, Upload, Table as TableIcon, ClipboardList, Trash2, 
  AlertCircle, FileSpreadsheet, Users, History, BadgeCheck,
  FileText, School, Database, Info, Download, Pencil, CheckCircle2, 
  TrendingUp, TrendingDown, Eye, Wallet, Building, Scale, Layers
} from 'lucide-react';
import { SchoolBranch, SchoolPerformance } from '../types';
import { AVAILABLE_YEARS, DARSHAN_SCHOOLS } from '../constants';
import { calculateFinanceSummary, calculateAdmissionSummary } from '../utils/parser';

interface DataManagementPanelProps {
  isOpen: boolean;
  onClose: () => void;
  datasets: SchoolPerformance[];
  onUpload: (school: SchoolBranch, year: string, file: File, type: 'Finance' | 'Admission') => Promise<void>;
  onImportStructured: (school: SchoolBranch, year: string, tables: { revenue: string[][], expense: string[][], assets: string[][], liabilities: string[][] }) => Promise<void>;
  onImportAdmission: (school: SchoolBranch, year: string, gridData: string[][]) => Promise<void>;
  onDelete: (id: string) => void;
  onUpdate: (id: string, newSchool: SchoolBranch, newYear: string, newType: 'Finance' | 'Admission') => void;
}

const formatCurrencyShort = (val: number) => {
    if (Math.abs(val) >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
    return `₹${(val || 0).toLocaleString('en-IN')}`;
};

const DataManagementPanel: React.FC<DataManagementPanelProps> = ({
  isOpen, onClose, datasets, onUpload, onImportStructured, onImportAdmission, onDelete, onUpdate
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'history'>('upload');
  const [activePasteSubTab, setActivePasteSubTab] = useState<'revenue' | 'expense' | 'assets' | 'liabilities'>('revenue');
  
  const [selectedSchool, setSelectedSchool] = useState<SchoolBranch>(DARSHAN_SCHOOLS[0] as SchoolBranch);
  const [selectedYear, setSelectedYear] = useState<string>(AVAILABLE_YEARS[4]);
  const [selectedType, setSelectedType] = useState<'Finance' | 'Admission'>('Finance');
  
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [pasteData, setPasteData] = useState<{
    revenue: string;
    expense: string;
    assets: string;
    liabilities: string;
  }>({
      revenue: '',
      expense: '',
      assets: '',
      liabilities: ''
  });

  const [admissionPaste, setAdmissionPaste] = useState('');

  const parseTextToRows = (text: string) => {
    if (!text.trim()) return [];
    return text.trim().split('\n').map(row => {
      if (row.includes('\t')) return row.split('\t').map(s => s.trim());
      if (row.includes(':')) {
          const parts = row.split(':');
          return [parts[0].trim(), parts.slice(1).join(':').trim()];
      }
      if (row.includes(',')) return row.split(',').map(s => s.trim());
      return [row.trim()];
    });
  };

  const detectionPreview = useMemo(() => {
    if (selectedType === 'Admission') {
        if (!admissionPaste.trim()) return null;
        return calculateAdmissionSummary(parseTextToRows(admissionPaste), selectedYear);
    }
    
    if (!Object.values(pasteData).some(v => (v as string).trim())) return null;
    
    return calculateFinanceSummary({
        revenue: parseTextToRows(pasteData.revenue),
        expense: parseTextToRows(pasteData.expense),
        assets: parseTextToRows(pasteData.assets),
        liabilities: parseTextToRows(pasteData.liabilities)
    }, selectedYear);
  }, [pasteData, admissionPaste, selectedType, selectedYear]);

  const currentBranchDatasets = useMemo(() => {
    return datasets
      .filter(d => d.name === selectedSchool)
      .sort((a, b) => b.year.localeCompare(a.year));
  }, [datasets, selectedSchool]);

  const handleFileUpload = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      await onUpload(selectedSchool, selectedYear, file, selectedType);
      setFile(null);
      setActiveTab('history');
    } catch (e) {
      console.error(e);
      alert("Failed to process file.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePasteSubmit = async () => {
    setIsProcessing(true);
    try {
      if (selectedType === 'Admission') {
        if (!admissionPaste.trim()) return;
        await onImportAdmission(selectedSchool, selectedYear, parseTextToRows(admissionPaste));
        setAdmissionPaste('');
      } else {
        await onImportStructured(selectedSchool, selectedYear, {
          revenue: parseTextToRows(pasteData.revenue),
          expense: parseTextToRows(pasteData.expense),
          assets: parseTextToRows(pasteData.assets),
          liabilities: parseTextToRows(pasteData.liabilities)
        });
        setPasteData({ revenue: '', expense: '', assets: '', liabilities: '' });
      }
      setActiveTab('history');
    } catch (e) {
      console.error(e);
      alert("Failed to parse manual entry.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-white h-screen shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg"><Database size={20} /></div>
            <div>
                <h2 className="text-lg font-bold">Data Management</h2>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest">Institutional Intelligence Unit</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors"><X size={20} /></button>
        </div>

        <div className="bg-slate-50 p-6 border-b border-slate-200">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Target Branch</label>
                    <select 
                        value={selectedSchool}
                        onChange={(e) => setSelectedSchool(e.target.value as SchoolBranch)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                        {DARSHAN_SCHOOLS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Fiscal Year</label>
                    <select 
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                        {AVAILABLE_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                </div>
                <div className="col-span-2 space-y-1.5 pt-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Category</label>
                    <div className="flex gap-2">
                         <button onClick={() => setSelectedType('Finance')} className={`flex-1 py-2 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-2 ${selectedType === 'Finance' ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
                            <FileText size={14} /> FINANCIAL DATA
                         </button>
                         <button onClick={() => setSelectedType('Admission')} className={`flex-1 py-2 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-2 ${selectedType === 'Admission' ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
                            <School size={14} /> ADMISSION DATA
                         </button>
                    </div>
                </div>
            </div>
        </div>

        <div className="flex border-b border-slate-200 px-4 bg-white">
          {[
            { id: 'upload', icon: <Upload size={16} />, label: 'Excel/CSV' },
            { id: 'paste', icon: <ClipboardList size={16} />, label: 'Manual Paste' },
            { id: 'history', icon: <History size={16} />, label: 'History' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`px-4 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
          {activeTab === 'upload' && (
            <div className="space-y-6 animate-in fade-in duration-300">
               <div 
                className="border-2 border-dashed border-slate-300 rounded-2xl p-12 flex flex-col items-center justify-center bg-white hover:border-blue-400 transition-all group cursor-pointer" 
                onClick={() => document.getElementById('file-upload-main')?.click()}
               >
                  <input id="file-upload-main" type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 mb-4 transition-colors">
                     {file ? <CheckCircle2 size={32} className="text-green-500" /> : <Upload size={32} />}
                  </div>
                  <h3 className="font-bold text-slate-700">{file ? file.name : 'Click to Upload Report'}</h3>
                  <p className="text-sm text-slate-500 mt-1">Accepts .xlsx, .xls and .csv</p>
               </div>
               <button onClick={handleFileUpload} disabled={!file || isProcessing} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2">
                  {isProcessing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><BadgeCheck size={18} /> Publish to Dashboard</>}
               </button>
            </div>
          )}

          {activeTab === 'paste' && (
            <div className="space-y-4 animate-in fade-in duration-300 pb-20">
               {detectionPreview && Array.isArray(detectionPreview) && detectionPreview.length > 0 && (
                  <div className="bg-slate-900 text-white p-4 rounded-xl shadow-lg animate-in slide-in-from-top-4">
                      <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2">
                          <div className="flex items-center gap-2">
                             <Layers size={16} className="text-blue-400" />
                             <h4 className="text-xs font-bold uppercase tracking-widest">Multi-Year Detection Preview</h4>
                          </div>
                      </div>
                      
                      <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar pr-2">
                          {detectionPreview.map((yr: any) => (
                              <div key={yr.year} className="flex items-center justify-between py-1 border-b border-white/5 last:border-0">
                                  <span className="text-xs font-bold text-blue-400">{yr.year}</span>
                                  <div className="flex gap-4 text-[10px]">
                                      {selectedType === 'Finance' ? (
                                        <>
                                            <span>REV: {formatCurrencyShort(yr.revenue)}</span>
                                            <span className={yr.surplus >= 0 ? 'text-green-400' : 'text-red-400'}>
                                                {yr.surplus >= 0 ? '+' : ''}{formatCurrencyShort(yr.surplus)}
                                            </span>
                                        </>
                                      ) : (
                                        <>
                                            <span>Students: {(yr.totalEnrollment || 0).toLocaleString()}</span>
                                            <span className="text-slate-400">Grades: {yr.classCount}</span>
                                        </>
                                      )}
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
               )}

               {selectedType === 'Finance' ? (
                   <div className="space-y-4">
                        <div className="flex border-b border-slate-200">
                             {[
                                { id: 'revenue', label: 'Revenue', icon: <TrendingUp size={14} /> },
                                { id: 'expense', label: 'Expense', icon: <Wallet size={14} /> },
                                { id: 'assets', label: 'Assets', icon: <Building size={14} /> },
                                { id: 'liabilities', label: 'Liabilities', icon: <Scale size={14} /> }
                             ].map(sub => (
                                <button 
                                    key={sub.id} 
                                    onClick={() => setActivePasteSubTab(sub.id as any)}
                                    className={`flex-1 py-2 px-1 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all border-b-2 ${activePasteSubTab === sub.id ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                                >
                                    {sub.icon} {sub.label}
                                </button>
                             ))}
                        </div>
                        
                        <textarea 
                            value={pasteData[activePasteSubTab]}
                            onChange={(e) => setPasteData(prev => ({ ...prev, [activePasteSubTab]: e.target.value }))}
                            placeholder={`Paste ${activePasteSubTab} items... Hint: You can include year in each row!`}
                            className="w-full h-56 bg-slate-900 text-blue-400 font-mono text-xs p-4 rounded-xl border border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none resize-none placeholder:text-slate-600 shadow-inner"
                        />
                   </div>
               ) : (
                   <textarea 
                        value={admissionPaste}
                        onChange={(e) => setAdmissionPaste(e.target.value)}
                        placeholder="Paste Grade and Enrollment columns... Hint: You can include year in each row!"
                        className="w-full h-56 bg-slate-900 text-blue-400 font-mono text-xs p-4 rounded-xl border border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none resize-none placeholder:text-slate-600 shadow-inner"
                   />
               )}

               <button 
                  onClick={handlePasteSubmit}
                  disabled={isProcessing || (selectedType === 'Finance' ? !Object.values(pasteData).some(v => (v as string).trim()) : !admissionPaste.trim())}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
               >
                  {isProcessing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><BadgeCheck size={18} /> Ingest Multi-Year Data</>}
               </button>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-3 animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">Active Repository: {selectedSchool}</h3>
                    <span className="text-[10px] font-bold text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">{currentBranchDatasets.length} Reports</span>
                </div>
                
                {currentBranchDatasets.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200">
                        <div className="p-4 bg-slate-50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 text-slate-300"><FileSpreadsheet size={32} /></div>
                        <p className="text-sm text-slate-400">No active reports found.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {currentBranchDatasets.map((data) => (
                            <div key={data.id} className="group bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-400 transition-all shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${data.type === 'Finance' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                            {data.type === 'Finance' ? <FileText size={20} /> : <School size={20} />}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-bold text-slate-800">{data.year}</p>
                                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${data.type === 'Finance' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                                    {data.type}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-4 mt-1">
                                                {data.type === 'Finance' ? (
                                                    <>
                                                        <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                                                            <TrendingUp size={10} /> {formatCurrencyShort(data.financials.revenue)}
                                                        </div>
                                                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                                            <TrendingDown size={10} /> {formatCurrencyShort(data.financials.expenses)}
                                                        </div>
                                                    </>
                                                ) : (
                                                    <div className="flex items-center gap-1 text-[10px] font-bold text-blue-600">
                                                        <Users size={10} /> {(data.academics.enrollment || 0).toLocaleString()} Students
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => onDelete(data.id)} className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition-colors"><Trash2 size={14} /></button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
          )}
        </div>
        
        <div className="p-6 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
             <div className="flex items-center gap-2 text-slate-400">
                <AlertCircle size={14} />
                <span className="text-[10px] font-bold uppercase tracking-wider">Board Authorized Ingestion Only</span>
             </div>
             <div className="text-[10px] text-slate-400 font-medium">Insight360 v2.6</div>
        </div>
      </div>
    </div>
  );
};

export default DataManagementPanel;