export type PlantName = 'Hoskote' | 'Vishwanathapura' | 'Sarjapura' | 'Bagaluru' | 'Madurai';

export type PlantFilter = 'All' | PlantName;

export type FormatSection = 'sieve' | 'aggregates' | 'binders' | 'operations' | 'custom';

export type ChartKind = 'bar' | 'line' | 'pie' | 'pieCount' | 'stackedBar';

export interface FormatField {
  key: string;
  label: string;
  type: 'number' | 'text' | 'select';
  step?: string;
  unit?: string;
  options?: string[];
  metric?: boolean;
  labelField?: boolean;
}

export interface TestFormat {
  id: string;
  title: string;
  sheetName: string;
  section: FormatSection;
  isCode: string;
  chartType: ChartKind;
  limitLine?: number;
  fields: FormatField[];
  isCustom?: boolean;
}

export interface QcEntry {
  id: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  plant: PlantName;
  testType: string;
  data: Record<string, string | number>;
  createdBy: string;
  ownerId?: string;
  updatedAt?: string;
  isSample: boolean;
}

export interface UserAccess {
  id: string;
  name: string;
  email: string;
  plant: PlantFilter;
  role: 'Super Admin' | 'Plant Engineer';
  active: boolean;
}

export interface KpiSummary {
  totalVol: number;
  targetVol: number;
  achievementPct: number;
  totalRej: number;
  rejPct: number;
  totalWaste: number;
  wastePct: number;
  totalTests: number;
  activeFormats: number;
  totalFormats: number;
  overallPerformanceScore: number;
  totalIncidentCount: number;
}

export interface LocationMetric {
  plant: PlantName;
  target: number;
  vol: number;
  achievementPct: number;
  rej: number;
  rejPct: number;
  waste: number;
  wastePct: number;
  incidentCount: number;
  performanceScore: number;
  testCount: number;
}

export interface MonthlyMetric {
  month: string;
  label: string;
  target: number;
  vol: number;
  rejQty: number;
  wasteQty: number;
  rejectionCount: number;
  wastageCount: number;
  complaintCount: number;
  totalIncidents: number;
  avgCement28d: number | null;
  sieveCompliancePct: number;
  performanceScore: number;
  entryCount: number;
}

export type NavSection =
  | 'overview'
  | 'sieve'
  | 'aggregates'
  | 'binders'
  | 'operations'
  | 'custom';
