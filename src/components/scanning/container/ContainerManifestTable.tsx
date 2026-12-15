import React, { useMemo, useCallback, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList, Platform, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { ScanItem } from '../../../types';
import { getStatusBadge, SkuStat, calculateCumulativePackedMap } from '../../../utils/scanHelpers';
import { monoFont } from '../../../constants/theme';

interface ContainerManifestTableProps {
  allScannedItems: ScanItem[];
  loading: boolean;
  showAllCartItems: boolean;
  setShowAllCartItems: (show: boolean) => void;
  onReload: () => void;
  onOpenCancelModal: (id: number) => void;
  onOpenEditQtyModal: (item: ScanItem) => void;
  onOpenEditBoxModal: (item: ScanItem) => void;
  formatItemBoxNo: (boxVal: any) => string;
  revisedItemIds: Set<number>;
  skuStatsMap: Map<string, SkuStat>;
  listHeaderComponent?: React.ReactElement | null;
  listFooterComponent?: React.ReactElement | null;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

interface ContainerManifestRowProps {
  item: ScanItem;
  index: number;
  packedQty: number;
  requestedQty: number;
  diff: number;
  diffText: string;
  badge: { label: string; color: string; bg: string; border: string };
  formattedBoxNo: string;
  colors: any;
  onOpenCancelModal: (id: number) => void;
  onOpenEditQtyModal: (item: ScanItem) => void;
  onOpenEditBoxModal: (item: ScanItem) => void;
}

const ContainerManifestRow = React.memo<ContainerManifestRowProps>(({
  item,
  index,
  packedQty,
  requestedQty,
  diff,
  diffText,
  badge,
  formattedBoxNo,
  colors,
  onOpenCancelModal,
  onOpenEditQtyModal,
  onOpenEditBoxModal,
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

      <View style={{ width: 72 }}>
        <TouchableOpacity
          disabled={isCancelled}
          onPress={() => !isCancelled && onOpenEditBoxModal(item)}
          style={[
            styles.boxTag,
            { backgroundColor: colors.primaryMuted },
            isCancelled && styles.boxTagDisabled,
          ]}
        >
          <Text style={[styles.boxTagText, { color: colors.primary }]}>
            {formattedBoxNo}
          </Text>
          {!isCancelled && (
            <Ionicons name="pencil" size={8} color={colors.primary} />
          )}
        </TouchableOpacity>
      </View>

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

      {/* DO Qty */}
      <View style={{ width: 32, alignItems: 'center' }}>
        <Text
          style={[
            styles.rowNum,
            { color: colors.textSecondary },
            isCancelled && [styles.rowTextCancelled, { color: colors.textMuted }],
          ]}
        >
          {Math.floor(requestedQty)}
        </Text>
      </View>

      {/* PCK Qty */}
      <View style={{ width: 44, alignItems: 'center' }}>
        <TouchableOpacity
          disabled={isCancelled}
          onPress={() => !isCancelled && onOpenEditQtyModal(item)}
          style={[
            styles.packedQtyPill,
            { backgroundColor: colors.primaryMuted },
            isCancelled && styles.packedQtyPillDisabled,
          ]}
        >
          <Text style={[styles.packedQtyText, { color: colors.primary }]}>
            {Math.floor(packedQty)}
          </Text>
          {!isCancelled && (
            <Ionicons name="pencil" size={8} color={colors.primary} />
          )}
        </TouchableOpacity>
      </View>

      {/* DIF Qty */}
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

export const ContainerManifestTable: React.FC<ContainerManifestTableProps> = React.memo(({
  allScannedItems,
  loading,
  showAllCartItems,
  setShowAllCartItems,
  onReload,
  onOpenCancelModal,
  onOpenEditQtyModal,
  onOpenEditBoxModal,
  formatItemBoxNo,
  revisedItemIds,
  skuStatsMap,
  listHeaderComponent,
  listFooterComponent,
  contentContainerStyle,
}) => {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const cumulativePackedMap = useMemo(
    () => calculateCumulativePackedMap(allScannedItems),
    [allScannedItems]
  );

  const isEmptyOrLoading = (loading && allScannedItems.length === 0) || allScannedItems.length === 0;
  const CART_PAGE_SIZE = 50;
  const [loadedCount, setLoadedCount] = useState(CART_PAGE_SIZE);

  useEffect(() => {
    if (!showAllCartItems) {
      setLoadedCount(CART_PAGE_SIZE);
    }
  }, [showAllCartItems]);

  const visibleItems = useMemo(
    () =>
      isEmptyOrLoading
        ? []
        : showAllCartItems
        ? allScannedItems.slice(0, loadedCount)
        : allScannedItems.slice(0, 5),
    [isEmptyOrLoading, showAllCartItems, allScannedItems, loadedCount]
  );

  const remainingItemsCount = showAllCartItems
    ? Math.max(0, allScannedItems.length - visibleItems.length)
    : 0;

  const keyExtractor = useCallback(
    (item: ScanItem, idx: number) =>
      item.id && item.id > 0 ? String(item.id) : `container-${idx}`,
    []
  );

  const renderItem = useCallback(
    ({ item, index }: { item: ScanItem; index: number }) => {
      const isCancelled = item.itemstatus === 'cancelled';
      const skuKey = String(item.itemcode || '').trim().toLowerCase();
      const skuStats = skuStatsMap.get(skuKey);

      const requestedQty = Number(item.requested_quantity ?? (item as any).qty ?? 1) || 1;
      const packedQty = Number(item.packedqty ?? (item as any).packed_qty ?? 0);
      const totalSkuPacked = skuStats ? skuStats.totalPacked : packedQty;
      const itemCumulativePacked = cumulativePackedMap.get(item) ?? packedQty;

      const diff = isCancelled ? 0 : itemCumulativePacked - requestedQty;
      const diffText = isCancelled ? '—' : diff > 0 ? `+${diff}` : `${diff}`;

      const isRevised =
        !isCancelled &&
        (item.itemstatus === 'revised' ||
          revisedItemIds.has(item.id) ||
          totalSkuPacked !== requestedQty ||
          (skuStats && skuStats.rowCount > 1));

      const currentStatus = isCancelled
        ? 'cancelled'
        : isRevised
        ? 'revised'
        : item.itemstatus || 'scanned';
      const badge = getStatusBadge(currentStatus, colors, t);

      return (
        <ContainerManifestRow
          item={item}
          index={index}
          packedQty={packedQty}
          requestedQty={requestedQty}
          diff={diff}
          diffText={diffText}
          badge={badge}
          formattedBoxNo={formatItemBoxNo(item.box_no)}
          colors={colors}
          onOpenCancelModal={onOpenCancelModal}
          onOpenEditQtyModal={onOpenEditQtyModal}
          onOpenEditBoxModal={onOpenEditBoxModal}
        />
      );
    },
    [
      skuStatsMap,
      cumulativePackedMap,
      revisedItemIds,
      colors,
      t,
      formatItemBoxNo,
      onOpenCancelModal,
      onOpenEditQtyModal,
      onOpenEditBoxModal,
    ]
  );

  const headerElement = (
    <>
      {listHeaderComponent}
      <View style={[styles.tableCard, { backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: isEmptyOrLoading ? 1 : 0 }]}>
        <View style={[styles.tableCardHeader, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.tableCardTitle, { color: colors.textPrimary }]}>{t('Container Manifest')}</Text>
            <Text style={[styles.tableCardSub, { color: colors.textMuted }]}>
              {allScannedItems.length > 5 && !showAllCartItems
                ? `${t('ALL PALLETS')} · ${t('Latest 5 of')} ${allScannedItems.length} ${t('lines')}`
                : `${t('ALL PALLETS')} · ${t('Showing all')} ${allScannedItems.length} ${t('lines')}`}
            </Text>
          </View>
          {allScannedItems.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {allScannedItems.length > 5 && (
                <TouchableOpacity
                  style={[
                    styles.refreshBtn,
                    {
                      backgroundColor: colors.surface3,
                      borderColor: colors.border,
                      borderWidth: 1,
                    },
                  ]}
                  onPress={() => setShowAllCartItems(!showAllCartItems)}
                >
                  <Ionicons
                    name={showAllCartItems ? 'chevron-up-outline' : 'chevron-down-outline'}
                    size={14}
                    color={colors.textPrimary}
                  />
                  <Text style={[styles.refreshBtnText, { color: colors.textPrimary }]}>
                    {showAllCartItems ? t('See Less') : t('See More')}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.refreshBtn, { backgroundColor: colors.primaryMuted }]}
                onPress={onReload}
              >
                <Ionicons name="refresh" size={14} color={colors.primary} />
                <Text style={[styles.refreshBtnText, { color: colors.primary }]}>{t('Reload')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {loading && allScannedItems.length === 0 ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.emptyTableSub, { color: colors.textMuted }]}>{t('Loading manifest data...')}</Text>
          </View>
        ) : allScannedItems.length === 0 ? (
          <View style={styles.emptyTable}>
            <View style={[styles.emptyIconBox, { backgroundColor: colors.surface2 }]}>
              <Ionicons name="barcode-outline" size={28} color={colors.textMuted} />
            </View>
            <Text style={[styles.emptyTableTitle, { color: colors.textSecondary }]}>
              {t('No items scanned to container')}
            </Text>
            <Text style={[styles.emptyTableSub, { color: colors.textMuted }]}>
              {t('Scan carton / SKU barcode to load onto pallet')}
            </Text>
          </View>
        ) : (
          <View style={[styles.tableHeaderRow, { backgroundColor: colors.surface2, borderBottomColor: colors.border }]}>
            <Text style={[styles.thCell, { color: colors.textMuted, width: 24, textAlign: 'center' }]}>#</Text>
            <Text style={[styles.thCell, { color: colors.textMuted, width: 72 }]}>{t('TIER')}</Text>
            <Text style={[styles.thCell, { color: colors.textMuted, flex: 1 }]}>{t('ITEM SKU')}</Text>
            <Text style={[styles.thCell, { color: colors.textMuted, width: 32, textAlign: 'center' }]}>{t('ORD')}</Text>
            <Text style={[styles.thCell, { color: colors.textMuted, width: 44, textAlign: 'center' }]}>{t('PKD')}</Text>
            <Text style={[styles.thCell, { color: colors.textMuted, width: 28, textAlign: 'center' }]}>{t('DIF')}</Text>
            <Text style={[styles.thCell, { color: colors.textMuted, width: 50, textAlign: 'center' }]}>{t('STAT')}</Text>
          </View>
        )}
      </View>
    </>
  );

  const footerElement = (
    <>
      {!isEmptyOrLoading && showAllCartItems && remainingItemsCount > 0 && (
        <TouchableOpacity
          style={[styles.limitedCartFooter, { borderTopColor: colors.border, borderBottomColor: colors.border, borderBottomWidth: 1, backgroundColor: colors.surface2 }]}
          onPress={() => setLoadedCount((prev) => prev + CART_PAGE_SIZE)}
          activeOpacity={0.75}
        >
          <Ionicons name="chevron-down-circle-outline" size={14} color={colors.primary} />
          <Text style={[styles.limitedCartFooterText, { color: colors.primary, fontWeight: '700' }]}>
            {t('Load More')} ({Math.min(CART_PAGE_SIZE, remainingItemsCount)} / {remainingItemsCount} {t('remaining')})
          </Text>
        </TouchableOpacity>
      )}
      {!isEmptyOrLoading && allScannedItems.length > 5 && (
        <View style={[styles.limitedCartFooter, { borderTopColor: colors.border, borderBottomColor: colors.border, borderBottomWidth: 1, backgroundColor: colors.surface2 }]}>
          <Ionicons name="layers-outline" size={13} color={colors.primary} />
          <Text style={[styles.limitedCartFooterText, { color: colors.textMuted }]}>
            {showAllCartItems
              ? `${t('Showing')} ${visibleItems.length} ${t('of')} ${allScannedItems.length} ${t('scanned items · All items are saved & counted')}`
              : `${t('Showing latest 5 of')} ${allScannedItems.length} ${t('scanned items · All items are saved & counted')}`}
          </Text>
        </View>
      )}
      {listFooterComponent}
    </>
  );

  return (
    <FlatList
      data={visibleItems}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={headerElement}
      ListFooterComponent={footerElement}
      contentContainerStyle={contentContainerStyle}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={50}
      windowSize={5}
      removeClippedSubviews={false}
    />
  );
});

const styles = StyleSheet.create({
  tableCard: {
    borderBottomWidth: 1,
  },
  tableCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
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
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  refreshBtnText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  emptyTable: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTableTitle: {
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  emptyTableSub: {
    fontSize: 13,
    fontFamily: monoFont,
    marginTop: 2,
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
    letterSpacing: 0.3,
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
    borderRadius: 4,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  boxTagDisabled: {
    opacity: 0.5,
  },
  boxTagText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '700',
    flexShrink: 1,
  },
  rowItemCode: {
    fontSize: 14,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  rowTextCancelled: {
    textDecorationLine: 'line-through',
  },
  rowNum: {
    fontSize: 13,
    fontFamily: monoFont,
  },
  packedQtyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 3,
  },
  packedQtyPillDisabled: {
    opacity: 0.5,
  },
  packedQtyText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  rowDiffText: {
    fontSize: 13,
    fontFamily: monoFont,
  },
  statusBadge: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  limitedCartFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    gap: 6,
  },
  limitedCartFooterText: {
    fontSize: 13,
    fontFamily: monoFont,
  },
});
