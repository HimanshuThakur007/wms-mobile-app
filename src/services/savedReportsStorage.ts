import { SafeStorage } from '../utils/storage';

export type SavedReportModule = 'packing' | 'container' | 'putaway';

export interface SavedReportItem {
  id: number;
  itemcode: string;
  itemname?: string;
  locationLabel: string;
  requestedQty: number;
  savedQty: number;
  department?: string;
  itemstatus: string;
}

export interface SavedScanReport {
  id: string;
  module: SavedReportModule;
  docNumber: string;
  departments: string[];
  savedAt: string;
  serverMessage?: string;
  totalLines: number;
  totalSavedUnits: number;
  totalRequestedUnits: number;
  items: SavedReportItem[];
}

const STORAGE_KEY_PREFIX = 'wms_saved_scan_reports_v1_';
const RETENTION_DAYS = 2;

function getStorageKey(module: SavedReportModule): string {
  return `${STORAGE_KEY_PREFIX}${module}`;
}

/**
 * Returns local midnight (00:00:00.000) for (today - (RETENTION_DAYS - 1)).
 * With RETENTION_DAYS = 2:
 *   On the 15th, keeps 14th & 15th; deletes 13th and older.
 *   On the 16th, keeps 15th & 16th; deletes 14th and older.
 */
function getRetentionCutoffMs(now: Date = new Date()): number {
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - (RETENTION_DAYS - 1)
  ).getTime();
}

function pruneExpiredReports(reports: SavedScanReport[]): SavedScanReport[] {
  const cutoffMs = getRetentionCutoffMs();
  return reports.filter((r) => {
    const savedTime = new Date(r.savedAt).getTime();
    return Number.isFinite(savedTime) && savedTime >= cutoffMs;
  });
}

export async function loadSavedScanReports(
  module: SavedReportModule
): Promise<SavedScanReport[]> {
  try {
    const raw = await SafeStorage.getItem(getStorageKey(module));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = pruneExpiredReports(parsed);
    if (valid.length !== parsed.length) {
      await SafeStorage.setItem(getStorageKey(module), JSON.stringify(valid));
    }
    return valid;
  } catch (err) {
    console.error(`[SavedReportsStorage] Failed to load reports for ${module}:`, err);
    return [];
  }
}

export async function saveModuleScanReport(
  report: Omit<SavedScanReport, 'id' | 'savedAt'>
): Promise<SavedScanReport> {
  const entry: SavedScanReport = {
    ...report,
    id: `${report.module}_${report.docNumber}_${Date.now()}`,
    savedAt: new Date().toISOString(),
  };

  try {
    const existing = await loadSavedScanReports(report.module);
    const updated = [entry, ...existing].slice(0, 50);
    await SafeStorage.setItem(getStorageKey(report.module), JSON.stringify(updated));
  } catch (err) {
    console.error(`[SavedReportsStorage] Failed to save report for ${report.module}:`, err);
  }

  return entry;
}

export async function deleteSavedScanReport(
  module: SavedReportModule,
  reportId: string
): Promise<SavedScanReport[]> {
  try {
    const existing = await loadSavedScanReports(module);
    const updated = existing.filter((r) => r.id !== reportId);
    await SafeStorage.setItem(getStorageKey(module), JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error(`[SavedReportsStorage] Failed to delete report ${reportId}:`, err);
    return [];
  }
}

export async function clearSavedScanReports(module: SavedReportModule): Promise<void> {
  try {
    await SafeStorage.removeItem(getStorageKey(module));
  } catch (err) {
    console.error(`[SavedReportsStorage] Failed to clear reports for ${module}:`, err);
  }
}
