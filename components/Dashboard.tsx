
import React, { useMemo, useState } from 'react';
import { AnalysisModule, SchoolBranch, SchoolPerformance, ExpenseItem } from '../types';
import { downloadToExcel, downloadChartAsPng } from '../utils/exportHelper';
import { generateDetailedReport } from '../services/geminiService';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  LineChart, Line, ComposedChart, Area, AreaChart, PieChart, Pie, Cell, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ScatterChart, Scatter, ZAxis, ReferenceLine
} from 'recharts';
import { 
  AlertTriangle, TrendingDown, TrendingUp, DollarSign, Users, Activity, 
  Briefcase, GraduationCap, Percent, Wallet, ArrowDownRight, ArrowUpRight,
  ShieldAlert, CheckCircle2, FileText, Target, Scale, Zap, Truck, Monitor, Layers, Clock,
  School, UserPlus, UserMinus, PieChart as PieChartIcon, Hammer, Building, BarChart2,
  Trophy, Flag, AlertOctagon, Map, GitMerge, Calendar as CalendarIcon, Download, Camera, Award, Medal, Loader2, Printer
} from 'lucide-react';

interface DashboardProps {
  module: AnalysisModule;
  scope: SchoolBranch | 'ALL';
  data: SchoolPerformance[];
  canDownload?: boolean; // New Prop
}

const COLORS = [
  '#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', 
  '#82ca9d', '#ffc658', '#EF4444', '#3B82F6', '#6366F1',
  '#EC4899', '#14B8A6', '#F59E0B'
];

