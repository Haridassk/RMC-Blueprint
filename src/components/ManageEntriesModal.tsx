import { useMemo, useState } from 'react';
import { Pencil, Search, Trash2, X } from 'lucide-react';
import type { QcEntry, TestFormat } from '../types/quality';

interface ManageEntriesModalProps {
  open: boolean;
  entries: QcEntry[];
  formats: TestFormat[];
  onClose: () => void;
  onEdit: (entry: QcEntry) => void;
  onDelete: (entry: QcEntry) => void;
}

export function ManageEntriesModal({
  open,
  entries,
  formats,
  onClose,
  onEdit,
  onDelete,
}: ManageEntriesModalProps) {
  const [formatFilter, setFormatFilter] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (formatFilter !== 'All' && e.testType !== formatFilter) return false;
      if (q) {
        const hay = `${e.date} ${e.plant} ${e.testType} ${JSON.stringify(e.data)} ${e.createdBy}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, formatFilter, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 id="manage-modal-title" className="text-base font-bold text-slate-900">
              Manage Quality Entries
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Search, filter, edit, or delete logged entries across all formats
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manage entries dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-200 flex flex-wrap items-center gap-3 bg-white">
          <label htmlFor="manage-format-select" className="sr-only">
            Filter by test format
          </label>
          <select
            id="manage-format-select"
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="All">All Test Formats ({formats.length})</option>
            {formats.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search entries"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search date, plant, material, remarks..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {filtered.length} entries
          </span>
        </div>

        <div className="overflow-y-auto flex-1 p-4">
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Date</th>
                  <th className="px-3 py-2.5 font-semibold">Plant</th>
                  <th className="px-3 py-2.5 font-semibold">Test Format</th>
                  <th className="px-3 py-2.5 font-semibold">Measured Values</th>
                  <th className="px-3 py-2.5 font-semibold">Logged By</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No matching entries found.
                    </td>
                  </tr>
                ) : (
                  filtered.slice(0, 150).map((entry) => {
                    const fmt = formats.find((f) => f.id === entry.testType);
                    const summary = Object.entries(entry.data || {})
                      .slice(0, 4)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' · ');
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-mono font-semibold text-slate-800 whitespace-nowrap tabular-nums">
                          {entry.date}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-brand-700">{entry.plant}</td>
                        <td className="px-3 py-2.5 font-medium text-slate-700">
                          {fmt ? fmt.title : entry.testType}
                        </td>
                        <td className="px-3 py-2.5 text-[11px] font-mono text-slate-600 max-w-xs truncate">
                          {summary}
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-slate-500">{entry.createdBy}</td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onEdit(entry)}
                            aria-label={`Edit entry ${entry.date} ${entry.plant}`}
                            className="inline-flex items-center gap-1 px-2 py-1 text-brand-700 hover:bg-brand-50 rounded-md font-semibold transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(entry)}
                            aria-label={`Delete entry ${entry.date} ${entry.plant}`}
                            className="inline-flex items-center gap-1 px-2 py-1 text-rose-600 hover:bg-rose-50 rounded-md font-semibold transition-colors ml-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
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
      </div>
    </div>
  );
}
