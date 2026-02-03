
export type UserRole = 'admin' | 'finance' | 'guest';

export enum SchoolBranch {
  Ambala = "Ambala",
  Amritsar = "Amritsar",
  Bhubaneswar = "Bhubaneswar",
  Dasuya = "Dasuya",
  Delhi = "Delhi",
  Devlali = "Devlali",
  Ferozepur = "Ferozepur",
  Hisar = "Hisar",
  Jagdishpura = "Jagdishpura",
  Jalandhar = "Jalandhar",
  Kaithal = "Kaithal",
  Kalka = "Kalka",
  Lucknow = "Lucknow",
  Ludhiana = "Ludhiana",
  Meerut = "Meerut",
  Modasa = "Modasa",
  Pune = "Pune",
  Rathonda = "Rathonda",
  Sundargarh = "Sundargarh",
  GulariaBhat = "Gularia Bhat",
  Bigas = "Bigas",
  Jansath = "Jansath",
  International = "Darshan Academy International",
  Cali = "Cali (Colombia)"
}

export enum AnalysisModule {
  Home = "Home",
  DetailedReport = "Detailed Analysis Report",
  Revenue = "Revenue Analysis",
  Students = "Student Economics",
  Costs = "Costs & Expenses",
  Profitability = "Profitability",
  CashFlow = "Cash Flow & Liquidity",
  CapEx = "CapEx & Assets",
  Admissions = "Admissions & Enrollment",
  Withdrawals = "Withdrawals & Retention",
  Concessions = "Concessions Management",
  UnitEconomics = "Student Unit Economics",
  Scorecards = "Branch KPI Scorecards",
  GroupAnalysis = "Group Level Analysis",
  Benchmarking = "Benchmarking & Ranking"
}

export interface RevenueBreakdown {
  tuition: number;
  transport: number;
  hostel: number;
  activities: number;
  miscellaneous: number;
}

export interface CostBreakdown {
  academicSalaries: number;
  nonTeachingSalaries: number;
  adminOps: number;
  infrastructure: number;
  utilities: number;
  transport: number;
  marketing: number;
  technology: number;
  maintenance: number;
  miscellaneous: number;
}

export interface ExpenseItem {
  category: string; // e.g. "Establishment", "Contingency"
  head: string; // e.g. "Electricity", "Garden Expenses"
  amount: number;
}

export interface ClassLevelData {
  grade: string;
  enrollment: number;
  capacity: number;
  revenue: number;
  withdrawals: number;
  admissions: number;
}

export interface FinancialData {
  revenue: number;
  expenses: number;
  surplus: number;
  cashFlow: number;
  capEx: number;
  receivables: number;
  revenueBreakdown: RevenueBreakdown;
  costBreakdown: CostBreakdown;
  detailedExpenses: ExpenseItem[]; // New: Granular line items
  feeRealization: number; // % collected vs billed
  badDebts: number; // % of revenue
  recurringRevenue: number;
  oneTimeRevenue: number;
  revenueGrowth: number; // YoY %
  expenseGrowth: number; // YoY %
  fixedCosts: number;
  variableCosts: number;
  breakEvenStudents: number;
  dropoutRevenueImpact: number;
  // Profitability Specifics
  grossSurplus: number;
  operatingSurplus: number;
  netSurplus: number;
  grossMargin: number; // %
  operatingMargin: number; // %
  netMargin: number; // %
  profitPerStudent: number;
  // Liquidity Specifics
  cashBalance: number;
  monthlyBurnRate: number;
  monthsOfRunway: number;
  receivablesDays: number;
  // Asset Metrics
  assetValue: number;
  returnOnAssets: number;
  maintenanceToAssetRatio: number;
}

export interface AcademicData {
  enrollment: number;
  admissions: number;
  withdrawals: number;
  capacity: number;
  retentionRate: number;
  classMetrics: ClassLevelData[];
  enrollmentGrowth: number; // YoY %
  utilizationClassrooms: number;
  utilizationLabs: number;
}

export interface SchoolPerformance {
  id: string;
  year: string;
  name: SchoolBranch;
  type: 'Finance' | 'Admission'; // Added Report Type
  fileName?: string; // Added File Name
  financials: FinancialData;
  academics: AcademicData;
  healthScore: number; // 0-100
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  trend: 'Up' | 'Down' | 'Stable';
  concessions: number; // Total value
  monthlyCashFlow: { month: string; inflow: number; outflow: number; net: number; cumulative: number }[];
}

export interface DashboardState {
  selectedModule: AnalysisModule;
  selectedSchool: SchoolBranch | 'ALL';
  data: SchoolPerformance[];
  isLoading: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}