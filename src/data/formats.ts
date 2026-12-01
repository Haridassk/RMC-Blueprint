import type { PlantName, QcEntry, TestFormat, UserAccess } from '../types/quality';

export const PLANTS: PlantName[] = [
  'Hoskote',
  'Vishwanathapura',
  'Sarjapura',
  'Bagaluru',
  'Madurai',
];

export const DEFAULT_SUPER_ADMINS = [
  'haridass.govt@gmail.com',
  'haridass.krishnan@concreteoem.com',
];

export const DEFAULT_TEAM_ROSTER: UserAccess[] = [
  {
    id: 'admin-primary',
    name: 'Haridass Krishnan',
    email: 'haridass.krishnan@concreteoem.com',
    plant: 'All',
    role: 'Super Admin',
    active: true,
  },
  {
    id: 'admin-google',
    name: 'Haridass (Cloud Admin)',
    email: 'haridass.govt@gmail.com',
    plant: 'All',
    role: 'Super Admin',
    active: true,
  },
  {
    id: 'eng-hoskote',
    name: 'Karthik R',
    email: 'karthik.r@concreteoem.com',
    plant: 'Hoskote',
    role: 'Plant Engineer',
    active: true,
  },
  {
    id: 'eng-sarjapura',
    name: 'Naveen K',
    email: 'naveen.k@concreteoem.com',
    plant: 'Sarjapura',
    role: 'Plant Engineer',
    active: true,
  },
];

export const CHART_COLORS = {
  teal: '#0F4C5C',
  tealLight: '#155E75',
  cyan: '#0891B2',
  emerald: '#16A34A',
  amber: '#D97706',
  crimson: '#DC2626',
  indigo: '#4F46E5',
  slate: '#64748B',
  palette: ['#0F4C5C', '#0891B2', '#16A34A', '#D97706', '#4F46E5', '#DC2626', '#0D9488'],
};

export interface SieveSpec {
  labels: string[];
  keys: string[];
  lower: number[];
  upper: number[];
}

export const IS383_LIMITS = {
  '20 mm': {
    labels: ['40 mm', '20 mm', '12.5 mm', '10 mm', '4.75 mm'],
    keys: ['sieve40', 'sieve20', 'sieve12_5', 'sieve10', 'sieve4_75'],
    lower: [100, 95, 55, 25, 0],
    upper: [100, 100, 85, 55, 10],
  } as SieveSpec,
  '12.5 mm': {
    labels: ['40 mm', '20 mm', '12.5 mm', '10 mm', '4.75 mm'],
    keys: ['sieve40', 'sieve20', 'sieve12_5', 'sieve10', 'sieve4_75'],
    lower: [100, 100, 90, 40, 0],
    upper: [100, 100, 100, 85, 10],
  } as SieveSpec,
  csand: {
    labels: ['10 mm', '4.75 mm', '2.36 mm', '1.18 mm', '600 µm', '300 µm', '150 µm'],
    keys: ['s10', 's4_75', 's2_36', 's1_18', 's600', 's300', 's150'],
    zones: {
      'Zone I': { lower: [100, 90, 60, 30, 15, 5, 0], upper: [100, 100, 95, 70, 34, 20, 10] },
      'Zone II': { lower: [100, 90, 75, 55, 35, 8, 0], upper: [100, 100, 100, 90, 59, 30, 10] },
      'Zone III': { lower: [100, 90, 85, 75, 60, 12, 0], upper: [100, 100, 100, 100, 79, 40, 10] },
      'Zone IV': { lower: [100, 95, 95, 90, 80, 15, 0], upper: [100, 100, 100, 100, 100, 50, 15] },
    } as Record<string, { lower: number[]; upper: number[] }>,
  },
};

