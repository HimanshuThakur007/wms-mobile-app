import React, { useMemo, useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import { useLanguage } from '../../../src/context/LanguageContext';
import { AppHeader } from '../../../src/components/common/AppHeader';
import { DocumentSelectSheet } from '../../../src/components/common/DocumentSelectSheet';
import { DepartmentSelectSheet } from '../../../src/components/common/DepartmentSelectSheet';
import { DataSyncModal } from '../../../src/components/common/DataSyncModal';
import { ApiLoadingOverlay } from '../../../src/components/common/ApiLoadingOverlay';
import { SavedReportsModal } from '../../../src/components/scanning/modals/SavedReportsModal';
import { loadSavedScanReports } from '../../../src/services/savedReportsStorage';
import { syncDocumentScanningData } from '../../../src/services/localScanningCache';
import { useDocumentRegistrationSession } from '../../../src/hooks/useDocumentRegistrationSession';
import { borderRadius, spacing, monoFont } from '../../../src/constants/theme';

export default function WmsRegistrationScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [savedReportsVisible, setSavedReportsVisible] = useState(false);
  const [savedReportCount, setSavedReportCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      loadSavedScanReports('packing').then((list) => setSavedReportCount(list.length));
    }, [])
  );
  const [expandedDocNos, setExpandedDocNos] = useState<Record<string, boolean>>({});

  const toggleDocExpanded = useCallback((docNo: string) => {
    setExpandedDocNos((prev) => ({ ...prev, [docNo]: !prev[docNo] }));
  }, []);

  const userId = user?.id ? Number(user.id) : 1;
  const userName = user?.name || 'Operator';

  const session = useDocumentRegistrationSession({
    userId,
    userName,
    defaultTab: (params.tab as 'register' | 'scan') || 'register',
    fallbackDepts: ['General Packing', 'Receiving', 'Shipping', 'Quality Control'],
  });

  useFocusEffect(
    React.useCallback(() => {
      session.loadData();
    }, [session.loadData])
  );

  const registeredDocs = useMemo(() => {
    const map = new Map<
      string,
      { doc_no: string; organization_name: string; branch_name: string; departments: string[] }
    >();

    session.registrations.forEach((r) => {
      const docNo = r.doc_no || r.document_number || '';
      if (!docNo) return;
      if (!map.has(docNo)) {
        map.set(docNo, {
          doc_no: docNo,
          organization_name: r.organization_name || 'Organization',
          branch_name: r.branch_name || '',
          departments: [],
        });
      }
      const entry = map.get(docNo)!;
      if (!entry.branch_name && r.branch_name) {
        entry.branch_name = r.branch_name;
      }
      const dept = r.department || 'Packing';
      if (!entry.departments.includes(dept)) {
        entry.departments.push(dept);
      }
    });

    return Array.from(map.values());
  }, [session.registrations]);

  const allScanRows = useMemo(() => {
    const rows: { id: string; doc_no: string; organization_name: string; branch_name: string; department: string }[] = [];

    registeredDocs.forEach((d) => {
      d.departments.forEach((dept) => {
        rows.push({
          id: `${d.doc_no}__${dept}`,
          doc_no: d.doc_no,
          organization_name: d.organization_name,
          branch_name: d.branch_name,
          department: dept,
        });
      });
    });

    return rows;
  }, [registeredDocs]);

  const scanRows = useMemo(() => {
    const q = session.scanSearch.toLowerCase().trim();
    if (!q) return allScanRows;
    return allScanRows.filter(
      (r) =>
        r.doc_no.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.branch_name.toLowerCase().includes(q) ||
        r.organization_name.toLowerCase().includes(q)
    );
  }, [allScanRows, session.scanSearch]);

  const selectedScanRows = useMemo(() => {
    return allScanRows.filter((r) => session.selectedScanRowIds.includes(r.id));
  }, [allScanRows, session.selectedScanRowIds]);

  const activeScanDocNo = useMemo(() => {
    return selectedScanRows.length > 0 ? selectedScanRows[0].doc_no : null;
  }, [selectedScanRows]);

  const groupedScanDocs = useMemo(() => {
    const map = new Map<
      string,
      {
        doc_no: string;
        organization_name: string;
        branch_name: string;
        rows: { id: string; doc_no: string; organization_name: string; branch_name: string; department: string }[];
      }
    >();

    scanRows.forEach((row) => {
      if (!map.has(row.doc_no)) {
        map.set(row.doc_no, {
          doc_no: row.doc_no,
          organization_name: row.organization_name,
          branch_name: row.branch_name,
          rows: [],
        });
      }
      map.get(row.doc_no)!.rows.push(row);
    });

    return Array.from(map.values());
  }, [scanRows]);

  const handleToggleScanRow = (row: { id: string; doc_no: string }) => {
    session.setSelectedScanRowIds((prev) => {
      if (prev.includes(row.id)) {
        return prev.filter((id) => id !== row.id);
      }
      const currentActiveDoc = allScanRows.find((r) => prev.includes(r.id))?.doc_no;
      if (currentActiveDoc && currentActiveDoc !== row.doc_no) {
        return prev;
      }
      return [...prev, row.id];
    });
  };

  const handleToggleDocAll = (docGroup: { doc_no: string; rows: { id: string }[] }) => {
    if (activeScanDocNo && activeScanDocNo !== docGroup.doc_no) return;
    session.toggleAllScanRows(docGroup.rows.map((r) => r.id));
  };

  const handleClearScanSelection = () => {
    session.setSelectedScanRowIds([]);
  };

  const handleStartScan = async () => {
    if (selectedScanRows.length === 0) return;
    const docNos = Array.from(new Set(selectedScanRows.map((r) => r.doc_no)));
    const orgName = selectedScanRows[0]?.organization_name || 'Organization';
    const branchNames = Array.from(new Set(selectedScanRows.map((r) => r.branch_name).filter(Boolean))).join(', ');
    const depts = Array.from(new Set(selectedScanRows.map((r) => r.department))).join(',');
    const primaryDocNo = docNos.join(', ');

    try {
      await Promise.all(
        docNos.map((docNo) => {
          const docDepts = Array.from(
            new Set(
              selectedScanRows
                .filter((r) => r.doc_no === docNo)
                .map((r) => r.department)
                .filter(Boolean)
            )
          );
          return session.startDataSync(docNo, docDepts);
        })
      );
      router.push({
        pathname: '/(tabs)/packing/wms-scanning',
        params: {
          document_number: primaryDocNo,
          organization_name: orgName,
          branch_name: branchNames,
          departments: depts,
          user_id: String(userId),
        },
      });
    } catch (err) {
      console.error('Data sync error:', err);
      router.push({
        pathname: '/(tabs)/packing/wms-scanning',
        params: {
          document_number: primaryDocNo,
          organization_name: orgName,
          branch_name: branchNames,
          departments: depts,
          user_id: String(userId),
        },
      });
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Unified Header */}
      <AppHeader
        showBack
        moduleTag={t('WMS PACKING MODULE')}
        title={t('WMS Packing')}
        showLogo
        showActions
      />

      {/* Register / Scan Tabs */}
      <View style={styles.tabBar}>
        <View style={[styles.tabTrack, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              session.tab === 'register' && { backgroundColor: colors.primary },
            ]}
            onPress={() => session.handleTabSwitch('register')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="create-outline"
              size={16}
              color={session.tab === 'register' ? '#0B0F14' : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabBtnText,
                { color: session.tab === 'register' ? '#0B0F14' : colors.textSecondary },
              ]}
            >
              {t('Register')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              session.tab === 'scan' && { backgroundColor: colors.primary },
            ]}
            onPress={() => session.handleTabSwitch('scan')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="barcode-outline"
              size={16}
              color={session.tab === 'scan' ? '#0B0F14' : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabBtnText,
                { color: session.tab === 'scan' ? '#0B0F14' : colors.textSecondary },
              ]}
            >
              {t('Scan')}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 7,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: borderRadius.md,
            borderWidth: 1,
            backgroundColor: colors.primaryMuted,
            borderColor: `${colors.primary}40`,
          }}
          activeOpacity={0.75}
          onPress={() => setSavedReportsVisible(true)}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="document-text-outline" size={16} color={colors.primary} />
            <Text style={{ fontSize: 12, fontFamily: monoFont, fontWeight: '800', color: colors.primary }}>
              {t('Saved Scan Report', 'Saved Scan Report')}
            </Text>
          </View>
          <View
            style={{
              minWidth: 22,
              height: 20,
              paddingHorizontal: 6,
              borderRadius: 10,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 11, fontFamily: monoFont, fontWeight: '800', color: '#0B0F14' }}>
              {savedReportCount}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* REGISTER TAB */}
      {session.tab === 'register' ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={session.refreshing}
              onRefresh={session.onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          <View
            style={[
              styles.bannerBox,
              {
                backgroundColor: colors.primaryMuted,
                borderColor: `${colors.primary}30`,
              },
            ]}
          >
            <View style={[styles.bannerIconWrap, { backgroundColor: colors.surface }]}>
              <Ionicons name="sparkles" size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.bannerTitle, { color: colors.textPrimary }]}>
                {t('Document Registration')}
              </Text>
              <Text style={[styles.bannerSub, { color: colors.textMuted }]}>
                {t('Assign picking lists & departments for packing verification')}
              </Text>
            </View>
          </View>

          {session.regSuccess ? (
            <View style={[styles.successBox, { backgroundColor: `${colors.emerald}20`, borderColor: `${colors.emerald}40` }]}>
              <Ionicons name="checkmark-circle" size={18} color={colors.emerald} />
              <Text style={[styles.successText, { color: colors.emerald }]}>{session.regSuccess}</Text>
            </View>
          ) : null}

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('Document Number')}</Text>

            <TouchableOpacity
              style={[
                styles.selectInput,
                {
                  backgroundColor: colors.surface2,
                  borderColor: session.selectedDoc ? colors.primary : colors.border,
                },
              ]}
              onPress={() => session.setDocSheetOpen(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="document-text-outline" size={18} color={session.selectedDoc ? colors.primary : colors.textMuted} />
              <Text style={[styles.selectInputText, { color: session.selectedDoc ? colors.textPrimary : colors.textMuted }]}>
                {session.selectedDoc ? (session.selectedDoc.doc_no || session.selectedDoc.document_number) : t('Select Document Number...')}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginTop: 16 }]}>{t('Department Assignment')}</Text>

            <TouchableOpacity
              style={[
                styles.selectInput,
                {
                  backgroundColor: colors.surface2,
                  borderColor: session.selectedDepts.length > 0 ? colors.primary : colors.border,
                },
              ]}
              onPress={() => session.setDeptSheetOpen(true)}
              activeOpacity={0.7}
              disabled={!session.selectedDoc}
            >
              <Ionicons name="albums-outline" size={18} color={session.selectedDepts.length > 0 ? colors.primary : colors.textMuted} />
              <Text style={[styles.selectInputText, { color: session.selectedDepts.length > 0 ? colors.textPrimary : colors.textMuted }]}>
                {session.selectedDepts.length > 0 ? `${session.selectedDepts.length} ${t('Department(s) selected')}` : t('Select Department(s)...')}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.primary },
                (!session.selectedDoc || session.selectedDepts.length === 0 || session.registering) && styles.btnDisabled,
              ]}
              onPress={session.handleRegister}
              disabled={!session.selectedDoc || session.selectedDepts.length === 0 || session.registering}
            >
              {session.registering ? (
                <ActivityIndicator size="small" color="#0B0F14" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#0B0F14" />
                  <Text style={styles.primaryBtnText}>{t('Register Document')}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        /* SCAN TAB */
        <View style={{ flex: 1 }}>
          <View style={styles.scanHeaderControls}>
            <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: colors.textPrimary }]}
                placeholder={t('Search document or department...')}
                placeholderTextColor={colors.textMuted}
                value={session.scanSearch}
                onChangeText={session.setScanSearch}
              />
              {session.scanSearch.length > 0 && (
                <TouchableOpacity onPress={() => session.setScanSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {activeScanDocNo && (
              <View
                style={[
                  styles.activeDocBanner,
                  {
                    backgroundColor: colors.primaryMuted,
                    borderColor: `${colors.primary}50`,
                  },
                ]}
              >
                <View style={styles.activeDocBannerLeft}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.activeDocBannerTitle, { color: colors.textPrimary }]}>
                      {activeScanDocNo}
                    </Text>
                    <Text style={[styles.activeDocBannerSub, { color: colors.textSecondary }]}>
                      {selectedScanRows.length} {t('department(s) selected · Other documents locked')}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.clearSelectionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={handleClearScanSelection}
                  activeOpacity={0.7}
                >
                  <Ionicons name="close" size={14} color={colors.textPrimary} />
                  <Text style={[styles.clearSelectionText, { color: colors.textPrimary }]}>{t('Clear')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {groupedScanDocs.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="barcode-outline" size={40} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('No registered documents found for scanning.')}</Text>
            </View>
          ) : (
            <FlatList
              data={groupedScanDocs}
              keyExtractor={(item) => item.doc_no}
              style={{ flex: 1 }}
              contentContainerStyle={styles.scanListContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={10}
              maxToRenderPerBatch={10}
              windowSize={5}
              removeClippedSubviews={true}
              renderItem={({ item: docGroup }) => {
                const isActiveDoc = activeScanDocNo === docGroup.doc_no;
                const isOtherDocLocked = Boolean(activeScanDocNo && activeScanDocNo !== docGroup.doc_no);
                const selectedCountInDoc = docGroup.rows.filter((r) =>
                  session.selectedScanRowIds.includes(r.id)
                ).length;
                const isAllInDocSelected =
                  docGroup.rows.length > 0 && selectedCountInDoc === docGroup.rows.length;
                const hasMoreDepts = docGroup.rows.length > 2;
                const isExpanded = Boolean(expandedDocNos[docGroup.doc_no]);
                const visibleRows = hasMoreDepts && !isExpanded ? docGroup.rows.slice(0, 2) : docGroup.rows;
                const hiddenCount = docGroup.rows.length - 2;

                return (
                  <View
                    style={[
                      styles.docGroupCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isActiveDoc ? colors.primary : colors.border,
                        opacity: isOtherDocLocked ? 0.45 : 1,
                      },
                    ]}
                  >
                    {/* Document Header */}
                    <View
                      style={[
                        styles.docGroupHeader,
                        {
                          backgroundColor: isActiveDoc ? colors.primaryMuted : colors.surface2,
                          borderBottomColor: colors.border,
                        },
                      ]}
                    >
                      <View style={[styles.docIconBadge, { backgroundColor: colors.surface }]}>
                        <Ionicons
                          name="document-text-outline"
                          size={16}
                          color={isActiveDoc ? colors.primary : colors.textSecondary}
                        />
                      </View>
                      <View style={styles.docGroupTitleWrap}>
                        <Text style={[styles.docNoText, { color: colors.textPrimary }]}>{docGroup.doc_no}</Text>
                        {docGroup.branch_name ? (
                          <Text style={[styles.docOrgText, { color: colors.textMuted }]} numberOfLines={1}>
                            {docGroup.branch_name}
                          </Text>
                        ) : null}
                      </View>

                      {isOtherDocLocked ? (
                        <View style={[styles.lockedPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                          <Ionicons name="lock-closed-outline" size={12} color={colors.textMuted} />
                          <Text style={[styles.lockedPillText, { color: colors.textMuted }]}>{t('Locked')}</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={[
                            styles.docSelectAllPill,
                            {
                              backgroundColor: isAllInDocSelected ? colors.primary : colors.surface,
                              borderColor: isAllInDocSelected ? colors.primary : colors.border,
                            },
                          ]}
                          activeOpacity={0.7}
                          onPress={() => handleToggleDocAll(docGroup)}
                        >
                          <Text
                            style={[
                              styles.docSelectAllText,
                              { color: isAllInDocSelected ? '#0B0F14' : colors.textPrimary },
                            ]}
                          >
                            {isAllInDocSelected ? t('All') : t('Select All')} ({selectedCountInDoc}/{docGroup.rows.length})
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Department Rows */}
                    {visibleRows.map((row, idx) => {
                      const isSelected = session.selectedScanRowIds.includes(row.id);

                      return (
                        <TouchableOpacity
                          key={row.id}
                          style={[
                            styles.deptRowItem,
                            idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                            isSelected && { backgroundColor: `${colors.primary}12` },
                          ]}
                          activeOpacity={0.7}
                          disabled={isOtherDocLocked}
                          onPress={() => handleToggleScanRow(row)}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              {
                                backgroundColor: isSelected ? colors.primary : 'transparent',
                                borderColor: isSelected ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            {isSelected && <Ionicons name="checkmark" size={14} color="#0B0F14" />}
                          </View>
                          <Text
                            style={[
                              styles.deptRowText,
                              {
                                color: isSelected ? colors.textPrimary : colors.textSecondary,
                                fontWeight: isSelected ? '700' : '500',
                              },
                            ]}
                          >
                            {row.department}
                          </Text>
                          {isSelected && (
                            <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                          )}
                        </TouchableOpacity>
                      );
                    })}

                    {hasMoreDepts && (
                      <TouchableOpacity
                        style={[
                          styles.showMoreBtn,
                          {
                            backgroundColor: colors.surface2,
                            borderTopColor: colors.border,
                          },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => toggleDocExpanded(docGroup.doc_no)}
                      >
                        <Text style={[styles.showMoreText, { color: colors.primary }]}>
                          {isExpanded ? t('Show Less') : `${t('Show More')} (+${hiddenCount})`}
                        </Text>
                        <Ionicons
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={14}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                );
              }}
            />
          )}

          {selectedScanRows.length > 0 && (
            <View
              style={[
                styles.stickyScanFooter,
                {
                  backgroundColor: colors.surface,
                  borderTopColor: colors.border,
                  paddingBottom: 8,
                },
              ]}
            >
              <TouchableOpacity style={[styles.startScanBtn, { backgroundColor: colors.primary }]} onPress={handleStartScan}>
                <Ionicons name="barcode" size={18} color="#0B0F14" />
                <Text style={styles.startScanBtnText}>
                  {t('Start Batch Scanning')} · {activeScanDocNo} ({selectedScanRows.length})
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Sheets & Modals */}
      <DocumentSelectSheet
        visible={session.docSheetOpen}
        documents={session.documents}
        onSelectDocument={session.handleSelectDoc}
        onClose={() => session.setDocSheetOpen(false)}
      />

      <DepartmentSelectSheet
        visible={session.deptSheetOpen}
        departments={session.availableDepts}
        selectedDepartments={session.selectedDepts}
        onToggleDepartment={session.toggleDept}
        onToggleAll={session.toggleAllDepts}
        onClose={() => session.setDeptSheetOpen(false)}
      />

      <DataSyncModal
        visible={session.syncModalVisible}
        documentNumber={session.syncDocNo}
        progress={session.syncProgress}
        statusText={session.syncStatusText}
        itemCount={session.syncItemCount}
        isComplete={session.syncComplete}
      />

      {/* API Loading Overlay */}
      <ApiLoadingOverlay
        visible={session.registering || (session.loading && session.registrations.length === 0)}
        message={session.registering ? t('Registering Document...', 'Registering Document...') : t('Loading Registered Documents...', 'Loading Registered Documents...')}
        subtext={t('Communicating with WMS Server...', 'Communicating with WMS Server...')}
      />

      <SavedReportsModal
        visible={savedReportsVisible}
        module="packing"
        onClose={() => setSavedReportsVisible(false)}
        onReportsChanged={setSavedReportCount}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { borderBottomWidth: 1, paddingHorizontal: spacing.lg, paddingBottom: 12 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backBtnText: { fontSize: 15, fontWeight: '600' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontFamily: monoFont, fontWeight: '700' },
  title: { fontSize: 20, fontFamily: monoFont, fontWeight: '800' },
  tabBar: { paddingHorizontal: spacing.md, marginVertical: 7 },
  tabTrack: { flexDirection: 'row', borderRadius: borderRadius.md, borderWidth: 1, padding: 3 },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 6, borderRadius: borderRadius.sm, gap: 6 },
  tabBtnText: { fontSize: 15, fontFamily: monoFont, fontWeight: '700' },
  scrollContent: { paddingHorizontal: spacing.md, paddingBottom: 16 },
  scanListContent: { paddingHorizontal: spacing.md, paddingBottom: 10 },
  scanHeaderControls: { paddingHorizontal: spacing.md },
  bannerBox: { flexDirection: 'row', alignItems: 'center', padding: 9, borderRadius: borderRadius.md, borderWidth: 1, gap: 8, marginBottom: 10 },
  bannerIconWrap: { width: 28, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  bannerTitle: { fontSize: 15, fontFamily: monoFont, fontWeight: '800' },
  bannerSub: { fontSize: 13, fontFamily: monoFont, marginTop: 1 },
  successBox: { flexDirection: 'row', alignItems: 'center', padding: 9, borderRadius: borderRadius.md, borderWidth: 1, gap: 8, marginBottom: 10 },
  successText: { fontSize: 14, fontFamily: monoFont, fontWeight: '700' },
  card: { padding: 12, borderRadius: borderRadius.md, borderWidth: 1 },
  cardTitle: { fontSize: 14, fontFamily: monoFont, fontWeight: '700', marginBottom: 6 },
  selectInput: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 9, borderRadius: borderRadius.sm, borderWidth: 1, gap: 8 },
  selectInputText: { flex: 1, fontSize: 15, fontFamily: monoFont },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 14, paddingVertical: 11, borderRadius: borderRadius.md, gap: 8 },
  btnDisabled: { opacity: 0.5 },
  primaryBtnText: { fontSize: 15, fontFamily: monoFont, fontWeight: '800', color: '#0B0F14' },
  searchBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 0, height: 34, borderRadius: borderRadius.md, borderWidth: 1, gap: 6, marginBottom: 6 },
  searchInput: { flex: 1, fontSize: 14, fontFamily: monoFont, paddingVertical: 0 },
  emptyState: { paddingVertical: 24, alignItems: 'center' },
  emptyText: { fontSize: 14, fontFamily: monoFont, marginTop: 8 },
  activeDocBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: 8,
    gap: 8,
  },
  activeDocBannerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  activeDocBannerTitle: { fontSize: 15, fontFamily: monoFont, fontWeight: '800' },
  activeDocBannerSub: { fontSize: 13, fontFamily: monoFont, marginTop: 1 },
  clearSelectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    gap: 4,
  },
  clearSelectionText: { fontSize: 13, fontFamily: monoFont, fontWeight: '700' },
  docGroupCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: 6,
    overflow: 'hidden',
  },
  docGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderBottomWidth: 1,
    gap: 8,
  },
  docIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docGroupTitleWrap: { flex: 1 },
  docNoText: { fontSize: 15, fontFamily: monoFont, fontWeight: '800' },
  docOrgText: { fontSize: 13, fontFamily: monoFont, fontWeight: '700', marginTop: 1 },
  docSelectAllPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  docSelectAllText: { fontSize: 13, fontFamily: monoFont, fontWeight: '700' },
  lockedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    gap: 4,
  },
  lockedPillText: { fontSize: 13, fontFamily: monoFont, fontWeight: '600' },
  deptRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  deptRowText: { flex: 1, fontSize: 15, fontFamily: monoFont },
  showMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  showMoreText: { fontSize: 13.5, fontFamily: monoFont, fontWeight: '700' },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stickyScanFooter: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 8,
  },
  startScanBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: borderRadius.md, gap: 8 },
  startScanBtnText: { fontSize: 15, fontFamily: monoFont, fontWeight: '800', color: '#0B0F14' },
});
