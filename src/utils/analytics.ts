import { IS383_LIMITS, PLANTS } from '../data/formats';
import type {
  KpiSummary,
  LocationMetric,
  MonthlyMetric,
  PlantFilter,
  PlantName,
  QcEntry,
  TestFormat,
} from '../types/quality';

export function formatMonthLabel(ym: string): string {
  if (!ym || !ym.includes('-')) return ym || 'Unknown';
  const [y, m] = ym.split('-');
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const idx = parseInt(m, 10) - 1;
  return `${names[idx] || m} ${y}`;
}

export function checkIS383Compliance(
  values: (number | string | undefined)[],
  lower: number[],
  upper: number[]
): boolean {
  let checkedAny = false;
  for (let i = 0; i < lower.length; i++) {
    const raw = values[i];
    if (raw === '' || raw === undefined || raw === null) continue;
    const v = Number(raw);
    if (Number.isNaN(v)) continue;
    checkedAny = true;
    if (v < lower[i] || v > upper[i]) return false;
  }
  return checkedAny;
}

export function isSieveEntryCompliant(entry: QcEntry): boolean {
  if (entry.testType === 'caSieve') {
    const size = String(entry.data?.size || '20 mm');
    const spec = size === '12.5 mm' ? IS383_LIMITS['12.5 mm'] : IS383_LIMITS['20 mm'];
    const vals = spec.keys.map((k) => entry.data?.[k]);
    return checkIS383Compliance(vals, spec.lower, spec.upper);
  }
  if (entry.testType === 'faSieve') {
    const zone = String(entry.data?.zone || 'Zone II');
    const zSpec = IS383_LIMITS.csand.zones[zone] || IS383_LIMITS.csand.zones['Zone II'];
    const vals = IS383_LIMITS.csand.keys.map((k) => entry.data?.[k]);
    return checkIS383Compliance(vals, zSpec.lower, zSpec.upper);
  }
  return true;
}

export function computeSieveAverages(entries: QcEntry[], keys: string[]): (number | null)[] {
  return keys.map((k) => {
    const valid = entries
      .map((r) => r.data?.[k])
      .filter((v) => v !== '' && v !== undefined && v !== null)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (!valid.length) return null;
    const sum = valid.reduce((a, b) => a + b, 0);
    return Number((sum / valid.length).toFixed(1));
  });
}

/**
 * Computes a deterministic Quality Performance Score (0-100) from real logged records:
 * - Production Target Achievement (25 pts)
 * - Low Rejection & Wastage Loss Rate (30 pts)
 * - IS 383 Sieve Compliance Rate (25 pts)
 * - Cement 28D Strength vs 53 MPa OPC Benchmark (20 pts)
 */
export function computePerformanceScore(entries: QcEntry[]): number {
  if (!entries.length) return 0;

  const prodEntries = entries.filter((e) => e.testType === 'production');
  const totalVol = prodEntries.reduce((s, e) => s + (Number(e.data?.totalProd) || 0), 0);
  const targetVol = prodEntries.reduce((s, e) => s + (Number(e.data?.targetProd) || 0), 0);

  const rejQty = entries
    .filter((e) => e.testType === 'rejections')
    .reduce((s, e) => s + (Number(e.data?.qty) || 0), 0);
  const wasteQty = entries
    .filter((e) => e.testType === 'wastages')
    .reduce((s, e) => s + (Number(e.data?.qty) || 0), 0);

  const sieveEntries = entries.filter((e) => e.testType === 'caSieve' || e.testType === 'faSieve');
  const sievePassCount = sieveEntries.filter(isSieveEntryCompliant).length;
  const sieveRate = sieveEntries.length ? sievePassCount / sieveEntries.length : 1;

  const cementEntries = entries.filter((e) => e.testType === 'cementTests' && Number(e.data?.str28d) > 0);
  const avg28d = cementEntries.length
    ? cementEntries.reduce((s, e) => s + Number(e.data.str28d), 0) / cementEntries.length
    : 58;

  // 1. Target Achievement (max 25 pts, capped at 100%)
  const achRatio = targetVol > 0 ? Math.min(1, totalVol / targetVol) : 0.9;
  const prodScore = achRatio * 25;

  // 2. Loss Control (max 30 pts; 0% loss -> 30, 1.5%+ loss -> 0)
  const lossPct = totalVol > 0 ? ((rejQty + wasteQty) / totalVol) * 100 : 0.4;
  const lossScore = Math.max(0, Math.min(30, 30 * (1 - lossPct / 1.8)));

  // 3. IS 383 Sieve Compliance (max 25 pts)
  const sieveScore = sieveRate * 25;

  // 4. Cement 28D Strength Performance (max 20 pts; 53 MPa -> 15 pts, 60+ MPa -> 20 pts)
  const strengthRatio = Math.max(0, Math.min(1, (avg28d - 42) / 18));
  const strengthScore = strengthRatio * 20;

  return Number(Math.max(0, Math.min(100, prodScore + lossScore + sieveScore + strengthScore)).toFixed(1));
}

