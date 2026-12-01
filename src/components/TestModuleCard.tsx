import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CHART_COLORS } from '../data/formats';
import type { QcEntry, TestFormat } from '../types/quality';

interface TestModuleCardProps {
  format: TestFormat;
  entries: QcEntry[];
  onAddEntry: (formatId: string) => void;
  onEditEntry: (entry: QcEntry) => void;
  onDeleteEntry: (entry: QcEntry) => void;
}

export function TestModuleCard({
  format,
  entries,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
}: TestModuleCardProps) {
  const displayFields = format.fields.slice(0, 6);
  const labelField = format.fields.find((f) => f.labelField) || format.fields[0];
  const metricFields = format.fields.filter(
    (f) => f.metric || (f.type === 'number' && !format.fields.some((x) => x.metric))
  );

  // Build chart data
  const isPie = format.chartType === 'pie' || format.chartType === 'pieCount';

  let pieData: { name: string; value: number }[] = [];
  if (isPie) {
    const groups = new Map<string, number>();
    entries.forEach((r) => {
      const key = String(r.data?.[labelField.key] || r.plant || 'Other');
      const val =
        format.chartType === 'pieCount'
          ? 1
          : Number(r.data?.[metricFields[0]?.key]) || 0;
      groups.set(key, Number(((groups.get(key) || 0) + val).toFixed(2)));
    });
    pieData = Array.from(groups.entries()).map(([name, value]) => ({ name, value }));
  }

  const seriesData = [...entries]
    .reverse()
    .slice(-10)
    .map((r) => {
      const lbl = r.data?.[labelField.key];
      const point: Record<string, string | number> = {
        label: lbl
          ? `${String(lbl).slice(0, 14)} (${r.plant.slice(0, 3)})`
          : `${r.date.slice(5)} (${r.plant.slice(0, 3)})`,
      };
      metricFields.slice(0, 4).forEach((mf) => {
        point[mf.key] = Number(r.data?.[mf.key]) || 0;
      });
      return point;
    });

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col print-break-inside-avoid">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{format.title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            <span>{format.isCode}</span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className="tabular-nums">{entries.length} records</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAddEntry(format.id)}
          aria-label={`Add entry to ${format.title}`}
          className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Log
        </button>
      </div>

      {/* Recharts visualization */}
      <div className="h-[220px] w-full mb-4">
        {entries.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
            No entries logged for this test format yet.
          </div>
        ) : isPie ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="42%"
                cy="50%"
                innerRadius={45}
                outerRadius={76}
                paddingAngle={2}
              >
                {pieData.map((item, idx) => (
                  <Cell
                    key={item.name}
                    fill={CHART_COLORS.palette[idx % CHART_COLORS.palette.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '11px' }}
              />
              <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        ) : format.chartType === 'line' ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={seriesData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#475569', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '11px' }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
              {format.limitLine !== undefined && (
                <ReferenceLine
                  y={format.limitLine}
                  stroke={CHART_COLORS.crimson}
                  strokeDasharray="4 4"
                  label={{ value: `Max ${format.limitLine}`, position: 'insideTopRight', fill: CHART_COLORS.crimson, fontSize: 10 }}
                />
              )}
              {metricFields.slice(0, 4).map((mf, idx) => (
                <Line
                  key={mf.key}
                  type="monotone"
                  dataKey={mf.key}
                  name={mf.label}
                  stroke={CHART_COLORS.palette[idx % CHART_COLORS.palette.length]}
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={seriesData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#475569', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '11px' }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
              {format.limitLine !== undefined && (
                <ReferenceLine
                  y={format.limitLine}
                  stroke={CHART_COLORS.crimson}
                  strokeDasharray="4 4"
                  label={{ value: `Max ${format.limitLine}`, position: 'insideTopRight', fill: CHART_COLORS.crimson, fontSize: 10 }}
                />
              )}
              {metricFields.slice(0, 4).map((mf, idx) => (
                <Bar
                  key={mf.key}
                  dataKey={mf.key}
                  name={mf.label}
                  stackId={format.chartType === 'stackedBar' ? 'stack' : undefined}
                  fill={CHART_COLORS.palette[idx % CHART_COLORS.palette.length]}
                  radius={format.chartType === 'stackedBar' ? [0, 0, 0, 0] : [4, 4, 0, 0]}
                  maxBarSize={26}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Compact Tabular Data Grid */}
      <div className="overflow-x-auto border border-slate-200 rounded-lg mt-auto max-h-56 overflow-y-auto">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
            <tr>
              <th className="px-2.5 py-2 font-semibold">Date / Plant</th>
              {displayFields.map((f) => (
                <th
                  key={f.key}
                  className={`px-2 py-2 font-semibold ${f.type === 'number' ? 'text-right' : ''}`}
                >
                  {f.label.replace(/\s*\([^)]*\)/g, '')}
                </th>
              ))}
              <th className="px-2 py-2 text-right font-semibold no-print">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {entries.length === 0 ? (
              <tr>
                <td colSpan={displayFields.length + 2} className="px-3 py-5 text-center text-slate-400">
                  No records logged yet.
                </td>
              </tr>
            ) : (
              entries.slice(0, 12).map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-2.5 py-2 whitespace-nowrap">
                    <div className="font-mono font-semibold text-slate-800 tabular-nums">{r.date}</div>
                    <div className="text-[10px] text-slate-500">{r.plant}</div>
                  </td>
                  {displayFields.map((f) => {
                    const val = r.data?.[f.key] ?? '—';
                    if (f.key === 'status') {
                      const cls =
                        val === 'Compliant' || val === 'Closed'
                          ? 'text-emerald-700 font-semibold'
                          : val === 'In Progress'
                          ? 'text-amber-700 font-semibold'
                          : 'text-rose-700 font-semibold';
                      return (
                        <td key={f.key} className={`px-2 py-2 ${cls}`}>
                          {String(val)}
                        </td>
                      );
                    }
                    return (
                      <td
                        key={f.key}
                        className={`px-2 py-2 text-slate-700 ${
                          f.type === 'number' ? 'text-right font-mono tabular-nums' : ''
                        }`}
                      >
                        {String(val)}
                      </td>
                    );
                  })}
                  <td className="px-2 py-2 text-right whitespace-nowrap no-print">
                    <button
                      type="button"
                      onClick={() => onEditEntry(r)}
                      aria-label={`Edit ${format.title} entry from ${r.date}`}
                      className="p-1 text-slate-400 hover:text-brand-600 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(r)}
                      aria-label={`Delete ${format.title} entry from ${r.date}`}
                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
