import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  type TextInputInstance,
  ActivityIndicator,
  Alert,
  Platform,
  Modal,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import { useLanguage } from '../../../src/context/LanguageContext';
import { speakQuantityInHindi } from '../../../src/utils/hindiSpeech';
import { AppHeader } from '../../../src/components/common/AppHeader';
import {
  findPutawayItemLocalOrRemote,
  loadPutawayDataFromStorage,
  saveInProgressScannedItems,
  loadInProgressScannedItems,
  clearInProgressScannedItems,
  submitGrn,
  saveGrn,
  validateBinMaster,
  PutawayGrnItem,
} from '../../../src/services/api';
import { CancelItemModal } from '../../../src/components/scanning/modals/CancelItemModal';
import { EditQtyModal } from '../../../src/components/scanning/modals/EditQtyModal';
import { ChangeBinModal } from '../../../src/components/scanning/modals/ChangeBinModal';
import { saveModuleScanReport } from '../../../src/services/savedReportsStorage';
import { ApiLoadingOverlay } from '../../../src/components/common/ApiLoadingOverlay';
import { DuplicateItemModal } from '../../../src/components/scanning/modals/DuplicateItemModal';
import {
  PutawayPendingItemsModal,
  PutawayPendingItem,
} from '../../../src/components/scanning/modals/PutawayPendingItemsModal';
import { HardwareScanInputCard } from '../../../src/components/scanning/HardwareScanInputCard';
import { borderRadius, spacing, monoFont } from '../../../src/constants/theme';
import { calculateCumulativePackedMap } from '../../../src/utils/scanHelpers';

interface PutawayScannedItem {
  id: number;
  itemcode: string;
  itemname: string;
  grn_number: string;
  bin_location: string;
  requested_quantity: number;
  packedqty: number;
  department: string;
  itemstatus: 'scanned' | 'revised' | 'cancelled';
  scanned_at: string;
}

interface PutawayManifestRowProps {
  item: PutawayScannedItem;
  index: number;
  diff: number;
  diffText: string;
  badge: { label: string; color: string; bg: string; border: string };
  colors: any;
  onOpenCancelModal: (id: number) => void;
  onOpenEditQtyModal: (item: PutawayScannedItem) => void;
  onOpenEditBinModal: (item: PutawayScannedItem) => void;
}

const PutawayManifestRow = React.memo<PutawayManifestRowProps>(({
  item,
  index,
  diff,
  diffText,
  badge,
  colors,
  onOpenCancelModal,
  onOpenEditQtyModal,
  onOpenEditBinModal,
}) => {
  const isCancelled = item.itemstatus === 'cancelled';

  return (
    <View
      style={[
        styles.tableRow,
        {
          borderBottomColor: colors.border,
          backgroundColor: index % 2 === 1 ? colors.surface2 : colors.surface,
        },
        isCancelled && styles.tableRowCancelled,
      ]}
    >
      {/* Trash/Delete Action */}
      <View style={{ width: 24, alignItems: 'center' }}>
        <TouchableOpacity
          disabled={isCancelled}
          onPress={() => !isCancelled && onOpenCancelModal(item.id)}
          style={[
            styles.rowTrashBtn,
            { backgroundColor: colors.redMuted },
            isCancelled && styles.rowTrashBtnDisabled,
          ]}
        >
          <Ionicons
            name="trash-outline"
            size={11}
            color={isCancelled ? colors.textMuted : colors.red}
          />
        </TouchableOpacity>
      </View>

      {/* Target Bin Tag */}
      <View style={{ width: 68 }}>
        <TouchableOpacity
          disabled={isCancelled}
          onPress={() => !isCancelled && onOpenEditBinModal(item)}
          style={[
            styles.boxTag,
            { backgroundColor: colors.violetMuted },
            isCancelled && styles.boxTagDisabled,
          ]}
        >
          <Text style={[styles.boxTagText, { color: colors.violet }]}>
            {item.bin_location}
          </Text>
          {!isCancelled && (
            <Ionicons name="pencil" size={8} color={colors.violet} />
          )}
        </TouchableOpacity>
      </View>

      {/* Item SKU / Code */}
      <View style={{ flex: 1, paddingRight: 4, justifyContent: 'center' }}>
        <Text
          style={[
            styles.rowItemCode,
            { color: colors.textPrimary },
            isCancelled && [styles.rowTextCancelled, { color: colors.textMuted }],
          ]}
        >
          {item.itemcode}
        </Text>
      </View>

      {/* Ordered Quantity (ORD) */}
      <View style={{ width: 32, alignItems: 'center' }}>
        <Text
          style={[
            styles.rowNum,
            { color: colors.textSecondary },
            isCancelled && [styles.rowTextCancelled, { color: colors.textMuted }],
          ]}
        >
          {Math.floor(item.requested_quantity)}
        </Text>
      </View>

      {/* Packed / Binned Quantity (PUT) */}
      <View style={{ width: 44, alignItems: 'center' }}>
        <TouchableOpacity
          disabled={isCancelled}
          onPress={() => !isCancelled && onOpenEditQtyModal(item)}
          style={[
            styles.packedQtyPill,
            { backgroundColor: colors.violetMuted },
            isCancelled && styles.packedQtyPillDisabled,
          ]}
        >
          <Text style={[styles.packedQtyText, { color: colors.violet }]}>
            {Math.floor(item.packedqty)}
          </Text>
          {!isCancelled && <Ionicons name="pencil" size={8} color={colors.violet} />}
        </TouchableOpacity>
      </View>

      {/* Difference Quantity (DIF) */}
      <View style={{ width: 28, alignItems: 'center' }}>
        <Text
          style={[
            styles.rowDiffText,
            {
              color: isCancelled
                ? colors.textMuted
                : diff === 0
                ? colors.emerald
                : diff < 0
                ? colors.amber
                : colors.red,
              fontWeight: diff === 0 ? '700' : '800',
            },
            isCancelled && [styles.rowTextCancelled, { color: colors.textMuted }],
          ]}
        >
          {diffText}
        </Text>
      </View>

      {/* Status Badge (STAT) */}
      <View style={{ width: 50, alignItems: 'center' }}>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: badge.bg,
              borderColor: `${badge.border}40`,
            },
          ]}
        >
          <Text style={[styles.statusBadgeText, { color: badge.color }]}>
            {badge.label}
          </Text>
        </View>
      </View>
    </View>
  );
});

