import React from 'react';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { AppHeader } from '../../common/AppHeader';

interface ContainerHeaderProps {
  documentNumber: string;
  branchName?: string;
  departments: string[];
  loadedItemsCount: number;
  packedQty: number;
  requestedQty: number;
  totalItems: number;
  progressPct: number;
  currentPallet: number;
  formattedBoxNo: string;
  onBack: () => void;
  onPrevBox: () => void;
  onNextBox: () => void;
}

export function ContainerHeader({
  documentNumber,
  branchName,
  departments,
  loadedItemsCount,
  packedQty,
  requestedQty,
  totalItems,
  progressPct,
  currentPallet,
  formattedBoxNo,
  onBack,
  onPrevBox,
  onNextBox,
}: ContainerHeaderProps) {
  const { colors } = useTheme();
  const { t } = useLanguage();

  return (
    <AppHeader
      showBack
      onBack={onBack}
      moduleTag={t('CONTAINER PACKING — LOADING')}
      moduleTagColor={colors.amber}
      docNumber={documentNumber || t('No Container')}
      subtitle={branchName ? `${t('Branch')}: ${branchName}` : undefined}
      departments={departments}
      countNumber={loadedItemsCount}
      countLabel={t('items loaded')}
      countColor={colors.amber}
      packedQty={packedQty}
      requestedQty={requestedQty}
      totalItems={totalItems}
      progressPct={progressPct}
      boxLabel={t('CURRENT TIER')}
      currentBoxStr={formattedBoxNo}
      onPrevBox={onPrevBox}
      onNextBox={onNextBox}
      disablePrevBox={currentPallet <= 1}
      accentColor={colors.amber}
      showLogo
      showActions
    />
  );
}
