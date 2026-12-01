import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { FormatField, TestFormat } from '../types/quality';

interface CustomFormatModalProps {
  open: boolean;
  customFormats: TestFormat[];
  onClose: () => void;
  onCreateFormat: (format: TestFormat) => Promise<void> | void;
  onDeleteFormat: (formatId: string) => void;
}

interface DraftField {
  label: string;
  type: 'number' | 'text';
  unit: string;
  metric: boolean;
}

export function CustomFormatModal({
  open,
  customFormats,
  onClose,
  onCreateFormat,
  onDeleteFormat,
}: CustomFormatModalProps) {
  const [name, setName] = useState('');
  const [isCode, setIsCode] = useState('');
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar');
  const [fields, setFields] = useState<DraftField[]>([
    { label: 'Sample / Grade', type: 'text', unit: '', metric: false },
    { label: 'Test Result', type: 'number', unit: 'MPa', metric: true },
  ]);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const addFieldRow = () => {
    if (fields.length >= 15) return;
    setFields((prev) => [...prev, { label: '', type: 'number', unit: '', metric: true }]);
  };

  const removeFieldRow = (idx: number) => {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateField = (idx: number, patch: Partial<DraftField>) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Please enter a test format name (at least 2 characters).');
      return;
    }

    const validFields: FormatField[] = fields
      .filter((f) => f.label.trim().length > 0)
      .map((f, idx) => ({
        key: `${f.label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${idx}`,
        label: f.label.trim(),
        type: f.type,
        unit: f.unit.trim(),
        metric: f.metric && f.type === 'number',
        labelField: idx === 0,
      }));

    if (validFields.length === 0) {
      setError('Please define at least one input column.');
      return;
    }

    const id = `custom_${Date.now()}`;
    const format: TestFormat = {
      id,
      title: trimmedName,
      sheetName: trimmedName.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 28) || id.slice(0, 28),
      section: 'custom',
      isCode: isCode.trim() || 'Custom Standard',
      chartType,
      fields: validFields,
      isCustom: true,
    };

    await onCreateFormat(format);
    setName('');
    setIsCode('');
    setChartType('bar');
    setFields([
      { label: 'Sample / Grade', type: 'text', unit: '', metric: false },
      { label: 'Test Result', type: 'number', unit: 'MPa', metric: true },
    ]);
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cf-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 id="cf-modal-title" className="text-base font-bold text-slate-900">
              Custom Quality Test Format Builder
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Define new IS or internal quality formats that appear in Daily Entry and on the Dashboard
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close custom format builder"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="cf-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Test Format Name
              </label>
              <input
                id="cf-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Cube Compressive Strength (28D)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label htmlFor="cf-iscode" className="block text-xs font-semibold text-slate-700 mb-1">
                IS Code / Category
              </label>
              <input
                id="cf-iscode"
                type="text"
                value={isCode}
                onChange={(e) => setIsCode(e.target.value)}
                placeholder="e.g., IS 516"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cf-chart-type" className="block text-xs font-semibold text-slate-700 mb-1">
              Dashboard Chart Type
            </label>
            <select
              id="cf-chart-type"
              value={chartType}
              onChange={(e) => setChartType(e.target.value as 'bar' | 'line' | 'pie')}
              className="w-full sm:w-1/2 px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="bar">Bar Chart</option>
              <option value="line">Line Trend Chart</option>
              <option value="pie">Donut / Pie Chart</option>
            </select>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Test Columns ({fields.length} / 15)</span>
              <button
                type="button"
                onClick={addFieldRow}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Field
              </button>
            </div>
            <div className="space-y-2">
              {fields.map((field, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-200"
                >
                  <input
                    type="text"
                    aria-label={`Field ${idx + 1} label`}
                    placeholder="Field Label"
                    value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    className="col-span-4 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md outline-none"
                  />
                  <select
                    aria-label={`Field ${idx + 1} type`}
                    value={field.type}
                    onChange={(e) => updateField(idx, { type: e.target.value as 'number' | 'text' })}
                    className="col-span-3 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md outline-none"
                  >
                    <option value="number">Number</option>
                    <option value="text">Text</option>
                  </select>
                  <input
                    type="text"
                    aria-label={`Field ${idx + 1} unit`}
                    placeholder="Unit"
                    value={field.unit}
                    onChange={(e) => updateField(idx, { unit: e.target.value })}
                    className="col-span-2 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md outline-none"
                  />
                  <label className="col-span-2 flex items-center gap-1 text-[11px] font-medium text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.metric}
                      onChange={(e) => updateField(idx, { metric: e.target.checked })}
                      className="rounded text-brand-600"
                    />
                    Chart
                  </label>
                  <button
                    type="button"
                    onClick={() => removeFieldRow(idx)}
                    aria-label={`Remove field ${idx + 1}`}
                    className="col-span-1 text-slate-400 hover:text-rose-600 flex justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {customFormats.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <h4 className="text-xs font-bold text-slate-700">Existing Custom Formats</h4>
              <div className="space-y-2">
                {customFormats.map((cf) => (
                  <div
                    key={cf.id}
                    className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-lg border border-slate-200 text-xs"
                  >
                    <div>
                      <strong className="text-slate-800">{cf.title}</strong>
                      <span className="text-slate-500 ml-2">
                        {cf.chartType} · {cf.fields.length} fields
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteFormat(cf.id)}
                      className="text-rose-600 font-semibold hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors"
            >
              Create Test Format
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