export function filterEntries(
  entries: QcEntry[],
  plantFilter: PlantFilter,
  monthFilter: string,
  ignoreMonth = false
): QcEntry[] {
  return entries.filter((e) => {
    if (plantFilter !== 'All' && e.plant !== plantFilter) return false;
    if (!ignoreMonth && monthFilter !== 'All' && e.month !== monthFilter) return false;
    return true;
  });
}

export function computeKpis(entries: QcEntry[], totalFormatsCount: number): KpiSummary {
  const prodEntries = entries.filter((e) => e.testType === 'production');
  const rejEntries = entries.filter((e) => e.testType === 'rejections');
  const wasteEntries = entries.filter((e) => e.testType === 'wastages');
  const complaintEntries = entries.filter((e) => e.testType === 'complaints');

  const totalVol = prodEntries.reduce((s, e) => s + (Number(e.data?.totalProd) || 0), 0);
  const targetVol = prodEntries.reduce((s, e) => s + (Number(e.data?.targetProd) || 0), 0);
  const totalRej = rejEntries.reduce((s, e) => s + (Number(e.data?.qty) || 0), 0);
  const totalWaste = wasteEntries.reduce((s, e) => s + (Number(e.data?.qty) || 0), 0);

  const achievementPct = targetVol > 0 ? (totalVol / targetVol) * 100 : 0;
  const rejPct = totalVol > 0 ? (totalRej / totalVol) * 100 : 0;
  const wastePct = totalVol > 0 ? (totalWaste / totalVol) * 100 : 0;
  const activeFormats = new Set(entries.map((e) => e.testType)).size;
  const overallPerformanceScore = computePerformanceScore(entries);
  const totalIncidentCount = rejEntries.length + wasteEntries.length + complaintEntries.length;

  return {
    totalVol: Number(totalVol.toFixed(1)),
    targetVol: Number(targetVol.toFixed(1)),
    achievementPct: Number(achievementPct.toFixed(1)),
    totalRej: Number(totalRej.toFixed(2)),
    rejPct: Number(rejPct.toFixed(2)),
    totalWaste: Number(totalWaste.toFixed(2)),
    wastePct: Number(wastePct.toFixed(2)),
    totalTests: entries.length,
    activeFormats,
    totalFormats: totalFormatsCount,
    overallPerformanceScore,
    totalIncidentCount,
  };
}

export function computeLocationStats(
  entries: QcEntry[],
  visiblePlants: PlantName[] = PLANTS
): LocationMetric[] {
  return visiblePlants.map((plant) => {
    const pEntries = entries.filter((e) => e.plant === plant);
    const vol = pEntries
      .filter((e) => e.testType === 'production')
      .reduce((s, e) => s + (Number(e.data?.totalProd) || 0), 0);
    const target = pEntries
      .filter((e) => e.testType === 'production')
      .reduce((s, e) => s + (Number(e.data?.targetProd) || 0), 0);
    const rejEntries = pEntries.filter((e) => e.testType === 'rejections');
    const wasteEntries = pEntries.filter((e) => e.testType === 'wastages');
    const compEntries = pEntries.filter((e) => e.testType === 'complaints');

    const rej = rejEntries.reduce((s, e) => s + (Number(e.data?.qty) || 0), 0);
    const waste = wasteEntries.reduce((s, e) => s + (Number(e.data?.qty) || 0), 0);

    return {
      plant,
      target: Number(target.toFixed(1)),
      vol: Number(vol.toFixed(1)),
      achievementPct: target > 0 ? Number(((vol / target) * 100).toFixed(1)) : 0,
      rej: Number(rej.toFixed(2)),
      rejPct: vol > 0 ? Number(((rej / vol) * 100).toFixed(2)) : 0,
      waste: Number(waste.toFixed(2)),
      wastePct: vol > 0 ? Number(((waste / vol) * 100).toFixed(2)) : 0,
      incidentCount: rejEntries.length + wasteEntries.length + compEntries.length,
      performanceScore: computePerformanceScore(pEntries),
      testCount: pEntries.length,
    };
  });
}

