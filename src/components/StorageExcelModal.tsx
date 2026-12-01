import {
  Database,
  Download,
  FileDown,
  FileSpreadsheet,
  FileUp,
  FolderSync,
  HardDrive,
  Upload,
  X,
} from 'lucide-react';

interface StorageExcelModalProps {
  open: boolean;
  localFileLinked: boolean;
  sampleCount: number;
  onClose: () => void;
  onLinkLocalFile: () => void;
  onDownloadJson: () => void;
  onImportJson: (file: File) => void;
  onExportExcel: () => void;
  onImportExcel: (file: File) => void;
  onLoadSample: () => void;
  onClearSample: () => void;
}

export function StorageExcelModal({
  open,
  localFileLinked,
  sampleCount,
  onClose,
  onLinkLocalFile,
  onDownloadJson,
  onImportJson,
  onExportExcel,
  onImportExcel,
  onLoadSample,
  onClearSample,
}: StorageExcelModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="storage-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 id="storage-modal-title" className="text-base font-bold text-slate-900">
              Storage, Backup & Excel Workbook Sync
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              20-sheet Concrete OEM Excel export/import, JSON snapshots & local system file sync
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close storage dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Excel Workbook */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Excel Workbook (.xlsx) — 20-Sheet Standard Format</span>
            </div>
            <p className="text-xs text-slate-600">
              Export all 20 IS quality test formats plus custom formats into a single multi-sheet workbook, or import entries from an existing Concrete OEM Excel sheet.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" />
                Export 20-Sheet Excel
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                <FileUp className="w-3.5 h-3.5" />
                Import Excel (.xlsx)
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportExcel(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Local JSON File Sync */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <HardDrive className="w-4 h-4 text-brand-600" aria-hidden="true" />
                <span>Local System Storage & JSON Backup</span>
              </div>
              <span className="text-xs font-medium text-slate-600">
                {localFileLinked ? 'Linked · Auto-Saving' : 'Not Linked'}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Link a local JSON database file on your computer for automatic backup writes, or download and restore JSON snapshots anytime.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onLinkLocalFile}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <FolderSync className="w-3.5 h-3.5" />
                Link Local File
              </button>
              <button
                type="button"
                onClick={onDownloadJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download JSON
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                Restore JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportJson(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Sample Format Dataset Controls */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Database className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>Multi-Month Sample Format Dataset</span>
              </div>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                {sampleCount} sample entries active
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Load 6 months of realistic entries across all 5 plants and 20 IS formats to preview every chart, or clear sample records without affecting your real entries.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onLoadSample}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                Load Sample Data
              </button>
              <button
                type="button"
                onClick={onClearSample}
                className="px-3.5 py-2 bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                Clear Sample Data Only
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
