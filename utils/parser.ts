import { SchoolBranch, SchoolPerformance, ExpenseItem, ClassLevelData } from '../types';
import * as XLSX from 'xlsx';

// --- File Reading Helper ---
const readExcelFile = (file: File): Promise<any[][]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheet = workbook.SheetNames[0];
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { header: 1 }) as any[][];
        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsBinaryString(file);
  });
};

// --- Normalization Helpers ---
const normalizeYear = (yearStr: string): string => {
    // Converts 2021-2022 to 2021-22
    const match = yearStr.match(/(\d{4})-(\d{2,4})/);
    if (match) {
        const start = match[1];
        let end = match[2];
        if (end.length === 4) end = end.substring(2);
        return `${start}-${end}`;
    }
    return yearStr;
};

const detectYear = (row: string[]): string | null => {
    // Regex matches 2021-22 or 2021-2022
    const yearRegex = /\b\d{4}-(?:(?:\d{2})|(?:\d{4}))\b/;
    for (const cell of row) {
        const match = String(cell).match(yearRegex);
        if (match) return normalizeYear(match[0]);
    }
    return null;
};

const cleanText = (text: any) => {
    let t = String(text || '').replace(/^(To|By|to|by)\s+/i, '').trim();
    // Handles formats like Revenue(2021-2022) by extracting the year and the base text
    const prefixMatch = t.match(/^(Revenue|Expense|Metric|Asset|Liability)\s*\((.*)\)$/i);
    if (prefixMatch) return t.replace(prefixMatch[0], '').trim() || t; 
    return t;
};

const parseAmount = (val: any) => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return val;
    const cleaned = String(val).replace(/INR|Rs\.?|₹|\s/gi, '').replace(/[^0-9.-]+/g,"");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
};

const isTotalKey = (text: string) => {
    const t = text.toLowerCase();
    return t.includes('total') || t === 'grand total' || t === 'total revenue' || t === 'total expenses';
};

const isSurplusKey = (text: string) => /(surplus|deficit|excess of income|net profit|net income|net deficit)/i.test(text);

// --- Live Preview Helper ---
export const calculateFinanceSummary = (buckets: { revenue: string[][], expense: string[][], assets: string[][], liabilities: string[][] }, defaultYear: string) => {
    const yearBuckets: Record<string, { rev: number, exp: number, ast: number, lib: number, items: number }> = {};

    const process = (rows: string[][], forceType: 'rev' | 'exp' | 'ast' | 'lib') => {
        rows.forEach(row => {
            const detected = detectYear(row);
            const rowYear = detected || normalizeYear(defaultYear);
            
            if (!yearBuckets[rowYear]) {
                yearBuckets[rowYear] = { rev: 0, exp: 0, ast: 0, lib: 0, items: 0 };
            }

            // Remove year pattern and parenthetical labels for cleaner item detection
            const filteredRow = row.map(cell => String(cell).replace(/\b\d{4}-(?:(?:\d{2})|(?:\d{4}))\b/g, '').replace(/\(.*\)/g, '').trim());
            
            let k = cleanText(filteredRow[0]);
            let v = parseAmount(row[1]); // Use original row for amount
            
            if (row.length >= 3 && (v === 0 || isNaN(v))) {
                k = cleanText(filteredRow[1]);
                v = parseAmount(row[2]);
            }
            
            if (v !== 0 && !isTotalKey(k) && !isSurplusKey(k)) {
                yearBuckets[rowYear].items++;
                if (forceType === 'rev') yearBuckets[rowYear].rev += v;
                else if (forceType === 'exp') yearBuckets[rowYear].exp += v;
                else if (forceType === 'ast') yearBuckets[rowYear].ast += v;
                else if (forceType === 'lib') yearBuckets[rowYear].lib += v;
            }
        });
    };

    process(buckets.revenue, 'rev');
    process(buckets.expense, 'exp');
    process(buckets.assets, 'ast');
    process(buckets.liabilities, 'lib');

    return Object.entries(yearBuckets).map(([year, data]) => ({
        year,
        ...data,
        surplus: data.rev - data.exp
    })).sort((a,b) => b.year.localeCompare(a.year));
};

