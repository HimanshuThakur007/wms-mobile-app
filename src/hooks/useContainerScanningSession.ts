import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Alert, AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { ScanItem, DuplicateEntry } from '../types';
import {
  findItem,
  fetchAndCacheScanningData,
  submitScan,
  saveScan,
  cancelScan,
} from '../services/api';
import {
  loadScanningDataFromStorage,
  LocalScanningItem,
  saveInProgressScannedItems,
  loadInProgressScannedItems,
  clearInProgressScannedItems,
} from '../services/localScanningCache';
import { saveModuleScanReport } from '../services/savedReportsStorage';
import {
  getFormattedBoxNo,
  formatItemBoxNo,
  calculateScanSummary,
  calculateSkuStatsMap,
  getReportItems,
  getPendingPicklistItems,
  getMaxBoxNumber,
  parseBoxNumber,
} from '../utils/scanHelpers';
import { useLanguage } from '../context/LanguageContext';
import { speakQuantityInHindi } from '../utils/hindiSpeech';

interface UseContainerScanningSessionOptions {
  documentNumber: string;
  organizationName: string;
  departments: string[];
  userId: number;
  userGroup: string;
}

export function useContainerScanningSession({
  documentNumber,
  organizationName,
  departments,
  userId,
  userGroup,
}: UseContainerScanningSessionOptions) {
  const router = useRouter();
  const { t, isHindi } = useLanguage();

  const [currentPallet, setCurrentPallet] = useState(1);
  const [allScannedItems, setAllScannedItems] = useState<ScanItem[]>([]);
  const [picklistItems, setPicklistItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isApiLoading, setIsApiLoading] = useState(false);
  const [apiLoadingText, setApiLoadingText] = useState('');
  const [showAllCartItems, setShowAllCartItems] = useState(false);

  // Modals state
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [cancelRemarks, setCancelRemarks] = useState('');

  const [editQtyVisible, setEditQtyVisible] = useState(false);
  const [editQtyId, setEditQtyId] = useState<number | null>(null);
  const [editQtyItem, setEditQtyItem] = useState<ScanItem | null>(null);
  const [editQtyValue, setEditQtyValue] = useState('');

  // Edit Box / Tier No. Modal
  const [editBoxVisible, setEditBoxVisible] = useState(false);
  const [editBoxId, setEditBoxId] = useState<number | null>(null);
  const [editBoxItem, setEditBoxItem] = useState<ScanItem | null>(null);
  const [editBoxValue, setEditBoxValue] = useState('');
  const [revisedItemIds, setRevisedItemIds] = useState<Set<number>>(new Set());

  const [duplicateVisible, setDuplicateVisible] = useState(false);
  const [duplicateItem, setDuplicateItem] = useState<{
    itemcode: string;
    doc_no: string;
    box_no: string;
    department: string;
    requested_quantity: number;
    already_packed: number;
    balance_qty: number;
    items: DuplicateEntry[];
  } | null>(null);
  const [duplicateQty, setDuplicateQty] = useState('');
  const [duplicateSaving, setDuplicateSaving] = useState(false);

  // Pending Items Modal
  const [pendingModalVisible, setPendingModalVisible] = useState(false);
  const [pendingItemsList, setPendingItemsList] = useState<LocalScanningItem[]>([]);
  const [pendingCountDisplay, setPendingCountDisplay] = useState(0);

  // Container Report Modal
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportFilter, setReportFilter] = useState<'total' | 'scanned' | 'revised' | 'cancelled' | 'pending'>('scanned');

  const isRestoringSessionRef = useRef(true);

  const cleanDoc = useMemo(
    () => String(documentNumber || '').replace(/^SCND-?/i, '').trim() || '1000',
    [documentNumber]
  );
  const group = useMemo(() => String(userGroup || 'B').trim() || 'B', [userGroup]);

  const getFormattedBoxNoStr = useCallback(
    (boxNum: number) => getFormattedBoxNo(cleanDoc, group, boxNum),
    [cleanDoc, group]
  );

  const formatItemBoxNoStr = useCallback(
    (boxVal: any) => formatItemBoxNo(cleanDoc, group, boxVal),
    [cleanDoc, group]
  );

  const loadInitialSessionAndPicklist = useCallback(async () => {
    if (!documentNumber) return;
    try {
      setLoading(true);
      isRestoringSessionRef.current = true;

      // 1. Load picklist cache (CT_api scope)
      let picklist = await loadScanningDataFromStorage(documentNumber, 'ct');
      if (!picklist || picklist.length === 0) {
        const fetched = await fetchAndCacheScanningData(documentNumber, 'ct', departments);
        if (fetched && Array.isArray(fetched.items)) {
          picklist = fetched.items;
        }
      }
      if (picklist && Array.isArray(picklist)) {
        setPicklistItems(picklist);
      }

      // 2. Restore saved in-progress session (CT_api scope)
      const savedSession = await loadInProgressScannedItems(documentNumber, 'ct');
      if (savedSession && Array.isArray(savedSession.items) && savedSession.items.length > 0) {
        setAllScannedItems(savedSession.items);
        setCurrentPallet(getMaxBoxNumber(savedSession.items, savedSession.currentBox));
        const revisedIds = new Set<number>();
        savedSession.items.forEach((it) => {
          if (it.itemstatus === 'revised' && it.id) {
            revisedIds.add(it.id);
          }
        });
        setRevisedItemIds(revisedIds);
      }
    } catch (err) {
      console.log('LOAD SESSION / PICKLIST ERROR:', err);
    } finally {
      setLoading(false);
      setTimeout(() => {
        isRestoringSessionRef.current = false;
      }, 300);
    }
  }, [documentNumber]);

  useEffect(() => {
    loadInitialSessionAndPicklist();
  }, [loadInitialSessionAndPicklist]);

  const latestCartRef = useRef({ items: allScannedItems, pallet: currentPallet, doc: documentNumber });
  latestCartRef.current = { items: allScannedItems, pallet: currentPallet, doc: documentNumber };

  // Auto-save in-progress scanned items locally whenever cart changes
  useEffect(() => {
    if (isRestoringSessionRef.current) return;
    if (!documentNumber) return;

    const timer = setTimeout(() => {
      saveInProgressScannedItems(documentNumber, allScannedItems, currentPallet, 'ct');
    }, 600);

    return () => clearTimeout(timer);
  }, [allScannedItems, currentPallet, documentNumber]);

  useEffect(() => {
    const flushPendingSave = () => {
      if (isRestoringSessionRef.current) return;
      const { doc, items, pallet } = latestCartRef.current;
      if (!doc) return;
      saveInProgressScannedItems(doc, items, pallet, 'ct');
    };

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        flushPendingSave();
      }
    });

    return () => {
      sub.remove();
      flushPendingSave();
    };
  }, []);

  // Derived Summary & Stats
  const scopedPicklistItems = useMemo(() => {
    if (!departments || departments.length === 0) return picklistItems;
    const allowed = new Set(departments.map((d) => d.trim().toLowerCase()).filter(Boolean));
    if (allowed.size === 0) return picklistItems;
    return picklistItems.filter((pi) => {
      const dept = String(pi.department || '').trim().toLowerCase();
      return allowed.has(dept);
    });
  }, [picklistItems, departments]);

  const skuStatsMap = useMemo(
    () => calculateSkuStatsMap(allScannedItems),
    [allScannedItems]
  );

  const summary = useMemo(
    () => calculateScanSummary(allScannedItems, scopedPicklistItems, revisedItemIds, skuStatsMap),
    [allScannedItems, scopedPicklistItems, revisedItemIds, skuStatsMap]
  );

  const reportItems = useMemo(
    () =>
      reportModalVisible
        ? getReportItems(allScannedItems, scopedPicklistItems, reportFilter, revisedItemIds, skuStatsMap)
        : [],
    [reportModalVisible, allScannedItems, scopedPicklistItems, reportFilter, revisedItemIds, skuStatsMap]
  );

  const progressPct = useMemo(() => {
    if (summary.requested_qty > 0) {
      return Math.min(100, Math.round((summary.packed_qty / summary.requested_qty) * 100));
    }
    if (summary.total_items > 0) {
      return Math.min(100, Math.round((summary.scanned_items / summary.total_items) * 100));
    }
    return 0;
  }, [summary]);

  const handleProcessBarcode = useCallback(
    async (trimmedCode: string) => {
      const cleanScanned = trimmedCode.toLowerCase();
      const matchedPicklist = picklistItems.find((pi) => {
        const ids = [
          pi.itemcode,
          pi.item,
          pi.barcode,
          pi.sku,
          (pi as any).item_code,
          (pi as any).ean,
          (pi as any).upc,
        ].filter(Boolean);
        return ids.some((c) => String(c).trim().toLowerCase() === cleanScanned);
      });

      let item: any = null;
      if (matchedPicklist) {
        item = {
          item: matchedPicklist.itemcode || matchedPicklist.item,
          itemcode: matchedPicklist.itemcode || matchedPicklist.item,
          requested_quantity: Number(matchedPicklist.qty ?? matchedPicklist.requested_quantity ?? 1),
          department: matchedPicklist.department || (departments[0] || 'Container'),
          document_number: documentNumber,
          organization_name: organizationName,
        };
      } else {
        setIsApiLoading(true);
        setApiLoadingText(t('Validating Barcode...', 'Validating Barcode...'));
        try {
          const findRes = await findItem(documentNumber, trimmedCode, 'ct');
          if (!findRes || findRes.status !== true) {
            Alert.alert(
              t('Item Not Found'),
              isHindi
                ? `दस्तावेज़ ${documentNumber} के लिए आइटम '${trimmedCode}' नहीं मिला।`
                : findRes?.message || `Item '${trimmedCode}' not found for document ${documentNumber}.`
            );
            return;
          }
          item = findRes.data;
        } finally {
          setIsApiLoading(false);
        }
      }
      const department = item.department || (departments[0] || 'Container');
      const boxNo = getFormattedBoxNoStr(currentPallet);
      const requestedQty = Number(item.requested_quantity || item.qty || 1);
      const initialPackedQty =
        item.packedqty !== undefined && item.packedqty !== null
          ? Number(item.packedqty)
          : item.packed_qty !== undefined && item.packed_qty !== null
          ? Number(item.packed_qty)
          : requestedQty;
      const targetItemCode = item.item || item.itemcode || trimmedCode;
      const matchKeys = new Set(
        [
          trimmedCode.trim().toLowerCase(),
          String(targetItemCode || '').trim().toLowerCase(),
          String(item.item || '').trim().toLowerCase(),
          String(item.itemcode || '').trim().toLowerCase(),
          String(item.barcode || '').trim().toLowerCase(),
        ].filter(Boolean)
      );

      // Check duplicate
      const existingRows = allScannedItems.filter(
        (it) =>
          matchKeys.has(String(it.itemcode || '').trim().toLowerCase()) &&
          it.itemstatus !== 'cancelled'
      );

      if (existingRows.length > 0) {
        const dupReqQty = Number(item.requested_quantity || existingRows[0].requested_quantity || requestedQty || 1);
        const alreadyPacked = existingRows.reduce((sum, it) => sum + Number(it.packedqty || 0), 0);
        const balanceQty = Math.max(0, dupReqQty - alreadyPacked);

        setDuplicateItem({
          itemcode: targetItemCode,
          doc_no: documentNumber,
          box_no: boxNo,
          department,
          requested_quantity: dupReqQty,
          already_packed: alreadyPacked,
          balance_qty: balanceQty,
          items: existingRows.map((it) => ({
            id: Number(it.id || 0),
            doc_no: documentNumber,
            itemcode: it.itemcode,
            box_no: formatItemBoxNoStr(it.box_no),
            packedqty: Number(it.packedqty || 0),
            requested_quantity: Number(it.requested_quantity || dupReqQty),
            department: it.department || department,
            itemstatus: it.itemstatus || 'scanned',
            scanned_on: it.scanned_on || new Date().toISOString(),
            username: '',
          })),
        });

        setDuplicateQty(balanceQty > 0 ? String(Math.floor(balanceQty)) : '1');
        setDuplicateVisible(true);
        return;
      }

      // Add item directly to local scanned list
      const newItem: ScanItem = {
        id: Date.now(),
        userid: userId,
        doc_no: documentNumber,
        organization_name: item.organization_name || organizationName,
        itemcode: targetItemCode,
        box_no: boxNo,
        packedqty: initialPackedQty,
        requested_quantity: requestedQty,
        department,
        remarks: '',
        itemstatus: 'scanned',
        scanned_on: new Date().toISOString(),
        inv_status: '',
        submitted_on: null,
      };

      setAllScannedItems((prev) => [newItem, ...prev]);
      speakQuantityInHindi(initialPackedQty);
    },
    [
      picklistItems,
      documentNumber,
      departments,
      getFormattedBoxNoStr,
      currentPallet,
      allScannedItems,
      organizationName,
      userId,
      formatItemBoxNoStr,
      t,
      isHindi,
    ]
  );

  const handleDuplicateInsert = useCallback(() => {
    if (!duplicateItem) return;
    const qty = parseInt(duplicateQty, 10);
    if (isNaN(qty) || qty < 1) {
      Alert.alert(t('Invalid Quantity'), t('Please enter a valid quantity.'));
      return;
    }

    const newRow: ScanItem = {
      id: Date.now(),
      userid: userId,
      doc_no: duplicateItem.doc_no,
      organization_name: organizationName,
      itemcode: duplicateItem.itemcode,
      box_no: duplicateItem.box_no,
      packedqty: qty,
      requested_quantity: duplicateItem.requested_quantity,
      department: duplicateItem.department,
      remarks: '',
      itemstatus: 'revised',
      scanned_on: new Date().toISOString(),
      inv_status: '',
      submitted_on: null,
    };

    setRevisedItemIds((prev) => new Set(prev).add(newRow.id));
    setAllScannedItems((prev) => [newRow, ...prev]);
    speakQuantityInHindi(qty);

    setDuplicateVisible(false);
    setDuplicateItem(null);
    setDuplicateQty('');
  }, [duplicateItem, duplicateQty, userId, organizationName]);

  const openCancelModal = useCallback((id: number) => {
    setCancelId(id);
    setCancelRemarks('');
    setCancelModalVisible(true);
  }, []);

  const handleCancelItem = useCallback(() => {
    if (!cancelId || !cancelRemarks.trim()) return;

    setAllScannedItems((prev) =>
      prev.map((it) =>
        it.id === cancelId
          ? { ...it, itemstatus: 'cancelled', remarks: cancelRemarks.trim() }
          : it
      )
    );

    setCancelModalVisible(false);
    setCancelId(null);
    setCancelRemarks('');
  }, [cancelId, cancelRemarks]);

  const openEditQtyModal = useCallback((item: ScanItem) => {
    setEditQtyItem(item);
    setEditQtyId(item.id);
    setEditQtyValue(String(Math.floor(item.packedqty)));
    setEditQtyVisible(true);
  }, []);

  const handleUpdatePackedQty = useCallback(() => {
    if (!editQtyId) return;
    const qty = parseInt(editQtyValue, 10);
    if (isNaN(qty) || qty < 1) return;

    const currentTargetId = editQtyId;
    setRevisedItemIds((prev) => new Set(prev).add(currentTargetId));

    setAllScannedItems((prev) =>
      prev.map((it) =>
        it.id === currentTargetId
          ? { ...it, packedqty: qty, itemstatus: 'revised' }
          : it
      )
    );
    speakQuantityInHindi(qty);

    setEditQtyVisible(false);
    setEditQtyItem(null);
    setEditQtyId(null);
    setEditQtyValue('');
  }, [editQtyId, editQtyValue]);

  const openEditBoxModal = useCallback((item: ScanItem) => {
    setEditBoxItem(item);
    setEditBoxId(item.id);
    setEditBoxValue(String(parseBoxNumber(item.box_no)));
    setEditBoxVisible(true);
  }, []);

  const handleUpdateBoxNo = useCallback(() => {
    if (!editBoxId) return;
    const boxNum = parseInt(editBoxValue, 10);
    if (isNaN(boxNum) || boxNum < 1) {
      Alert.alert('Invalid Box No.', 'Please enter a valid box number (minimum 1).');
      return;
    }

    const formattedBox = getFormattedBoxNoStr(boxNum);
    const currentTargetId = editBoxId;

    setAllScannedItems((prev) =>
      prev.map((it) =>
        it.id === currentTargetId ? { ...it, box_no: formattedBox } : it
      )
    );

    setEditBoxVisible(false);
    setEditBoxItem(null);
    setEditBoxId(null);
    setEditBoxValue('');
  }, [editBoxId, editBoxValue, getFormattedBoxNoStr]);

  const saveAllCartItemsToServer = useCallback(
    async (itemsToSave: ScanItem[]) => {
      for (const it of itemsToSave) {
        try {
          const isCancelled = it.itemstatus === 'cancelled';
          const saveRes = await saveScan(
            {
              userId,
              docNo: it.doc_no || documentNumber,
              organizationName: it.organization_name || organizationName,
              itemCode: it.itemcode,
              requestedQty: Number(it.requested_quantity || 1),
              packedQty: Number(it.packedqty || 0),
              department: it.department || (departments[0] || 'Container'),
              boxNo: it.box_no || getFormattedBoxNoStr(currentPallet),
              forceInsert: true,
            },
            'ct',
          );

          if (isCancelled) {
            const savedId = Number(saveRes?.data?.id || saveRes?.id || 0);
            if (savedId) {
              await cancelScan(savedId, it.remarks || 'Cancelled by user', 'ct');
            }
          }
        } catch (e) {
          console.warn('Error saving container item line to server during final batch submit:', e);
        }
      }
    },
    [userId, documentNumber, organizationName, departments, getFormattedBoxNoStr, currentPallet]
  );

  const executeSubmitScan = useCallback(async () => {
    const remainingPending = getPendingPicklistItems(allScannedItems, scopedPicklistItems);

    if (remainingPending.length > 0) {
      Alert.alert(
        t('Pending Items Found'),
        isHindi
          ? `सबमिट करने से पहले कृपया सभी ${remainingPending.length} पेंडिंग आइटम को स्कैन करें या 'Mark Pending 0' दबाएं।`
          : `Please scan all ${remainingPending.length} pending items or mark them as 0 before submitting.`
      );
      return;
    }

    try {
      setSubmitting(true);
      await saveAllCartItemsToServer(allScannedItems);

      const deptsToSubmit =
        departments.length > 0
          ? departments
          : Array.from(
              new Set(
                allScannedItems
                  .map((i) => i.department)
                  .filter(Boolean)
              )
            );

      const res = await submitScan(documentNumber, deptsToSubmit, 'ct');
      if (res?.status === true) {
        const activeRows = allScannedItems.filter((it) => it.itemstatus !== 'cancelled');
        await saveModuleScanReport({
          module: 'container',
          docNumber: documentNumber,
          departments: deptsToSubmit,
          serverMessage: res?.message,
          totalLines: activeRows.length,
          totalSavedUnits: activeRows.reduce((sum, it) => sum + Number(it.packedqty || 0), 0),
          totalRequestedUnits: scopedPicklistItems.reduce(
            (sum, it) => sum + (Number(it.requested_quantity ?? it.qty ?? 0) || 0),
            0
          ),
          items: allScannedItems.map((it) => ({
            id: it.id,
            itemcode: it.itemcode,
            itemname: (it as any).itemname || (it as any).description,
            locationLabel: formatItemBoxNoStr(it.box_no),
            requestedQty: Number(it.requested_quantity ?? (it as any).qty ?? 1) || 1,
            savedQty: Number(it.packedqty ?? (it as any).packed_qty ?? 0),
            department: it.department,
            itemstatus: it.itemstatus || 'scanned',
          })),
        });
        await clearInProgressScannedItems(documentNumber, 'ct');
        setPendingModalVisible(false);
        Alert.alert(
          t('Batch Submitted'),
          res?.message || `Container loading batch for ${documentNumber} submitted successfully!`,
          [
            {
              text: t('Return to Hub'),
              onPress: () => {
                router.replace({
                  pathname: '/(tabs)/packing/container-registration',
                  params: { refresh: String(Date.now()) },
                });
              },
            },
          ]
        );
      } else {
        Alert.alert(t('Submit Failed'), res?.message || t('Failed to submit container loading batch.'));
      }
    } catch (err: any) {
      Alert.alert(t('Submit Error'), err?.message || t('Error submitting container loading batch.'));
    } finally {
      setSubmitting(false);
    }
  }, [saveAllCartItemsToServer, allScannedItems, scopedPicklistItems, departments, documentNumber, t, isHindi, router]);

  const handleOpenPendingCheck = useCallback(() => {
    try {
      const remainingPending = getPendingPicklistItems(allScannedItems, scopedPicklistItems);

      if (remainingPending.length > 0) {
        setPendingItemsList(remainingPending);
        setPendingCountDisplay(remainingPending.length);
        setPendingModalVisible(true);
      } else {
        Alert.alert(t('No Pending Items'), t('There are no pending items to mark.'));
      }
    } catch (err) {
      console.log('Error checking pending items:', err);
    }
  }, [allScannedItems, scopedPicklistItems, t]);

  const handleMarkPendingAsZero = useCallback(() => {
    const remainingPending = getPendingPicklistItems(allScannedItems, scopedPicklistItems);

    if (remainingPending.length === 0) {
      setPendingModalVisible(false);
      Alert.alert(t('No Pending Items'), t('There are no pending items to mark as 0.'));
      return;
    }

    const boxNo = getFormattedBoxNoStr(currentPallet);
    const newItems: ScanItem[] = [];
    const newRevisedIds = new Set(revisedItemIds);
    const now = new Date().toISOString();

    remainingPending.forEach((pi, index) => {
      const itemId = Date.now() + index;
      const targetItemCode = pi.itemcode || pi.item || '';
      const reqQty = Number(pi.qty ?? pi.requested_quantity ?? 1);
      const dept = pi.department || (departments[0] || 'Container');

      newRevisedIds.add(itemId);
      newItems.push({
        id: itemId,
        userid: userId,
        doc_no: documentNumber,
        organization_name: pi.organization_name || organizationName,
        itemcode: targetItemCode,
        box_no: boxNo,
        packedqty: 0,
        requested_quantity: reqQty,
        department: dept,
        remarks: 'Marked 0 as pending',
        itemstatus: 'revised',
        scanned_on: now,
        inv_status: '',
        submitted_on: null,
      });
    });

    setRevisedItemIds(newRevisedIds);
    setAllScannedItems((prev) => [...newItems, ...prev]);
    setPendingModalVisible(false);

    Alert.alert(
      t('Items Added to Cart'),
      isHindi
        ? `${newItems.length} पेंडिंग आइटम 0 मात्रा के साथ कार्ट में जोड़े गए।`
        : `Added ${newItems.length} pending items to cart with packed qty 0.`
    );
  }, [
    allScannedItems,
    scopedPicklistItems,
    getFormattedBoxNoStr,
    currentPallet,
    revisedItemIds,
    departments,
    userId,
    documentNumber,
    organizationName,
    t,
    isHindi,
  ]);

  const isAnyModalOpen =
    duplicateVisible || editQtyVisible || editBoxVisible || cancelModalVisible || pendingModalVisible || reportModalVisible;

  return {
    cleanDoc,
    group,
    currentPallet,
    setCurrentPallet,
    allScannedItems,
    picklistItems,
    loading,
    submitting,
    isApiLoading,
    apiLoadingText,
    showAllCartItems,
    setShowAllCartItems,
    summary,
    skuStatsMap,
    reportItems,
    progressPct,
    getFormattedBoxNoStr,
    formatItemBoxNoStr,
    loadInitialSessionAndPicklist,
    handleProcessBarcode,
    // Modals
    cancelModalVisible,
    setCancelModalVisible,
    cancelId,
    cancelRemarks,
    setCancelRemarks,
    openCancelModal,
    handleCancelItem,

    editQtyVisible,
    setEditQtyVisible,
    editQtyItem,
    editQtyValue,
    setEditQtyValue,
    openEditQtyModal,
    handleUpdatePackedQty,

    editBoxVisible,
    setEditBoxVisible,
    editBoxItem,
    editBoxValue,
    setEditBoxValue,
    openEditBoxModal,
    handleUpdateBoxNo,

    duplicateVisible,
    setDuplicateVisible,
    duplicateItem,
    duplicateQty,
    setDuplicateQty,
    duplicateSaving,
    handleDuplicateInsert,

    pendingModalVisible,
    setPendingModalVisible,
    pendingItemsList,
    pendingCountDisplay,
    handleOpenPendingCheck,
    handleMarkPendingAsZero,
    executeSubmitScan,

    reportModalVisible,
    setReportModalVisible,
    reportFilter,
    setReportFilter,

    revisedItemIds,
    isAnyModalOpen,
  };
}
