import * as XLSX from 'xlsx';
import { PLANTS } from '../data/formats';
import type { PlantFilter, PlantName, QcEntry, TestFormat } from '../types/quality';

export function exportWorkbookToExcel(
  entries: QcEntry[],
  formats: TestFormat[],
  filenamePrefix = 'Concrete_OEM_Quality_Report'
): void {
  const wb = XLSX.utils.book_new();

  formats.forEach((fmt) => {
    const rows = entries
      .filter((e) => e.testType === fmt.id)
      .map((e) => {
        const flat: Record<string, string | number> = {
          Date: e.date,
          Month: e.month,
          Plant: e.plant,
        };
        fmt.fields.forEach((f) => {
          flat[f.label] = e.data?.[f.key] ?? '';
        });
        flat.LoggedBy = e.createdBy || '';
        return flat;
      });

    const headerRow = ['Date', 'Month', 'Plant', ...fmt.fields.map((f) => f.label), 'LoggedBy'];
    const ws = rows.length
      ? XLSX.utils.json_to_sheet(rows, { header: headerRow })
      : XLSX.utils.aoa_to_sheet([headerRow]);
    XLSX.utils.book_append_sheet(wb, ws, (fmt.sheetName || fmt.id).slice(0, 31));
  });

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filenamePrefix}_${stamp}.xlsx`);
}

export function parseWorkbookFromExcel(
  buffer: ArrayBuffer,
  formats: TestFormat[],
  defaultPlant: PlantFilter,
  userEmail: string
): Omit<QcEntry, 'id'>[] {
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const parsed: Omit<QcEntry, 'id'>[] = [];
  const fallbackPlant: PlantName = defaultPlant !== 'All' ? defaultPlant : PLANTS[0];

  for (const sheetName of wb.SheetNames) {
    const matchedFmt = formats.find(
      (f) =>
        f.sheetName.toLowerCase() === sheetName.toLowerCase() ||
        sheetName.toLowerCase().includes(f.id.toLowerCase()) ||
        f.title.toLowerCase().includes(sheetName.toLowerCase())
    );
    if (!matchedFmt) continue;

    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName]);
    for (const row of jsonRows) {
      const rawDate = String(row.Date || row.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
      const dateVal = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : new Date().toISOString().slice(0, 10);
      const rawPlant = String(row.Plant || row.plant || '');
      const plantVal: PlantName = PLANTS.includes(rawPlant as PlantName)
        ? (rawPlant as PlantName)
        : fallbackPlant;

      const dataObj: Record<string, string | number> = {};
      matchedFmt.fields.forEach((f) => {
        const raw = row[f.label] ?? row[f.key] ?? '';
        if (f.type === 'number' && raw !== '' && !Number.isNaN(Number(raw))) {
          dataObj[f.key] = Number(raw);
        } else {
          dataObj[f.key] = String(raw);
        }
      });

      parsed.push({
        date: dateVal,
        month: dateVal.slice(0, 7),
        plant: plantVal,
        testType: matchedFmt.id,
        data: dataObj,
        createdBy: userEmail,
        updatedAt: new Date().toISOString(),
        isSample: false,
      });
    }
  }

  return parsed;
}

export function downloadJsonFile(payload: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
