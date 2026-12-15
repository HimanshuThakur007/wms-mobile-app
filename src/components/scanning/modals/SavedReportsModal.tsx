import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { borderRadius, monoFont, spacing } from '../../../constants/theme';
import {
  SavedReportModule,
  SavedReportItem,
  SavedScanReport,
  loadSavedScanReports,
  deleteSavedScanReport,
  clearSavedScanReports,
} from '../../../services/savedReportsStorage';

const ITEMS_PAGE_SIZE = 40;

interface ReportItemRowProps {
  item: SavedReportItem;
  index: number;
  accent: string;
  accentMuted: string;
  colors: {
    border: string;
    surface: string;
    surface2: string;
    textMuted: string;
    textPrimary: string;
    textSecondary: string;
    red: string;
    emerald: string;
  };
}

const ReportItemRow = React.memo<ReportItemRowProps>(
  ({ item: it, index: idx, accent, accentMuted, colors }) => {
    const isCancelled = it.itemstatus === 'cancelled';
    return (
      <View
        style={[
          styles.tableRow,
          {
            borderBottomColor: colors.border,
            backgroundColor: idx % 2 === 1 ? colors.surface2 : colors.surface,
          },
          isCancelled && { opacity: 0.45 },
        ]}
      >
        <Text style={[styles.tdMuted, { color: colors.textMuted, width: 22, textAlign: 'center' }]}>
          {idx + 1}
        </Text>
        <View style={{ width: 64, paddingRight: 4 }}>
          <View style={[styles.locPill, { backgroundColor: accentMuted }]}>
            <Text style={[styles.locPillText, { color: accent }]}>
              {it.locationLabel}
            </Text>
          </View>
        </View>
        <Text
          style={[
            styles.tdSku,
            { color: colors.textPrimary, flex: 1 },
            isCancelled && { textDecorationLine: 'line-through', color: colors.textMuted },
          ]}
        >
          {it.itemcode}
        </Text>
        <Text style={[styles.tdNum, { color: colors.textSecondary, width: 34, textAlign: 'center' }]}>
          {Math.floor(it.requestedQty)}
        </Text>
        <Text style={[styles.tdNum, { color: accent, width: 42, textAlign: 'center' }]}>
          {Math.floor(it.savedQty)}
        </Text>
        <Text
          style={[
            styles.tdStat,
            {
              color: isCancelled ? colors.red : colors.emerald,
              width: 48,
              textAlign: 'center',
            },
          ]}
          numberOfLines={1}
        >
          {it.itemstatus.toUpperCase()}
        </Text>
      </View>
    );
  }
);

interface SavedReportsModalProps {
  visible: boolean;
  module: SavedReportModule;
  onClose: () => void;
  onReportsChanged?: (count: number) => void;
}

