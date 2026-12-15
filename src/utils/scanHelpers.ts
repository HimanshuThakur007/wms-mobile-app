import { ScanItem, ScanSummary } from '../types';

export interface SkuStat {
  totalPacked: number;
  requestedQty: number;
  rowCount: number;
}

export function parseBoxNumber(boxVal: string | number | undefined | null): number {
  if (boxVal === undefined || boxVal === null || boxVal === '') return 1;
  const str = String(boxVal).trim();
  const afterSlash = str.includes('/') ? str.split('/').pop() || str : str;
  const afterDash = afterSlash.includes('-') ? afterSlash.split('-').pop() || afterSlash : afterSlash;
  const num = parseInt(afterDash.replace(/\D/g, ''), 10);
  return !isNaN(num) && num >= 1 ? num : 1;
}

export function getMaxBoxNumber(items: ScanItem[], savedCurrentBox?: number | string | null): number {
  let maxBox = Math.max(1, Number(savedCurrentBox || 1) || 1);
  for (let i = 0; i < items.length; i++) {
    const raw = items[i]?.box_no;
    if (raw === undefined || raw === null || raw === '') continue;
    const num = parseBoxNumber(raw);
    if (num > maxBox) {
      maxBox = num;
    }
  }
  return maxBox;
}

export function getFormattedBoxNo(cleanDoc: string, group: string, boxNum: number): string {
  const seq = String(boxNum).padStart(2, '0');
  return `${cleanDoc}/${group}-${seq}`;
}

export function formatItemBoxNo(cleanDoc: string, group: string, boxVal: string | number | undefined | null): string {
  if (boxVal === undefined || boxVal === null || boxVal === '') {
    return `${cleanDoc}/${group}-01`;
  }
  const str = String(boxVal).trim();
  if (str.includes('/')) {
    const parts = str.split('/');
    const docPart = parts[0].replace(/^SCND-?/i, '').trim() || cleanDoc;
    return `${docPart}/${parts.slice(1).join('/')}`;
  }
  if (str.includes('-')) {
    return `${cleanDoc}/${str}`;
  }
  const num = str.replace(/\D/g, '');
  if (num) {
    const seq = String(parseInt(num, 10)).padStart(2, '0');
    return `${cleanDoc}/${group}-${seq}`;
  }
  return `${cleanDoc}/${group}-${str}`;
}

export function isItemRevised(
  item: ScanItem,
  revisedItemIds: Set<number>,
  skuStatsMap: Map<string, SkuStat>
): boolean {
  if (item.itemstatus === 'cancelled' || item.itemstatus === 'pending') return false;
  if (item.itemstatus === 'revised' || revisedItemIds.has(item.id)) return true;
  const skuKey = String(item.itemcode || '').trim().toLowerCase();
  const skuStats = skuStatsMap.get(skuKey);
  const requestedQty = Number(item.requested_quantity ?? (item as any).qty ?? 1) || 1;
  const packedQty = Number(item.packedqty ?? (item as any).packed_qty ?? 0);
  const totalSkuPacked = skuStats ? skuStats.totalPacked : packedQty;
  return totalSkuPacked !== requestedQty || Boolean(skuStats && skuStats.rowCount > 1);
}

export function calculateScanSummary(
  allScannedItems: ScanItem[],
  picklistItems: any[],
  revisedItemIds?: Set<number>,
  skuStatsMap?: Map<string, SkuStat>
): ScanSummary {
  const effectiveRevisedIds = revisedItemIds ?? new Set<number>();
  const effectiveSkuStats = skuStatsMap ?? calculateSkuStatsMap(allScannedItems);

  let cancelledCount = 0;
  let revisedCount = 0;
  let packedQty = 0;
  let activeRequestedSum = 0;
  const scannedCodeSet = new Set<string>();

  for (let i = 0; i < allScannedItems.length; i++) {
    const it = allScannedItems[i];
    const status = it.itemstatus;
    if (status === 'cancelled') {
      cancelledCount++;
    } else {
      if (isItemRevised(it, effectiveRevisedIds, effectiveSkuStats)) {
        revisedCount++;
      }
      packedQty += Number(it.packedqty || 0);
      activeRequestedSum += Number(it.requested_quantity || 1);
      const code = String(it.itemcode || (it as any).item || '').trim().toLowerCase();
      if (code) {
        scannedCodeSet.add(code);
      }
    }
  }

  const scannedItemsCount = scannedCodeSet.size;

  const totalItems =
    picklistItems.length > 0
      ? picklistItems.length
      : scannedItemsCount;

  let requestedQty = 0;
  if (picklistItems.length > 0) {
    for (let i = 0; i < picklistItems.length; i++) {
      const it = picklistItems[i];
      requestedQty += Number(it.qty ?? it.requested_quantity ?? 1);
    }
  } else {
    requestedQty = activeRequestedSum;
  }

  const pendingItems =
    picklistItems.length > 0
      ? picklistItems.reduce((count, pi) => {
          const code = String(pi.itemcode || pi.item || '').trim().toLowerCase();
          return !code || !scannedCodeSet.has(code) ? count + 1 : count;
        }, 0)
      : 0;

  return {
    total_items: totalItems,
    scanned_items: scannedItemsCount,
    packed_qty: packedQty,
    requested_qty: requestedQty,
    pending_items: pendingItems,
    revised_items: revisedCount,
    cancelled_items: cancelledCount,
  };
}

/**
 * Returns picklist items that do not have a non-cancelled scanned entry.
 */