export const calculateAdmissionSummary = (rows: string[][], defaultYear: string) => {
    const yearBuckets: Record<string, { totalEnrollment: number, classCount: number }> = {};
    const normDefault = normalizeYear(defaultYear);
    
    rows.forEach(row => {
        const detected = detectYear(row);
        const rowYear = detected || normDefault;
        if (!yearBuckets[rowYear]) {
            yearBuckets[rowYear] = { totalEnrollment: 0, classCount: 0 };
        }

        const filteredRow = row.map(cell => String(cell).replace(/\b\d{4}-(?:(?:\d{2})|(?:\d{4}))\b/g, '').trim());
        const v = parseAmount(row[1]);
        const k = cleanText(filteredRow[0]);
        
        if (v > 0 && !/grade|class|total/i.test(k)) {
            yearBuckets[rowYear].totalEnrollment += v;
            yearBuckets[rowYear].classCount++;
        }
    });

    return Object.entries(yearBuckets).map(([year, data]) => ({
        year,
        ...data
    })).sort((a,b) => b.year.localeCompare(a.year));
};

// --- Main Parsing Functions ---
export const parseSchoolData = async (
  school: SchoolBranch, 
  year: string, 
  file: File,
  type: 'Finance' | 'Admission' = 'Finance'
): Promise<SchoolPerformance[]> => {
  const rows = await readExcelFile(file);
  const normYear = normalizeYear(year);
  if (type === 'Admission') return [processAdmissionData(school, normYear, rows, file.name)];
  return [processFinanceData(school, normYear, rows, file.name)];
};

export const parseStructuredFinanceData = async (
    school: SchoolBranch,
    defaultYear: string,
    tables: { revenue: string[][], expense: string[][], assets: string[][], liabilities: string[][] }
): Promise<SchoolPerformance[]> => {
    const yearGroups: Record<string, { revenue: string[][], expense: string[][], assets: string[][], liabilities: string[][] }> = {};
    const normDefault = normalizeYear(defaultYear);

    const group = (rows: string[][], type: keyof typeof yearGroups['']) => {
        rows.forEach(row => {
            const detected = detectYear(row);
            const rowYear = detected || normDefault;
            if (!yearGroups[rowYear]) {
                yearGroups[rowYear] = { revenue: [], expense: [], assets: [], liabilities: [] };
            }
            // Clean the row but keep it structured
            const cleanedRow = row.map(cell => String(cell).replace(/\b\d{4}-(?:(?:\d{2})|(?:\d{4}))\b/g, '').replace(/\(.*\)/g, '').trim());
            yearGroups[rowYear][type].push(cleanedRow);
        });
    };

    group(tables.revenue, 'revenue');
    group(tables.expense, 'expense');
    group(tables.assets, 'assets');
    group(tables.liabilities, 'liabilities');

    return Object.entries(yearGroups).map(([year, bucket]) => {
        const finData = extractFinanceMetricsExplicit(bucket);
        return mapFinanceData(school, year, finData, "Manual Multi-Year Ingest");
    });
};

export const parseStructuredAdmissionData = async (
    school: SchoolBranch,
    defaultYear: string,
    gridData: string[][]
): Promise<SchoolPerformance[]> => {
    const yearGroups: Record<string, string[][]> = {};
    const normDefault = normalizeYear(defaultYear);
    
    gridData.forEach(row => {
        const detected = detectYear(row);
        const rowYear = detected || normDefault;
        if (!yearGroups[rowYear]) yearGroups[rowYear] = [];
        const cleanedRow = row.map(cell => String(cell).replace(/\b\d{4}-(?:(?:\d{2})|(?:\d{4}))\b/g, '').trim());
        yearGroups[rowYear].push(cleanedRow);
    });

    return Object.entries(yearGroups).map(([year, rows]) => {
        return processAdmissionData(school, year, rows, "Manual Ingest");
    });
};