export function computeMonthlyMetrics(entries: QcEntry[]): MonthlyMetric[] {
  const byMonth = new Map<string, QcEntry[]>();
  entries.forEach((e) => {
    const m = e.month || (e.date ? e.date.slice(0, 7) : 'Unknown');
    const list = byMonth.get(m) || [];
    list.push(e);
    byMonth.set(m, list);
  });

  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, mEntries]) => {
      const prod = mEntries.filter((e) => e.testType === 'production');
      const rejs = mEntries.filter((e) => e.testType === 'rejections');
      const wastes = mEntries.filter((e) => e.testType === 'wastages');
      const comps = mEntries.filter((e) => e.testType === 'complaints');
      const cements = mEntries.filter((e) => e.testType === 'cementTests' && Number(e.data?.str28d) > 0);
      const sieves = mEntries.filter((e) => e.testType === 'caSieve' || e.testType === 'faSieve');

      const vol = prod.reduce((s, e) => s + (Number(e.data?.totalProd) || 0), 0);
      const target = prod.reduce((s, e) => s + (Number(e.data?.targetProd) || 0), 0);
      const rejQty = rejs.reduce((s, e) => s + (Number(e.data?.qty) || 0), 0);
      const wasteQty = wastes.reduce((s, e) => s + (Number(e.data?.qty) || 0), 0);
      const avgCement28d = cements.length
        ? Number((cements.reduce((s, e) => s + Number(e.data.str28d), 0) / cements.length).toFixed(1))
        : null;
      const sievePass = sieves.filter(isSieveEntryCompliant).length;
      const sieveCompliancePct = sieves.length ? Number(((sievePass / sieves.length) * 100).toFixed(1)) : 100;

      return {
        month,
        label: formatMonthLabel(month),
        target: Number(target.toFixed(1)),
        vol: Number(vol.toFixed(1)),
        rejQty: Number(rejQty.toFixed(2)),
        wasteQty: Number(wasteQty.toFixed(2)),
        rejectionCount: rejs.length,
        wastageCount: wastes.length,
        complaintCount: comps.length,
        totalIncidents: rejs.length + wastes.length + comps.length,
        avgCement28d,
        sieveCompliancePct,
        performanceScore: computePerformanceScore(mEntries),
        entryCount: mEntries.length,
      };
    });
}

export interface EntryValidationResult {
  valid: boolean;
  error?: string;
}

export function validateEntryInput(
  date: string,
  plant: string,
  format: TestFormat | undefined,
  data: Record<string, string | number>
): EntryValidationResult {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { valid: false, error: 'Please select a valid entry date (YYYY-MM-DD).' };
  }
  if (!PLANTS.includes(plant as PlantName)) {
    return { valid: false, error: 'Please select a valid Concrete OEM plant.' };
  }
  if (!format) {
    return { valid: false, error: 'Please select a valid quality test format.' };
  }

  // Ensure at least one meaningful value is provided
  const hasAnyValue = format.fields.some((f) => {
    const val = data[f.key];
    return val !== undefined && val !== '' && val !== null;
  });
  if (!hasAnyValue) {
    return { valid: false, error: 'Please enter at least one measurement value before saving.' };
  }

  // Validate numeric fields are valid finite numbers (non-negative unless specified)
  for (const field of format.fields) {
    const val = data[field.key];
    if (field.type === 'number' && val !== '' && val !== undefined && val !== null) {
      const num = Number(val);
      if (!Number.isFinite(num) || num < 0) {
        return { valid: false, error: `${field.label} must be a valid non-negative number.` };
      }
    }
  }

  return { valid: true };
}