export const STANDARD_FORMATS: TestFormat[] = [
  {
    id: 'production',
    title: '01. Production Volume Log',
    sheetName: '1_Production',
    section: 'operations',
    isCode: 'Daily Output',
    chartType: 'bar',
    fields: [
      { key: 'totalProd', label: 'Actual Production (m³)', type: 'number', step: '0.1', unit: 'm³', metric: true },
      { key: 'targetProd', label: 'Target Production (m³)', type: 'number', step: '0.1', unit: 'm³', metric: true },
    ],
  },
  {
    id: 'caSieve',
    title: '02. Coarse Aggregate Sieve (20mm & 12.5mm)',
    sheetName: '2_CA_Sieve',
    section: 'sieve',
    isCode: 'IS 383',
    chartType: 'line',
    fields: [
      { key: 'size', label: 'Aggregate Size', type: 'select', options: ['20 mm', '12.5 mm'] },
      { key: 'sieve40', label: '40 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 'sieve20', label: '20 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 'sieve12_5', label: '12.5 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 'sieve10', label: '10 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 'sieve4_75', label: '4.75 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
    ],
  },
  {
    id: 'faSieve',
    title: '03. Fine Aggregate / C Sand Sieve',
    sheetName: '3_FA_CSand_Sieve',
    section: 'sieve',
    isCode: 'IS 383',
    chartType: 'line',
    fields: [
      { key: 'zone', label: 'Grading Zone', type: 'select', options: ['Zone II', 'Zone I', 'Zone III', 'Zone IV'] },
      { key: 's10', label: '10 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 's4_75', label: '4.75 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 's2_36', label: '2.36 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 's1_18', label: '1.18 mm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 's600', label: '600 µm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 's300', label: '300 µm (% Passing)', type: 'number', step: '0.1', unit: '%' },
      { key: 's150', label: '150 µm (% Passing)', type: 'number', step: '0.1', unit: '%' },
    ],
  },
  {
    id: 'flakinessElongation',
    title: '04. Flakiness & Elongation Index',
    sheetName: '4_Flakiness_Elongation',
    section: 'aggregates',
    isCode: 'IS 2386 Pt-1 · Max 35% Combined',
    chartType: 'bar',
    fields: [
      { key: 'source', label: 'Quarry / Source', type: 'text', labelField: true },
      { key: 'flakiness', label: 'Flakiness Index (%)', type: 'number', step: '0.1', unit: '%', metric: true },
      { key: 'elongation', label: 'Elongation Index (%)', type: 'number', step: '0.1', unit: '%', metric: true },
    ],
  },
  {
    id: 'impactValue',
    title: '05. Aggregate Impact Value (AIV)',
    sheetName: '5_Impact_Value',
    section: 'aggregates',
    isCode: 'IS 2386 Pt-4 · Max 30%',
    chartType: 'bar',
    limitLine: 30,
    fields: [
      { key: 'size', label: 'Aggregate Size', type: 'select', options: ['20 mm', '12.5 mm'], labelField: true },
      { key: 'aiv', label: 'Impact Value (%)', type: 'number', step: '0.1', unit: '%', metric: true },
    ],
  },
  {
    id: 'caBulkDensity',
    title: '06. Coarse Aggregate Bulk Density',
    sheetName: '6_CA_Bulk_Density',
    section: 'aggregates',
    isCode: 'IS 2386 Pt-3',
    chartType: 'bar',
    fields: [
      { key: 'size', label: 'Aggregate Size', type: 'select', options: ['20 mm', '12.5 mm'], labelField: true },
      { key: 'loose', label: 'Loose Density (kg/m³)', type: 'number', step: '1', unit: 'kg/m³', metric: true },
      { key: 'rodded', label: 'Rodded Density (kg/m³)', type: 'number', step: '1', unit: 'kg/m³', metric: true },
    ],
  },
  {
    id: 'faBulkDensity',
    title: '07. Fine Aggregate Bulk Density',
    sheetName: '7_FA_Bulk_Density',
    section: 'aggregates',
    isCode: 'IS 2386 Pt-3',
    chartType: 'bar',
    fields: [
      { key: 'material', label: 'Fine Material', type: 'select', options: ['CSS', 'M-Sand', 'River Sand'], labelField: true },
      { key: 'loose', label: 'Loose Density (kg/m³)', type: 'number', step: '1', unit: 'kg/m³', metric: true },
      { key: 'rodded', label: 'Rodded Density (kg/m³)', type: 'number', step: '1', unit: 'kg/m³', metric: true },
    ],
  },
  {
    id: 'mic75Test',
    title: '08. 75-Micron Fines Test',
    sheetName: '8_75Micron_Fines',
    section: 'aggregates',
    isCode: 'IS 2386 Pt-1 · Max 15%',
    chartType: 'line',
    limitLine: 15,
    fields: [
      { key: 'batch', label: 'Batch / Sample ID', type: 'text', labelField: true },
      { key: 'value', label: '75-Micron Passing (%)', type: 'number', step: '0.1', unit: '%', metric: true },
    ],
  },
  {
    id: 'specificGravity',
    title: '09. Specific Gravity',
    sheetName: '9_Specific_Gravity',
    section: 'aggregates',
    isCode: 'IS 2386 Pt-3',
    chartType: 'bar',
    fields: [
      { key: 'material', label: 'Material', type: 'select', options: ['20 mm', '12.5 mm', 'CSS'], labelField: true },
      { key: 'value', label: 'Specific Gravity', type: 'number', step: '0.01', unit: '', metric: true },
    ],
  },
  {
    id: 'waterAbsorption',
    title: '10. Water Absorption',
    sheetName: '10_Water_Absorption',
    section: 'aggregates',
    isCode: 'IS 2386 Pt-3 · Max 2%',
    chartType: 'bar',
    limitLine: 2,
    fields: [
      { key: 'material', label: 'Material', type: 'select', options: ['20 mm', '12.5 mm', 'CSS'], labelField: true },
      { key: 'value', label: 'Water Absorption (%)', type: 'number', step: '0.05', unit: '%', metric: true },
    ],
  },
  {
    id: 'cementTests',
    title: '11. Cement Physical & Strength Tests',
    sheetName: '11_Cement_Tests',
    section: 'binders',
    isCode: 'IS 4031 · 3D / 7D / 28D MPa',
    chartType: 'bar',
    fields: [
      { key: 'brand', label: 'Cement Brand / Grade', type: 'text', labelField: true },
      { key: 'consistency', label: 'Consistency (%)', type: 'number', step: '0.1', unit: '%' },
      { key: 'ist', label: 'Initial Setting (min)', type: 'number', step: '1', unit: 'min' },
      { key: 'fst', label: 'Final Setting (min)', type: 'number', step: '1', unit: 'min' },
      { key: 'mic90', label: '90µm Residue (%)', type: 'number', step: '0.1', unit: '%' },
      { key: 'str3d', label: '3D Strength (MPa)', type: 'number', step: '0.1', unit: 'MPa', metric: true },
      { key: 'str7d', label: '7D Strength (MPa)', type: 'number', step: '0.1', unit: 'MPa', metric: true },
      { key: 'str28d', label: '28D Strength (MPa)', type: 'number', step: '0.1', unit: 'MPa', metric: true },
    ],
  },
  {
    id: 'ggbsFlyash',
    title: '12. GGBS & Fly-Ash Tests',
    sheetName: '12_GGBS_FlyAsh',
    section: 'binders',
    isCode: 'IS 16714 / IS 3812',
    chartType: 'bar',
    fields: [
      { key: 'material', label: 'SCM Material', type: 'select', options: ['GGBS', 'Fly-Ash (Class F)', 'Silica Fume'], labelField: true },
      { key: 'mic45', label: '45µm Retention (%)', type: 'number', step: '0.1', unit: '%', metric: true },
      { key: 'blaine', label: 'Blaine Fineness (m²/kg)', type: 'number', step: '1', unit: 'm²/kg', metric: true },
    ],
  },
  {
    id: 'waterTests',
    title: '13. Water Quality Tests',
    sheetName: '13_Water_Tests',
    section: 'binders',
    isCode: 'IS 456:2000',
    chartType: 'bar',
    fields: [
      { key: 'source', label: 'Water Source', type: 'text', labelField: true },
      { key: 'ph', label: 'pH Value', type: 'number', step: '0.1', unit: '' },
      { key: 'chlorides', label: 'Chlorides (mg/L)', type: 'number', step: '1', unit: 'mg/L', metric: true },
      { key: 'sulphates', label: 'Sulphates (mg/L)', type: 'number', step: '1', unit: 'mg/L', metric: true },
      { key: 'tds', label: 'TDS (mg/L)', type: 'number', step: '1', unit: 'mg/L', metric: true },
      { key: 'suspended', label: 'Suspended Solids (mg/L)', type: 'number', step: '1', unit: 'mg/L' },
      { key: 'status', label: 'Compliance Status', type: 'select', options: ['Compliant', 'Non-Compliant'] },
    ],
  },
  {
    id: 'trials',
    title: '14. Concrete Mix Trials',
    sheetName: '14_Mix_Trials',
    section: 'operations',
    isCode: 'IS 10262',
    chartType: 'stackedBar',
    fields: [
      { key: 'grade', label: 'Concrete Grade', type: 'text', labelField: true },
      { key: 'labTrials', label: 'Lab Trials', type: 'number', step: '1', unit: '', metric: true },
      { key: 'customerTrials', label: 'Customer Trials', type: 'number', step: '1', unit: '', metric: true },
      { key: 'ctTrials', label: 'CT Trials', type: 'number', step: '1', unit: '', metric: true },
    ],
  },
  {
    id: 'technicians',
    title: '15. Technician Activity Log',
    sheetName: '15_Technicians',
    section: 'operations',
    isCode: 'QA Productivity',
    chartType: 'stackedBar',
    fields: [
      { key: 'name', label: 'Technician Name', type: 'text', labelField: true },
      { key: 'role', label: 'Role', type: 'select', options: ['QC Engineer', 'Lab Technician', 'Site Technician', 'Plant Supervisor'] },
      { key: 'strengthTests', label: 'Strength Tests', type: 'number', step: '1', unit: '', metric: true },
      { key: 'slumpPhysical', label: 'Slump / Physical', type: 'number', step: '1', unit: '', metric: true },
      { key: 'visualTests', label: 'Visual / Load Checks', type: 'number', step: '1', unit: '', metric: true },
    ],
  },
  {
    id: 'rejections',
    title: '16. Concrete Rejections',
    sheetName: '16_Rejections',
    section: 'operations',
    isCode: 'Quality Loss (m³)',
    chartType: 'pie',
    fields: [
      {
        key: 'category',
        label: 'Rejection Category',
        type: 'select',
        options: ['Slump Loss', 'High Temperature', 'Delayed Transit', 'Pump Breakdown', 'Customer Refusal', 'Batching Error', 'Other'],
        labelField: true,
      },
      { key: 'qty', label: 'Rejected Qty (m³)', type: 'number', step: '0.25', unit: 'm³', metric: true },
      { key: 'remarks', label: 'Remarks / Root Cause', type: 'text' },
    ],
  },
  {
    id: 'wastages',
    title: '17. Concrete Wastages',
    sheetName: '17_Wastages',
    section: 'operations',
    isCode: 'Process Loss (m³)',
    chartType: 'pie',
    fields: [
      {
        key: 'category',
        label: 'Wastage Category',
        type: 'select',
        options: ['Leftover Return', 'Spillage / Washout', 'Trial Waste', 'Pipeline Slurry', 'Mixer Build-up', 'Other'],
        labelField: true,
      },
      { key: 'qty', label: 'Wastage Qty (m³)', type: 'number', step: '0.25', unit: 'm³', metric: true },
      { key: 'remarks', label: 'Remarks', type: 'text' },
    ],
  },
  {
    id: 'complaints',
    title: '18. Customer Complaints & CAPA',
    sheetName: '18_Complaints',
    section: 'operations',
    isCode: 'ISO 9001 CAPA',
    chartType: 'pieCount',
    fields: [
      { key: 'customer', label: 'Customer / Project Name', type: 'text' },
      { key: 'issue', label: 'Issue Reported', type: 'text' },
      { key: 'rootCause', label: 'Root Cause', type: 'text' },
      { key: 'capa', label: 'Corrective Action (CAPA)', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Open', 'In Progress', 'Closed'], labelField: true },
    ],
  },
  {
    id: 'admixtures',
    title: '19. Chemical Admixtures Tests',
    sheetName: '19_Admixtures',
    section: 'binders',
    isCode: 'IS 9103',
    chartType: 'bar',
    fields: [
      { key: 'brand', label: 'Admixture Brand', type: 'text', labelField: true },
      { key: 'type', label: 'Type (PCE / SNF)', type: 'select', options: ['PCE', 'SNF', 'Retarder', 'VMA'] },
      { key: 'relDensity', label: 'Relative Density', type: 'number', step: '0.001', unit: '', metric: true },
      { key: 'ph', label: 'pH Value', type: 'number', step: '0.1', unit: '', metric: true },
      { key: 'dryMaterial', label: 'Dry Material (%)', type: 'number', step: '0.1', unit: '%', metric: true },
      { key: 'chloride', label: 'Chloride (%)', type: 'number', step: '0.01', unit: '%' },
      { key: 'dosage', label: 'Dosage (%)', type: 'number', step: '0.05', unit: '%' },
    ],
  },
  {
    id: 'rawMaterialsWeighted',
    title: '20. Raw Materials Weighted Average',
    sheetName: '20_Raw_Materials_Weighted',
    section: 'binders',
    isCode: 'Consumption Weighted',
    chartType: 'bar',
    fields: [
      { key: 'material', label: 'Raw Material', type: 'text', labelField: true },
      { key: 'consumedMT', label: 'Consumed Qty (MT)', type: 'number', step: '0.1', unit: 'MT', metric: true },
      { key: 'testMetric', label: 'Test Parameter', type: 'text' },
      { key: 'avgVal', label: 'Weighted Avg Value', type: 'number', step: '0.01', unit: '', metric: true },
      { key: 'unit', label: 'Unit', type: 'text' },
    ],
  },
];

/**
 * Deterministic multi-month Concrete OEM sample dataset (Jun–Nov 2026) across all 5 plants
 * and all 20 standard IS formats so monthly trend lines, incident bar charts, and IS 383
 * grading curves immediately render realistic engineering insights.
 */
export function generateSampleEntries(createdBy = 'haridass.krishnan@concreteoem.com'): QcEntry[] {
  const records: QcEntry[] = [];
  let seq = 1;

  const push = (date: string, plant: PlantName, testType: string, data: Record<string, string | number>) => {
    records.push({
      id: `smp_${seq++}`,
      date,
      month: date.slice(0, 7),
      plant,
      testType,
      data,
      createdBy,
      updatedAt: '2026-11-28T09:00:00.000Z',
      isSample: true,
    });
  };

  const basePlant: Record<PlantName, [number, number, number, number]> = {
    Hoskote: [4850, 5000, 18.5, 11.2],
    Vishwanathapura: [4120, 4400, 14.0, 9.5],
    Sarjapura: [5340, 5500, 21.0, 13.8],
    Bagaluru: [3890, 4200, 12.5, 8.4],
    Madurai: [3210, 3500, 9.0, 6.2],
  };

  // 6 months of progression (Jun–Nov 2026) showing gradual quality improvement & realistic incident counts
  const months: { ym: string; volFactor: number; lossFactor: number; cementOffset: number; extraIncidents: number }[] = [
    { ym: '2026-06', volFactor: 0.87, lossFactor: 1.38, cementOffset: -1.8, extraIncidents: 2 },
    { ym: '2026-07', volFactor: 0.91, lossFactor: 1.24, cementOffset: -1.2, extraIncidents: 2 },
    { ym: '2026-08', volFactor: 0.94, lossFactor: 1.15, cementOffset: -0.6, extraIncidents: 1 },
    { ym: '2026-09', volFactor: 0.97, lossFactor: 1.05, cementOffset: 0.0, extraIncidents: 1 },
    { ym: '2026-10', volFactor: 1.0, lossFactor: 0.94, cementOffset: 0.5, extraIncidents: 0 },
    { ym: '2026-11', volFactor: 1.04, lossFactor: 0.82, cementOffset: 1.1, extraIncidents: 0 },
  ];

  const rejCategories = ['Slump Loss', 'Delayed Transit', 'High Temperature', 'Pump Breakdown', 'Batching Error'];
  const wasteCategories = ['Leftover Return', 'Spillage / Washout', 'Pipeline Slurry', 'Trial Waste', 'Mixer Build-up'];

  months.forEach((m, mIdx) => {
    PLANTS.forEach((plant, pIdx) => {
      const [v, t, r, w] = basePlant[plant];

      // Production Log
      push(`${m.ym}-15`, plant, 'production', {
        totalProd: Number((v * m.volFactor).toFixed(1)),
        targetProd: t,
      });

      // Rejections (1 base + extra in earlier months)
      push(`${m.ym}-18`, plant, 'rejections', {
        category: rejCategories[(mIdx + pIdx) % rejCategories.length],
        qty: Number((r * m.lossFactor * 0.65).toFixed(2)),
        remarks: 'Transit retention variance / ambient heat',
      });
      if (m.extraIncidents > 0 && pIdx < m.extraIncidents + 1) {
        push(`${m.ym}-24`, plant, 'rejections', {
          category: rejCategories[(mIdx + pIdx + 2) % rejCategories.length],
          qty: Number((r * m.lossFactor * 0.35).toFixed(2)),
          remarks: 'Secondary pour workability drop',
        });
      }

      // Wastages
      push(`${m.ym}-20`, plant, 'wastages', {
        category: wasteCategories[(mIdx + pIdx) % wasteCategories.length],
        qty: Number((w * m.lossFactor * 0.7).toFixed(2)),
        remarks: 'End-of-day pour balance / priming',
      });
      if (m.extraIncidents >= 2 && pIdx < 2) {
        push(`${m.ym}-26`, plant, 'wastages', {
          category: 'Spillage / Washout',
          qty: Number((w * m.lossFactor * 0.3).toFixed(2)),
          remarks: 'Hopper washout during grade switch',
        });
      }

      // Customer Complaints (declining across months)
      if ((mIdx < 3 && pIdx < 3) || (mIdx >= 3 && pIdx < 2)) {
        push(`${m.ym}-22`, plant, 'complaints', {
          customer: `${plant} Infra Project ${mIdx + 1}`,
          issue: mIdx % 2 === 0 ? 'Slump retention at site' : 'Surface finish variance',
          rootCause: mIdx % 2 === 0 ? 'Transit > 90 min' : 'C-Sand fines spike',
          capa: mIdx % 2 === 0 ? 'Calibrated PCE admixture dosage' : 'Switched quarry screening batch',
          status: mIdx < 4 ? 'Closed' : pIdx === 0 ? 'In Progress' : 'Open',
        });
      }

      // Sieve Analysis (IS 383) — slight non-compliance in early summer months to make trend real
      const outOfSpecBoost = mIdx === 0 && pIdx === 1 ? 12 : 0;
      push(`${m.ym}-10`, plant, 'caSieve', {
        size: '20 mm',
        sieve40: 100,
        sieve20: Number((97.4 - pIdx * 0.3).toFixed(1)),
        sieve12_5: Number((68.2 + pIdx + outOfSpecBoost).toFixed(1)),
        sieve10: Number((38.5 + pIdx).toFixed(1)),
        sieve4_75: Number((3.2 + pIdx * 0.4).toFixed(1)),
      });

      push(`${m.ym}-11`, plant, 'caSieve', {
        size: '12.5 mm',
        sieve40: 100,
        sieve20: 100,
        sieve12_5: Number((94.8 - pIdx * 0.5).toFixed(1)),
        sieve10: Number((62.0 + pIdx * 2).toFixed(1)),
        sieve4_75: Number((4.5 + pIdx * 0.5).toFixed(1)),
      });

      push(`${m.ym}-12`, plant, 'faSieve', {
        zone: 'Zone II',
        s10: 100,
        s4_75: 96.2,
        s2_36: Number((84.5 - pIdx).toFixed(1)),
        s1_18: Number((66.0 + pIdx).toFixed(1)),
        s600: Number((46.5 + (mIdx === 1 && pIdx === 3 ? 16 : 0)).toFixed(1)),
        s300: 19.2,
        s150: 6.4,
      });

      // Cement Strength Tests across all months
      push(`${m.ym}-14`, plant, 'cementTests', {
        brand: pIdx % 2 === 0 ? 'OPC 53 UltraTech' : 'OPC 53 JSW',
        consistency: 29.2,
        ist: 138,
        fst: 268,
        mic90: 1.7,
        str3d: Number((32.5 + m.cementOffset * 0.4).toFixed(1)),
        str7d: Number((44.2 + m.cementOffset * 0.6).toFixed(1)),
        str28d: Number((58.5 + pIdx * 0.5 + m.cementOffset).toFixed(1)),
      });
    });
  });

  // Latest-month detailed tests for the remaining physical, binder, and operational formats
  PLANTS.forEach((plant, idx) => {
    push('2026-11-11', plant, 'flakinessElongation', {
      source: `Quarry-${idx + 1}`,
      flakiness: Number((11.4 + idx * 0.6).toFixed(1)),
      elongation: Number((13.8 + idx * 0.5).toFixed(1)),
    });
    push('2026-11-11', plant, 'impactValue', {
      size: idx % 2 === 0 ? '20 mm' : '12.5 mm',
      aiv: Number((16.5 + idx * 1.1).toFixed(1)),
    });
    push('2026-11-11', plant, 'caBulkDensity', {
      size: '20 mm',
      loose: 1465 + idx * 10,
      rodded: 1615 + idx * 12,
    });
    push('2026-11-11', plant, 'faBulkDensity', {
      material: 'CSS',
      loose: 1580 + idx * 15,
      rodded: 1730 + idx * 10,
    });
    push('2026-11-12', plant, 'mic75Test', {
      batch: `B-${101 + idx}`,
      value: Number((9.8 + idx * 0.9).toFixed(1)),
    });
    push('2026-11-12', plant, 'specificGravity', {
      material: idx % 2 === 0 ? '20 mm' : 'CSS',
      value: Number((2.64 + idx * 0.02).toFixed(2)),
    });
    push('2026-11-12', plant, 'waterAbsorption', {
      material: idx % 2 === 0 ? '20 mm' : 'CSS',
      value: Number((0.65 + idx * 0.18).toFixed(2)),
    });
    push('2026-11-14', plant, 'ggbsFlyash', {
      material: idx % 2 === 0 ? 'GGBS' : 'Fly-Ash (Class F)',
      mic45: Number((4.2 + idx * 0.5).toFixed(1)),
      blaine: 385 + idx * 12,
    });
    push('2026-11-14', plant, 'waterTests', {
      source: 'Borewell-1',
      ph: 7.4,
      chlorides: 145 + idx * 18,
      sulphates: 82 + idx * 9,
      tds: 490 + idx * 40,
      suspended: 32,
      status: 'Compliant',
    });
    push('2026-11-15', plant, 'admixtures', {
      brand: 'Fosroc Auramix',
      type: 'PCE',
      relDensity: 1.095,
      ph: 6.4,
      dryMaterial: 34.5,
      chloride: 0.02,
      dosage: 0.85,
    });
    push('2026-11-16', plant, 'rawMaterialsWeighted', {
      material: '20 mm Aggregate',
      consumedMT: 1450 + idx * 180,
      testMetric: 'AIV',
      avgVal: Number((17.2 + idx * 0.4).toFixed(2)),
      unit: '%',
    });
    push('2026-11-15', plant, 'trials', {
      grade: ['M25', 'M30', 'M40', 'M35', 'M20'][idx],
      labTrials: 5 + idx,
      customerTrials: 3,
      ctTrials: 2,
    });
    push('2026-11-16', plant, 'technicians', {
      name: ['Karthik R', 'Suresh M', 'Naveen K', 'Arun V', 'Prakash S'][idx],
      role: 'QC Engineer',
      strengthTests: 42 + idx * 4,
      slumpPhysical: 68 + idx * 5,
      visualTests: 90 + idx * 6,
    });
  });

  return records.sort((a, b) => b.date.localeCompare(a.date));
}