const processAdmissionData = (school: SchoolBranch, year: string, rows: any[][], fileName: string): SchoolPerformance => {
    const classMetrics: ClassLevelData[] = [];
    let totalEnrollment = 0;
    
    rows.forEach(row => {
        if(row.length < 2) return;
        const key = cleanText(row[0]);
        const val = parseAmount(row[1]);
        
        if (isTotalKey(key)) {
            totalEnrollment = val;
        } else if (val > 0 && !/class|grade|enrollment|capacity/i.test(key)) {
             classMetrics.push({
                grade: key,
                enrollment: val,
                capacity: Math.ceil(val * 1.2),
                revenue: 0,
                withdrawals: 0,
                admissions: 0
             });
        }
    });
    
    if (totalEnrollment === 0) totalEnrollment = classMetrics.reduce((sum, c) => sum + c.enrollment, 0);

    return {
        id: `${school}-${year}-ADM`,
        name: school,
        year: year,
        type: 'Admission',
        fileName: fileName,
        healthScore: 80,
        riskLevel: 'Low',
        trend: 'Stable',
        concessions: 0,
        monthlyCashFlow: [],
        academics: {
            enrollment: totalEnrollment,
            capacity: Math.round(totalEnrollment * 1.25),
            admissions: Math.round(totalEnrollment * 0.12),
            withdrawals: Math.round(totalEnrollment * 0.04),
            retentionRate: 96,
            classMetrics: classMetrics,
            enrollmentGrowth: 2.5,
            utilizationClassrooms: 85,
            utilizationLabs: 78
        },
        financials: generateEmptyFinancials()
    };
};

const processFinanceData = (school: SchoolBranch, year: string, rows: any[][], fileName: string): SchoolPerformance => {
    const finData = extractFinanceMetricsExplicit({ revenue: rows, expense: [], assets: [], liabilities: [] }); 
    return mapFinanceData(school, year, finData, fileName);
};

interface ExtractedFin {
    rev: number;
    exp: number;
    surplus: number;
    assets: number;
    capex: number;
    cash: number;
    receivables: number;
    salary: number;
    heads: ExpenseItem[];
    revBreakdown: { tuition: number; transport: number; misc: number; };
}

const extractFinanceMetricsExplicit = (tables: { revenue: string[][], expense: string[][], assets: string[][], liabilities: string[][] }): ExtractedFin => {
    const data: ExtractedFin = {
        rev: 0, exp: 0, surplus: 0, assets: 0, capex: 0, cash: 0, receivables: 0, salary: 0,
        heads: [],
        revBreakdown: { tuition: 0, transport: 0, misc: 0 }
    };

    const processRows = (rows: string[][], type: 'revenue' | 'expense' | 'assets' | 'liabilities') => {
        rows.forEach(row => {
            let k = cleanText(row[0]);
            let v = parseAmount(row[1]);
            if (row.length >= 3 && (v === 0 || isNaN(v))) {
                k = cleanText(row[1]);
                v = parseAmount(row[2]);
            }
            if (v === 0 || isTotalKey(k)) return;

            if (type === 'revenue') {
                data.rev += v;
                if (/tuition/i.test(k)) data.revBreakdown.tuition += v;
                else if (/transport|bus|van/i.test(k)) data.revBreakdown.transport += v;
                else data.revBreakdown.misc += v;
            } else if (type === 'expense') {
                data.exp += v;
                data.heads.push({ category: mapHeadsToCategory(k), head: k, amount: v });
                if (/salary|wages|staff|honorarium|pay/i.test(k)) data.salary += v;
            } else if (type === 'assets') {
                data.assets += v;
                if (/cash|bank/i.test(k)) data.cash += v;
                if (/capex|capital\s*exp/i.test(k)) data.capex += v;
            } else if (type === 'liabilities') {
                if (isSurplusKey(k)) {
                    data.surplus = (/deficit/i.test(k) && v > 0) ? -v : v;
                }
            }
        });
    };

    processRows(tables.revenue, 'revenue');
    processRows(tables.expense, 'expense');
    processRows(tables.assets, 'assets');
    processRows(tables.liabilities, 'liabilities');

    if (data.surplus === 0 && data.rev > 0 && data.exp > 0) data.surplus = data.rev - data.exp;
    return data;
};

const mapHeadsToCategory = (head: string): string => {
    const h = head.toLowerCase();
    if (h.includes('salary') || h.includes('wages')) return 'Salaries';
    if (h.includes('repair') || h.includes('maint')) return 'Maintenance';
    if (h.includes('elect') || h.includes('water') || h.includes('fuel')) return 'Utilities';
    if (h.includes('advertis') || h.includes('market')) return 'Marketing';
    if (h.includes('transport') || h.includes('bus')) return 'Transport';
    return 'General';
};