export function getPendingPicklistItems<T extends { itemcode?: string; item?: string }>(
  allScannedItems: ScanItem[],
  picklistItems: T[]
): T[] {
  if (!picklistItems || picklistItems.length === 0) return [];
  const activeScannedCodes = new Set<string>();
  for (let i = 0; i < allScannedItems.length; i++) {
    const it = allScannedItems[i];
    if (it.itemstatus === 'cancelled') continue;
    const code = String(it.itemcode || (it as any).item || '').trim().toLowerCase();
    if (code) activeScannedCodes.add(code);
  }
  return picklistItems.filter((pi) => {
    const code = String(pi.itemcode || pi.item || '').trim().toLowerCase();
    return !code || !activeScannedCodes.has(code);
  });
}

export function calculateSkuStatsMap(allScannedItems: ScanItem[]): Map<string, SkuStat> {
  const map = new Map<string, SkuStat>();

  allScannedItems.forEach((it) => {
    if (it.itemstatus === 'cancelled') return;
    const code = String(it.itemcode || '').trim().toLowerCase();
    const prev = map.get(code) || {
      totalPacked: 0,
      requestedQty: Number(it.requested_quantity || 0),
      rowCount: 0,
    };
    prev.totalPacked += Number(it.packedqty || 0);
    prev.requestedQty = Math.max(prev.requestedQty, Number(it.requested_quantity || 0));
    prev.rowCount += 1;
    map.set(code, prev);
  });

  return map;
}

export function calculateCumulativePackedMap(allScannedItems: ScanItem[]): Map<any, number> {
  const map = new Map<any, number>();
  const runningTotals = new Map<string, number>();

  for (let i = allScannedItems.length - 1; i >= 0; i--) {
    const item = allScannedItems[i];
    if (item.itemstatus === 'cancelled') {
      map.set(item, 0);
      continue;
    }

    const skuKey = String(item.itemcode || '').trim().toLowerCase();
    const packed = Number(item.packedqty ?? (item as any).packed_qty ?? 0);
    const prev = runningTotals.get(skuKey) || 0;
    const currentTotal = prev + packed;
    runningTotals.set(skuKey, currentTotal);

    map.set(item, currentTotal);
  }

  return map;
}

export function getStatusBadge(status: string, colors: any, t: (str: string) => string) {
  if (status === 'revised') {
    return { label: t('REVISED'), color: colors.violet, bg: colors.violetMuted, border: colors.violet };
  }
  if (status === 'cancelled') {
    return { label: t('CANCELLED'), color: colors.red, bg: colors.redMuted, border: colors.red };
  }
  return { label: t('SCANNED'), color: colors.amber, bg: colors.amberMuted, border: colors.amber };
}

export function getReportItems(
  allScannedItems: ScanItem[],
  picklistItems: any[],
  reportFilter: 'total' | 'scanned' | 'revised' | 'cancelled' | 'pending',
  revisedItemIds: Set<number>,
  skuStatsMap: Map<string, SkuStat>
): ScanItem[] {
  if (reportFilter === 'cancelled') {
    return allScannedItems.filter((item) => item.itemstatus === 'cancelled');
  }
  if (reportFilter === 'revised') {
    return allScannedItems.filter((item) => isItemRevised(item, revisedItemIds, skuStatsMap));
  }
  if (reportFilter === 'scanned') {
    return allScannedItems.filter(
      (item) => item.itemstatus !== 'cancelled' && !isItemRevised(item, revisedItemIds, skuStatsMap)
    );
  }

  const activeBySku = new Map<string, ScanItem>();
  for (let i = 0; i < allScannedItems.length; i++) {
    const item = allScannedItems[i];
    if (item.itemstatus === 'cancelled') continue;
    const skuKey = String(item.itemcode || '').trim().toLowerCase();
    if (!skuKey) continue;
    if (!activeBySku.has(skuKey)) {
      const skuStats = skuStatsMap.get(skuKey);
      const totalPacked = skuStats ? skuStats.totalPacked : Number(item.packedqty ?? (item as any).packed_qty ?? 0);
      activeBySku.set(skuKey, {
        ...item,
        packedqty: totalPacked,
        itemstatus: isItemRevised(item, revisedItemIds, skuStatsMap) ? 'revised' : (item.itemstatus || 'scanned'),
      });
    }
  }

  if (reportFilter === 'total') {
    if (picklistItems.length > 0) {
      return picklistItems.map((it, idx) => {
        const code = String(it.itemcode || it.item || '').trim();
        const skuKey = code.toLowerCase();
        const existing = activeBySku.get(skuKey);
        if (existing) {
          return {
            ...existing,
            department: it.department || existing.department || '',
            requested_quantity: Number(it.qty ?? it.requested_quantity ?? existing.requested_quantity ?? 1),
          };
        }
        return {
          id: -1000 - idx,
          itemcode: code,
          box_no: '—',
          department: it.department || '',
          requested_quantity: Number(it.qty ?? it.requested_quantity ?? 1),
          packedqty: 0,
          itemstatus: 'pending',
        } as ScanItem;
      });
    }
    return Array.from(activeBySku.values());
  }

  const pendingItems = picklistItems
    .filter((it) => !activeBySku.has(String(it.itemcode || it.item || '').trim().toLowerCase()))
    .map((it, idx) => ({
      id: -1000 - idx,
      itemcode: it.itemcode || it.item || '',
      box_no: '—',
      department: it.department || '',
      requested_quantity: Number(it.qty ?? it.requested_quantity ?? 1),
      packedqty: 0,
      itemstatus: 'pending',
    } as ScanItem));

  return pendingItems;
}
