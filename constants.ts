
import { AnalysisModule, SchoolBranch, SchoolPerformance } from './types';

export const DARSHAN_SCHOOLS = Object.values(SchoolBranch);

export const ANALYSIS_MODULES = Object.values(AnalysisModule);

export const AVAILABLE_YEARS = [
  "2020-21",
  "2021-22",
  "2022-23",
  "2023-24",
  "2024-25",
  "2025-26",
  "2026-27",
  "2027-28",
  "2028-29",
  "2029-30"
];

export const DATABASE_CONFIG = {
  apiKey: "sb_publishable_m1LVaTuVMLl1GbYV87xH0A_LsTJGF60"
};

export const generateMockData = (): SchoolPerformance[] => {
  return [];
};