export default function PutawayScanningScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { t, isHindi } = useLanguage();

  const grnNumberParam = String(params.grn_number || params.grn_numbers || 'GRN-1778').trim();
  const vouchDateParam = String(params.vouch_date || '');
  const billNoParam = String(params.bill_no || '');
  const grnDepartmentParam = String(params.grn_department || '');
  const grnDepartmentsParam = String(params.grn_departments || params.grn_department || '');
  const binLocationParam = String(params.bin_location || 'G1');
  const binDepartmentParam = String(params.bin_department || '');

  const departments: string[] = useMemo(() => {
    const raw = grnDepartmentsParam || grnDepartmentParam || binDepartmentParam || '';
    if (!raw) return [];
    return Array.from(
      new Set(
        raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
  }, [grnDepartmentsParam, grnDepartmentParam, binDepartmentParam]);

  const [activeGrn, setActiveGrn] = useState(grnNumberParam);
  const [binLocation, setBinLocation] = useState(binLocationParam);
  const [binDepartment, setBinDepartment] = useState(binDepartmentParam);
  const [showAllCartItems, setShowAllCartItems] = useState(false);
  const [itemCode, setItemCode] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [allScannedItems, setAllScannedItems] = useState<PutawayScannedItem[]>([]);
  const [cachedGrnItems, setCachedGrnItems] = useState<PutawayGrnItem[]>([]);

  const inputRef = useRef<TextInputInstance>(null);
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCodeRef = useRef<string>('');
  const lastTimeRef = useRef<number>(0);
  const barcodeBufferRef = useRef<string>('');
  const refocusTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const processingRef = useRef<boolean>(false);
  const isRestoringSessionRef = useRef<boolean>(false);

  // Modals
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelItemId, setCancelItemId] = useState<number | null>(null);
  const [cancelRemarks, setCancelRemarks] = useState('');

  const [editQtyVisible, setEditQtyVisible] = useState(false);
  const [editQtyItem, setEditQtyItem] = useState<PutawayScannedItem | null>(null);
  const [editQtyValue, setEditQtyValue] = useState('');

  const [duplicateVisible, setDuplicateVisible] = useState(false);
  const [duplicateItem, setDuplicateItem] = useState<{
    itemcode: string;
    itemname: string;
    grn_number: string;
    bin_location: string;
    requested_quantity: number;
    already_packed: number;
    balance_qty: number;
  } | null>(null);
  const [duplicateQty, setDuplicateQty] = useState('1');

  const [pendingModalVisible, setPendingModalVisible] = useState(false);

  const [changeBinVisible, setChangeBinVisible] = useState(false);
  const [changeBinValue, setChangeBinValue] = useState('');
  const [changingBin, setChangingBin] = useState(false);
  const [changeBinError, setChangeBinError] = useState<string | null>(null);
  const [editBinItem, setEditBinItem] = useState<PutawayScannedItem | null>(null);

  // Pre-load local storage data & restore saved in-progress scanned items for this GRN
  useEffect(() => {
    if (!activeGrn) return;
    const restoreSavedSession = async () => {
      try {
        isRestoringSessionRef.current = true;
        const loadedGrnData = await loadPutawayDataFromStorage(activeGrn);
        if (loadedGrnData && Array.isArray(loadedGrnData)) {
          setCachedGrnItems(loadedGrnData);
        }
        const savedSession = await loadInProgressScannedItems(activeGrn);
        if (savedSession && Array.isArray(savedSession.items) && savedSession.items.length > 0) {
          setAllScannedItems(savedSession.items);
          console.log(`[PutawayScanning] Restored ${savedSession.items.length} in-progress scanned items for GRN '${activeGrn}'`);
        }
      } catch (err) {
        console.error('[PutawayScanning] Restore session error:', err);
      } finally {
        setTimeout(() => {
          isRestoringSessionRef.current = false;
        }, 300);
      }
    };

    restoreSavedSession();
  }, [activeGrn]);

  // Auto-save in-progress scanned items to local storage whenever cart changes
  useEffect(() => {
    if (isRestoringSessionRef.current) return;
    if (!activeGrn) return;

    const timer = setTimeout(() => {
      saveInProgressScannedItems(activeGrn, allScannedItems);
    }, 600);

    return () => clearTimeout(timer);
  }, [allScannedItems, activeGrn]);

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  const prevDuplicateVisible = useRef(duplicateVisible);
  const prevEditQtyVisible = useRef(editQtyVisible);
  const prevCancelModalVisible = useRef(cancelModalVisible);
  const prevChangeBinVisible = useRef(changeBinVisible);
  const anyModalOpenRef = useRef(false);
  anyModalOpenRef.current =
    duplicateVisible || editQtyVisible || cancelModalVisible || changeBinVisible || pendingModalVisible;

  const clearAndRefocus = () => {
    setItemCode('');
    barcodeBufferRef.current = '';

    // Cancel any previously queued refocus timers
    refocusTimersRef.current.forEach((t) => clearTimeout(t));
    refocusTimersRef.current = [];

    // Only refocus if no modal is open
    const anyModalOpen = duplicateVisible || editQtyVisible || cancelModalVisible || changeBinVisible;
    if (!anyModalOpen) {
      const t1 = setTimeout(() => { inputRef.current?.focus(); }, 80);
      const t2 = setTimeout(() => { inputRef.current?.focus(); }, 250);
      refocusTimersRef.current = [t1, t2];
    }
  };

  useEffect(() => {
    const wasOpen =
      prevDuplicateVisible.current ||
      prevEditQtyVisible.current ||
      prevCancelModalVisible.current ||
      prevChangeBinVisible.current;

    const isNowClosed =
      !duplicateVisible &&
      !editQtyVisible &&
      !cancelModalVisible &&
      !changeBinVisible;

    if (wasOpen && isNowClosed) {
      clearAndRefocus();
    }

    prevDuplicateVisible.current = duplicateVisible;
    prevEditQtyVisible.current = editQtyVisible;
    prevCancelModalVisible.current = cancelModalVisible;
    prevChangeBinVisible.current = changeBinVisible;
  }, [duplicateVisible, editQtyVisible, cancelModalVisible, changeBinVisible]);

  const openChangeBinModal = () => {
    refocusTimersRef.current.forEach((t) => clearTimeout(t));
    refocusTimersRef.current = [];
    anyModalOpenRef.current = true;
    inputRef.current?.blur();
    setEditBinItem(null);
    setChangeBinValue('');
    setChangeBinError(null);
    setChangeBinVisible(true);
  };

  const openEditRowBinModal = useCallback((item: PutawayScannedItem) => {
    refocusTimersRef.current.forEach((t) => clearTimeout(t));
    refocusTimersRef.current = [];
    anyModalOpenRef.current = true;
    inputRef.current?.blur();
    setEditBinItem(item);
    setChangeBinValue(item.bin_location);
    setChangeBinError(null);
    setChangeBinVisible(true);
  }, []);

  const handleConfirmChangeBin = async () => {
    const trimmedBin = changeBinValue.trim().toUpperCase();
    if (!trimmedBin) {
      setChangeBinError(t('Please enter destination Bin location.'));
      return;
    }

    const currentTargetBin = editBinItem ? editBinItem.bin_location : binLocation;
    if (trimmedBin === currentTargetBin.trim().toUpperCase()) {
      setChangeBinVisible(false);
      setEditBinItem(null);
      return;
    }

    try {
      setChangingBin(true);
      setChangeBinError(null);
      const res = await validateBinMaster(trimmedBin);

      if (!res || res.status !== true) {
        setChangeBinError(
          res?.message || `Bin "${trimmedBin}" is not valid or not found in Bin Master.`
        );
        return;
      }

      const binData = Array.isArray(res.data) && res.data.length > 0 ? res.data[0] : (res.data || {});
      const binDept = String(binData?.department || '').trim();

      if (editBinItem) {
        setAllScannedItems((prev) =>
          prev.map((it) =>
            it.id === editBinItem.id ? { ...it, bin_location: trimmedBin } : it
          )
        );
      } else {
        setBinLocation(trimmedBin);
        if (binDept) {
          setBinDepartment(binDept);
        }
      }
      setChangeBinVisible(false);
      setEditBinItem(null);
    } catch (err: any) {
      setChangeBinError(
        err?.message || t('Unable to validate bin location. Please check network and try again.')
      );
    } finally {
      setChangingBin(false);
    }
  };

  const handleProcessBarcode = async (scannedCode: string) => {
    if (scanTimerRef.current) {
      clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }

    const trimmed = scannedCode.replace(/[\r\n\t]+/g, '').trim();
    if (!trimmed || trimmed.length < 2) {
      clearAndRefocus();
      return;
    }

    // Prevent concurrent processing — if already handling a scan, skip
    if (processingRef.current) {
      setItemCode('');
      barcodeBufferRef.current = '';
      return;
    }

    const now = Date.now();
    if (
      trimmed.toLowerCase() === lastCodeRef.current.toLowerCase() &&
      now - lastTimeRef.current < 400
    ) {
      setItemCode('');
      barcodeBufferRef.current = '';
      return;
    }

    lastCodeRef.current = trimmed;
    lastTimeRef.current = now;

    try {
      processingRef.current = true;
      setScanning(true);

      // 1. Fast 0ms local storage lookup
      const localLookup = await findPutawayItemLocalOrRemote(activeGrn, trimmed);
      const localData = localLookup?.data;

      // Validate if the item belongs to this GRN
      if (!localLookup || localLookup.status !== true || !localData || !localData.itemcode) {
        Alert.alert(
          t('Item Not Found in GRN'),
          isHindi
            ? `आइटम "${trimmed}" GRN ${activeGrn} के लिए आवंटित आइटमों में नहीं मिला। कृपया एक मान्य आइटम स्कैन करें।`
            : `Item "${trimmed}" is not found in the assigned items for GRN ${activeGrn}. Please scan a valid item.`
        );
        clearAndRefocus();
        return;
      }

      const itemName = localData?.itemDesc || localData?.itemname || localData?.item_name || `SKU-${trimmed}`;
      const reqQty = Number(localData?.orderedQty ?? localData?.requested_quantity ?? 1);
      const itemDept = localData?.department || grnDepartmentParam || binDepartment || 'Putaway Binning';

      // Validate department against assigned GRN departments
      const isDeptMatched =
        departments.length === 0 ||
        !localData.department ||
        departments.some(
          (d) => d.trim().toUpperCase() === localData.department.trim().toUpperCase()
        );

      if (!isDeptMatched) {
        Alert.alert(
          t('Department Warning'),
          isHindi
            ? `आइटम "${trimmed}" विभाग "${localData.department}" का है, जबकि GRN "${departments.join(', ')}" को आवंटित है। क्या आप आगे बढ़ना चाहते हैं?`
            : `Item "${trimmed}" belongs to "${localData.department}", while GRN is assigned to "${departments.join(', ')}". Do you want to proceed?`,
          [
            { text: t('Cancel'), style: 'cancel', onPress: () => clearAndRefocus() },
            {
              text: t('Confirm'),
              onPress: () => processValidScan(trimmed, itemName, reqQty, itemDept),
            },
          ]
        );
        return;
      }

      processValidScan(trimmed, itemName, reqQty, itemDept, localData);
    } catch (err: any) {
      Alert.alert(t('Scan Error'), err?.message || t('Unable to process barcode.'));
      clearAndRefocus();
    } finally {
      processingRef.current = false;
      clearAndRefocus();
      setScanning(false);
    }
  };

  const processValidScan = (
    code: string,
    itemName: string,
    reqQty: number,
    itemDept: string,
    localItemData?: any
  ) => {
    const targetItemCode = String(
      localItemData?.itemcode ||
        localItemData?.itemCode ||
        localItemData?.item ||
        code
    ).trim();

    // Create match keys covering all representations (itemCode, barcode, raw scan, etc.)
    const matchKeys = new Set(
      [
        code.trim().toLowerCase(),
        targetItemCode.toLowerCase(),
        String(localItemData?.itemcode || '').trim().toLowerCase(),
        String(localItemData?.itemCode || '').trim().toLowerCase(),
        String(localItemData?.item || '').trim().toLowerCase(),
        String(localItemData?.barcode || '').trim().toLowerCase(),
        String(localItemData?.barcode1 || '').trim().toLowerCase(),
        String(localItemData?.barcode2 || '').trim().toLowerCase(),
        String(localItemData?.sku || '').trim().toLowerCase(),
      ].filter(Boolean)
    );

    const existingRows = allScannedItems.filter(
      (it) =>
        matchKeys.has(String(it.itemcode || '').trim().toLowerCase()) &&
        it.itemstatus !== 'cancelled'
    );

    if (existingRows.length > 0) {
      // Duplicate item detected
      const alreadyPacked = existingRows.reduce((sum, it) => sum + Number(it.packedqty || 0), 0);
      const resolvedReqQty = existingRows[0].requested_quantity || reqQty;
      const balanceQty = Math.max(0, resolvedReqQty - alreadyPacked);

      if (alreadyPacked >= resolvedReqQty) {
        Alert.alert(
          t('Limit Reached'),
          isHindi
            ? `आइटम "${targetItemCode}" के लिए ऑर्डर मात्रा ${resolvedReqQty} की सीमा पूरी हो चुकी है। और इकाइयां नहीं जोड़ी जा सकतीं।`
            : `Cannot allocate more than ordered quantity (${resolvedReqQty}) for SKU ${targetItemCode}. Already allocated: ${alreadyPacked}.`
        );
        clearAndRefocus();
        return;
      }

      setDuplicateItem({
        itemcode: targetItemCode,
        itemname: itemName,
        grn_number: activeGrn,
        bin_location: binLocation,
        requested_quantity: resolvedReqQty,
        already_packed: alreadyPacked,
        balance_qty: balanceQty,
      });
      setDuplicateQty(balanceQty > 0 ? String(Math.floor(balanceQty)) : '1');
      setDuplicateVisible(true);
      clearAndRefocus();
      return;
    }

    // Add new scanned putaway item populated from local cache (capped at reqQty)
    const initialPackedQty = Math.min(reqQty, reqQty);

    const newItem: PutawayScannedItem = {
      id: Date.now(),
      itemcode: targetItemCode,
      itemname: itemName,
      grn_number: activeGrn,
      bin_location: binLocation,
      requested_quantity: reqQty,
      packedqty: initialPackedQty,
      department: itemDept,
      itemstatus: 'scanned',
      scanned_at: new Date().toISOString(),
    };

    setAllScannedItems((prev) => [newItem, ...prev]);
    speakQuantityInHindi(initialPackedQty);
    clearAndRefocus();
  };

  const handleTextChange = (text: string) => {
    setItemCode(text);
    barcodeBufferRef.current = text;

    if (scanTimerRef.current) {
      clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }

    if (/[\r\n\t]/.test(text)) {
      handleProcessBarcode(text);
      return;
    }

    if (text.trim().length >= 2) {
      scanTimerRef.current = setTimeout(() => {
        handleProcessBarcode(barcodeBufferRef.current);
      }, 120);
    }
  };

  const closeDuplicateModal = () => {
    setDuplicateVisible(false);
    setDuplicateItem(null);
    setDuplicateQty('1');
    lastCodeRef.current = '';
    lastTimeRef.current = 0;
    clearAndRefocus();
  };

  const handleDuplicateInsert = () => {
    if (!duplicateItem) return;
    const qty = parseInt(duplicateQty, 10);
    if (isNaN(qty) || qty < 1) {
      Alert.alert(t('Invalid Quantity'), t('Please enter a valid quantity.'));
      return;
    }

    const maxAllowedRemaining = Math.max(0, duplicateItem.requested_quantity - duplicateItem.already_packed);
    if (qty > maxAllowedRemaining) {
      Alert.alert(
        t('Quantity Exceeds Limit'),
        isHindi
          ? `मात्रा ऑर्डर मात्रा (${duplicateItem.requested_quantity}) से अधिक नहीं हो सकती। अधिकतम शेष स्वीकार्य ${maxAllowedRemaining} इकाइयां हैं।`
          : `Quantity cannot exceed ordered quantity (${duplicateItem.requested_quantity}). Maximum remaining allowed is ${maxAllowedRemaining} units.`
      );
      return;
    }

    const newItem: PutawayScannedItem = {
      id: Date.now(),
      itemcode: duplicateItem.itemcode,
      itemname: duplicateItem.itemname || `SKU-${duplicateItem.itemcode}`,
      grn_number: duplicateItem.grn_number,
      bin_location: duplicateItem.bin_location,
      requested_quantity: duplicateItem.requested_quantity,
      packedqty: qty,
      department: grnDepartmentParam || binDepartment || 'Putaway Binning',
      itemstatus: 'revised',
      scanned_at: new Date().toISOString(),
    };

    setAllScannedItems((prev) => [newItem, ...prev]);
    speakQuantityInHindi(qty);
    closeDuplicateModal();
  };

  const handleCancelItem = () => {
    if (!cancelItemId) return;
    setAllScannedItems((prev) =>
      prev.map((it) => (it.id === cancelItemId ? { ...it, itemstatus: 'cancelled' } : it))
    );
    setCancelModalVisible(false);
    setCancelItemId(null);
    setCancelRemarks('');
    clearAndRefocus();
  };

  const handleUpdateQty = () => {
    if (!editQtyItem) return;
    const qty = parseInt(editQtyValue, 10);
    if (isNaN(qty) || qty < 0) {
      Alert.alert(t('Invalid Quantity'), t('Please enter a valid number.'));
      return;
    }

    const targetCode = editQtyItem.itemcode.trim().toLowerCase();
    const otherRowsPacked = allScannedItems
      .filter((it) => it.id !== editQtyItem.id && it.itemstatus !== 'cancelled' && it.itemcode.trim().toLowerCase() === targetCode)
      .reduce((sum, it) => sum + Number(it.packedqty || 0), 0);

    const maxAllowedForLine = Math.max(0, editQtyItem.requested_quantity - otherRowsPacked);
    if (qty > maxAllowedForLine) {
      Alert.alert(
        t('Quantity Exceeds Limit'),
        isHindi
          ? `मात्रा ऑर्डर मात्रा (${editQtyItem.requested_quantity}) से अधिक नहीं हो सकती। इस लाइन के लिए अधिकतम स्वीकार्य ${maxAllowedForLine} इकाइयां हैं।`
          : `Quantity cannot exceed ordered quantity (${editQtyItem.requested_quantity}). Maximum allowed for this line is ${maxAllowedForLine} units.`
      );
      return;
    }

    setAllScannedItems((prev) =>
      prev.map((it) =>
        it.id === editQtyItem.id ? { ...it, packedqty: qty, itemstatus: 'revised' } : it
      )
    );
    speakQuantityInHindi(qty);
    setEditQtyVisible(false);
    setEditQtyItem(null);
    setEditQtyValue('');
    clearAndRefocus();
  };

  // Aggregated SKU Stats
  const skuStatsMap = useMemo(() => {
    const map = new Map<string, { totalPacked: number; rowCount: number }>();
    allScannedItems.forEach((it) => {
      if (it.itemstatus === 'cancelled') return;
      const key = it.itemcode.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.totalPacked += it.packedqty;
        existing.rowCount += 1;
      } else {
        map.set(key, { totalPacked: it.packedqty, rowCount: 1 });
      }
    });
    return map;
  }, [allScannedItems]);

  const cumulativePackedMap = useMemo(
    () => calculateCumulativePackedMap(allScannedItems as any),
    [allScannedItems]
  );

  const activeItems = allScannedItems.filter((it) => it.itemstatus !== 'cancelled');
  const totalUnits = activeItems.reduce((sum, it) => sum + it.packedqty, 0);

  const pendingSummary = useMemo(() => {
    if (cachedGrnItems.length === 0) {
      return {
        pendingLines: 0,
        pendingUnits: 0,
        totalAssignedLines: 0,
        totalAssignedUnits: 0,
      };
    }

    const scannedQtyMap = new Map<string, number>();
    activeItems.forEach((it) => {
      const code = String(it.itemcode || '').trim().toLowerCase();
      scannedQtyMap.set(code, (scannedQtyMap.get(code) || 0) + it.packedqty);
    });

    let pendingLines = 0;
    let totalAssignedUnits = 0;

    cachedGrnItems.forEach((item) => {
      const code = String(item.itemcode || item.itemCode || item.item || '').trim().toLowerCase();
      const reqQty = Number(item.orderedQty ?? item.requested_quantity ?? item.qty ?? 1) || 1;
      totalAssignedUnits += reqQty;
      const binnedQty = scannedQtyMap.get(code) || 0;
      if (binnedQty < reqQty) {
        pendingLines += 1;
      }
    });

    const pendingUnits = Math.max(0, totalAssignedUnits - totalUnits);

    return {
      pendingLines,
      pendingUnits,
      totalAssignedLines: cachedGrnItems.length,
      totalAssignedUnits,
    };
  }, [cachedGrnItems, activeItems, totalUnits]);

  const pendingItemsList = useMemo<PutawayPendingItem[]>(() => {
    if (cachedGrnItems.length === 0) return [];

    const scannedQtyMap = new Map<string, number>();
    activeItems.forEach((it) => {
      const code = String(it.itemcode || '').trim().toLowerCase();
      scannedQtyMap.set(code, (scannedQtyMap.get(code) || 0) + it.packedqty);
    });

    const list: PutawayPendingItem[] = [];

    cachedGrnItems.forEach((item) => {
      const code = String(item.itemcode || item.itemCode || item.item || '').trim();
      const name = String(item.itemname || item.itemDesc || item.item_description || code).trim();
      const dept = String(item.department || '').trim();
      const reqQty = Number(item.orderedQty ?? item.requested_quantity ?? item.qty ?? 1) || 1;
      const binned = scannedQtyMap.get(code.toLowerCase()) || 0;
      const pending = Math.max(0, reqQty - binned);

      if (pending > 0) {
        list.push({
          itemcode: code,
          itemname: name,
          department: dept,
          orderedQty: reqQty,
          binnedQty: binned,
          pendingQty: pending,
        });
      }
    });

    return list;
  }, [cachedGrnItems, activeItems]);

  const handleSubmitPutaway = () => {
    if (activeItems.length === 0) {
      Alert.alert(t('No Items'), t('Please scan at least one item into the target bin.'));
      return;
    }

    Alert.alert(
      t('Submit Putaway'),
      isHindi
        ? `GRN ${activeGrn} के लिए बिन ${binLocation} में ${totalUnits} इकाइयों (${activeItems.length} लाइनों) का पुटअवे आवंटन पूर्ण करें?`
        : `Complete putaway allocation of ${totalUnits} units (${activeItems.length} lines) into Bin ${binLocation} for GRN ${activeGrn}?`,
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Confirm & Submit'),
          onPress: async () => {
            try {
              setSubmitting(true);
              const deptsToSubmit =
                departments.length > 0
                  ? departments
                  : grnDepartmentParam
                  ? grnDepartmentParam.split(',').map((d) => d.trim()).filter(Boolean)
                  : [];

              const userIdStr = String(user?.id || 6000);

              // 1. Internally call save_grn.php for each scanned item before submitting
              console.log(`[PutawayScanning] Executing save_grn.php calls for ${activeItems.length} scanned items...`);
              for (const item of activeItems) {
                if (item.packedqty > 0) {
                  const savePayload = {
                    grn: activeGrn,
                    department: deptsToSubmit,
                    vouchdate: vouchDateParam,
                    bin_code: item.bin_location || binLocation,
                    item_code: item.itemcode,
                    qty: item.packedqty,
                    userid: userIdStr,
                  };
                  console.log(`[PutawayScanning] Saving item ${item.itemcode} via save_grn.php...`, savePayload);
                  const saveRes = await saveGrn(savePayload);
                  console.log(`[PutawayScanning] save_grn.php response for ${item.itemcode}:`, saveRes);
                }
              }

              // 2. Call submit_grn.php
              const submitPayload = {
                grn: activeGrn,
                department: deptsToSubmit,
                vouchdate: vouchDateParam,
              };

              console.log('[PutawayScanning] Submitting putaway GRN payload via submit_grn.php:', submitPayload);

              const res = await submitGrn(submitPayload);
              console.log('[PutawayScanning] Submit GRN API Response:', res);

              const responseText = res?.message || (typeof res === 'object' ? JSON.stringify(res) : String(res));

              await saveModuleScanReport({
                module: 'putaway',
                docNumber: activeGrn,
                departments: deptsToSubmit,
                serverMessage: responseText,
                totalLines: activeItems.length,
                totalSavedUnits: totalUnits,
                totalRequestedUnits: pendingSummary.totalAssignedUnits,
                items: allScannedItems.map((it) => ({
                  id: it.id,
                  itemcode: it.itemcode,
                  itemname: it.itemname,
                  locationLabel: it.bin_location || binLocation,
                  requestedQty: Number(it.requested_quantity ?? 1) || 1,
                  savedQty: Number(it.packedqty ?? 0),
                  department: it.department,
                  itemstatus: it.itemstatus || 'scanned',
                })),
              });

              await clearInProgressScannedItems(activeGrn);

              Alert.alert(
                t('Putaway Completed'),
                `Response: ${responseText}`,
                [
                  {
                    text: t('Done'),
                    onPress: () => router.replace('/(tabs)/putaway'),
                  },
                ]
              );
            } catch (err: any) {
              console.error('[PutawayScanning] Submit GRN API error:', err);
              Alert.alert(
                t('Submit Error'),
                err?.message || t('Failed to submit putaway GRN. Please try again.')
              );
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  };

  const getStatusBadge = useCallback((status: string) => {
    if (status === 'revised') {
      return { label: t('REVISED'), color: colors.violet, bg: colors.violetMuted, border: colors.violet };
    }
    if (status === 'cancelled') {
      return { label: t('CANCELLED'), color: colors.red, bg: colors.redMuted, border: colors.red };
    }
    return { label: t('SCANNED'), color: colors.emerald, bg: `${colors.emerald}20`, border: colors.emerald };
  }, [colors, t]);

  const handleOpenCancelRowModal = useCallback((id: number) => {
    setCancelItemId(id);
    setCancelRemarks('');
    setCancelModalVisible(true);
  }, []);

  const handleOpenEditQtyRowModal = useCallback((item: PutawayScannedItem) => {
    setEditQtyItem(item);
    setEditQtyValue(String(item.packedqty));
    setEditQtyVisible(true);
  }, []);

  const CART_PAGE_SIZE = 50;
  const [loadedCartCount, setLoadedCartCount] = useState(CART_PAGE_SIZE);

  useEffect(() => {
    if (!showAllCartItems) {
      setLoadedCartCount(CART_PAGE_SIZE);
    }
  }, [showAllCartItems]);

  const visibleCartItems = useMemo(
    () =>
      allScannedItems.length === 0
        ? []
        : showAllCartItems
        ? allScannedItems.slice(0, loadedCartCount)
        : allScannedItems.slice(0, 5),
    [allScannedItems, showAllCartItems, loadedCartCount]
  );

  const remainingCartItemsCount = showAllCartItems
    ? Math.max(0, allScannedItems.length - visibleCartItems.length)
    : 0;

  const keyExtractor = useCallback(
    (item: PutawayScannedItem, idx: number) =>
      item.id && item.id > 0 ? String(item.id) : `putaway-${idx}`,
    []
  );

  const renderPutawayRow = useCallback(
    ({ item, index }: { item: PutawayScannedItem; index: number }) => {
      const isCancelled = item.itemstatus === 'cancelled';
      const skuKey = item.itemcode.toLowerCase();
      const skuStats = skuStatsMap.get(skuKey);
      const itemCumulativePacked = cumulativePackedMap.get(item) ?? item.packedqty;
      const diff = isCancelled ? 0 : itemCumulativePacked - item.requested_quantity;
      const diffText = isCancelled ? '—' : diff > 0 ? `+${diff}` : `${diff}`;
      const isRevised = !isCancelled && (item.itemstatus === 'revised' || (skuStats && skuStats.rowCount > 1));
      const currentStatus = isCancelled ? 'cancelled' : isRevised ? 'revised' : 'scanned';
      const badge = getStatusBadge(currentStatus);

      return (
        <PutawayManifestRow
          item={item}
          index={index}
          diff={diff}
          diffText={diffText}
          badge={badge}
          colors={colors}
          onOpenCancelModal={handleOpenCancelRowModal}
          onOpenEditQtyModal={handleOpenEditQtyRowModal}
          onOpenEditBinModal={openEditRowBinModal}
        />
      );
    },
    [
      skuStatsMap,
      cumulativePackedMap,
      getStatusBadge,
      colors,
      handleOpenCancelRowModal,
      handleOpenEditQtyRowModal,
      openEditRowBinModal,
    ]
  );

  const progressPct =
    pendingSummary.totalAssignedUnits > 0
      ? Math.min(100, Math.round((totalUnits / pendingSummary.totalAssignedUnits) * 100))
      : allScannedItems.length > 0
      ? Math.min(100, Math.round((activeItems.length / allScannedItems.length) * 100))
      : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ── Top Header (Same structure as Packing Scanning Header) ── */}
        <AppHeader
          showBack
          onBack={() => router.back()}
          moduleTag={t('INBOUND PUTAWAY — SCANNING')}
          moduleTagColor={colors.violet}
          accentColor={colors.violet}
          docNumber={activeGrn || t('No GRN')}
          departments={departments}
          countNumber={activeItems.length}
          countLabel={t('scanned')}
          packedQty={totalUnits}
          requestedQty={pendingSummary.totalAssignedUnits}
          totalItems={allScannedItems.length}
          progressPct={progressPct}
          showLogo
          showActions
          showLogout
        />

        {/* ── Compact Bin Strip ─────────────────────────────────── */}
        <View style={[styles.binStrip, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={styles.binStripLeft}>
            <View style={[styles.binTag, { backgroundColor: colors.violetMuted, borderColor: `${colors.violet}40` }]}>
              <Ionicons name="location" size={12} color={colors.violet} />
              <Text style={[styles.binTagText, { color: colors.violet }]}>
                {t('BIN')}: {binLocation}
              </Text>
            </View>

            {billNoParam ? (
              <View style={[styles.grnSingleTag, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                <Ionicons name="receipt-outline" size={11} color={colors.textSecondary} />
                <Text style={[styles.grnSingleTagText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {billNoParam}
                </Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: colors.surface2, borderColor: colors.border }]}
            onPress={openChangeBinModal}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="create-outline" size={12} color={colors.textSecondary} />
            <Text style={[styles.backBtnText, { color: colors.textSecondary }]}>{t('Change')}</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          data={visibleCartItems}
          keyExtractor={keyExtractor}
          renderItem={renderPutawayRow}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          windowSize={5}
          removeClippedSubviews={false}
          ListHeaderComponent={
            <>
              {/* ── Hardware Laser Scanner Receiver Card ─────────────── */}
              <HardwareScanInputCard
                inputRef={inputRef}
                itemCode={itemCode}
                inputFocused={inputFocused}
                scanning={scanning}
                title={t('Hardware Scanner')}
                subtitle={`Bin ${binLocation}${departments.length > 0 ? ` · ${departments[0]}` : ''} · ${inputFocused ? t('Ready for laser barcode scan') : t('Tap to focus scanner')}`}
                placeholderFocused={`● ${t('Scanner Active — Ready to scan SKU...')}`}
                placeholderBlurred={`${t('Tap to focus scanner')}...`}
                accentColor={colors.violet}
                onChangeText={handleTextChange}
                onSubmitEditing={() => {
                  const code = barcodeBufferRef.current || itemCode;
                  if (code.trim()) {
                    handleProcessBarcode(code);
                  }
                }}
                onFocus={() => setInputFocused(true)}
                onBlur={() => {
                  setInputFocused(false);
                  if (!anyModalOpenRef.current) {
                    setTimeout(() => {
                      if (!anyModalOpenRef.current) {
                        inputRef.current?.focus();
                      }
                    }, 60);
                  }
                }}
              />

              {/* ── Scanned Items Table Header (Same flush layout as Packing) ─────── */}
              <View style={[styles.tableCard, { backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: allScannedItems.length === 0 ? 1 : 0 }]}>
                <View style={[styles.tableCardHeader, { borderBottomColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.tableCardTitle, { color: colors.textPrimary }]}>{t('Putaway Manifest')}</Text>
                    <Text style={[styles.tableCardSub, { color: colors.textMuted }]}>
                      {allScannedItems.length > 5 && !showAllCartItems
                        ? `${t('ALL BINS')} · ${t('Latest 5 of')} ${allScannedItems.length} ${t('items')}`
                        : `${t('ALL BINS')} · ${t('Showing all')} ${allScannedItems.length} ${t('items')}`}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {allScannedItems.length > 5 && (
                      <TouchableOpacity
                        style={[
                          styles.seeMoreBtn,
                          {
                            backgroundColor: colors.surface3,
                            borderColor: colors.border,
                          },
                        ]}
                        onPress={() => setShowAllCartItems(!showAllCartItems)}
                      >
                        <Ionicons
                          name={showAllCartItems ? 'chevron-up-outline' : 'chevron-down-outline'}
                          size={14}
                          color={colors.textPrimary}
                        />
                        <Text style={[styles.seeMoreBtnText, { color: colors.textPrimary }]}>
                          {showAllCartItems ? t('See Less') : t('See More')}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <View style={[styles.tableCountBadge, { backgroundColor: colors.violetMuted, borderColor: `${colors.violet}40` }]}>
                      <Text style={[styles.tableCountText, { color: colors.violet }]}>
                        {totalUnits} {t('Units Binned')}
                      </Text>
                    </View>
                  </View>
                </View>

                {allScannedItems.length === 0 ? (
                  <View style={styles.emptyTable}>
                    <View style={[styles.emptyIconBox, { backgroundColor: colors.surface2 }]}>
                      <Ionicons name="barcode-outline" size={28} color={colors.textMuted} />
                    </View>
                    <Text style={[styles.emptyTableTitle, { color: colors.textSecondary }]}>
                      {t('No items scanned to bin')}
                    </Text>
                    <Text style={[styles.emptyTableSub, { color: colors.textMuted }]}>
                      {t('Trigger hardware scanner to allocate SKUs into')} {binLocation}
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.tableHeaderRow, { backgroundColor: colors.surface2, borderBottomColor: colors.border }]}>
                    <Text style={[styles.thCell, { color: colors.textMuted, width: 24, textAlign: 'center' }]}>#</Text>
                    <Text style={[styles.thCell, { color: colors.textMuted, width: 68 }]}>{t('BIN')}</Text>
                    <Text style={[styles.thCell, { color: colors.textMuted, flex: 1 }]}>{t('ITEM SKU')}</Text>
                    <Text style={[styles.thCell, { color: colors.textMuted, width: 32, textAlign: 'center' }]}>{t('ORD')}</Text>
                    <Text style={[styles.thCell, { color: colors.textMuted, width: 44, textAlign: 'center' }]}>{t('PUT')}</Text>
                    <Text style={[styles.thCell, { color: colors.textMuted, width: 28, textAlign: 'center' }]}>{t('DIF')}</Text>
                    <Text style={[styles.thCell, { color: colors.textMuted, width: 50, textAlign: 'center' }]}>{t('STAT')}</Text>
                  </View>
                )}
              </View>
            </>
          }
          ListFooterComponent={
            <>
              {showAllCartItems && remainingCartItemsCount > 0 && (
                <TouchableOpacity
                  style={[styles.limitedCartFooter, { borderTopColor: colors.border, borderBottomColor: colors.border, borderBottomWidth: 1, backgroundColor: colors.surface2 }]}
                  onPress={() => setLoadedCartCount((prev) => prev + CART_PAGE_SIZE)}
                  activeOpacity={0.75}
                >
                  <Ionicons name="chevron-down-circle-outline" size={14} color={colors.violet} />
                  <Text style={[styles.limitedCartFooterText, { color: colors.violet, fontWeight: '700' }]}>
                    {t('Load More')} ({Math.min(CART_PAGE_SIZE, remainingCartItemsCount)} / {remainingCartItemsCount} {t('remaining')})
                  </Text>
                </TouchableOpacity>
              )}
              {allScannedItems.length > 5 && !showAllCartItems && (
                <View style={[styles.limitedCartFooter, { borderTopColor: colors.border, borderBottomColor: colors.border, borderBottomWidth: 1, backgroundColor: colors.surface2 }]}>
                  <Ionicons name="layers-outline" size={13} color={colors.violet} />
                  <Text style={[styles.limitedCartFooterText, { color: colors.textMuted }]}>
                    {t('Showing latest 5 of')} {allScannedItems.length} {t('putaway items · All items are saved & counted')}
                  </Text>
                </View>
              )}

              {/* ── Putaway Statistics Summary (Same flush layout as Packing) ─── */}
              <View style={[styles.statsCard, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <View style={styles.statsHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="stats-chart" size={13} color={colors.violet} />
                    <Text style={[styles.statsTitle, { color: colors.textSecondary }]}>{t('PUTAWAY SUMMARY')}</Text>
                  </View>
                  {pendingSummary.totalAssignedUnits > 0 && (
                    <Text style={[styles.statsSubText, { color: colors.textMuted }]}>
                      {totalUnits}/{pendingSummary.totalAssignedUnits} {t('Units Binned')}
                    </Text>
                  )}
                </View>

                <View style={styles.statsRow}>
                  <View style={[styles.statBox, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                    <Text style={[styles.statBoxNum, { color: colors.violet }]}>{allScannedItems.length}</Text>
                    <Text style={[styles.statBoxLabel, { color: colors.textMuted }]}>{t('TOTAL LINES')}</Text>
                  </View>
                  <View style={[styles.statBox, { backgroundColor: `${colors.emerald}20`, borderColor: `${colors.emerald}50` }]}>
                    <Text style={[styles.statBoxNum, { color: colors.emerald }]}>{totalUnits}</Text>
                    <Text style={[styles.statBoxLabel, { color: colors.emerald }]}>{t('UNITS BINNED')}</Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setPendingModalVisible(true)}
                    style={[styles.statBox, { backgroundColor: colors.amberMuted, borderColor: `${colors.amber}50`, borderWidth: 1 }]}
                  >
                    <Text style={[styles.statBoxNum, { color: colors.amber }]}>{pendingSummary.pendingLines}</Text>
                    <Text style={[styles.statBoxLabel, { color: colors.amber }]}>{t('PENDING ITEMS')}</Text>
                  </TouchableOpacity>
                  <View style={[styles.statBox, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                    <Text style={[styles.statBoxNum, { color: colors.primary }]}>1</Text>
                    <Text style={[styles.statBoxLabel, { color: colors.textMuted }]}>{t('GRN LINKED')}</Text>
                  </View>
                </View>
              </View>

              {/* ── Submit Putaway Footer (Same style as Packing WmsSubmitFooter) ── */}
              <View style={[styles.submitFooter, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
                <View style={styles.submitMetaRow}>
                  <Text style={[styles.submitMetaText, { color: colors.textMuted }]}>
                    {activeItems.length} {t('lines')} · {totalUnits} {t('Units')}
                  </Text>
                  <View style={styles.readyBadge}>
                    <View
                      style={[
                        styles.readyDot,
                        { backgroundColor: activeItems.length > 0 && !submitting ? colors.violet : colors.textMuted },
                      ]}
                    />
                    <Text
                      style={[
                        styles.readyText,
                        { color: activeItems.length > 0 && !submitting ? colors.violet : colors.textMuted },
                      ]}
                    >
                      {activeItems.length > 0 ? t('Ready to Submit') : t('Waiting for Scans')}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.submitBtn,
                    activeItems.length > 0 && !submitting
                      ? { backgroundColor: colors.violet, opacity: 1 }
                      : { backgroundColor: colors.surface3, opacity: 0.45 },
                  ]}
                  activeOpacity={0.85}
                  disabled={activeItems.length === 0 || submitting}
                  onPress={handleSubmitPutaway}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={18} color={activeItems.length > 0 ? '#FFFFFF' : colors.textMuted} />
                      <Text
                        style={[
                          styles.submitBtnText,
                          { color: activeItems.length > 0 ? '#FFFFFF' : colors.textMuted },
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {t('Submit Putaway')} ({totalUnits} {t('Units')})
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          }
        />
      </KeyboardAvoidingView>

      {/* PENDING ITEMS LIST MODAL */}
      <PutawayPendingItemsModal
        visible={pendingModalVisible}
        grnNumber={activeGrn}
        binLocation={binLocation}
        pendingItems={pendingItemsList}
        onClose={() => setPendingModalVisible(false)}
      />

      {/* DUPLICATE MODAL */}
      <DuplicateItemModal
        visible={duplicateVisible}
        item={duplicateItem}
        quantity={duplicateQty}
        onQuantityChange={setDuplicateQty}
        onClose={closeDuplicateModal}
        onConfirm={handleDuplicateInsert}
      />

      {/* EDIT QUANTITY MODAL */}
      <EditQtyModal
        visible={editQtyVisible}
        itemCode={editQtyItem?.itemcode}
        requestedQty={editQtyItem?.requested_quantity}
        value={editQtyValue}
        onValueChange={setEditQtyValue}
        onClose={() => setEditQtyVisible(false)}
        onConfirm={handleUpdateQty}
      />

      {/* CANCEL ITEM MODAL */}
      <CancelItemModal
        visible={cancelModalVisible}
        remarks={cancelRemarks}
        onRemarksChange={setCancelRemarks}
        onClose={() => setCancelModalVisible(false)}
        onConfirm={handleCancelItem}
      />

      {/* CHANGE BIN MODAL */}
      <ChangeBinModal
        visible={changeBinVisible}
        currentBin={editBinItem ? editBinItem.bin_location : binLocation}
        value={changeBinValue}
        loading={changingBin}
        error={changeBinError}
        onValueChange={(val) => {
          setChangeBinValue(val);
          if (changeBinError) setChangeBinError(null);
        }}
        onClose={() => {
          if (!changingBin) {
            setChangeBinVisible(false);
            setEditBinItem(null);
          }
        }}
        onConfirm={handleConfirmChangeBin}
      />

      {/* Global API Loading Overlay */}
      <ApiLoadingOverlay
        visible={submitting || scanning}
        message={submitting ? t('Submitting Putaway GRN...', 'Submitting Putaway GRN...') : t('Validating Barcode...', 'Validating Barcode...')}
        subtext={submitting ? t('Saving allocated items to WMS server...', 'Saving allocated items to WMS server...') : t('Communicating with WMS Server...', 'Communicating with WMS Server...')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    fontFamily: monoFont,
  },
  headerSubtitle: {
    fontSize: 13,
    fontFamily: monoFont,
    marginTop: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  binStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderBottomWidth: 1,
    gap: 8,
  },
  binStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  binTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: 1,
  },
  binTagText: {
    fontSize: 13.5,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  deptTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
  },
  deptTagText: {
    fontSize: 10.5,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  grnSingleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: 1,
  },
  grnSingleTagText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
    borderWidth: 1,
  },
  backBtnText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '600',
  },
  moreDeptsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
  },
  moreDeptsBtnText: {
    fontSize: 10.5,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  multiGrnStrip: {
    marginTop: -4,
  },
  grnChipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  grnLabel: {
    fontSize: 10.5,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  grnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  grnPillText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FFFFFF',
  },
  tableCard: {
    borderBottomWidth: 1,
    overflow: 'hidden',
  },
  tableCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  seeMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  seeMoreBtnText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  tableHeaderIconBox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableCardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  tableCardSub: {
    fontSize: 11,
    fontFamily: monoFont,
    marginTop: 1,
  },
  tableCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  tableCountText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  emptyTable: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 4,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTableTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyTableSub: {
    fontSize: 13,
    fontFamily: monoFont,
  },
  tableBodyWrap: {
    width: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  thCell: {
    fontSize: 10,
    fontFamily: monoFont,
    fontWeight: '800',
    paddingHorizontal: 2,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  tableRowCancelled: {
    opacity: 0.5,
  },
  rowTrashBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTrashBtnDisabled: {
    backgroundColor: 'transparent',
  },
  boxTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  boxTagDisabled: {
    opacity: 0.5,
  },
  boxTagText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
    flexShrink: 1,
  },
  rowItemCode: {
    fontSize: 14,
    fontFamily: monoFont,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  rowDescText: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 13,
  },
  rowDeptText: {
    fontSize: 10,
    fontFamily: monoFont,
    marginTop: 1,
  },
  rowNum: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  packedQtyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  packedQtyPillDisabled: {
    backgroundColor: 'transparent',
  },
  packedQtyText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  rowDiffText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  dupItemDesc: {
    fontSize: 11.5,
    marginTop: 2,
  },
  rowTextCancelled: {
    textDecorationLine: 'line-through',
  },
  limitedCartFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
  },
  limitedCartFooterText: {
    fontSize: 13,
    fontFamily: monoFont,
    flex: 1,
  },
  statsCard: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8,
  },
  statsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  statsTitle: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  statsSubText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  statBoxNum: {
    fontSize: 16,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  statBoxLabel: {
    fontSize: 10,
    fontFamily: monoFont,
    fontWeight: '700',
    marginTop: 2,
  },
  submitFooter: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 8,
  },
  submitMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  submitMetaText: {
    fontSize: 13.5,
    fontFamily: monoFont,
    fontWeight: '600',
  },
  readyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  readyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  readyText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: borderRadius.md,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'center',
  },
});