const formatCurrency = (val: number) => {
  if (Math.abs(val) >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
  if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
  return `₹${val.toLocaleString('en-IN')}`;
};

const MetricCard = ({ title, value, subtext, trend, trendUp, icon, color = "blue" }: any) => (
  <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow relative overflow-hidden">
    <div className={`absolute top-0 right-0 p-4 opacity-10 text-${color}-500`}>
        {icon}
    </div>
    <div className="flex flex-col h-full justify-between relative z-10">
        <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
            {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
        </div>
        {trend && (
            <div className={`flex items-center gap-1 mt-3 text-xs font-medium ${trendUp ? 'text-green-600' : 'text-red-600'}`}>
                {trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                <span>{trend}</span>
            </div>
        )}
    </div>
  </div>
);

const SectionHeader = ({ title, subtitle }: { title: string, subtitle?: string }) => (
    <div className="mb-0">
        <h2 className="text-lg font-bold text-slate-800">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
    </div>
);

interface ChartWidgetProps {
    id: string; 
    title: string;
    subtitle?: string;
    data: any[]; 
    children: React.ReactNode;
    className?: string;
    height?: number | string;
    canDownload?: boolean;
}

const ChartWidget: React.FC<ChartWidgetProps> = ({ id, title, subtitle, data, children, className = "", height = 300, canDownload = false }) => {
    const handleDownloadImage = () => {
        downloadChartAsPng(id, title.replace(/\s+/g, '_'));
    };

    const handleDownloadExcel = () => {
        downloadToExcel(data, title.replace(/\s+/g, '_'));
    };

    return (
        <div id={id} className={`bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col ${className}`}>
            <div className="flex justify-between items-start mb-4">
                <SectionHeader title={title} subtitle={subtitle} />
                {canDownload && (
                    <div className="flex items-center gap-1">
                        <button 
                            onClick={handleDownloadImage}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Download Chart Image"
                        >
                            <Camera size={18} />
                        </button>
                        <button 
                            onClick={handleDownloadExcel}
                            className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Download Data (Excel)"
                        >
                            <FileText size={18} />
                        </button>
                    </div>
                )}
            </div>
            <div style={{ height: height, width: '100%' }}>
                {children}
            </div>
        </div>
    );
};

// ... mapExpenseToCategory function remains same ...
const mapExpenseToCategory = (head: string): string => {
  const h = head.toLowerCase();
  if (h.includes('salary') && !h.includes('security') && !h.includes('audit')) return 'Academic Salaries';
  if (h.includes('security') || h.includes('professional') || h.includes('audit')) return 'Admin & Professional';
  if (h.includes('welfare') || h.includes('provident')) return 'Staff Benefits';
  if (h.includes('vehicle') || h.includes('transport')) return 'Transportation';
  if (h.includes('electricity') || h.includes('water') || h.includes('telephone')) return 'Utilities';
  if (h.includes('building') || h.includes('rates')) return 'Infrastructure & Tax';
  if (h.includes('repair') && !h.includes('building')) return 'Maint. & Repairs';
  if (h.includes('computer') || h.includes('smart') || h.includes('software')) return 'Technology';
  if (h.includes('printing') || h.includes('stationery') || h.includes('postage')) return 'Office Supplies';
  if (h.includes('advertisement') || h.includes('marketing')) return 'Marketing';
  if (h.includes('depreciation')) return 'Depreciation';
  if (h.includes('function') || h.includes('workshop') || h.includes('sport') || h.includes('activity')) return 'Student Activities';
  return 'Miscellaneous';
};

const Dashboard: React.FC<DashboardProps> = ({ module, scope, data, canDownload = false }) => {
  const [selectedCostCategory, setSelectedCostCategory] = useState<string | null>(null);
  const [reportText, setReportText] = useState<string>("");
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const filteredData = useMemo(() => {
    return scope === 'ALL' ? data : data.filter(s => s.name === scope);
  }, [data, scope]);

  const isHolistic = scope === 'ALL';
  const uniqueYears = useMemo(() => Array.from(new Set(filteredData.map(d => d.year))).sort(), [filteredData]);
  const isMultiYear = uniqueYears.length > 1;

  // Use latest year for static rankings
  const latestYear = uniqueYears[uniqueYears.length - 1];
  const latestYearData = useMemo(() => filteredData.filter(d => d.year === latestYear), [filteredData, latestYear]);

  const aggregates = useMemo(() => {
    // ... same aggregation logic as before ...
    const flowMetrics = filteredData.reduce((acc, curr) => ({
      revenue: acc.revenue + curr.financials.revenue,
      expenses: acc.expenses + curr.financials.expenses,
      surplus: acc.surplus + curr.financials.surplus,
      admissions: acc.admissions + curr.academics.admissions,
      withdrawals: acc.withdrawals + curr.academics.withdrawals,
      concessions: acc.concessions + curr.concessions,
      capEx: acc.capEx + curr.financials.capEx,
      recurring: acc.recurring + curr.financials.recurringRevenue,
      oneTime: acc.oneTime + curr.financials.oneTimeRevenue,
      dropoutImpact: acc.dropoutImpact + curr.financials.dropoutRevenueImpact,
      fixedCosts: acc.fixedCosts + curr.financials.fixedCosts,
      variableCosts: acc.variableCosts + curr.financials.variableCosts,
      grossSurplus: acc.grossSurplus + curr.financials.grossSurplus,
      operatingSurplus: acc.operatingSurplus + curr.financials.operatingSurplus,
      revenueBreakdown: {
        tuition: (acc.revenueBreakdown?.tuition || 0) + curr.financials.revenueBreakdown.tuition,
        transport: (acc.revenueBreakdown?.transport || 0) + curr.financials.revenueBreakdown.transport,
        hostel: (acc.revenueBreakdown?.hostel || 0) + curr.financials.revenueBreakdown.hostel,
        activities: (acc.revenueBreakdown?.activities || 0) + curr.financials.revenueBreakdown.activities,
        miscellaneous: (acc.revenueBreakdown?.miscellaneous || 0) + curr.financials.revenueBreakdown.miscellaneous,
      },
    }), { 
        revenue: 0, expenses: 0, surplus: 0, admissions: 0, withdrawals: 0, concessions: 0, capEx: 0, 
        recurring: 0, oneTime: 0, dropoutImpact: 0, fixedCosts: 0, variableCosts: 0, grossSurplus: 0, operatingSurplus: 0,
        revenueBreakdown: { tuition: 0, transport: 0, hostel: 0, activities: 0, miscellaneous: 0 },
    });

    const latestBySchool: Record<string, SchoolPerformance> = {};
    filteredData.forEach(item => {
        if (!latestBySchool[item.name] || item.year > latestBySchool[item.name].year) {
            latestBySchool[item.name] = item;
        }
    });
    
    const snapshotMetrics = Object.values(latestBySchool).reduce((acc, curr) => ({
         enrollment: acc.enrollment + curr.academics.enrollment,
         capacity: acc.capacity + curr.academics.capacity,
         cashBalance: acc.cashBalance + curr.financials.cashBalance,
         monthlyBurnRate: acc.monthlyBurnRate + curr.financials.monthlyBurnRate,
         assetValue: acc.assetValue + curr.financials.assetValue,
         receivables: acc.receivables + curr.financials.receivables,
         retentionRate: acc.retentionRate + curr.academics.retentionRate,
         netMargin: acc.netMargin + curr.financials.netMargin
    }), { enrollment: 0, capacity: 0, cashBalance: 0, monthlyBurnRate: 0, assetValue: 0, receivables: 0, retentionRate: 0, netMargin: 0 });

    const count = Object.keys(latestBySchool).length || 1;
    return { 
        ...flowMetrics, 
        ...snapshotMetrics,
        avgRetention: snapshotMetrics.retentionRate / count,
        avgNetMargin: snapshotMetrics.netMargin / count
    };
  }, [filteredData]);

  const avgRunway = aggregates.monthlyBurnRate > 0 ? aggregates.cashBalance / aggregates.monthlyBurnRate : 0;
  const avgROA = aggregates.assetValue > 0 ? (aggregates.surplus / aggregates.assetValue) * 100 : 0;
  
  const trendData = useMemo(() => {
    if (!isMultiYear) return [];
    const yearGroups: Record<string, any> = {};
    filteredData.forEach(d => {
        if (!yearGroups[d.year]) {
            yearGroups[d.year] = { year: d.year, revenue: 0, expenses: 0, surplus: 0, enrollment: 0, admissions: 0, concessions: 0, capex: 0 };
        }
        yearGroups[d.year].revenue += d.financials.revenue;
        yearGroups[d.year].expenses += d.financials.expenses;
        yearGroups[d.year].surplus += d.financials.surplus;
        yearGroups[d.year].enrollment += d.academics.enrollment;
        yearGroups[d.year].admissions += d.academics.admissions;
        yearGroups[d.year].concessions += d.concessions;
        yearGroups[d.year].capex += d.financials.capEx;
    });
    return Object.values(yearGroups).sort((a: any, b: any) => a.year.localeCompare(b.year));
  }, [filteredData, isMultiYear]);


  const TrendChart = ({ dataKey, name, color, chartId }: any) => {
      if (!isMultiYear) return null;
      return (
          <ChartWidget
            id={chartId || `trend-${dataKey}`}
            title="Year-wise Trend Analysis"
            subtitle={`Historical performance for ${name}`}
            data={trendData}
            className="mb-6"
            height={288}
            canDownload={canDownload}
          >
              <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="year" />
                      <YAxis tickFormatter={(val) => `${(val/100000).toFixed(0)}L`} />
                      <Tooltip formatter={(val: number) => formatCurrency(val)} />
                      <Legend />
                      <Bar dataKey={dataKey} name={name} fill={color} barSize={30} radius={[4,4,0,0]} fillOpacity={0.6} />
                      <Line type="monotone" dataKey={dataKey} name="Trend" stroke={color} strokeWidth={2} dot={{r:4}} />
                  </ComposedChart>
              </ResponsiveContainer>
          </ChartWidget>
      );
  };

  /**
   * Generic Table with permission check
   */
  const renderGenericTable = (title: string, headers: string[], keys: string[], customData?: any[]) => {
    const tableData = customData || filteredData;

    const handleDownload = () => {
        const exportData = tableData.map(item => {
            const row: any = {};
            headers.forEach((header, idx) => {
                const key = keys[idx];
                let val = key.split('.').reduce((o: any, i) => o?.[i], item);
                row[header] = val;
            });
            return row;
        });
        downloadToExcel(exportData, title.replace(/\s+/g, '_'));
    };

    return (
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 animate-fade-in">
        <div className="flex justify-between items-center mb-6">
            <SectionHeader title={title} />
            {canDownload && (
                <button 
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-green-50 text-slate-600 hover:text-green-700 rounded-md border border-slate-200 transition-colors text-sm font-medium"
                >
                    <Download size={16} />
                    Export Excel
                </button>
            )}
        </div>
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto custom-scrollbar">
          <table className="w-full text-sm text-left text-slate-600 relative">
            <thead className="bg-slate-50 text-slate-900 font-semibold sticky top-0 z-10 shadow-sm">
              <tr>
                {headers.map((header, idx) => (
                  <th key={idx} className={`px-4 py-3 bg-slate-50 ${idx > 0 && headers[idx] !== "Year" ? 'text-right' : ''}`}>{header}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableData.map((item, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-slate-50">
                  {keys.map((key, idx) => {
                    let value = key.split('.').reduce((o: any, i) => o?.[i], item);
                    
                    const isPercentage = ['percentage', 'pct', 'rate', 'margin', 'growth'].some(term => key.toLowerCase().includes(term));

                    if (isPercentage) {
                         const numVal = typeof value === 'number' ? value : 0;
                         return (
                            <td key={idx} className="px-4 py-3 text-right text-slate-600 font-medium">
                                {numVal.toFixed(2)}%
                            </td>
                         )
                    }

                    if (key === 'rank_score') {
                         const numVal = typeof value === 'number' ? value : 0;
                         return (
                             <td key={idx} className="px-4 py-3 text-right font-bold text-blue-600">
                                 {numVal.toFixed(0)}
                             </td>
                         )
                    }

                    let displayValue = value;
                    if (typeof value === 'number') {
                        if (key.toLowerCase().includes('revenue') || key.toLowerCase().includes('surplus') || key.toLowerCase().includes('amount') || key.toLowerCase().includes('capex') || key.toLowerCase().includes('asset') || key.toLowerCase().includes('expenses') || key.toLowerCase().includes('fee') || key.toLowerCase().includes('income')) {
                            displayValue = formatCurrency(value);
                        } else if (value % 1 !== 0) {
                            displayValue = value.toFixed(1);
                        }
                    }
                    const isNumberCol = idx > 0 && typeof value === 'number';

                    return (
                      <td key={idx} className={`px-4 py-3 ${isNumberCol ? 'text-right' : 'font-medium text-slate-900'}`}>
                        {displayValue}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderHome = () => {
    const sortedBySurplus = [...latestYearData].sort((a, b) => b.financials.netSurplus - a.financials.netSurplus);
    const top5Financial = sortedBySurplus.slice(0, 5);
    const atRiskSchools = latestYearData.filter(s => s.financials.netSurplus < 0 || s.riskLevel === 'High' || s.riskLevel === 'Critical');

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard title="Total Revenue" value={formatCurrency(aggregates.revenue)} subtext={isMultiYear ? "Cumulative Period" : "Current Year"} trendUp={true} icon={<DollarSign size={40} />} color="emerald" />
          <MetricCard title="Net Surplus" value={formatCurrency(aggregates.surplus)} subtext={isMultiYear ? "Cumulative Period" : "Current Year"} trendUp={false} icon={<Activity size={40} />} color="blue" />
          <MetricCard title="Current Enrollment" value={aggregates.enrollment.toLocaleString()} subtext="Latest Snapshot" trendUp={true} icon={<Users size={40} />} color="indigo" />
          <MetricCard title="Avg Health Score" value={(filteredData.reduce((acc, s) => acc + s.healthScore, 0) / (filteredData.length || 1)).toFixed(1)} trend="Stable" trendUp={true} icon={<Activity size={40} />} color="orange" />
        </div>

        {/* Holistic View Specific Widgets */}
        {isHolistic && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-left-4 duration-500">
                
                {/* At-Risk Watchlist */}
                <div className="bg-white rounded-xl shadow-sm border border-red-200 overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-red-100 bg-red-50/50 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                             <AlertOctagon className="text-red-600" size={20} />
                             <h3 className="font-bold text-slate-800">At-Risk Watchlist</h3>
                        </div>
                        <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded-full">{atRiskSchools.length} Schools</span>
                    </div>
                    <div className="flex-1 overflow-y-auto max-h-64 p-0">
                        {atRiskSchools.length === 0 ? (
                            <div className="p-8 text-center text-slate-400 text-sm">No schools currently flagged as high risk.</div>
                        ) : (
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50 text-slate-500 font-semibold text-xs uppercase">
                                    <tr>
                                        <th className="px-4 py-2 text-left">Branch</th>
                                        <th className="px-4 py-2 text-right">Net Surplus</th>
                                        <th className="px-4 py-2 text-center">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {atRiskSchools.map(school => (
                                        <tr key={school.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-3 font-medium text-slate-800">{school.name}</td>
                                            <td className={`px-4 py-3 text-right font-medium ${school.financials.netSurplus < 0 ? 'text-red-600' : 'text-slate-600'}`}>
                                                {formatCurrency(school.financials.netSurplus)}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${school.financials.netSurplus < 0 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                                                    {school.financials.netSurplus < 0 ? 'Deficit' : school.riskLevel}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>

                {/* Financial Leaderboard */}
                <div className="bg-white rounded-xl shadow-sm border border-emerald-200 overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-emerald-100 bg-emerald-50/50 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                             <Trophy className="text-emerald-600" size={20} />
                             <h3 className="font-bold text-slate-800">Top 5 Financial Performers</h3>
                        </div>
                        <span className="text-xs text-emerald-600 font-medium">{latestYear}</span>
                    </div>
                    <div className="flex-1 overflow-y-auto max-h-64 p-0">
                         <table className="w-full text-sm">
                                <thead className="bg-slate-50 text-slate-500 font-semibold text-xs uppercase">
                                    <tr>
                                        <th className="px-4 py-2 text-left w-10">#</th>
                                        <th className="px-4 py-2 text-left">Branch</th>
                                        <th className="px-4 py-2 text-right">Surplus</th>
                                        <th className="px-4 py-2 text-right">Margin</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {top5Financial.map((school, idx) => (
                                        <tr key={school.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-3 font-bold text-slate-400">{idx + 1}</td>
                                            <td className="px-4 py-3 font-medium text-slate-800 flex items-center gap-2">
                                                {idx === 0 && <Award size={14} className="text-yellow-500" />}
                                                {school.name}
                                            </td>
                                            <td className="px-4 py-3 text-right font-medium text-emerald-700">
                                                {formatCurrency(school.financials.netSurplus)}
                                            </td>
                                            <td className="px-4 py-3 text-right text-slate-600">
                                                {school.financials.netMargin.toFixed(1)}%
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                         </table>
                    </div>
                </div>
            </div>
        )}

        {isMultiYear && (
             <ChartWidget
                id="home-finance-trend"
                title="Financial Trend Analysis"
                subtitle="Revenue vs Expenses (Year-wise)"
                data={trendData}
                height={320}
                canDownload={canDownload}
             >
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="year" />
                        <YAxis tickFormatter={(val) => `${(val/10000000).toFixed(0)}Cr`} />
                        <Tooltip formatter={(val: number) => formatCurrency(val)} />
                        <Legend />
                        <Bar dataKey="revenue" name="Revenue" fill="#0f172a" barSize={30} radius={[4,4,0,0]} />
                        <Bar dataKey="expenses" name="Expenses" fill="#94a3b8" barSize={30} radius={[4,4,0,0]} />
                        <Line type="monotone" dataKey="surplus" name="Surplus" stroke="#10b981" strokeWidth={3} />
                    </ComposedChart>
                </ResponsiveContainer>
            </ChartWidget>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ChartWidget
                id="home-branch-overview"
                title="Branch Performance Overview"
                subtitle="Comparative Revenue vs Expenses"
                data={scope === 'ALL' ? sortedBySurplus.slice(0, 10) : filteredData}
                height={320}
                canDownload={canDownload}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={scope === 'ALL' ? sortedBySurplus.slice(0, 10) : filteredData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{fontSize: 10}} interval={0} angle={-15} textAnchor="end" />
                  <YAxis tickFormatter={(val) => `${(val/10000000).toFixed(0)}Cr`} />
                  <Tooltip formatter={(val: number) => formatCurrency(val)} />
                  <Legend />
                  <Bar dataKey="financials.revenue" name="Revenue" fill="#0f172a" barSize={20} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="financials.expenses" name="Expenses" fill="#94a3b8" barSize={20} radius={[4, 4, 0, 0]} />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartWidget>
          </div>
          <div className="space-y-4">
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="text-sm font-semibold text-slate-500 uppercase">Capacity Utilization</h3>
                 <div className="flex items-end gap-2 mb-2 mt-2">
                    <span className="text-3xl font-bold text-slate-900">{Math.round((aggregates.enrollment / aggregates.capacity) * 100)}%</span>
                    <span className="text-sm text-slate-500 mb-1">Occupancy (Latest)</span>
                 </div>
                 <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${Math.min(100, (aggregates.enrollment / aggregates.capacity) * 100)}%` }}></div>
                 </div>
             </div>
          </div>
        </div>
      </div>
    );
  };

  const renderDetailedReport = () => {
    const handleGenerateReport = async () => {
        setIsGeneratingReport(true);
        setReportText("");
        
        // Prepare context
        let reportContext = {};
        
        if (isHolistic) {
            const sortedBySurplus = [...latestYearData].sort((a,b) => b.financials.netSurplus - a.financials.netSurplus);
            reportContext = {
                scope: "Group (Holistic)",
                year: latestYear,
                totalRevenue: aggregates.revenue,
                totalSurplus: aggregates.surplus,
                totalEnrollment: aggregates.enrollment,
                topPerformers: sortedBySurplus.slice(0, 3).map(s => ({ name: s.name, surplus: s.financials.netSurplus })),
                atRisk: latestYearData.filter(s => s.financials.netSurplus < 0).map(s => s.name),
                trends: trendData // Year-wise aggregates
            };
        } else {
            const current = latestYearData[0];
            const prev = filteredData.find(d => d.year === uniqueYears[uniqueYears.length - 2]);
            reportContext = {
                scope: scope,
                year: latestYear,
                financials: current?.financials,
                academics: current?.academics,
                comparison: prev ? {
                    prevRevenue: prev.financials.revenue,
                    prevEnrollment: prev.academics.enrollment,
                    growth: current?.academics.enrollmentGrowth
                } : "No historical data"
            };
        }

        const text = await generateDetailedReport(scope === 'ALL' ? 'Group Holistic' : scope, reportContext);
        setReportText(text);
        setIsGeneratingReport(false);
    };

    // Helper to render specific charts inside the report
    const renderReportChart = (chartType: string) => {
        if (!isMultiYear) return null;
        
        // Prepare expense data for pie chart
        const expBreakdown = [
            { name: 'Academics', value: aggregates.expenses * 0.55 },
            { name: 'Admin/Ops', value: aggregates.expenses * 0.25 },
            { name: 'Infrastructure', value: aggregates.expenses * 0.15 },
            { name: 'Others', value: aggregates.expenses * 0.05 },
        ];

        switch(chartType) {
            case 'REVENUE_EXPENSE_TREND':
                return (
                    <div className="my-6 p-4 border border-slate-100 bg-slate-50 rounded-lg break-inside-avoid">
                        <h4 className="text-xs font-bold text-slate-500 uppercase mb-4 text-center">Revenue vs Expenses (5-Year Trend)</h4>
                        <div className="h-64 w-full">
                            <ResponsiveContainer>
                                <ComposedChart data={trendData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="year" tick={{fontSize: 10}} />
                                    <YAxis tickFormatter={(val) => `${(val/10000000).toFixed(1)}Cr`} tick={{fontSize: 10}} />
                                    <Bar dataKey="revenue" fill="#0f172a" barSize={20} />
                                    <Bar dataKey="expenses" fill="#94a3b8" barSize={20} />
                                    <Line type="monotone" dataKey="surplus" stroke="#10b981" strokeWidth={2} dot={false} />
                                    <Legend />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                );
            case 'EXPENSE_BREAKDOWN':
                return (
                    <div className="my-6 p-4 border border-slate-100 bg-slate-50 rounded-lg break-inside-avoid">
                         <h4 className="text-xs font-bold text-slate-500 uppercase mb-4 text-center">Operational Expense Distribution</h4>
                         <div className="h-64 w-full">
                            <ResponsiveContainer>
                                <PieChart>
                                    <Pie data={expBreakdown} cx="50%" cy="50%" innerRadius={40} outerRadius={80} dataKey="value" label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                        {expBreakdown.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                    </Pie>
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                         </div>
                    </div>
                );
            case 'ENROLLMENT_TREND':
                return (
                    <div className="my-6 p-4 border border-slate-100 bg-slate-50 rounded-lg break-inside-avoid">
                        <h4 className="text-xs font-bold text-slate-500 uppercase mb-4 text-center">Enrollment Trajectory</h4>
                        <div className="h-64 w-full">
                            <ResponsiveContainer>
                                <AreaChart data={trendData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="year" tick={{fontSize: 10}} />
                                    <YAxis tick={{fontSize: 10}} />
                                    <Area type="monotone" dataKey="enrollment" stroke="#3b82f6" fill="#eff6ff" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                );
            case 'SURPLUS_MARGIN':
                 return (
                    <div className="my-6 p-4 border border-slate-100 bg-slate-50 rounded-lg break-inside-avoid">
                        <h4 className="text-xs font-bold text-slate-500 uppercase mb-4 text-center">Net Surplus Analysis</h4>
                        <div className="h-64 w-full">
                            <ResponsiveContainer>
                                <BarChart data={trendData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="year" tick={{fontSize: 10}} />
                                    <YAxis tickFormatter={(val) => `${(val/100000).toFixed(0)}L`} tick={{fontSize: 10}} />
                                    <ReferenceLine y={0} stroke="#000" />
                                    <Bar dataKey="surplus" fill="#10b981" barSize={30}>
                                        {trendData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.surplus > 0 ? '#10b981' : '#ef4444'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                 );
            default:
                return null;
        }
    };

    const parseAndRenderContent = (text: string) => {
        // Regex to find [CHART: X]
        const parts = text.split(/(\[CHART:\s*[A-Z_]+\])/g);
        
        return parts.map((part, index) => {
            const chartMatch = part.match(/\[CHART:\s*([A-Z_]+)\]/);
            if (chartMatch) {
                return <div key={index}>{renderReportChart(chartMatch[1])}</div>;
            }
            
            // Standard Markdown Rendering
            if (!part.trim()) return null;
            
            return (
                <div key={index} className="prose prose-slate max-w-none prose-headings:font-bold prose-headings:font-serif prose-h2:text-xl prose-h2:border-b prose-h2:border-slate-200 prose-h2:pb-2 prose-h2:mt-8 prose-h2:text-slate-800 prose-ul:list-disc prose-li:my-1 prose-p:text-justify prose-p:leading-relaxed text-sm">
                     {part.split('\n').map((line, i) => {
                        if (line.startsWith('## ')) return <h2 key={i}>{line.replace('## ', '')}</h2>;
                        if (line.startsWith('### ')) return <h3 key={i} className="text-lg font-serif font-bold mt-4 mb-2 text-slate-700">{line.replace('### ', '')}</h3>;
                        if (line.includes('**')) {
                            // Simple bold parser
                            const parts = line.split('**');
                            return (
                                <p key={i} className="mb-3">
                                    {parts.map((p, j) => j % 2 === 1 ? <strong key={j} className="text-slate-900">{p}</strong> : p)}
                                </p>
                            );
                        }
                        if (line.trim().startsWith('- ')) return <li key={i} className="ml-4 pl-2">{line.replace('- ', '')}</li>;
                        if (line.trim().length > 0) return <p key={i} className="mb-3">{line}</p>;
                        return null;
                    })}
                </div>
            );
        });
    };

    return (
        <div className="animate-fade-in flex flex-col items-center justify-center min-h-[600px] gap-6 bg-slate-50/50">
            {!reportText && !isGeneratingReport && (
                <div className="text-center max-w-lg bg-white p-10 rounded-2xl shadow-sm border border-slate-200">
                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
                        <FileText size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">Strategic Audit Report</h2>
                    <p className="text-slate-500 mb-8">
                        Generate a professional, deep-dive Board Report for <span className="font-bold text-slate-800">{scope === 'ALL' ? 'Darshan Group' : scope}</span> using the AI Intelligence Engine.
                        Includes financial graphs, risk audits, and strategic roadmaps.
                    </p>
                    <button 
                        onClick={handleGenerateReport}
                        className="bg-blue-600 text-white px-8 py-3 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-900/20 font-semibold flex items-center gap-2 mx-auto"
                    >
                        <Zap size={18} /> Generate Comprehensive Report
                    </button>
                </div>
            )}

            {isGeneratingReport && (
                <div className="flex flex-col items-center">
                    <Loader2 size={48} className="text-blue-600 animate-spin mb-4" />
                    <h3 className="text-lg font-semibold text-slate-800">Analysing Institutional Data...</h3>
                    <p className="text-slate-500 text-sm">Synthesizing Financial, Academic & Operational Metrics</p>
                </div>
            )}

            {reportText && (
                <div className="w-full max-w-[210mm] animate-in slide-in-from-bottom-4 duration-500 pb-20">
                    <div className="flex justify-between items-center mb-6 print:hidden">
                        <button onClick={() => setReportText("")} className="text-slate-500 hover:text-slate-800 text-sm font-medium flex items-center gap-1">
                            ← Back to Generator
                        </button>
                        <button onClick={() => window.print()} className="bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2 text-sm font-medium shadow-lg shadow-slate-900/20">
                            <Printer size={16} /> Print / Save PDF
                        </button>
                    </div>
                    
                    {/* Document View - A4 styled container */}
                    <div className="bg-white p-[15mm] shadow-2xl min-h-[297mm] text-slate-800 leading-relaxed print:shadow-none print:p-0 print:w-full">
                        
                        {/* Letterhead */}
                        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-6 mb-8">
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 bg-blue-600 text-white rounded-lg flex items-center justify-center">
                                    <School size={32} />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-serif font-bold text-slate-900 tracking-tight uppercase">Darshan Insight360</h1>
                                    <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold mt-1">Institutional Intelligence Unit</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-bold text-slate-900 uppercase">Strategic Audit Report</p>
                                <p className="text-xs text-slate-500 mt-1">Ref: {scope === 'ALL' ? 'GRP' : 'BRN'}-{new Date().getFullYear()}/AR-01</p>
                                <p className="text-xs text-slate-500">{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                            </div>
                        </div>

                        {/* Title Block */}
                        <div className="mb-8">
                            <h2 className="text-3xl font-serif font-bold text-slate-900 mb-2">
                                {scope === 'ALL' ? 'Holistic Group Performance Review' : `${scope} Branch Performance Review`}
                            </h2>
                            <p className="text-slate-500 font-medium">Fiscal Year: {latestYear} | Status: <span className="text-blue-600 font-bold">Final Audit</span></p>
                        </div>

                        {/* Dynamic Content */}
                        <div className="font-serif">
                             {parseAndRenderContent(reportText)}
                        </div>

                        {/* Footer */}
                        <div className="mt-16 pt-8 border-t border-slate-200 flex justify-between items-end text-[10px] text-slate-400 font-sans print:fixed print:bottom-[10mm] print:left-[15mm] print:right-[15mm]">
                             <div>
                                <p className="font-bold text-slate-500 uppercase">Confidential Document</p>
                                <p>For Board of Directors Circulation Only.</p>
                             </div>
                             <div className="text-right">
                                <p>Generated by Insight360 AI Engine</p>
                                <p>Page 1 of 1</p>
                             </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
  };

  const renderCosts = () => {
    // ... logic same ...
    const allExpenses = filteredData.flatMap(school => 
        school.financials.detailedExpenses.map(exp => ({...exp, year: school.year, schoolName: school.name}))
    );
    const groupedByHead: Record<string, number> = {};
    allExpenses.forEach(item => {
        if (!groupedByHead[item.head]) groupedByHead[item.head] = 0;
        groupedByHead[item.head] += item.amount;
    });
    const expenseTableData = Object.entries(groupedByHead)
        .map(([head, amount]) => {
            const displayCategory = mapExpenseToCategory(head);
            return { head, category: displayCategory, amount, percentage: (amount / aggregates.expenses) * 100 };
        })
        .sort((a, b) => b.amount - a.amount);
    const groupedByCategory: Record<string, number> = {};
    expenseTableData.forEach(item => {
        if (!groupedByCategory[item.category]) groupedByCategory[item.category] = 0;
        groupedByCategory[item.category] += item.amount;
    });
    const pieData = Object.entries(groupedByCategory).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    const detailRows = selectedCostCategory ? allExpenses.filter(e => mapExpenseToCategory(e.head) === selectedCostCategory) : allExpenses;
    
    // Prepare data with percentage of specific year's expense
    const yearlyTotals: Record<string, number> = {};
    filteredData.forEach(d => {
        yearlyTotals[`${d.name}-${d.year}`] = d.financials.expenses;
    });

    const displayTableData = detailRows
        .map(row => {
            const total = yearlyTotals[`${row.schoolName}-${row.year}`] || aggregates.expenses;
            return {
                ...row,
                pctOfYear: total > 0 ? (row.amount / total) * 100 : 0
            };
        })
        .sort((a,b) => b.amount - a.amount)
        .slice(0, 100);

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <MetricCard title="Total Expenses" value={formatCurrency(aggregates.expenses)} trendUp={false} icon={<Wallet size={40} />} color="red" />
                <MetricCard title="Period" value={isMultiYear ? `${uniqueYears[0]} - ${uniqueYears[uniqueYears.length-1]}` : uniqueYears[0]} icon={<Clock size={40} />} color="gray" />
            </div>
            <TrendChart dataKey="expenses" name="Total Expenses" color="#ef4444" chartId="costs-trend-chart" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartWidget id="costs-distribution-pie" title="Cost Distribution" subtitle="Click a slice to filter details" data={pieData} height={384} canDownload={canDownload}>
                    <div className="flex justify-end -mt-8 mb-2">
                         {selectedCostCategory && (
                            <button onClick={() => setSelectedCostCategory(null)} className="text-xs text-blue-600 font-medium hover:underline z-10">Reset Filter</button>
                        )}
                    </div>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={120} paddingAngle={2} dataKey="value" onClick={(data) => setSelectedCostCategory(data.name === selectedCostCategory ? null : data.name)} cursor="pointer" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                                {pieData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke={selectedCostCategory === entry.name ? '#000' : 'none'} strokeWidth={selectedCostCategory === entry.name ? 2 : 0} opacity={selectedCostCategory && selectedCostCategory !== entry.name ? 0.3 : 1} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(val: number) => formatCurrency(val)} />
                            <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{fontSize: '11px'}} />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartWidget>
                <ChartWidget id="costs-breakdown-bar" title={selectedCostCategory ? `${selectedCostCategory} Breakdown` : "Top Expense Heads"} subtitle="Aggregated totals for period" data={selectedCostCategory ? expenseTableData.filter(e => e.category === selectedCostCategory) : expenseTableData.slice(0, 10)} height={384} canDownload={canDownload}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={selectedCostCategory ? expenseTableData.filter(e => e.category === selectedCostCategory) : expenseTableData.slice(0, 10)} layout="vertical" margin={{ left: 10, right: 30 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                            <XAxis type="number" tickFormatter={(val) => `₹${(val/100000).toFixed(0)}L`} />
                            <YAxis type="category" dataKey="head" width={140} tick={{fontSize: 10}} />
                            <Tooltip formatter={(val: number) => formatCurrency(val)} />
                            <Bar dataKey="amount" name="Amount" fill="#ef4444" barSize={15} radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartWidget>
            </div>
            {renderGenericTable("Detailed Expense Transactions", ["Year", "Branch", "Expense Head", "Category", "Amount", "% of Total"], ["year", "schoolName", "head", "category", "amount", "pctOfYear"], displayTableData)}
        </div>
    );
  };

  const renderRevenue = () => {
    const revenueMix = [{ name: 'Tuition Fee', value: aggregates.revenueBreakdown.tuition }, { name: 'Transport', value: aggregates.revenueBreakdown.transport }, { name: 'Other/Misc', value: aggregates.revenueBreakdown.miscellaneous + aggregates.revenueBreakdown.activities + aggregates.revenueBreakdown.hostel }];
    
    // Updated table data preparation with comprehensive breakdown
    const revenueTableData = filteredData.map(item => {
        const rev = item.financials.revenue || 1; // avoid div by zero
        const bd = item.financials.revenueBreakdown;
        // Aggregate minor heads into 'Other'
        const otherIncome = bd.miscellaneous + bd.activities + bd.hostel;

        return {
            ...item,
            metrics: {
                tuitionPct: (bd.tuition / rev) * 100,
                transportPct: (bd.transport / rev) * 100,
                otherIncome: otherIncome,
                otherPct: (otherIncome / rev) * 100
            }
        };
    });

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard title="Total Revenue" value={formatCurrency(aggregates.revenue)} subtext="Consolidated Income" icon={<DollarSign />} color="emerald" />
                <MetricCard title="Tuition Fee" value={formatCurrency(aggregates.revenueBreakdown.tuition)} subtext="Core Academic Income" icon={<Users />} color="blue" />
            </div>
            <TrendChart dataKey="revenue" name="Total Revenue" color="#10b981" chartId="revenue-trend-chart" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <ChartWidget id="revenue-mix-pie" title="Revenue Mix" subtitle="Breakdown by Source" data={revenueMix} height={256} canDownload={canDownload}>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={revenueMix} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                                {revenueMix.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                            </Pie>
                            <Tooltip formatter={(val: number) => formatCurrency(val)} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartWidget>
                <div className="lg:col-span-2">
                    <ChartWidget id="revenue-breakdown-bar" title="Tuition vs Misc Revenue" subtitle="Detailed Branch Breakdown" data={filteredData} height={256} canDownload={canDownload}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={filteredData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" tick={{fontSize: 10}} interval={0} angle={-15} textAnchor="end" />
                                <YAxis tickFormatter={(val) => `${(val/10000000).toFixed(0)}Cr`} />
                                <Tooltip formatter={(val: number) => formatCurrency(val)} />
                                <Legend />
                                <Bar dataKey="financials.revenueBreakdown.tuition" name="Tuition Fee" stackId="a" fill="#3b82f6" />
                                <Bar dataKey="financials.revenueBreakdown.miscellaneous" name="EWS/Misc" stackId="a" fill="#fbbf24" />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartWidget>
                </div>
            </div>
            {renderGenericTable(
                "Revenue Details", 
                ["Year", "Branch Name", "Total Revenue", "Tuition Fee", "Tuition %", "Transport Fee", "Transport %", "Other/Misc", "Other %"], 
                ["year", "name", "financials.revenue", "financials.revenueBreakdown.tuition", "metrics.tuitionPct", "financials.revenueBreakdown.transport", "metrics.transportPct", "metrics.otherIncome", "metrics.otherPct"], 
                revenueTableData
            )}
        </div>
    );
  };

  const renderProfitability = () => (
    <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricCard title="Gross Margin" value={`${aggregates.grossSurplus > 0 ? '+' : ''}${(aggregates.grossSurplus/aggregates.revenue*100).toFixed(1)}%`} icon={<Percent size={40} />} color="blue" />
            <MetricCard title="Net Margin" value={`${aggregates.surplus > 0 ? '+' : ''}${(aggregates.surplus/aggregates.revenue*100).toFixed(1)}%`} icon={<TrendingUp size={40} />} color="green" />
            <MetricCard title="Profit Per Student" value={formatCurrency(aggregates.surplus / aggregates.enrollment)} icon={<Users size={40} />} color="indigo" />
        </div>
        <TrendChart dataKey="surplus" name="Net Surplus" color="#10b981" chartId="profit-trend-chart" />
        {renderGenericTable("Profitability Metrics", ["Year", "Branch", "Revenue", "Op. Surplus", "Net Surplus", "Net Margin %"], ["year", "name", "financials.revenue", "financials.operatingSurplus", "financials.netSurplus", "financials.netMargin"])}
    </div>
  );
  
  const renderStudents = () => (
     <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <MetricCard title="Total Students" value={aggregates.enrollment.toLocaleString()} subtext="Latest Snapshot" icon={<Users size={40} />} color="blue" />
            <MetricCard title="Capacity" value={aggregates.capacity.toLocaleString()} icon={<Building size={40} />} color="gray" />
            <MetricCard title="Utilization" value={`${(aggregates.enrollment/aggregates.capacity*100).toFixed(1)}%`} icon={<PieChartIcon size={40} />} color="indigo" />
        </div>
        <TrendChart dataKey="enrollment" name="Student Enrollment" color="#3b82f6" chartId="enrollment-trend-chart" />
        {renderGenericTable("Enrollment Details", ["Year", "Branch", "Enrollment", "Capacity"], ["year", "name", "academics.enrollment", "academics.capacity"])}
     </div>
  );

  const renderCashFlow = () => (
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricCard title="Cash Balance" value={formatCurrency(aggregates.cashBalance)} subtext="Latest Snapshot" icon={<Wallet size={40} />} color="emerald" />
            <MetricCard title="Monthly Burn" value={formatCurrency(aggregates.monthlyBurnRate)} icon={<TrendingDown size={40} />} color="red" />
            <MetricCard title="Runway (Months)" value={avgRunway.toFixed(1)} icon={<Clock size={40} />} color="orange" />
        </div>
        <ChartWidget id="cashflow-monthly-area" title="Monthly Cash Flow" subtitle="Aggregated Inflow vs Outflow" data={filteredData[0]?.monthlyCashFlow || []} height={320} canDownload={canDownload}>
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={filteredData[0]?.monthlyCashFlow || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(val) => `${(val/100000).toFixed(0)}L`} />
                    <Tooltip formatter={(val: number) => formatCurrency(val)} />
                    <Legend />
                    <Area type="monotone" dataKey="inflow" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.1} name="Inflow" />
                    <Area type="monotone" dataKey="outflow" stackId="2" stroke="#ef4444" fill="#ef4444" fillOpacity={0.1} name="Outflow" />
                </AreaChart>
            </ResponsiveContainer>
        </ChartWidget>
        {renderGenericTable("Cash Flow & Liquidity", ["Year", "Branch", "Cash Balance", "Burn Rate"], ["year", "name", "financials.cashBalance", "financials.monthlyBurnRate"])}
      </div>
  );

  const renderCapEx = () => (
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <MetricCard title="Total Assets" value={formatCurrency(aggregates.assetValue)} subtext="Latest Snapshot" icon={<Building size={40} />} color="blue" />
            <MetricCard title="Total CapEx" value={formatCurrency(aggregates.capEx)} icon={<Hammer size={40} />} color="orange" />
            <MetricCard title="Return on Assets" value={`${avgROA.toFixed(1)}%`} icon={<TrendingUp size={40} />} color="green" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ChartWidget id="capex-composition-pie" title="Asset Composition" subtitle="Fixed vs Current Assets" data={[{name: 'Fixed Assets', value: aggregates.assetValue * 0.4}, {name: 'Current Assets', value: aggregates.assetValue * 0.6}]} height={256} canDownload={canDownload}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={[{name: 'Fixed Assets', value: aggregates.assetValue * 0.4}, {name: 'Current Assets', value: aggregates.assetValue * 0.6}]} cx="50%" cy="50%" innerRadius={40} outerRadius={80} dataKey="value" label>
                            <Cell fill="#0088FE" />
                            <Cell fill="#00C49F" />
                        </Pie>
                        <Tooltip formatter={(val: number) => formatCurrency(val)} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
             </ChartWidget>
            <ChartWidget id="capex-trend-bar" title="CapEx Trend" subtitle="Investment over time" data={trendData} height={256} canDownload={canDownload}>
                <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="year" />
                        <YAxis tickFormatter={(val) => `${(val/100000).toFixed(0)}L`} />
                        <Tooltip formatter={(val: number) => formatCurrency(val)} />
                        <Bar dataKey="capex" name="CapEx" fill="#ffc658" />
                     </BarChart>
                </ResponsiveContainer>
            </ChartWidget>
        </div>
        {renderGenericTable("Asset & CapEx Overview", ["Year", "Branch", "Total Assets", "CapEx (Additions)", "ROA %"], ["year", "name", "financials.assetValue", "financials.capEx", "financials.returnOnAssets"])}
      </div>
  );

  const renderConcessions = () => (
      <div className="space-y-6 animate-fade-in">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <MetricCard title="Total Concessions" value={formatCurrency(aggregates.concessions)} icon={<Percent size={40} />} color="orange" />
               <MetricCard title="% of Revenue" value={`${(aggregates.concessions/aggregates.revenue*100).toFixed(2)}%`} icon={<PieChartIcon size={40} />} color="red" />
           </div>
           <ChartWidget id="concessions-impact-pie" title="Concession Impact" subtitle="Concessions vs Total Revenue" data={[{ name: 'Net Revenue', value: aggregates.revenue - aggregates.concessions }, { name: 'Concessions', value: aggregates.concessions }]} height={288} canDownload={canDownload}>
               <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                       <Pie data={[{ name: 'Net Revenue', value: aggregates.revenue - aggregates.concessions }, { name: 'Concessions', value: aggregates.concessions }]} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" label={({percent}) => `${(percent*100).toFixed(1)}%`}>
                            <Cell fill="#10b981" />
                            <Cell fill="#ef4444" />
                       </Pie>
                       <Tooltip formatter={(val: number) => formatCurrency(val)} />
                       <Legend />
                   </PieChart>
               </ResponsiveContainer>
           </ChartWidget>
           {renderGenericTable("Concessions Overview", ["Year", "Branch", "Concession Amount", "Impact on Rev %"], ["year", "name", "concessions", "concessions"])}
      </div>
  );
  
  const renderAdmissions = () => (
      <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <MetricCard title="Total Admissions" value={aggregates.admissions} icon={<UserPlus size={40} />} color="green" />
              <MetricCard title="Admission Rate" value={`${(aggregates.admissions/aggregates.enrollment*100).toFixed(1)}%`} icon={<Activity size={40} />} color="blue" />
          </div>
          <ChartWidget id="admissions-trend-bar" title="Admissions Trend" subtitle="New student intake over years" data={trendData.length > 0 ? trendData : filteredData} height={288} canDownload={canDownload}>
              <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData.length > 0 ? trendData : filteredData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey={trendData.length > 0 ? "year" : "name"} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey={trendData.length > 0 ? "admissions" : "academics.admissions"} name="Admissions" fill="#10b981" />
                  </BarChart>
              </ResponsiveContainer>
          </ChartWidget>
          {renderGenericTable("Admissions Data", ["Year", "Branch", "Admissions", "Total Students", "Growth %"], ["year", "name", "academics.admissions", "academics.enrollment", "academics.enrollmentGrowth"])}
      </div>
  );

  const renderWithdrawals = () => (
      <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <MetricCard title="Total Withdrawals" value={aggregates.withdrawals} icon={<UserMinus size={40} />} color="red" />
              <MetricCard title="Churn Rate" value={`${(aggregates.withdrawals/aggregates.enrollment*100).toFixed(1)}%`} icon={<Activity size={40} />} color="orange" />
              <MetricCard title="Rev Impact" value={formatCurrency(aggregates.dropoutImpact)} icon={<DollarSign size={40} />} color="red" />
          </div>
          <ChartWidget id="withdrawals-comparison-bar" title="Withdrawals vs Admissions" subtitle="Net Student Flow" data={trendData.length > 0 ? trendData : filteredData} height={288} canDownload={canDownload}>
               <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trendData.length > 0 ? trendData : filteredData}>
                         <CartesianGrid strokeDasharray="3 3" vertical={false} />
                         <XAxis dataKey={trendData.length > 0 ? "year" : "name"} />
                         <YAxis />
                         <Tooltip />
                         <Legend />
                         <Bar dataKey={trendData.length > 0 ? "admissions" : "academics.admissions"} name="Admissions" fill="#10b981" />
                         <Bar dataKey={trendData.length > 0 ? "withdrawals" : "academics.withdrawals"} name="Withdrawals" fill="#ef4444" />
                    </BarChart>
               </ResponsiveContainer>
          </ChartWidget>
          {renderGenericTable("Withdrawals Analysis", ["Year", "Branch", "Withdrawals", "Churn Rate", "Rev Impact"], ["year", "name", "academics.withdrawals", "academics.withdrawals", "financials.dropoutRevenueImpact"])}
      </div>
  );

  const renderUnitEconomics = () => (
       <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <MetricCard title="Revenue Per Student" value={formatCurrency(aggregates.revenue/aggregates.enrollment)} icon={<DollarSign size={40} />} color="green" />
                <MetricCard title="Cost Per Student" value={formatCurrency(aggregates.expenses/aggregates.enrollment)} icon={<Wallet size={40} />} color="red" />
                <MetricCard title="Surplus Per Student" value={formatCurrency(aggregates.surplus/aggregates.enrollment)} icon={<TrendingUp size={40} />} color="blue" />
            </div>
            <ChartWidget id="unit-economics-bar" title="Unit Economics Breakdown" subtitle="Revenue vs Cost per Student" data={filteredData} height={288} canDownload={canDownload}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={filteredData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" angle={-15} textAnchor="end" height={60} interval={0} tick={{fontSize: 10}} />
                        <YAxis tickFormatter={(val) => `₹${(val/1000).toFixed(0)}k`} />
                        <Tooltip formatter={(val: number) => formatCurrency(val)} />
                        <Legend />
                        <Bar dataKey="financials.revenue" name="Rev/Student" fill="#10b981" />
                        <Bar dataKey="financials.expenses" name="Cost/Student" fill="#ef4444" />
                    </BarChart>
                </ResponsiveContainer>
            </ChartWidget>
            {renderGenericTable("Unit Economics", ["Year", "Branch", "Rev/Student", "Cost/Student", "Profit/Student"], ["year", "name", "perStudent.revenue", "perStudent.cost", "financials.profitPerStudent"])}
       </div>
  );

  const renderScorecards = () => {
    // KPI Scoring Logic
    const scoredData = latestYearData.map(school => {
        let score = 0;
        
        // 1. Net Margin (Target 20% -> 25 points)
        const margin = school.financials.netMargin;
        score += Math.min(25, Math.max(0, (margin / 20) * 25));

        // 2. Retention (Target 95% -> Base 80% -> 20 points)
        const retention = school.academics.retentionRate;
        score += Math.min(20, Math.max(0, ((retention - 80) / 15) * 20));

        // 3. Enrollment Growth (Target 10% -> 15 points)
        const growth = school.academics.enrollmentGrowth;
        score += Math.min(15, Math.max(0, ((growth + 2) / 12) * 15));

        // 4. Fee Realization (Target 98% -> Base 85% -> 15 points)
        const realization = school.financials.feeRealization;
        score += Math.min(15, Math.max(0, ((realization - 85) / 13) * 15));

        // 5. Staff Cost Efficiency (Target < 55% -> 15 points)
        const staffCostPct = ((school.financials.costBreakdown.academicSalaries + school.financials.costBreakdown.nonTeachingSalaries) / school.financials.expenses) * 100;
        score += Math.min(15, Math.max(0, (1 - ((staffCostPct - 45) / 40)) * 15));

        // 6. Surplus per Student (Bonus 10 points for > 10k)
        const sps = school.financials.profitPerStudent;
        score += Math.min(10, Math.max(0, (sps / 10000) * 10));

        return {
            ...school,
            compositeScore: Math.round(score),
            metrics: {
                margin, retention, growth, realization, staffCostPct, sps
            }
        };
    }).sort((a,b) => b.compositeScore - a.compositeScore);

    // Assign Ranks
    const rankedData = scoredData.map((s, idx) => ({ ...s, rank: idx + 1 }));

    return (
      <div className="space-y-6 animate-fade-in">
           <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">Branch Performance Scorecard (KPIs)</h3>
                <span className="text-sm bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-bold">{latestYear}</span>
           </div>
           
           {/* Top 3 Cards */}
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {rankedData.slice(0, 3).map((school, i) => (
                    <div key={school.id} className={`relative overflow-hidden rounded-xl border p-6 flex flex-col items-center text-center ${i === 0 ? 'bg-gradient-to-br from-yellow-50 to-white border-yellow-200' : 'bg-white border-slate-200'}`}>
                        {i === 0 && <div className="absolute top-0 left-0 w-full h-1 bg-yellow-400"></div>}
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 font-bold text-xl shadow-sm ${i === 0 ? 'bg-yellow-100 text-yellow-600' : i === 1 ? 'bg-slate-100 text-slate-600' : 'bg-orange-50 text-orange-600'}`}>
                            {i + 1}
                        </div>
                        <h4 className="font-bold text-lg text-slate-800">{school.name}</h4>
                        <div className="mt-4 flex items-baseline gap-1">
                            <span className="text-4xl font-bold text-slate-900">{school.compositeScore}</span>
                            <span className="text-sm text-slate-500">/ 100</span>
                        </div>
                        <div className="mt-4 w-full grid grid-cols-2 gap-2 text-xs">
                             <div className="bg-slate-50 p-2 rounded">
                                <span className="block text-slate-400">Margin</span>
                                <span className="font-bold text-slate-700">{school.metrics.margin.toFixed(1)}%</span>
                             </div>
                             <div className="bg-slate-50 p-2 rounded">
                                <span className="block text-slate-400">Retention</span>
                                <span className="font-bold text-slate-700">{school.metrics.retention.toFixed(1)}%</span>
                             </div>
                        </div>
                    </div>
                ))}
           </div>

           {/* Detailed Table */}
           <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                    <h4 className="font-bold text-slate-700">Detailed Rankings</h4>
                    {canDownload && (
                        <button onClick={() => downloadToExcel(rankedData.map(r => ({Rank: r.rank, School: r.name, Score: r.compositeScore, Margin: r.metrics.margin, Retention: r.metrics.retention})), 'Scorecard')} className="text-xs flex items-center gap-1 text-slate-500 hover:text-blue-600">
                            <Download size={14} /> Export
                        </button>
                    )}
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-semibold text-xs uppercase">
                            <tr>
                                <th className="px-6 py-3">Rank</th>
                                <th className="px-6 py-3">School Branch</th>
                                <th className="px-6 py-3 text-right">Composite Score</th>
                                <th className="px-6 py-3 text-right">Net Margin</th>
                                <th className="px-6 py-3 text-right">Retention</th>
                                <th className="px-6 py-3 text-right">Enrollment Growth</th>
                                <th className="px-6 py-3 text-right">Fee Realization</th>
                                <th className="px-6 py-3 text-right">Staff Cost %</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {rankedData.map((school) => (
                                <tr key={school.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${school.rank <= 3 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                            {school.rank}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 font-medium text-slate-800">{school.name}</td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <span className="font-bold text-blue-700">{school.compositeScore}</span>
                                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                <div className="h-full bg-blue-600 rounded-full" style={{width: `${school.compositeScore}%`}}></div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right text-slate-600">{school.metrics.margin.toFixed(1)}%</td>
                                    <td className="px-6 py-4 text-right text-slate-600">{school.metrics.retention.toFixed(1)}%</td>
                                    <td className="px-6 py-4 text-right text-slate-600">{school.metrics.growth > 0 ? '+' : ''}{school.metrics.growth.toFixed(1)}%</td>
                                    <td className="px-6 py-4 text-right text-slate-600">{school.metrics.realization.toFixed(1)}%</td>
                                    <td className="px-6 py-4 text-right text-slate-600">{school.metrics.staffCostPct.toFixed(1)}%</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
           </div>
      </div>
    );
  };

  const renderGroupAnalysis = () => renderHome();
  const renderBenchmarking = () => (
       <div className="space-y-6 animate-fade-in">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <MetricCard title="Avg Net Margin" value={`${(aggregates.avgNetMargin).toFixed(1)}%`} icon={<Percent size={40} />} color="blue" />
                <MetricCard title="Avg Retention" value={`${(aggregates.avgRetention).toFixed(1)}%`} icon={<Users size={40} />} color="green" />
           </div>
           <ChartWidget id="benchmarking-metrics-bar" title="Benchmarking vs Group Avg" subtitle="Comparison of key metrics" data={filteredData} height={384} canDownload={canDownload}>
               <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={filteredData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{fontSize: 10}} angle={-15} textAnchor="end" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="financials.netMargin" name="Net Margin %" fill="#8884d8" />
                        <Bar dataKey="academics.retentionRate" name="Retention %" fill="#82ca9d" />
                   </BarChart>
               </ResponsiveContainer>
           </ChartWidget>
       </div>
  );

  const getModuleContent = () => {
    switch (module) {
        case AnalysisModule.Home: return renderHome();
        case AnalysisModule.DetailedReport: return renderDetailedReport();
        case AnalysisModule.Revenue: return renderRevenue();
        case AnalysisModule.Costs: return renderCosts();
        case AnalysisModule.Profitability: return renderProfitability();
        case AnalysisModule.Students: return renderStudents();
        case AnalysisModule.CashFlow: return renderCashFlow();
        case AnalysisModule.CapEx: return renderCapEx();
        case AnalysisModule.Concessions: return renderConcessions();
        case AnalysisModule.Admissions: return renderAdmissions(); 
        case AnalysisModule.Withdrawals: return renderWithdrawals();
        case AnalysisModule.UnitEconomics: return renderUnitEconomics();
        case AnalysisModule.Scorecards: return renderScorecards();
        case AnalysisModule.GroupAnalysis: return renderGroupAnalysis();
        case AnalysisModule.Benchmarking: return renderBenchmarking();
        default: return renderHome();
    }
  };

  return (
    <div className="space-y-6">
       {getModuleContent()}
    </div>
  );
};

export default Dashboard;