const mapFinanceData = (school: SchoolBranch, year: string, data: ExtractedFin, fileName: string): SchoolPerformance => {
    return {
        id: `${school}-${year}`,
        name: school,
        year: year,
        type: 'Finance',
        fileName: fileName,
        healthScore: data.rev > 0 ? (data.surplus > 0 ? 85 : 45) : 0,
        riskLevel: data.surplus < 0 ? 'High' : 'Low',
        trend: 'Stable',
        concessions: Math.round(data.rev * 0.05),
        monthlyCashFlow: generateFlatDistribution(data.rev, data.exp),
        academics: {
            enrollment: 0, capacity: 0, admissions: 0, withdrawals: 0, retentionRate: 0, 
            classMetrics: [], enrollmentGrowth: 0, utilizationClassrooms: 0, utilizationLabs: 0
        },
        financials: {
            revenue: data.rev,
            expenses: data.exp,
            surplus: data.surplus,
            cashFlow: data.surplus,
            capEx: data.capex,
            receivables: data.receivables || Math.round(data.rev * 0.08),
            revenueBreakdown: {
                tuition: data.revBreakdown.tuition || Math.round(data.rev * 0.8),
                transport: data.revBreakdown.transport,
                hostel: 0, activities: 0,
                miscellaneous: data.revBreakdown.misc
            },
            costBreakdown: {
                academicSalaries: data.salary || Math.round(data.exp * 0.6),
                nonTeachingSalaries: 0, adminOps: 0, infrastructure: 0, utilities: 0, transport: 0, 
                marketing: 0, technology: 0, maintenance: 0, miscellaneous: Math.max(0, data.exp - data.salary)
            },
            detailedExpenses: data.heads.sort((a,b) => b.amount - a.amount),
            feeRealization: 92,
            badDebts: 2, recurringRevenue: data.rev * 0.9, oneTimeRevenue: data.rev * 0.1, 
            revenueGrowth: 5, expenseGrowth: 3,
            fixedCosts: data.exp * 0.7, variableCosts: data.exp * 0.3, breakEvenStudents: 0, 
            dropoutRevenueImpact: 0, grossSurplus: data.rev * 0.4, 
            operatingSurplus: data.rev - data.exp, netSurplus: data.surplus, 
            grossMargin: 40, operatingMargin: (data.surplus / (data.rev || 1)) * 100, 
            netMargin: data.rev > 0 ? (data.surplus/data.rev)*100 : 0,
            profitPerStudent: 0, cashBalance: data.cash || data.rev * 0.15, 
            monthlyBurnRate: data.exp/12, monthsOfRunway: 12, receivablesDays: 45,
            assetValue: data.assets || data.rev * 2, 
            returnOnAssets: data.assets > 0 ? (data.surplus/data.assets)*100 : 0, 
            maintenanceToAssetRatio: 2
        }
    };
};

const generateFlatDistribution = (totalRev: number, totalExp: number) => {
  const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const monthlyIn = totalRev / 12;
  const monthlyOut = totalExp / 12;
  let cumulative = 0;
  return months.map((m) => {
    cumulative += (monthlyIn - monthlyOut);
    return { month: m, inflow: monthlyIn, outflow: monthlyOut, net: monthlyIn - monthlyOut, cumulative };
  });
};

const generateEmptyFinancials = () => ({
    revenue: 0, expenses: 0, surplus: 0, cashFlow: 0, capEx: 0, receivables: 0,
    revenueBreakdown: { tuition: 0, transport: 0, hostel: 0, activities: 0, miscellaneous: 0 },
    costBreakdown: { academicSalaries: 0, nonTeachingSalaries: 0, adminOps: 0, infrastructure: 0, utilities: 0, transport: 0, marketing: 0, technology: 0, maintenance: 0, miscellaneous: 0 },
    detailedExpenses: [], feeRealization: 0, badDebts: 0, recurringRevenue: 0, oneTimeRevenue: 0, revenueGrowth: 0, expenseGrowth: 0, fixedCosts: 0, variableCosts: 0, breakEvenStudents: 0,
    dropoutRevenueImpact: 0, grossSurplus: 0, operatingSurplus: 0, netSurplus: 0, grossMargin: 0, operatingMargin: 0, netMargin: 0, profitPerStudent: 0, cashBalance: 0,
    monthlyBurnRate: 0, monthsOfRunway: 0, receivablesDays: 0, assetValue: 0, returnOnAssets: 0, maintenanceToAssetRatio: 0
});
