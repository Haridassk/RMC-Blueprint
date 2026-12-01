import { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import { PLANTS } from '../data/formats';
import type { PlantFilter, PlantName, QcEntry, TestFormat } from '../types/quality';
import { validateEntryInput } from '../utils/analytics';

interface EntryModalProps {
  open: boolean;
  formats: TestFormat[];
  editingEntry: QcEntry | null;
  presetFormatId: string | null;
  presetValues: Record<string, string>;
  lockedPlant: PlantFilter;
  defaultPlant: PlantName;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    date: string;
    plant: PlantName;
    testType: string;
    data: Record<string, string | number>;
  }) => Promise<void> | void;
}

export function EntryModal({
  open,
  formats,
  editingEntry,
  presetFormatId,
  presetValues,
  lockedPlant,
  defaultPlant,
  onClose,
  onSave,
}: EntryModalProps) {
  const [date, setDate] = useState('2026-11-30');
  const [plant, setPlant] = useState<PlantName>(defaultPlant);
  const [testType, setTestType] = useState<string>(formats[0]?.id || 'production');
  const [formData, setFormData] = useState<Record<string, string | number>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEntry) {
      setDate(editingEntry.date);
      setPlant(editingEntry.plant);
      setTestType(editingEntry.testType);
      setFormData({ ...editingEntry.data });
    } else {
      setDate(new Date().toISOString().slice(0, 10));
      setPlant(lockedPlant !== 'All' ? lockedPlant : defaultPlant);
      const nextFormatId = presetFormatId || formats[0]?.id || 'production';
      setTestType(nextFormatId);
      const fmt = formats.find((f) => f.id === nextFormatId);
      const initData: Record<string, string | number> = {};
      fmt?.fields.forEach((f) => {
        if (presetValues[f.key] !== undefined) {
          initData[f.key] = presetValues[f.key];
        } else if (f.type === 'select' && f.options?.length) {
          initData[f.key] = f.options[0];
        } else {
          initData[f.key] = '';
        }
      });
      setFormData(initData);
    }
  }, [open, editingEntry, presetFormatId, presetValues, lockedPlant, defaultPlant, formats]);

  if (!open) return null;

  const activeFormat = formats.find((f) => f.id === testType);

  const handleFormatChange = (newFmtId: string) => {
    setTestType(newFmtId);
    setError(null);
    const fmt = formats.find((f) => f.id === newFmtId);
    const nextData: Record<string, string | number> = {};
    fmt?.fields.forEach((f) => {
      nextData[f.key] = f.type === 'select' && f.options?.length ? f.options[0] : '';
    });
    setFormData(nextData);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedData: Record<string, string | number> = {};
    activeFormat?.fields.forEach((f) => {
      const raw = formData[f.key];
      if (f.type === 'number' && raw !== '' && raw !== undefined) {
        cleanedData[f.key] = Number(raw);
      } else if (raw !== undefined) {
        cleanedData[f.key] = String(raw).trim();
      }
    });

    const validation = validateEntryInput(date, plant, activeFormat, cleanedData);
    if (!validation.valid) {
      setError(validation.error || 'Please check the entry fields.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: editingEntry?.id,
        date,
        plant,
        testType,
        data: cleanedData,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 id="entry-modal-title" className="text-base font-bold text-slate-900">
              {editingEntry ? 'Edit Quality Entry' : 'New Daily Quality Entry'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Recalculates performance trends, incident counts, and IS 383 grading curves automatically
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close entry dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div>
              <label htmlFor="entry-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Entry Date
              </label>
              <input
                id="entry-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              />
            </div>

            <div>
              <label htmlFor="entry-plant" className="block text-xs font-semibold text-slate-700 mb-1">
                Plant Location
              </label>
              <select
                id="entry-plant"
                value={plant}
                disabled={lockedPlant !== 'All'}
                onChange={(e) => setPlant(e.target.value as PlantName)}
                className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-slate-100"
              >
                {PLANTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="entry-format" className="block text-xs font-semibold text-slate-700 mb-1">
                Test Format
              </label>
              <select
                id="entry-format"
                value={testType}
                disabled={Boolean(editingEntry)}
                onChange={(e) => handleFormatChange(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-slate-100"
              >
                {formats.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeFormat?.fields.map((field) => {
              const inputId = `field-${field.key}`;
              const value = formData[field.key] ?? '';
              return (
                <div key={field.key}>
                  <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700 mb-1">
                    {field.label}
                    {field.unit && !field.label.includes(field.unit) ? (
                      <span className="text-slate-400 font-normal"> ({field.unit})</span>
                    ) : null}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      id={inputId}
                      value={String(value)}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                    >
                      {field.options?.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={inputId}
                      type={field.type === 'number' ? 'number' : 'text'}
                      step={field.step || 'any'}
                      value={String(value)}
                      placeholder={`Enter ${field.label}`}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none font-mono"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : editingEntry ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
