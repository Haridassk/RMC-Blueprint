import { useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Pencil, Plus, Trash2, XCircle } from 'lucide-react';
import { CHART_COLORS, IS383_LIMITS } from '../data/formats';
import type { QcEntry } from '../types/quality';
import { checkIS383Compliance, computeSieveAverages } from '../utils/analytics';

interface SieveAnalysisSectionProps {
  entries: QcEntry[];
  onAddEntry: (formatId: string, preset?: Record<string, string>) => void;
  onEditEntry: (entry: QcEntry) => void;
  onDeleteEntry: (entry: QcEntry) => void;
}

type SieveTab = 'all' | '20mm' | '12_5mm' | 'csand';

export function SieveAnalysisSection({
  entries,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
}: SieveAnalysisSectionProps) {
  const [activeTab, setActiveTab] = useState<SieveTab>('all');

  const rows20 = entries.filter((e) => e.testType === 'caSieve' && e.data?.size === '20 mm');
  const rows12 = entries.filter((e) => e.testType === 'caSieve' && e.data?.size === '12.5 mm');
  const rowsFa = entries.filter((e) => e.testType === 'faSieve');

  const dominantZone =
    rowsFa.length && rowsFa[0].data?.zone ? String(rowsFa[0].data.zone) : 'Zone II';
  const zoneSpec = IS383_LIMITS.csand.zones[dominantZone] || IS383_LIMITS.csand.zones['Zone II'];

  const buildCurveData = (
    labels: string[],
    lower: number[],
    upper: number[],
    avgs: (number | null)[]
  ) =>
    labels.map((sieve, idx) => ({
      sieve,
      lower: lower[idx],
      upper: upper[idx],
      band: [lower[idx], upper[idx]] as [number, number],
      actual: avgs[idx],
    }));

  const data20 = buildCurveData(
    IS383_LIMITS['20 mm'].labels,
    IS383_LIMITS['20 mm'].lower,
    IS383_LIMITS['20 mm'].upper,
    computeSieveAverages(rows20, IS383_LIMITS['20 mm'].keys)
  );
  const data12 = buildCurveData(
    IS383_LIMITS['12.5 mm'].labels,
    IS383_LIMITS['12.5 mm'].lower,
    IS383_LIMITS['12.5 mm'].upper,
    computeSieveAverages(rows12, IS383_LIMITS['12.5 mm'].keys)
  );
  const dataFa = buildCurveData(
    IS383_LIMITS.csand.labels,
    zoneSpec.lower,
    zoneSpec.upper,
    computeSieveAverages(rowsFa, IS383_LIMITS.csand.keys)
  );

  const tabs: { id: SieveTab; label: string }[] = [
    { id: 'all', label: 'All 3 Modules' },
    { id: '20mm', label: '20 mm Coarse' },
    { id: '12_5mm', label: '12.5 mm Coarse' },
    { id: 'csand', label: 'C Sand (Fine)' },
  ];

  const renderCoarseCard = (
    title: string,
    specLabel: string,
    size: '20 mm' | '12.5 mm',
    rows: QcEntry[],
    curveData: ReturnType<typeof buildCurveData>,
    strokeColor: string
  ) => {
    const spec = IS383_LIMITS[size];
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col print-break-inside-avoid">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <p className="text-xs text-slate-500">{specLabel}</p>
            <h3 className="text-sm font-bold text-slate-900 mt-0.5">{title}</h3>
          </div>
          <button
            type="button"
            onClick={() => onAddEntry('caSieve', { size })}
            aria-label={`Add ${size} sieve test`}
            className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Log
          </button>
        </div>

        <div className="h-[225px] w-full mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={curveData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="sieve" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} />
              <YAxis domain={[0, 105]} tick={{ fontSize: 10, fill: '#475569', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '11px' }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
              <Area type="monotone" dataKey="band" name="IS 383 Envelope" legendType="none" fill="rgba(15, 76, 92, 0.10)" stroke="none" />
              <Line type="monotone" dataKey="upper" name="Upper Limit" stroke="#94A3B8" strokeDasharray="4 4" dot={false} strokeWidth={1.5} />
              <Line type="monotone" dataKey="lower" name="Lower Limit" stroke="#94A3B8" strokeDasharray="4 4" dot={false} strokeWidth={1.5} />
              <Line type="monotone" dataKey="actual" name={`Actual Avg (${size})`} stroke={strokeColor} strokeWidth={2.5} dot={{ r: 3.5, fill: strokeColor }} connectNulls />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg mt-auto max-h-56 overflow-y-auto">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-2 py-2 font-semibold">Date / Plant</th>
                <th className="px-1.5 py-2 text-right font-semibold">40</th>
                <th className="px-1.5 py-2 text-right font-semibold">20</th>
                <th className="px-1.5 py-2 text-right font-semibold">12.5</th>
                <th className="px-1.5 py-2 text-right font-semibold">10</th>
                <th className="px-1.5 py-2 text-right font-semibold">4.75</th>
                <th className="px-2 py-2 text-center font-semibold">IS 383</th>
                <th className="px-2 py-2 text-right font-semibold no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-5 text-center font-sans text-slate-400">
                    No {size} sieve tests logged.
                  </td>
                </tr>
              ) : (
                rows.slice(0, 10).map((r) => {
                  const vals = spec.keys.map((k) => r.data?.[k] ?? '—');
                  const pass = checkIS383Compliance(vals, spec.lower, spec.upper);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-2.5 py-2 font-sans whitespace-nowrap">
                        <div className="font-semibold text-slate-800 font-mono">{r.date}</div>
                        <div className="text-[10px] text-slate-500">{r.plant}</div>
                      </td>
                      <td className="px-1.5 py-2 text-right">{vals[0]}</td>
                      <td className="px-1.5 py-2 text-right">{vals[1]}</td>
                      <td className="px-1.5 py-2 text-right">{vals[2]}</td>
                      <td className="px-1.5 py-2 text-right">{vals[3]}</td>
                      <td className="px-1.5 py-2 text-right">{vals[4]}</td>
                      <td className="px-2 py-2 text-center font-sans">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold text-[10px] ${
                            pass ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {pass ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {pass ? 'Pass' : 'Fail'}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-right whitespace-nowrap no-print">
                        <button
                          type="button"
                          onClick={() => onEditEntry(r)}
                          aria-label={`Edit ${size} sieve entry from ${r.date}`}
                          className="p-1 text-slate-400 hover:text-brand-600 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(r)}
                          aria-label={`Delete ${size} sieve entry from ${r.date}`}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Aggregate Sieve Analysis (IS 383 Grading Curves)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Dedicated grading envelopes and compliance verification for 20 mm, 12.5 mm, and C Sand
          </p>
        </div>

        {/* Interactive Segmented Filter Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg no-print">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-5 ${
          activeTab === 'all' ? 'xl:grid-cols-2' : 'xl:grid-cols-1'
        }`}
      >
        {(activeTab === 'all' || activeTab === '20mm') &&
          renderCoarseCard(
            '20 mm Coarse Aggregate',
            'IS 383 · Graded 20 mm Limits',
            '20 mm',
            rows20,
            data20,
            CHART_COLORS.teal
          )}

        {(activeTab === 'all' || activeTab === '12_5mm') &&
          renderCoarseCard(
            '12.5 mm Coarse Aggregate',
            'IS 383 · Graded 12.5 mm Limits',
            '12.5 mm',
            rows12,
            data12,
            CHART_COLORS.cyan
          )}

        {(activeTab === 'all' || activeTab === 'csand') && (
          <div className={`bg-white border border-slate-200 rounded-xl p-5 flex flex-col print-break-inside-avoid ${activeTab === 'all' ? 'xl:col-span-2' : ''}`}>
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <p className="text-xs text-slate-500">IS 383 · {dominantZone} Limits</p>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                  C Sand (Fine Aggregate)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onAddEntry('faSieve')}
                aria-label="Add C Sand sieve test"
                className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Log
              </button>
            </div>

            <div className="h-[225px] w-full mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={dataFa} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="sieve" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} />
                  <YAxis domain={[0, 105]} tick={{ fontSize: 10, fill: '#475569', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
                  <Area type="monotone" dataKey="band" name={`${dominantZone} Band`} legendType="none" fill="rgba(217, 119, 6, 0.12)" stroke="none" />
                  <Line type="monotone" dataKey="upper" name="Upper Limit" stroke="#94A3B8" strokeDasharray="4 4" dot={false} strokeWidth={1.5} />
                  <Line type="monotone" dataKey="lower" name="Lower Limit" stroke="#94A3B8" strokeDasharray="4 4" dot={false} strokeWidth={1.5} />
                  <Line type="monotone" dataKey="actual" name="Actual Avg (C Sand)" stroke={CHART_COLORS.amber} strokeWidth={2.5} dot={{ r: 3.5, fill: CHART_COLORS.amber }} connectNulls />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg mt-auto max-h-56 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-2 py-2 font-semibold">Date / Plant</th>
                    <th className="px-1 py-2 font-semibold">Zone</th>
                    <th className="px-1 py-2 text-right font-semibold">4.75</th>
                    <th className="px-1 py-2 text-right font-semibold">2.36</th>
                    <th className="px-1 py-2 text-right font-semibold">1.18</th>
                    <th className="px-1 py-2 text-right font-semibold">600µ</th>
                    <th className="px-1 py-2 text-right font-semibold">300µ</th>
                    <th className="px-1 py-2 text-right font-semibold">150µ</th>
                    <th className="px-1.5 py-2 text-center font-semibold">IS 383</th>
                    <th className="px-1.5 py-2 text-right font-semibold no-print">Act</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {rowsFa.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="px-3 py-5 text-center font-sans text-slate-400">
                        No C Sand sieve tests logged.
                      </td>
                    </tr>
                  ) : (
                    rowsFa.slice(0, 10).map((r) => {
                      const z = String(r.data?.zone || 'Zone II');
                      const zSpec = IS383_LIMITS.csand.zones[z] || IS383_LIMITS.csand.zones['Zone II'];
                      const vals = IS383_LIMITS.csand.keys.map((k) => r.data?.[k] ?? '—');
                      const pass = checkIS383Compliance(vals, zSpec.lower, zSpec.upper);
                      return (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="px-2.5 py-2 font-sans whitespace-nowrap">
                            <div className="font-semibold text-slate-800 font-mono">{r.date}</div>
                            <div className="text-[10px] text-slate-500">{r.plant}</div>
                          </td>
                          <td className="px-1 py-2 font-sans font-semibold text-amber-700">
                            {z.replace('Zone ', 'Z')}
                          </td>
                          <td className="px-1 py-2 text-right">{vals[1]}</td>
                          <td className="px-1 py-2 text-right">{vals[2]}</td>
                          <td className="px-1 py-2 text-right">{vals[3]}</td>
                          <td className="px-1 py-2 text-right">{vals[4]}</td>
                          <td className="px-1 py-2 text-right">{vals[5]}</td>
                          <td className="px-1 py-2 text-right">{vals[6]}</td>
                          <td className="px-1.5 py-2 text-center font-sans">
                            <span
                              className={`inline-flex items-center gap-1 font-semibold text-[10px] ${
                                pass ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {pass ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                              {pass ? 'Pass' : 'Fail'}
                            </span>
                          </td>
                          <td className="px-1.5 py-2 text-right whitespace-nowrap no-print">
                            <button
                              type="button"
                              onClick={() => onEditEntry(r)}
                              aria-label={`Edit C Sand entry from ${r.date}`}
                              className="p-0.5 text-slate-400 hover:text-brand-600 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEntry(r)}
                              aria-label={`Delete C Sand entry from ${r.date}`}
                              className="p-0.5 text-slate-400 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