export const SavedReportsModal: React.FC<SavedReportsModalProps> = ({
  visible,
  module,
  onClose,
  onReportsChanged,
}) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const [reports, setReports] = useState<SavedScanReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [expandedReportIds, setExpandedReportIds] = useState<Record<string, boolean>>({});
  const [visibleItemCounts, setVisibleItemCounts] = useState<Record<string, number>>({});

  const moduleMeta = useMemo(() => {
    if (module === 'container') {
      return {
        title: t('Container Saved Reports', 'Container Saved Reports'),
        locationHeader: t('PALLET', 'PALLET'),
        docPrefix: t('DOC', 'DOC'),
        accent: colors.amber,
        accentMuted: colors.amberMuted,
        icon: 'boat-outline' as const,
      };
    }
    if (module === 'putaway') {
      return {
        title: t('Putaway Saved Reports', 'Putaway Saved Reports'),
        locationHeader: t('BIN', 'BIN'),
        docPrefix: t('GRN', 'GRN'),
        accent: colors.violet,
        accentMuted: colors.violetMuted,
        icon: 'layers-outline' as const,
      };
    }
    return {
      title: t('Packing Saved Reports', 'Packing Saved Reports'),
      locationHeader: t('BOX', 'BOX'),
      docPrefix: t('DOC', 'DOC'),
      accent: colors.primary,
      accentMuted: colors.primaryMuted,
      icon: 'cube-outline' as const,
    };
  }, [module, colors, t]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadSavedScanReports(module);
      setReports(data);
      onReportsChanged?.(data.length);
    } finally {
      setLoading(false);
    }
  }, [module, onReportsChanged]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim().toLowerCase());
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (visible) {
      setSearchQuery('');
      setDebouncedQuery('');
      setExpandedReportIds({});
      setVisibleItemCounts({});
      fetchReports();
    }
  }, [visible, fetchReports]);

  const filteredReports = useMemo(() => {
    const q = debouncedQuery;
    if (!q) return reports;
    return reports.filter((r) => {
      if (r.docNumber.toLowerCase().includes(q)) return true;
      if (r.departments.some((d) => d.toLowerCase().includes(q))) return true;
      return r.items.some(
        (it) =>
          it.itemcode.toLowerCase().includes(q) ||
          it.locationLabel.toLowerCase().includes(q)
      );
    });
  }, [reports, debouncedQuery]);

  const toggleExpand = useCallback((id: string) => {
    setExpandedReportIds((prev) => {
      const nextOpen = !prev[id];
      if (nextOpen) {
        setVisibleItemCounts((counts) =>
          counts[id] ? counts : { ...counts, [id]: ITEMS_PAGE_SIZE }
        );
      }
      return { ...prev, [id]: nextOpen };
    });
  }, []);

  const handleLoadMoreItems = useCallback((reportId: string, totalCount: number) => {
    setVisibleItemCounts((prev) => ({
      ...prev,
      [reportId]: Math.min((prev[reportId] ?? ITEMS_PAGE_SIZE) + ITEMS_PAGE_SIZE, totalCount),
    }));
  }, []);

  const handleDeleteReport = (report: SavedScanReport) => {
    Alert.alert(
      t('Delete Report', 'Delete Report'),
      `${t('Delete saved report for', 'Delete saved report for')} ${moduleMeta.docPrefix} ${report.docNumber}?`,
      [
        { text: t('Cancel', 'Cancel'), style: 'cancel' },
        {
          text: t('Delete', 'Delete'),
          style: 'destructive',
          onPress: async () => {
            const updated = await deleteSavedScanReport(module, report.id);
            setReports(updated);
            onReportsChanged?.(updated.length);
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    if (reports.length === 0) return;
    Alert.alert(
      t('Clear All Reports', 'Clear All Reports'),
      t('Delete all saved reports for this module?', 'Delete all saved reports for this module?'),
      [
        { text: t('Cancel', 'Cancel'), style: 'cancel' },
        {
          text: t('Delete All', 'Delete All'),
          style: 'destructive',
          onPress: async () => {
            await clearSavedScanReports(module);
            setReports([]);
            onReportsChanged?.(0);
          },
        },
      ]
    );
  };

  const formatTimestamp = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const renderReportCard = useCallback(
    ({ item: report }: { item: SavedScanReport }) => {
      const isExpanded = Boolean(expandedReportIds[report.id]);
      const matchingItems =
        isExpanded && debouncedQuery
          ? report.items.filter(
              (it) =>
                it.itemcode.toLowerCase().includes(debouncedQuery) ||
                it.locationLabel.toLowerCase().includes(debouncedQuery)
            )
          : report.items;
      const itemSource =
        isExpanded && debouncedQuery && matchingItems.length > 0
          ? matchingItems
          : report.items;
      const visibleLimit = visibleItemCounts[report.id] ?? ITEMS_PAGE_SIZE;
      const visibleItems = isExpanded ? itemSource.slice(0, visibleLimit) : [];
      const remainingCount = isExpanded ? Math.max(0, itemSource.length - visibleItems.length) : 0;

      return (
      <View style={[styles.reportCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {/* Card Header */}
        <View style={styles.cardTopRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.docRow}>
              <View style={[styles.docPill, { backgroundColor: moduleMeta.accentMuted }]}>
                <Text style={[styles.docPillText, { color: moduleMeta.accent }]}>
                  {moduleMeta.docPrefix}: {report.docNumber}
                </Text>
              </View>
              <View style={[styles.savedBadge, { backgroundColor: `${colors.emerald}22` }]}>
                <Ionicons name="checkmark-circle" size={11} color={colors.emerald} />
                <Text style={[styles.savedBadgeText, { color: colors.emerald }]}>
                  {t('SAVED', 'SAVED')}
                </Text>
              </View>
            </View>

            <Text style={[styles.timeText, { color: colors.textMuted }]}>
              {formatTimestamp(report.savedAt)}
              {report.departments.length > 0 ? ` · ${report.departments.join(', ')}` : ''}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.deleteBtn, { backgroundColor: colors.redMuted }]}
            onPress={() => handleDeleteReport(report)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons name="trash-outline" size={14} color={colors.red} />
            <Text style={[styles.deleteBtnText, { color: colors.red }]}>{t('Delete', 'Delete')}</Text>
          </TouchableOpacity>
        </View>

        {/* Summary Strip */}
        <View style={[styles.statsStrip, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
          <View style={styles.statCell}>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>{t('LINES', 'LINES')}</Text>
            <Text style={[styles.statVal, { color: colors.textPrimary }]}>{report.totalLines}</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statCell}>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>{t('SAVED UNITS', 'SAVED UNITS')}</Text>
            <Text style={[styles.statVal, { color: moduleMeta.accent }]}>{report.totalSavedUnits}</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statCell}>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>{t('ORDERED', 'ORDERED')}</Text>
            <Text style={[styles.statVal, { color: colors.textSecondary }]}>{report.totalRequestedUnits}</Text>
          </View>
        </View>

        {report.serverMessage ? (
          <Text style={[styles.serverMsg, { color: colors.textSecondary }]} numberOfLines={2}>
            {t('Server', 'Server')}: {report.serverMessage}
          </Text>
        ) : null}

        {/* Expand / Collapse Items */}
        <TouchableOpacity
          style={[styles.expandBtn, { borderTopColor: colors.border }]}
          onPress={() => toggleExpand(report.id)}
        >
          <Text style={[styles.expandBtnText, { color: moduleMeta.accent }]}>
            {isExpanded
              ? t('Hide Saved Items', 'Hide Saved Items')
              : `${t('Validate Items', 'Validate Items')} (${report.items.length})`}
          </Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={15}
            color={moduleMeta.accent}
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={[styles.itemsTable, { borderTopColor: colors.border }]}>
            <View style={[styles.tableHeaderRow, { backgroundColor: colors.surface2, borderBottomColor: colors.border }]}>
              <Text style={[styles.thCell, { color: colors.textMuted, width: 22, textAlign: 'center' }]}>#</Text>
              <Text style={[styles.thCell, { color: colors.textMuted, width: 64 }]}>{moduleMeta.locationHeader}</Text>
              <Text style={[styles.thCell, { color: colors.textMuted, flex: 1 }]}>{t('ITEM SKU', 'ITEM SKU')}</Text>
              <Text style={[styles.thCell, { color: colors.textMuted, width: 34, textAlign: 'center' }]}>{t('ORD', 'ORD')}</Text>
              <Text style={[styles.thCell, { color: colors.textMuted, width: 42, textAlign: 'center' }]}>{t('SAVED', 'SAVED')}</Text>
              <Text style={[styles.thCell, { color: colors.textMuted, width: 48, textAlign: 'center' }]}>{t('STAT', 'STAT')}</Text>
            </View>

            {visibleItems.map((it, idx) => (
              <ReportItemRow
                key={`${report.id}_${it.id}_${idx}`}
                item={it}
                index={idx}
                accent={moduleMeta.accent}
                accentMuted={moduleMeta.accentMuted}
                colors={colors}
              />
            ))}

            {remainingCount > 0 && (
              <TouchableOpacity
                style={[styles.loadMoreBtn, { borderTopColor: colors.border, backgroundColor: colors.surface2 }]}
                onPress={() => handleLoadMoreItems(report.id, itemSource.length)}
              >
                <Text style={[styles.loadMoreText, { color: moduleMeta.accent }]}>
                  {t('Show More', 'Show More')} ({Math.min(ITEMS_PAGE_SIZE, remainingCount)} / {remainingCount} {t('remaining', 'remaining')})
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
    },
    [
      expandedReportIds,
      debouncedQuery,
      visibleItemCounts,
      colors,
      moduleMeta,
      t,
      toggleExpand,
      handleLoadMoreItems,
    ]
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.root,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          },
        ]}
      >
        {/* Top Modal Header */}
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={[styles.headerIconBox, { backgroundColor: moduleMeta.accentMuted }]}>
            <Ionicons name={moduleMeta.icon} size={18} color={moduleMeta.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {moduleMeta.title}
            </Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]}>
              {reports.length} {t('saved reports available for validation', 'saved reports available for validation')}
            </Text>
          </View>
          {reports.length > 0 && (
            <TouchableOpacity
              style={[styles.clearAllBtn, { backgroundColor: colors.redMuted }]}
              onPress={handleClearAll}
            >
              <Text style={[styles.clearAllText, { color: colors.red }]}>{t('Clear All', 'Clear All')}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.closeBtn, { backgroundColor: colors.surface2, borderColor: colors.border }]}
            onPress={onClose}
          >
            <Ionicons name="close" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={[styles.searchWrap, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={[styles.searchBox, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
            <Ionicons name="search" size={16} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder={t('Search Doc/GRN, SKU, or Bin/Box/Pallet...', 'Search Doc/GRN, SKU, or Bin/Box/Pallet...')}
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="characters"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={moduleMeta.accent} />
          </View>
        ) : filteredReports.length === 0 ? (
          <View style={styles.centerState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.surface2 }]}>
              <Ionicons name="document-text-outline" size={32} color={colors.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
              {t('No Saved Reports', 'No Saved Reports')}
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              {t(
                'Reports are automatically saved here after you submit a batch so you can validate and delete them.',
                'Reports are automatically saved here after you submit a batch so you can validate and delete them.'
              )}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredReports}
            keyExtractor={(item) => item.id}
            renderItem={renderReportCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            initialNumToRender={8}
            maxToRenderPerBatch={5}
            windowSize={5}
            removeClippedSubviews={Platform.OS === 'android'}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerIconBox: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 11,
    fontFamily: monoFont,
    marginTop: 1,
  },
  clearAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  clearAllText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    height: 38,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: monoFont,
    paddingVertical: 0,
  },
  listContent: {
    padding: spacing.md,
    gap: 12,
    paddingBottom: 28,
  },
  reportCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: 12,
    gap: 8,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  docPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  docPillText: {
    fontSize: 12,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  savedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  savedBadgeText: {
    fontSize: 10,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  timeText: {
    fontSize: 11,
    fontFamily: monoFont,
    marginTop: 5,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  deleteBtnText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginBottom: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    paddingVertical: 8,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 22,
  },
  statLabel: {
    fontSize: 9,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  statVal: {
    fontSize: 14,
    fontFamily: monoFont,
    fontWeight: '800',
    marginTop: 1,
  },
  serverMsg: {
    fontSize: 11,
    fontFamily: monoFont,
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderTopWidth: 1,
  },
  expandBtnText: {
    fontSize: 12,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  itemsTable: {
    borderTopWidth: 1,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  thCell: {
    fontSize: 9.5,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  tdMuted: {
    fontSize: 11,
    fontFamily: monoFont,
  },
  locPill: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  locPillText: {
    fontSize: 10,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  tdSku: {
    fontSize: 12,
    fontFamily: monoFont,
    fontWeight: '700',
    paddingRight: 4,
  },
  tdNum: {
    fontSize: 12,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  tdStat: {
    fontSize: 9,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  loadMoreBtn: {
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
  },
  loadMoreText: {
    fontSize: 12,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 12,
    fontFamily: monoFont,
    textAlign: 'center',
    lineHeight: 18,
  },
});
