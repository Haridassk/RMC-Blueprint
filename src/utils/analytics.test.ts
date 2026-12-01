import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkIS383Compliance,
  computeKpis,
  computeLocationStats,
  computeMonthlyMetrics,
  computePerformanceScore,
  filterEntries,
  validateEntryInput,
} from './analytics';
import { generateSampleEntries, IS383_LIMITS, STANDARD_FORMATS } from '../data/formats';
import type { QcEntry } from '../types/quality';

test('IS 383 compliance detects in-spec and out-of-spec 20 mm coarse aggregate', () => {
  const spec = IS383_LIMITS['20 mm'];
  assert.equal(checkIS383Compliance([100, 97, 70, 40, 4], spec.lower, spec.upper), true);
  assert.equal(checkIS383Compliance([100, 97, 92, 40, 4], spec.lower, spec.upper), false);
  assert.equal(checkIS383Compliance([100, 88, 70, 40, 4], spec.lower, spec.upper), false);
});

test('Sample dataset produces 6 months of monthly metrics with performance scores and incident counts', () => {
  const entries = generateSampleEntries();
  const monthly = computeMonthlyMetrics(entries);

  assert.equal(monthly.length, 6);
  assert.equal(monthly[0].month, '2026-06');
  assert.equal(monthly[5].month, '2026-11');

  // Verify performance scores are bounded 0..100 and trend upward from Jun to Nov
  for (const m of monthly) {
    assert.ok(m.performanceScore > 0 && m.performanceScore <= 100);
    assert.equal(m.totalIncidents, m.rejectionCount + m.wastageCount + m.complaintCount);
  }
  assert.ok(
    monthly[5].performanceScore > monthly[0].performanceScore,
    `Expected Nov score (${monthly[5].performanceScore}) > Jun score (${monthly[0].performanceScore})`
  );
  assert.ok(
    monthly[5].totalIncidents < monthly[0].totalIncidents,
    `Expected Nov incidents (${monthly[5].totalIncidents}) < Jun incidents (${monthly[0].totalIncidents})`
  );
});

test('KPI and location stats accurately filter by plant and month', () => {
  const entries = generateSampleEntries();
  const hoskoteNov = filterEntries(entries, 'Hoskote', '2026-11');
  const kpis = computeKpis(hoskoteNov, STANDARD_FORMATS.length);

  assert.ok(kpis.totalVol > 5000);
  assert.equal(kpis.targetVol, 5000);
  assert.ok(kpis.totalIncidentCount >= 2);

  const locStats = computeLocationStats(hoskoteNov, ['Hoskote']);
  assert.equal(locStats.length, 1);
  assert.equal(locStats[0].plant, 'Hoskote');
  assert.equal(locStats[0].vol, kpis.totalVol);
});

test('Performance score returns 0 for empty entries and drops when loss rate increases', () => {
  assert.equal(computePerformanceScore([]), 0);

  const goodMonth: QcEntry[] = [
    { id: '1', date: '2026-11-10', month: '2026-11', plant: 'Hoskote', testType: 'production', data: { totalProd: 5000, targetProd: 5000 }, createdBy: 'a@b.com', isSample: false },
    { id: '2', date: '2026-11-11', month: '2026-11', plant: 'Hoskote', testType: 'rejections', data: { category: 'Slump Loss', qty: 5 }, createdBy: 'a@b.com', isSample: false },
  ];
  const highLossMonth: QcEntry[] = [
    { id: '1', date: '2026-11-10', month: '2026-11', plant: 'Hoskote', testType: 'production', data: { totalProd: 5000, targetProd: 5000 }, createdBy: 'a@b.com', isSample: false },
    { id: '2', date: '2026-11-11', month: '2026-11', plant: 'Hoskote', testType: 'rejections', data: { category: 'Slump Loss', qty: 95 }, createdBy: 'a@b.com', isSample: false },
  ];

  assert.ok(computePerformanceScore(goodMonth) > computePerformanceScore(highLossMonth));
});

test('Entry validation rejects invalid dates, empty fields, and negative numbers', () => {
  const prodFormat = STANDARD_FORMATS.find((f) => f.id === 'production');
  assert.equal(validateEntryInput('bad-date', 'Hoskote', prodFormat, { totalProd: 100 }).valid, false);
  assert.equal(validateEntryInput('2026-11-15', 'InvalidPlant', prodFormat, { totalProd: 100 }).valid, false);
  assert.equal(validateEntryInput('2026-11-15', 'Hoskote', prodFormat, {}).valid, false);
  assert.equal(validateEntryInput('2026-11-15', 'Hoskote', prodFormat, { totalProd: -10 }).valid, false);
  assert.equal(validateEntryInput('2026-11-15', 'Hoskote', prodFormat, { totalProd: 450, targetProd: 500 }).valid, true);
});
