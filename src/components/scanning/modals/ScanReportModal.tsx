import React, { useMemo, useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  FlatList,
  SectionList,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { ScanItem, ScanSummary } from '../../../types';
import { borderRadius, spacing, monoFont } from '../../../constants/theme';
import { calculateCumulativePackedMap, SkuStat } from '../../../utils/scanHelpers';

interface ScanReportModalProps {
  visible: boolean;
  reportFilter: 'total' | 'scanned' | 'revised' | 'cancelled' | 'pending';
  cleanDoc: string;
  departments?: string[];
  summary: ScanSummary;
  reportItems: ScanItem[];
  revisedItemIds: Set<number>;
  skuStatsMap: Map<string, SkuStat>;
  formatItemBoxNo: (boxVal: any) => string;
  getStatusBadge: (status: string) => { label: string; color: string; bg: string; border: string };
  onFilterChange: (filter: 'total' | 'scanned' | 'revised' | 'cancelled' | 'pending') => void;
  onEditItem?: (item: ScanItem) => void;
  onEditBox?: (item: ScanItem) => void;
  onClose: () => void;
}

interface ReportItemCardProps {
  item: ScanItem;
  index: number;
  colors: any;
  t: (str: string) => string;
  revisedItemIds: Set<number>;
  skuStatsMap: Map<string, SkuStat>;
  cumulativePackedMap: Map<any, number>;
  formatItemBoxNo: (boxVal: any) => string;
  getStatusBadge: (status: string) => { label: string; color: string; bg: string; border: string };
  onEditItem?: (item: ScanItem) => void;
  onEditBox?: (item: ScanItem) => void;
}

const ReportItemCard: React.FC<ReportItemCardProps> = React.memo(({
  item,
  index,
  colors,
  t,
  revisedItemIds,
  skuStatsMap,
  cumulativePackedMap,
  formatItemBoxNo,
  getStatusBadge,
  onEditItem,
  onEditBox,
}) => {
  const isCancelled = item.itemstatus === 'cancelled';
  const isPending = item.itemstatus === 'pending';
  const skuKey = String(item.itemcode || '').trim().toLowerCase();
  const skuStats = skuStatsMap.get(skuKey);

  const requestedQty = Number(item.requested_quantity ?? (item as any).qty ?? 1) || 1;
  const packedQty = Number(item.packedqty ?? (item as any).packed_qty ?? 0);
  const totalSkuPacked = skuStats ? skuStats.totalPacked : packedQty;
  const itemCumulativePacked = cumulativePackedMap.get(item) ?? packedQty;
  const diff = isCancelled ? 0 : isPending ? -requestedQty : itemCumulativePacked - requestedQty;
  const diffText = isCancelled ? '—' : diff > 0 ? `+${diff}` : `${diff}`;

  const isRevised =
    !isCancelled &&
    !isPending &&
    (item.itemstatus === 'revised' ||
      revisedItemIds.has(item.id) ||
      totalSkuPacked !== requestedQty ||
      (skuStats && skuStats.rowCount > 1));

  const currentStatus = isPending
    ? 'pending'
    : isCancelled
    ? 'cancelled'
    : isRevised
    ? 'revised'
    : item.itemstatus || 'scanned';

  const badge = isPending
    ? { label: t('PENDING'), color: colors.amber, bg: colors.amberMuted, border: colors.amber }
    : getStatusBadge(currentStatus);

  return (
    <View
      style={[
        styles.itemCard,
        {
          borderColor: colors.border,
          backgroundColor: isCancelled ? `${colors.surface}80` : colors.surface,
        },
        isCancelled && styles.tableRowCancelled,
      ]}
    >
      {/* Compact Row 1: #Index, SKU, Box Pill, Status Badge */}
      <View style={styles.itemTopRow}>
        <View style={[styles.indexCircle, { backgroundColor: colors.surface3 }]}>
          <Text style={[styles.indexText, { color: colors.textMuted }]}>
            {index + 1}
          </Text>
        </View>

        <View style={styles.skuWrap}>
          <Text style={[styles.skuLabel, { color: colors.textMuted }]}>
            {t('SKU')}:
          </Text>
          <Text
            style={[
              styles.skuValue,
              { color: colors.textPrimary },
              isCancelled && [styles.rowTextCancelled, { color: colors.textMuted }],
            ]}
            numberOfLines={1}
          >
            {item.itemcode}
          </Text>
        </View>

        {!isCancelled && !isPending && onEditBox ? (
          <TouchableOpacity
            onPress={() => onEditBox(item)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            style={[styles.boxTag, { backgroundColor: colors.primaryMuted }]}
          >
            <Text style={[styles.boxTagText, { color: colors.primary }]} numberOfLines={1}>
              {formatItemBoxNo(item.box_no)}
            </Text>
            <Ionicons name="pencil" size={9} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={[styles.boxTag, { backgroundColor: isPending ? colors.surface3 : colors.primaryMuted }]}>
            <Text style={[styles.boxTagText, { color: isPending ? colors.textMuted : colors.primary }]} numberOfLines={1}>
              {isPending ? '—' : formatItemBoxNo(item.box_no)}
            </Text>
          </View>
        )}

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

      {/* Compact Row 2: Inline Stat Strip (ORD | PUT | DIF) */}
      <View
        style={[
          styles.statChipsBar,
          {
            backgroundColor: colors.surface2,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.statChipInline}>
          <Text style={[styles.statChipLabel, { color: colors.textMuted }]}>{t('ORD')}:</Text>
          <Text style={[styles.statChipVal, { color: colors.textSecondary }]}>{Math.floor(requestedQty)}</Text>
        </View>

        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

        <View style={styles.statChipInline}>
          <Text style={[styles.statChipLabel, { color: colors.textMuted }]}>{t('PUT')}:</Text>
          {!isCancelled && !isPending && onEditItem ? (
            <TouchableOpacity
              onPress={() => onEditItem(item)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={[styles.editQtyPill, { backgroundColor: colors.primaryMuted }]}
            >
              <Text style={[styles.statChipVal, { color: colors.primary }]}>
                {Math.floor(packedQty)}
              </Text>
              <Ionicons name="pencil" size={10} color={colors.primary} />
            </TouchableOpacity>
          ) : (
            <Text style={[styles.statChipVal, { color: isPending ? colors.amber : isCancelled ? colors.textMuted : colors.primary }]}>
              {Math.floor(packedQty)}
            </Text>
          )}
        </View>

        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

        <View style={styles.statChipInline}>
          <Text style={[styles.statChipLabel, { color: colors.textMuted }]}>{t('DIF')}:</Text>
          <Text
            style={[
              styles.statChipVal,
              {
                color: isCancelled
                  ? colors.textMuted
                  : diff === 0
                  ? colors.emerald
                  : diff < 0
                  ? colors.amber
                  : colors.red,
              },
            ]}
          >
            {diffText}
          </Text>
        </View>
      </View>
    </View>
  );
});

export const ScanReportModal: React.FC<ScanReportModalProps> = ({
  visible,
  reportFilter,
  cleanDoc,
  departments,
  summary,
  reportItems,
  revisedItemIds,
  skuStatsMap,
  formatItemBoxNo,
  getStatusBadge,
  onFilterChange,
  onEditItem,
  onEditBox,
  onClose,
}) => {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!visible) {
      setSearchQuery('');
      setExpandedDepts({});
    }
  }, [visible]);

  const toggleDeptExpanded = useCallback((dept: string) => {
    setExpandedDepts((prev) => ({ ...prev, [dept]: !prev[dept] }));
  }, []);

  const cumulativePackedMap = useMemo(
    () => (visible ? calculateCumulativePackedMap(reportItems) : new Map<any, number>()),
    [visible, reportItems]
  );

  const filteredReportItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reportItems;
    return reportItems.filter((item) => {
      const code = String(item.itemcode || '').toLowerCase();
      const box = String(item.box_no || '').toLowerCase();
      const formattedBox = formatItemBoxNo(item.box_no).toLowerCase();
      const dept = String(item.department || '').toLowerCase();
      return code.includes(q) || box.includes(q) || formattedBox.includes(q) || dept.includes(q);
    });
  }, [reportItems, searchQuery, formatItemBoxNo]);

  const departmentSections = useMemo(() => {
    if (reportFilter !== 'total' && reportFilter !== 'pending') return [];
    const allowedDepts =
      departments && departments.length > 0
        ? new Set(departments.map((d) => d.trim().toLowerCase()).filter(Boolean))
        : null;

    const groups = new Map<string, { items: ScanItem[]; packedQty: number; requestedQty: number }>();
    if (departments && departments.length > 0 && !searchQuery.trim()) {
      departments.forEach((d) => {
        const name = d.trim();
        if (name && !groups.has(name)) {
          groups.set(name, { items: [], packedQty: 0, requestedQty: 0 });
        }
      });
    }

    for (let i = 0; i < filteredReportItems.length; i++) {
      const item = filteredReportItems[i];
      const rawDept = String(item.department || '').trim();
      if (allowedDepts && !allowedDepts.has(rawDept.toLowerCase())) {
        continue;
      }
      const dept = rawDept || t('General');
      let group = groups.get(dept);
      if (!group) {
        // Match case-insensitively against pre-seeded selected department keys
        const matchedKey = Array.from(groups.keys()).find(
          (k) => k.toLowerCase() === dept.toLowerCase()
        );
        if (matchedKey) {
          group = groups.get(matchedKey)!;
        } else {
          group = { items: [], packedQty: 0, requestedQty: 0 };
          groups.set(dept, group);
        }
      }
      group.items.push(item);
      if (item.itemstatus !== 'cancelled') {
        group.packedQty += Number(item.packedqty ?? (item as any).packed_qty ?? 0);
        group.requestedQty += Number(item.requested_quantity ?? (item as any).qty ?? 1) || 1;
      }
    }
    const isSearching = searchQuery.trim().length > 0;
    return Array.from(groups.entries()).map(([title, group]) => {
      const isExpanded = isSearching || Boolean(expandedDepts[title]);
      return {
        title,
        count: group.items.length,
        packedQty: group.packedQty,
        requestedQty: group.requestedQty,
        isExpanded,
        data: isExpanded ? group.items : [],
      };
    });
  }, [reportFilter, departments, filteredReportItems, searchQuery, expandedDepts, t]);

  const renderSectionItem = useCallback(
    ({ item, index }: { item: ScanItem; index: number }) => (
      <View style={[styles.treeChildWrap, { borderLeftColor: colors.border }]}>
        <ReportItemCard
          item={item}
          index={index}
          colors={colors}
          t={t}
          revisedItemIds={revisedItemIds}
          skuStatsMap={skuStatsMap}
          cumulativePackedMap={cumulativePackedMap}
          formatItemBoxNo={formatItemBoxNo}
          getStatusBadge={getStatusBadge}
          onEditItem={undefined}
        />
      </View>
    ),
    [colors, t, revisedItemIds, skuStatsMap, cumulativePackedMap, formatItemBoxNo, getStatusBadge]
  );

  const renderItem = useCallback(
    ({ item, index }: { item: ScanItem; index: number }) => (
      <ReportItemCard
        item={item}
        index={index}
        colors={colors}
        t={t}
        revisedItemIds={revisedItemIds}
        skuStatsMap={skuStatsMap}
        cumulativePackedMap={cumulativePackedMap}
        formatItemBoxNo={formatItemBoxNo}
        getStatusBadge={getStatusBadge}
        onEditItem={reportFilter === 'scanned' ? onEditItem : undefined}
        onEditBox={reportFilter === 'scanned' ? onEditBox : undefined}
      />
    ),
    [colors, t, revisedItemIds, skuStatsMap, cumulativePackedMap, formatItemBoxNo, getStatusBadge, reportFilter, onEditItem, onEditBox]
  );

  const keyExtractor = useCallback(
    (item: ScanItem, index: number) => `${item.id ?? 'row'}_${index}`,
    []
  );

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.modalBackdrop,
          {
            paddingTop: Math.max(insets.top, spacing.sm),
            paddingBottom: Math.max(insets.bottom, spacing.sm),
          },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />
        <View
          style={[
            styles.reportModalCard,
            { backgroundColor: colors.surface2, borderColor: colors.border },
          ]}
        >
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <View style={[styles.modalIconBox, { backgroundColor: colors.primaryMuted }]}>
              <Ionicons name="stats-chart" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {t('Scan Statistics Report')}
              </Text>
              <Text style={[styles.modalSubtitle, { color: colors.textMuted }]}>
                {t('Doc:')} {cleanDoc} · {summary.packed_qty}/{summary.requested_qty || summary.total_items} {t('packed')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ padding: 4 }}
            >
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Filter Selector Tabs */}
          <View style={[styles.reportFilterRow, { borderBottomColor: colors.border }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 4 }}>
              <TouchableOpacity
                onPress={() => onFilterChange('total')}
                style={[
                  styles.reportFilterTab,
                  {
                    backgroundColor: reportFilter === 'total' ? colors.surface3 : colors.surface,
                    borderColor: reportFilter === 'total' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.reportFilterTabText,
                    { color: reportFilter === 'total' ? colors.primary : colors.textMuted },
                  ]}
                >
                  {t('TOTAL')} ({summary.total_items})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onFilterChange('scanned')}
                style={[
                  styles.reportFilterTab,
                  {
                    backgroundColor: reportFilter === 'scanned' ? `${colors.emerald}20` : colors.surface,
                    borderColor: reportFilter === 'scanned' ? colors.emerald : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.reportFilterTabText,
                    { color: reportFilter === 'scanned' ? colors.emerald : colors.textMuted },
                  ]}
                >
                  {t('SCANNED')} ({summary.scanned_items})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onFilterChange('revised')}
                style={[
                  styles.reportFilterTab,
                  {
                    backgroundColor: reportFilter === 'revised' ? colors.violetMuted : colors.surface,
                    borderColor: reportFilter === 'revised' ? colors.violet : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.reportFilterTabText,
                    { color: reportFilter === 'revised' ? colors.violet : colors.textMuted },
                  ]}
                >
                  {t('REVISED')} ({summary.revised_items})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onFilterChange('cancelled')}
                style={[
                  styles.reportFilterTab,
                  {
                    backgroundColor: reportFilter === 'cancelled' ? colors.redMuted : colors.surface,
                    borderColor: reportFilter === 'cancelled' ? colors.red : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.reportFilterTabText,
                    { color: reportFilter === 'cancelled' ? colors.red : colors.textMuted },
                  ]}
                >
                  {t('CANCELLED')} ({summary.cancelled_items})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onFilterChange('pending')}
                style={[
                  styles.reportFilterTab,
                  {
                    backgroundColor: reportFilter === 'pending' ? colors.amberMuted : colors.surface,
                    borderColor: reportFilter === 'pending' ? colors.amber : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.reportFilterTabText,
                    { color: reportFilter === 'pending' ? colors.amber : colors.textMuted },
                  ]}
                >
                  {t('PENDING')} ({summary.pending_items})
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {/* Search Input */}
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="search-outline" size={16} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder={t('Search by SKU or Box...')}
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Items List inside Modal */}
          <View style={{ flex: 1, minHeight: 200 }}>
            {filteredReportItems.length === 0 ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <Ionicons name="document-text-outline" size={32} color={colors.textMuted} style={{ marginBottom: 8 }} />
                <Text style={[styles.emptyTableSub, { color: colors.textMuted, fontSize: 15 }]}>
                  {searchQuery.trim() ? t('No matching items found') : t('No items scanned yet')}
                </Text>
              </View>
            ) : reportFilter === 'total' || reportFilter === 'pending' ? (
              <SectionList
                sections={departmentSections}
                renderItem={renderSectionItem}
                renderSectionHeader={({ section }) => (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => toggleDeptExpanded(section.title)}
                    style={[
                      styles.deptSectionHeader,
                      {
                        backgroundColor: section.isExpanded ? colors.surface3 : colors.surface,
                        borderColor: section.isExpanded ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                      <Ionicons
                        name={section.isExpanded ? 'chevron-down' : 'chevron-forward'}
                        size={14}
                        color={section.isExpanded ? colors.primary : colors.textMuted}
                      />
                      <Ionicons
                        name={section.isExpanded ? 'folder-open-outline' : 'folder-outline'}
                        size={14}
                        color={colors.primary}
                      />
                      <Text style={[styles.deptSectionTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                        {section.title}
                      </Text>
                    </View>
                    <Text style={[styles.deptSectionMeta, { color: colors.textMuted }]}>
                      {section.count} {t('items')} · {Math.floor(section.packedQty)}/{Math.floor(section.requestedQty)}
                    </Text>
                  </TouchableOpacity>
                )}
                keyExtractor={keyExtractor}
                stickySectionHeadersEnabled={false}
                style={{ flex: 1 }}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={true}
                contentContainerStyle={{ paddingVertical: 4 }}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                windowSize={5}
                removeClippedSubviews={true}
              />
            ) : (
              <FlatList
                data={filteredReportItems}
                renderItem={renderItem}
                keyExtractor={keyExtractor}
                style={{ flex: 1 }}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={true}
                contentContainerStyle={{ paddingVertical: 4 }}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                windowSize={5}
                removeClippedSubviews={true}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.sm,
  },
  reportModalCard: {
    width: '97%',
    maxWidth: 640,
    flex: 1,
    maxHeight: '100%',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  modalIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 13,
    fontFamily: monoFont,
    marginTop: 1,
  },
  reportFilterRow: {
    borderBottomWidth: 1,
    paddingBottom: 6,
    marginBottom: 6,
  },
  reportFilterTab: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  reportFilterTabText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  emptyTableSub: {
    fontSize: 13,
    fontFamily: monoFont,
  },
  tableRowCancelled: {
    opacity: 0.5,
  },
  boxTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  boxTagText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 10,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  rowTextCancelled: {
    textDecorationLine: 'line-through',
  },
  itemCard: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    marginBottom: 6,
    borderRadius: borderRadius.md || 8,
    borderWidth: 1,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  indexCircle: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  skuWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  skuLabel: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  skuValue: {
    flex: 1,
    fontSize: 14,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  statChipsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: borderRadius.sm || 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
  },
  statChipInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statChipLabel: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  statChipVal: {
    fontSize: 14,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  statDivider: {
    width: 1,
    height: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: monoFont,
    paddingVertical: 0,
  },
  editQtyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  deptSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginTop: 6,
    marginBottom: 6,
    gap: 8,
  },
  deptSectionTitle: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  deptSectionMeta: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  treeChildWrap: {
    marginLeft: 10,
    paddingLeft: 10,
    borderLeftWidth: 1.5,
  },
});
