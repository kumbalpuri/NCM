import React, { useState, useEffect } from 'react';
import { useNcm } from '../../context/NcmContext';
import { NcmItem, MaterialMasterItem, NcmStatus } from '../../types/ncm';
import { CategoryThresholdSettingsModal } from './CategoryThresholdSettingsModal';
import { AuditCsvExportModal } from './AuditCsvExportModal';
import {
  RegisterStageActionModal,
  RegisterModalMode,
} from './RegisterStageActionModal';
import {
  BulkBatchActionModal,
  BulkActionMode,
} from './BulkBatchActionModal';
import { MaterialMasterView } from '../master/MaterialMasterView';
import {
  generateSapAlvCsv,
  triggerCsvDownload,
} from '../../utils/csvExport';
import {
  Search,
  ShieldCheck,
  Sliders,
  Download,
  FileSpreadsheet,
  AlertTriangle,
  ArrowUpDown,
  Plus,
  Users,
  LogOut,
  Database,
  CheckSquare,
  Layers,
  CheckCircle2,
  X,
} from 'lucide-react';

interface AgeingDashboardViewProps {
  onNavigateToWorkflow: (ncrId: string) => void;
  onNavigateToSignoff: (ncrId: string) => void;
  onNavigateToExit: () => void;
  onNavigateToScanner: () => void;
}

export const AgeingDashboardView: React.FC<AgeingDashboardViewProps> = () => {
  const {
    items,
    plants,
    minifactories,
    materialMaster,
    selectedLineId,
    setSelectedLineId,
    categoryThresholds,
    getAgeingHours,
    getAgeingStats,
    escalateStagnantItem,
    batchUpdateStatus,
    batchMoveToExit,
    currentUser,
  } = useNcm();

  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  const [activeTableMode, setActiveTableMode] = useState<
    'register' | 'material_master' | 'minifactories' | 'categories'
  >('register');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAgeTier, setSelectedAgeTier] = useState<
    'all' | 'fresh' | 'review' | 'warning' | 'stagnant'
  >('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] =
    useState<string>('all');
  // Sort by Ageing from Oldest to Latest by default
  const [ageSortOrder, setAgeSortOrder] = useState<
    'oldest_first' | 'latest_first'
  >('oldest_first');

  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAuditCsvModalOpen, setIsAuditCsvModalOpen] = useState<boolean>(false);

  // Unified Stage Action Modal State
  const [stageModalOpen, setStageModalOpen] = useState<boolean>(false);
  const [stageModalMode, setStageModalMode] =
    useState<RegisterModalMode>('new_entry');
  const [stageModalItemId, setStageModalItemId] = useState<string | undefined>(
    undefined
  );
  const [preselectedMaterial, setPreselectedMaterial] =
    useState<MaterialMasterItem | null>(null);

  // Bulk Checkbox Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [quickBatchStatus, setQuickBatchStatus] =
    useState<NcmStatus>('cft_in_review');
  const [bulkModalOpen, setBulkModalOpen] = useState<boolean>(false);
  const [bulkModalMode, setBulkModalMode] =
    useState<BulkActionMode>('status_update');
  const [batchFeedbackBanner, setBatchFeedbackBanner] = useState<string | null>(
    null
  );

  const openStageAction = (
    mode: RegisterModalMode,
    item?: NcmItem,
    material?: MaterialMasterItem
  ) => {
    setStageModalMode(mode);
    setStageModalItemId(item?.id);
    setPreselectedMaterial(material || null);
    setStageModalOpen(true);
  };

  const activeModalItem = items.find(i => i.id === stageModalItemId);

  const stats = getAgeingStats();
  const mainFactory = plants[0];

  // Filter items and sort clearly by Ageing (Oldest to Latest by default)
  const filteredItems = items
    .filter(item => {
      if (selectedLineId !== 'all' && item.lineId !== selectedLineId)
        return false;
      if (
        selectedStatusFilter !== 'all' &&
        item.status !== selectedStatusFilter
      )
        return false;
      if (
        selectedCategoryFilter !== 'all' &&
        item.productCategory !== selectedCategoryFilter
      )
        return false;

      const hours = getAgeingHours(item.quarantineTimestamp);
      if (selectedAgeTier === 'fresh' && hours >= 4) return false;
      if (selectedAgeTier === 'review' && (hours < 4 || hours > 24))
        return false;
      if (selectedAgeTier === 'warning' && (hours <= 24 || hours > 48))
        return false;
      if (selectedAgeTier === 'stagnant' && hours <= 48) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          item.serialNumber.toLowerCase().includes(q) ||
          item.partName.toLowerCase().includes(q) ||
          item.partNumber.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.defectDescription.toLowerCase().includes(q) ||
          item.productCategory.toLowerCase().includes(q) ||
          (item.quarantineLocation || '').toLowerCase().includes(q) ||
          item.lineName.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    })
    .sort((a, b) => {
      const timeA = new Date(a.quarantineTimestamp).getTime();
      const timeB = new Date(b.quarantineTimestamp).getTime();
      return ageSortOrder === 'oldest_first' ? timeA - timeB : timeB - timeA;
    });

  const formatDwellTime = (timestamp: string) => {
    const totalMinutes = Math.floor(
      (Date.now() - new Date(timestamp).getTime()) / 60000
    );
    if (totalMinutes < 60) {
      return `${totalMinutes}m`;
    }
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  };

  const handleQuickExportCurrentRegister = () => {
    const targetList =
      selectedIds.length > 0
        ? items.filter(i => selectedIds.includes(i.id))
        : filteredItems;
    const res = generateSapAlvCsv(
      targetList,
      categoryThresholds,
      getAgeingHours,
      `${currentUser.badgeId} (${currentUser.name})`
    );
    triggerCsvDownload(res.csvContent, res.filename);
    setBatchFeedbackBanner(
      `SAP Message S002: Exported ${res.rowCount} NCM record(s) (${res.columnCount} SAP ALV fields) to ${res.filename}.`
    );
  };

  // Bulk Selection Helpers
  const selectedItems = items.filter(i => selectedIds.includes(i.id));
  const selectedTotalValue = selectedItems.reduce(
    (sum, i) => sum + (i.unitValueUsd || 0),
    0
  );
  const filteredIds = filteredItems.map(i => i.id);
  const areAllFilteredSelected =
    filteredIds.length > 0 &&
    filteredIds.every(id => selectedIds.includes(id));
  const areSomeFilteredSelected =
    filteredIds.some(id => selectedIds.includes(id)) && !areAllFilteredSelected;

  const toggleSelectRow = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (areAllFilteredSelected) {
      setSelectedIds(prev => prev.filter(id => !filteredIds.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const selectByCondition = (predicate: (item: NcmItem) => boolean) => {
    const matchingIds = filteredItems.filter(predicate).map(i => i.id);
    setSelectedIds(matchingIds);
  };

  const handleQuickBatchStatusApply = () => {
    if (selectedIds.length === 0) return;
    if (quickBatchStatus === 'qa_approved') {
      setBulkModalMode('qa_signoff');
      setBulkModalOpen(true);
      return;
    }
    if (quickBatchStatus === 'cleared_and_issued') {
      handleQuickMoveToExit();
      return;
    }
    const res = batchUpdateStatus(selectedIds, quickBatchStatus, {
      dispositionType:
        quickBatchStatus === 'pending_qa_signoff' ? 'rework' : undefined,
      notes: `SAP ALV Batch status updated to ${quickBatchStatus} from QM11 Register.`,
    });
    const stageLabels: Record<NcmStatus, string> = {
      inward_logged: 'Stage 1: Inward Logged (OSNO)',
      inspection_active: 'Stage 2: QC Inspection (QCPA)',
      cft_in_review: 'Stage 3: CFT Disposition (CFTR)',
      pending_qa_signoff: 'Stage 4: Pending Usage Decision (UDPE)',
      qa_approved: 'Stage 5: Usage Decision Approved (UDAP)',
      cleared_and_issued: 'Stage 6: Goods Issued / Exited (DLFL)',
    };
    setBatchFeedbackBanner(
      `SAP Message S001: ${res.updatedCount} Quality Notification(s) transitioned to ${stageLabels[quickBatchStatus]}.`
    );
    setSelectedIds([]);
  };

  const handleQuickMoveToExit = () => {
    if (selectedIds.length === 0) return;
    const hasUnsigned = selectedItems.some(
      i => !i.qualitySignOff?.signed && i.status !== 'cleared_and_issued'
    );
    if (hasUnsigned) {
      setBulkModalMode('move_to_exit');
      setBulkModalOpen(true);
      return;
    }
    const res = batchMoveToExit(selectedIds, {
      notes: 'SAP MIGO Batch Goods Issue / Move to Exit executed from QM11 ALV.',
    });
    if (res.success) {
      setBatchFeedbackBanner(
        `SAP Material Document Posted: ${res.exitedCount} material item(s) issued under Batch Gate Pass ${res.gatePassBatchId}.`
      );
      setSelectedIds([]);
    } else {
      setBulkModalMode('move_to_exit');
      setBulkModalOpen(true);
    }
  };

  const handleExportSelectedCsv = () => {
    if (selectedItems.length === 0) return;
    const res = generateSapAlvCsv(
      selectedItems,
      categoryThresholds,
      getAgeingHours,
      `${currentUser.badgeId} (${currentUser.name}) [SELECTION]`
    );
    triggerCsvDownload(res.csvContent, res.filename);
    setBatchFeedbackBanner(
      `SAP Message S002: Exported ${res.rowCount} selected NCM record(s) (${res.columnCount} SAP ALV fields) to ${res.filename}.`
    );
  };

  const activeItems = items.filter(i => i.status !== 'cleared_and_issued');
  const slaBreachCount = activeItems.filter(item => {
    const hours = getAgeingHours(item.quarantineTimestamp);
    const thresh = categoryThresholds.find(
      t => t.categoryId === item.productCategory
    );
    return thresh ? hours >= thresh.criticalHours : hours > 24;
  }).length;

  // Stage counts for the SAP IconTabBar
  const stageCounts = {
    all: items.length,
    inward_logged: items.filter(i => i.status === 'inward_logged').length,
    inspection_active: items.filter(i => i.status === 'inspection_active')
      .length,
    cft_in_review: items.filter(i => i.status === 'cft_in_review').length,
    pending_qa_signoff: items.filter(i => i.status === 'pending_qa_signoff')
      .length,
    qa_approved: items.filter(i => i.status === 'qa_approved').length,
    cleared_and_issued: items.filter(i => i.status === 'cleared_and_issued')
      .length,
  };

  return (
    <div className="space-y-3">
      {/* SAP Fiori DynamicPage Header Band */}
      <div className="bg-white dark:bg-[#1C2228] border-b border-[#D9D9D9] dark:border-[#2E3742] px-4 sm:px-6 py-3.5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA]">
              <span>SAP T-Code: QM11 / QA32</span>
              <span>·</span>
              <span>Plant 1000 ({mainFactory?.code || 'FAC-01'})</span>
              <span>·</span>
              <span>Storage Loc: NCM1 (Non-Conformity Area)</span>
            </div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#32363A] dark:text-[#EAECEE] mt-0.5">
              Display Quality Notifications: Non-Conformity Register & Material Master (ALV Grid)
            </h1>
          </div>

          {/* SAP Object Page Header Action Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* SAP Emphasized Button */}
            <button
              type="button"
              onClick={() => openStageAction('new_entry')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0A6ED1] hover:bg-[#0854A0] text-white border border-[#0A6ED1] rounded-[3px] transition-colors whitespace-nowrap shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Notification (QM01)</span>
            </button>

            {/* SAP Standard Ghost/Outlined Buttons */}
            <button
              type="button"
              onClick={() => setActiveTableMode('material_master')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#232B32] hover:bg-[#E5F0FA] dark:hover:bg-[#29313A] text-[#0A6ED1] dark:text-[#4DB1FF] border border-[#0A6ED1] dark:border-[#4DB1FF]/60 rounded-[3px] transition-colors whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Material Master MM03 ({materialMaster.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#232B32] hover:bg-[#F5F6F7] dark:hover:bg-[#29313A] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] dark:border-[#455E77] rounded-[3px] transition-colors whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5 text-[#0A6ED1] dark:text-[#4DB1FF]" />
              <span>SLA Customizing (SPRO)</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAuditCsvModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#232B32] hover:bg-[#F5F6F7] dark:hover:bg-[#29313A] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] dark:border-[#455E77] rounded-[3px] transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#107E3E] dark:text-[#36A41D]" />
              <span>ALV Layout / Export</span>
            </button>

            <button
              type="button"
              onClick={handleQuickExportCurrentRegister}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold bg-[#107E3E] hover:bg-[#0D6733] text-white border border-[#107E3E] rounded-[3px] transition-colors font-mono whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Spreadsheet CSV ({filteredItems.length})</span>
            </button>
          </div>
        </div>

        {/* SAP Object Header KPI Facets */}
        <div className="mt-3 pt-3 border-t border-[#E5E5E5] dark:border-[#2E3742] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono text-xs">
          <div className="border-r border-[#E5E5E5] dark:border-[#2E3742] pr-3">
            <div className="text-[11px] font-sans text-[#6A6D70] dark:text-[#9AA2AA]">
              Open Quality Notifications
            </div>
            <div className="text-base font-bold text-[#32363A] dark:text-[#EAECEE] tabular-nums mt-0.5">
              {stats.totalActiveCount}{' '}
              <span className="text-[11px] font-normal text-[#6A6D70]">EA</span>
            </div>
          </div>

          <div className="border-r border-[#E5E5E5] dark:border-[#2E3742] pr-3">
            <div className="text-[11px] font-sans text-[#6A6D70] dark:text-[#9AA2AA]">
              Blocked Stock Value (NCM1)
            </div>
            <div className="text-base font-bold text-[#0A6ED1] dark:text-[#4DB1FF] tabular-nums mt-0.5">
              ${stats.totalQuarantinedValue.toLocaleString()}{' '}
              <span className="text-[11px] font-normal text-[#6A6D70]">USD</span>
            </div>
          </div>

          <div className="border-r border-[#E5E5E5] dark:border-[#2E3742] pr-3">
            <div className="text-[11px] font-sans text-[#6A6D70] dark:text-[#9AA2AA]">
              Mean Residence Time
            </div>
            <div className="text-base font-bold text-[#32363A] dark:text-[#EAECEE] tabular-nums mt-0.5">
              {stats.avgAgeingHours.toFixed(1)}h{' '}
              <span className="text-[11px] font-normal text-[#6A6D70]">MTTR</span>
            </div>
          </div>

          <div className="border-r border-[#E5E5E5] dark:border-[#2E3742] pr-3">
            <div className="text-[11px] font-sans text-[#6A6D70] dark:text-[#9AA2AA]">
              Overdue SLA Breaches
            </div>
            <div
              className={`text-base font-bold tabular-nums mt-0.5 ${
                slaBreachCount > 0
                  ? 'text-[#BB0000] dark:text-[#FF4545]'
                  : 'text-[#107E3E] dark:text-[#36A41D]'
              }`}
            >
              {slaBreachCount}{' '}
              <span className="text-[11px] font-normal text-[#6A6D70]">
                critical
              </span>
            </div>
          </div>

          <div className="border-r border-[#E5E5E5] dark:border-[#2E3742] pr-3">
            <div className="text-[11px] font-sans text-[#6A6D70] dark:text-[#9AA2AA]">
              Pending Usage Decision (QA11)
            </div>
            <div className="text-base font-bold text-[#E9730C] dark:text-[#F58B00] tabular-nums mt-0.5">
              {stageCounts.pending_qa_signoff}{' '}
              <span className="text-[11px] font-normal text-[#6A6D70]">EA</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-sans text-[#6A6D70] dark:text-[#9AA2AA]">
              UD Approved (MIGO Ready)
            </div>
            <div className="text-base font-bold text-[#107E3E] dark:text-[#36A41D] tabular-nums mt-0.5">
              {stageCounts.qa_approved}{' '}
              <span className="text-[11px] font-normal text-[#6A6D70]">ready</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 space-y-3">
        {/* SAP Fiori IconTabBar (System Status Pipeline Filter) */}
        <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] flex flex-wrap items-stretch overflow-x-auto font-sans text-xs">
          {(
            [
              {
                id: 'all',
                code: 'ALL',
                label: 'All Notifications',
                count: stageCounts.all,
              },
              {
                id: 'inward_logged',
                code: 'OSNO',
                label: '1. Inward Logged',
                count: stageCounts.inward_logged,
              },
              {
                id: 'inspection_active',
                code: 'QCPA',
                label: '2. QC Inspection',
                count: stageCounts.inspection_active,
              },
              {
                id: 'cft_in_review',
                code: 'CFTR',
                label: '3. CFT Disposition',
                count: stageCounts.cft_in_review,
              },
              {
                id: 'pending_qa_signoff',
                code: 'UDPE',
                label: '4. Pending QA UD',
                count: stageCounts.pending_qa_signoff,
              },
              {
                id: 'qa_approved',
                code: 'UDAP',
                label: '5. QA Approved (Exit)',
                count: stageCounts.qa_approved,
              },
              {
                id: 'cleared_and_issued',
                code: 'DLFL',
                label: '6. Goods Issued',
                count: stageCounts.cleared_and_issued,
              },
            ] as const
          ).map(st => {
            const isActive = selectedStatusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setSelectedStatusFilter(st.id);
                  setActiveTableMode('register');
                }}
                className={`px-3.5 py-2 border-r border-[#E5E5E5] dark:border-[#2E3742] text-left flex items-center gap-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E5F0FA] dark:bg-[#0A6ED1]/25 text-[#0A6ED1] dark:text-[#4DB1FF] font-bold border-b-2 border-b-[#0A6ED1]'
                    : 'text-[#32363A] dark:text-[#EAECEE] hover:bg-[#F5F6F7] dark:hover:bg-[#232B32]'
                }`}
              >
                <span className="font-mono text-[10px] text-[#6A6D70] dark:text-[#9AA2AA]">
                  [{st.code}]
                </span>
                <span>{st.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ml-1 ${
                    isActive
                      ? 'text-[#0A6ED1] dark:text-[#4DB1FF] font-bold'
                      : 'text-[#6A6D70] dark:text-[#9AA2AA]'
                  }`}
                >
                  ({st.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* SAP Fiori FilterBar (View Switcher, Work Center Filter, Search & Ageing Sort) */}
        <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] p-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          {/* Left: SAP Table View Selector + Work Center Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-[#EDEFF0] dark:bg-[#12171C] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTableMode('register')}
                className={`px-2.5 py-1 rounded-[2px] font-medium transition-colors whitespace-nowrap ${
                  activeTableMode === 'register'
                    ? 'bg-[#0A6ED1] text-white font-semibold'
                    : 'text-[#32363A] dark:text-[#EAECEE] hover:bg-white dark:hover:bg-[#232B32]'
                }`}
              >
                QM11 NCM Register ({filteredItems.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTableMode('material_master')}
                className={`px-2.5 py-1 rounded-[2px] font-medium transition-colors whitespace-nowrap ${
                  activeTableMode === 'material_master'
                    ? 'bg-[#0A6ED1] text-white font-semibold'
                    : 'text-[#32363A] dark:text-[#EAECEE] hover:bg-white dark:hover:bg-[#232B32]'
                }`}
              >
                MM03 Material Master ({materialMaster.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTableMode('minifactories')}
                className={`px-2.5 py-1 rounded-[2px] font-medium transition-colors whitespace-nowrap ${
                  activeTableMode === 'minifactories'
                    ? 'bg-[#0A6ED1] text-white font-semibold'
                    : 'text-[#32363A] dark:text-[#EAECEE] hover:bg-white dark:hover:bg-[#232B32]'
                }`}
              >
                CR05 Work Centers (6)
              </button>
              <button
                type="button"
                onClick={() => setActiveTableMode('categories')}
                className={`px-2.5 py-1 rounded-[2px] font-medium transition-colors whitespace-nowrap ${
                  activeTableMode === 'categories'
                    ? 'bg-[#0A6ED1] text-white font-semibold'
                    : 'text-[#32363A] dark:text-[#EAECEE] hover:bg-white dark:hover:bg-[#232B32]'
                }`}
              >
                SPRO Category SLA (5)
              </button>
            </div>

            {/* Work Center Segmented Filter */}
            <div className="flex items-center bg-[#EDEFF0] dark:bg-[#12171C] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] p-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setSelectedLineId('all')}
                className={`px-2 py-1 rounded-[2px] transition-colors whitespace-nowrap ${
                  selectedLineId === 'all'
                    ? 'bg-white dark:bg-[#232B32] text-[#0A6ED1] dark:text-[#4DB1FF] font-bold shadow-2xs'
                    : 'text-[#6A6D70] dark:text-[#9AA2AA] hover:text-[#32363A] dark:hover:text-white'
                }`}
              >
                ALL WC
              </button>
              {minifactories.map(line => (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => {
                    setSelectedLineId(
                      selectedLineId === line.id ? 'all' : line.id
                    );
                    setActiveTableMode('register');
                  }}
                  title={line.name}
                  className={`px-2 py-1 rounded-[2px] transition-colors whitespace-nowrap ${
                    selectedLineId === line.id
                      ? 'bg-[#0A6ED1] text-white font-bold'
                      : 'text-[#6A6D70] dark:text-[#9AA2AA] hover:text-[#32363A] dark:hover:text-white'
                  }`}
                >
                  {line.code}
                </button>
              ))}
            </div>
          </div>

          {/* Right: SAP Filter Inputs & Ageing Sort */}
          <div className="flex flex-wrap items-center gap-2">
            {/* SAP Input Field */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6A6D70] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter Notification, Material, Serial..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="bg-white dark:bg-[#12171C] border border-[#89919A] dark:border-[#455E77] rounded-[3px] pl-8 pr-2.5 py-1 text-xs text-[#32363A] dark:text-[#EAECEE] placeholder-[#6A6D70] focus:outline-none focus:border-[#0A6ED1] focus:ring-1 focus:ring-[#0A6ED1] w-56"
              />
            </div>

            {/* Ageing Sort Toggle (Oldest to Latest by default) */}
            <button
              type="button"
              onClick={() =>
                setAgeSortOrder(prev =>
                  prev === 'oldest_first' ? 'latest_first' : 'oldest_first'
                )
              }
              className="flex items-center gap-1.5 px-2.5 py-1 bg-[#E5F0FA] dark:bg-[#0A6ED1]/20 hover:bg-[#D1E8FF] text-[#0A6ED1] dark:text-[#4DB1FF] border border-[#0A6ED1]/40 rounded-[3px] text-xs font-mono font-semibold transition-colors whitespace-nowrap"
              title="Toggle ALV Ageing Sort Order"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>
                Ageing:{' '}
                {ageSortOrder === 'oldest_first'
                  ? 'Oldest → Latest'
                  : 'Latest → Oldest'}
              </span>
            </button>

            {/* Ageing Residence Tier Filter */}
            <div className="flex items-center bg-[#EDEFF0] dark:bg-[#12171C] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] p-0.5 text-[11px] font-mono">
              {(
                ['all', 'fresh', 'review', 'warning', 'stagnant'] as const
              ).map(tier => {
                const labels = {
                  all: 'All Age',
                  fresh: '<4h',
                  review: '4-24h',
                  warning: '24-48h',
                  stagnant: '>48h',
                };
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setSelectedAgeTier(tier)}
                    className={`px-2 py-0.5 rounded-[2px] transition-colors whitespace-nowrap ${
                      selectedAgeTier === tier
                        ? 'bg-white dark:bg-[#232B32] text-[#0A6ED1] dark:text-[#4DB1FF] font-bold shadow-2xs'
                        : 'text-[#6A6D70] dark:text-[#9AA2AA] hover:text-[#32363A] dark:hover:text-white'
                    }`}
                  >
                    {labels[tier]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SAP Message Toast / Banner for Batch Operations */}
        {batchFeedbackBanner && (
          <div className="bg-[#EBF7EE] dark:bg-[#107E3E]/20 border border-[#107E3E] rounded-[3px] px-3.5 py-2 flex items-center justify-between gap-3 text-xs font-mono text-[#107E3E] dark:text-[#68E083]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{batchFeedbackBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setBatchFeedbackBanner(null)}
              className="p-0.5 hover:opacity-75"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* TABULAR VIEW 1: SAP ALV GRID — NCM QUARANTINE REGISTER */}
        {activeTableMode === 'register' && (
          <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] overflow-hidden shadow-2xs">
            {/* SAP ALV Grid Toolbar (Bulk Checkbox Selection & Mass Processing) */}
            <div
              className={`border-b border-[#D9D9D9] dark:border-[#2E3742] px-3 py-2 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 transition-colors font-mono text-xs ${
                selectedIds.length > 0
                  ? 'bg-[#E5F0FA] dark:bg-[#0A6ED1]/20'
                  : 'bg-[#F2F2F2] dark:bg-[#232B32]'
              }`}
            >
              {/* Left: ALV Selection Count & Quick Selection Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <CheckSquare
                    className={`w-4 h-4 ${
                      selectedIds.length > 0
                        ? 'text-[#0A6ED1] dark:text-[#4DB1FF]'
                        : 'text-[#6A6D70]'
                    }`}
                  />
                  <span className="font-bold text-[#32363A] dark:text-[#EAECEE]">
                    {selectedIds.length > 0
                      ? `ALV Selection: ${selectedIds.length} Row(s) ($${selectedTotalValue.toLocaleString()})`
                      : `ALV Grid (${filteredItems.length} Entries) · Mass Processing:`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={toggleSelectAllFiltered}
                    className="px-2 py-0.5 rounded-[2px] bg-white dark:bg-[#1C2228] hover:bg-[#E5F0FA] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] dark:border-[#455E77] transition-colors"
                  >
                    {areAllFilteredSelected
                      ? 'Deselect All'
                      : `Select All (${filteredItems.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      selectByCondition(i => i.status === 'qa_approved')
                    }
                    className="px-2 py-0.5 rounded-[2px] bg-white dark:bg-[#1C2228] hover:bg-[#EBF7EE] text-[#107E3E] dark:text-[#36A41D] border border-[#107E3E]/50 transition-colors"
                    title="Select all UD-Approved items ready for MIGO Goods Issue / Exit"
                  >
                    Select UD Approved (MIGO Ready)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      selectByCondition(
                        i =>
                          i.status !== 'qa_approved' &&
                          i.status !== 'cleared_and_issued'
                      )
                    }
                    className="px-2 py-0.5 rounded-[2px] bg-white dark:bg-[#1C2228] hover:bg-[#E5F0FA] text-[#0A6ED1] dark:text-[#4DB1FF] border border-[#0A6ED1]/50 transition-colors"
                    title="Select active items pending CFT or QA Usage Decision"
                  >
                    Select Open Notifications
                  </button>
                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="px-2 py-0.5 text-[#0A6ED1] dark:text-[#4DB1FF] hover:underline"
                    >
                      Clear ({selectedIds.length})
                    </button>
                  )}
                </div>
              </div>

              {/* Right: SAP Mass Status Change & Move to Exit (MIGO) Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1">
                  <select
                    value={quickBatchStatus}
                    onChange={e =>
                      setQuickBatchStatus(e.target.value as NcmStatus)
                    }
                    disabled={selectedIds.length === 0}
                    aria-label="Target batch status"
                    className="bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2 py-1 text-[11px] font-mono text-[#32363A] dark:text-[#EAECEE] disabled:opacity-50 focus:outline-none focus:border-[#0A6ED1]"
                  >
                    <option value="inspection_active">
                      → Stage 2: QC Inspection (QCPA)
                    </option>
                    <option value="cft_in_review">
                      → Stage 3: CFT Disposition (CFTR)
                    </option>
                    <option value="pending_qa_signoff">
                      → Stage 4: Pending QA UD (UDPE)
                    </option>
                    <option value="qa_approved">
                      → Stage 5: QA Approved (UDAP)
                    </option>
                    <option value="cleared_and_issued">
                      → Stage 6: Goods Issued (DLFL)
                    </option>
                  </select>
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={handleQuickBatchStatusApply}
                    className="px-2.5 py-1 rounded-[3px] bg-[#0A6ED1] hover:bg-[#0854A0] disabled:opacity-40 text-white font-semibold text-[11px] transition-colors whitespace-nowrap"
                  >
                    Update Status ({selectedIds.length})
                  </button>
                </div>

                {/* Batch QA Usage Decision Sign-Off */}
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    setBulkModalMode('qa_signoff');
                    setBulkModalOpen(true);
                  }}
                  className="px-2.5 py-1 rounded-[3px] bg-white dark:bg-[#1C2228] hover:bg-[#E5F0FA] disabled:opacity-40 text-[#0A6ED1] dark:text-[#4DB1FF] border border-[#0A6ED1] font-semibold text-[11px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>QA11 Batch Sign</span>
                </button>

                {/* Prominent Move to Exit (MIGO) Button */}
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleQuickMoveToExit}
                  className="px-3 py-1 rounded-[3px] bg-[#107E3E] hover:bg-[#0D6733] disabled:opacity-40 text-white font-semibold text-[11px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Move to Exit ({selectedIds.length})</span>
                </button>

                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBulkModalMode('status_update');
                      setBulkModalOpen(true);
                    }}
                    className="px-2 py-1 rounded-[3px] bg-white dark:bg-[#1C2228] hover:bg-[#F5F6F7] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] text-[11px] inline-flex items-center gap-1"
                    title="Open SAP Mass Change Dialog"
                  >
                    <Layers className="w-3 h-3 text-[#0A6ED1]" />
                    <span>Mass Dialog</span>
                  </button>
                )}

                {/* Standard SAP ALV Download Button in the NCM Register Table Toolbar */}
                <button
                  type="button"
                  onClick={
                    selectedIds.length > 0
                      ? handleExportSelectedCsv
                      : handleQuickExportCurrentRegister
                  }
                  disabled={filteredItems.length === 0}
                  title="Export current NCM Register list as a CSV file in standard SAP ALV format (QM11 / QA32)"
                  className="px-3 py-1 rounded-[3px] bg-white dark:bg-[#1C2228] hover:bg-[#E5F0FA] dark:hover:bg-[#0A6ED1]/25 disabled:opacity-40 text-[#0A6ED1] dark:text-[#4DB1FF] border border-[#0A6ED1] font-semibold text-[11px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    Download
                    {selectedIds.length > 0
                      ? ` (${selectedIds.length})`
                      : ` (${filteredItems.length})`}
                  </span>
                </button>
              </div>
            </div>

            {/* SAP ALV Data Grid */}
            <div className="overflow-x-auto">
              <table className="sap-alv-table">
                <thead>
                  <tr className="font-mono text-[11px]">
                    <th className="w-9 text-center">
                      <input
                        type="checkbox"
                        checked={areAllFilteredSelected}
                        ref={el => {
                          if (el) el.indeterminate = areSomeFilteredSelected;
                        }}
                        onChange={toggleSelectAllFiltered}
                        aria-label="Select all filtered NCM items"
                        className="w-3.5 h-3.5 rounded-[2px] border-[#89919A] text-[#0A6ED1] focus:ring-[#0A6ED1] cursor-pointer accent-[#0A6ED1]"
                      />
                    </th>
                    <th className="whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setAgeSortOrder(prev =>
                            prev === 'oldest_first'
                              ? 'latest_first'
                              : 'oldest_first'
                          )
                        }
                        className="flex items-center gap-1 font-bold text-[#0A6ED1] dark:text-[#4DB1FF] hover:underline"
                      >
                        <span>
                          Ageing (
                          {ageSortOrder === 'oldest_first'
                            ? 'Oldest → Latest'
                            : 'Latest → Oldest'}
                          )
                        </span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="whitespace-nowrap">
                      Notification / Serial
                    </th>
                    <th>Material Code & Description</th>
                    <th className="whitespace-nowrap">
                      Work Center & Storage Bin
                    </th>
                    <th>Defect Code & Text</th>
                    <th className="whitespace-nowrap">
                      SAP System Status & Route
                    </th>
                    <th className="whitespace-nowrap">Usage Decision (QA11)</th>
                    <th className="text-right whitespace-nowrap">
                      Execute SAP Stage
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item, idx) => {
                    const hours = getAgeingHours(item.quarantineTimestamp);
                    const days = (hours / 24).toFixed(1);
                    const thresh = categoryThresholds.find(
                      t => t.categoryId === item.productCategory
                    );
                    const warnHours = thresh ? thresh.warningHours : 12;
                    const critHours = thresh ? thresh.criticalHours : 24;
                    const isClosed = item.status === 'cleared_and_issued';
                    const isCriticalBreach = !isClosed && hours >= critHours;
                    const isWarningBreach =
                      !isClosed && hours >= warnHours && !isCriticalBreach;
                    const dwellPct = Math.min(
                      100,
                      Math.round((hours / critHours) * 100)
                    );

                    const rankLabel =
                      ageSortOrder === 'oldest_first'
                        ? idx === 0
                          ? '#1 OLDEST'
                          : `#${idx + 1}`
                        : `#${filteredItems.length - idx}`;

                    const isRowSelected = selectedIds.includes(item.id);

                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors ${
                          isRowSelected
                            ? 'sap-row-selected'
                            : isCriticalBreach
                            ? 'sap-row-breach bg-[#FFF0F0] dark:bg-[#BB0000]/15'
                            : ''
                        }`}
                      >
                        {/* Column 0: ALV Row Selection Checkbox */}
                        <td className="text-center">
                          <input
                            type="checkbox"
                            checked={isRowSelected}
                            onChange={() => toggleSelectRow(item.id)}
                            aria-label={`Select ${item.id} (${item.serialNumber})`}
                            className="w-3.5 h-3.5 rounded-[2px] border-[#89919A] text-[#0A6ED1] focus:ring-[#0A6ED1] cursor-pointer accent-[#0A6ED1]"
                          />
                        </td>

                        {/* Column 1: Ageing (Oldest to Latest) */}
                        <td className="font-mono tabular-nums whitespace-nowrap min-w-[165px]">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-bold ${
                                idx === 0 && ageSortOrder === 'oldest_first'
                                  ? 'text-[#BB0000] dark:text-[#FF4545]'
                                  : 'text-[#6A6D70] dark:text-[#9AA2AA]'
                              }`}
                            >
                              {rankLabel}
                            </span>
                            <span
                              className={`font-bold text-xs ${
                                isClosed
                                  ? 'text-[#6A6D70]'
                                  : isCriticalBreach
                                  ? 'text-[#BB0000] dark:text-[#FF4545]'
                                  : isWarningBreach
                                  ? 'text-[#E9730C] dark:text-[#F58B00]'
                                  : 'text-[#107E3E] dark:text-[#36A41D]'
                              }`}
                            >
                              {formatDwellTime(item.quarantineTimestamp)} ({days}d)
                            </span>
                          </div>

                          {/* SAP Progress Indicator */}
                          <div className="w-full h-1.5 bg-[#D9D9D9] dark:bg-[#2E3742] rounded-[1px] overflow-hidden my-1">
                            <div
                              style={{ width: `${dwellPct}%` }}
                              className={`h-full ${
                                isClosed
                                  ? 'bg-[#89919A]'
                                  : isCriticalBreach
                                  ? 'bg-[#BB0000]'
                                  : isWarningBreach
                                  ? 'bg-[#E9730C]'
                                  : 'bg-[#107E3E]'
                              }`}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-[#6A6D70] dark:text-[#9AA2AA]">
                            <span>
                              In:{' '}
                              {new Date(
                                item.quarantineTimestamp
                              ).toLocaleDateString()}{' '}
                              {new Date(
                                item.quarantineTimestamp
                              ).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            <span>SLA:{critHours}h</span>
                          </div>
                        </td>

                        {/* Column 2: SAP Notification ID & Serial */}
                        <td className="font-mono whitespace-nowrap tabular-nums">
                          <button
                            type="button"
                            onClick={() =>
                              openStageAction('cft_disposition', item)
                            }
                            className="font-bold text-[#0A6ED1] dark:text-[#4DB1FF] hover:underline text-left block"
                          >
                            {item.id}
                          </button>
                          <div className="text-[11px] text-[#32363A] dark:text-[#EAECEE]">
                            {item.serialNumber} ·{' '}
                            <span className="text-[#6A6D70]">{item.lotBatch}</span>
                          </div>
                        </td>

                        {/* Column 3: Material Code & Description */}
                        <td className="min-w-[210px]">
                          <div className="font-mono font-bold text-[#0A6ED1] dark:text-[#4DB1FF]">
                            {item.partNumber}
                          </div>
                          <div className="font-medium text-[#32363A] dark:text-[#EAECEE] truncate max-w-xs">
                            {item.partName}
                          </div>
                          <div className="text-[11px] text-[#6A6D70] dark:text-[#9AA2AA] font-mono">
                            {item.productCategory} · $
                            {item.unitValueUsd.toLocaleString()}
                          </div>
                        </td>

                        {/* Column 4: Work Center (Minifactory) & Storage Bin */}
                        <td className="whitespace-nowrap font-mono">
                          <div className="font-semibold text-[#32363A] dark:text-[#EAECEE] text-xs">
                            {item.lineName.split(' ')[0]}{' '}
                            <span className="font-normal text-[11px] text-[#6A6D70] font-sans">
                              · {item.lineName.split(' ').slice(1, 3).join(' ')}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#0A6ED1] dark:text-[#4DB1FF] truncate max-w-[190px]">
                            Bin: {item.quarantineLocation || 'Bay A · Rack 01'}
                          </div>
                        </td>

                        {/* Column 5: Defect & Severity */}
                        <td className="min-w-[180px]">
                          <div className="font-mono text-[11px] flex items-center gap-1.5">
                            <span
                              className={`font-bold ${
                                item.severity === 'Critical'
                                  ? 'text-[#BB0000] dark:text-[#FF4545]'
                                  : item.severity === 'Major'
                                  ? 'text-[#E9730C] dark:text-[#F58B00]'
                                  : 'text-[#0A6ED1] dark:text-[#4DB1FF]'
                              }`}
                            >
                              {item.severity}
                            </span>
                            <span className="text-[#89919A]">·</span>
                            <span className="text-[#6A6D70] dark:text-[#9AA2AA]">
                              {item.defectCode}
                            </span>
                          </div>
                          <div
                            className="text-[11px] text-[#32363A] dark:text-[#EAECEE] truncate max-w-[200px]"
                            title={item.defectDescription}
                          >
                            {item.defectDescription}
                          </div>
                        </td>

                        {/* Column 6: SAP System Status & Disposition */}
                        <td className="whitespace-nowrap font-mono text-[11px]">
                          <div>
                            {item.status === 'inward_logged' && (
                              <span className="text-[#0A6ED1] dark:text-[#4DB1FF] font-bold">
                                [OSNO] 1. Inward Logged
                              </span>
                            )}
                            {item.status === 'inspection_active' && (
                              <span className="text-[#E9730C] dark:text-[#F58B00] font-bold">
                                [QCPA] 2. QC Inspection
                              </span>
                            )}
                            {item.status === 'cft_in_review' && (
                              <span className="text-[#0A6ED1] dark:text-[#4DB1FF] font-bold">
                                [CFTR] 3. CFT Disposition
                              </span>
                            )}
                            {item.status === 'pending_qa_signoff' && (
                              <span className="text-[#E9730C] dark:text-[#F58B00] font-bold">
                                [UDPE] 4. Pending QA UD
                              </span>
                            )}
                            {item.status === 'qa_approved' && (
                              <span className="text-[#107E3E] dark:text-[#36A41D] font-bold">
                                [UDAP] 5. UD Approved
                              </span>
                            )}
                            {item.status === 'cleared_and_issued' && (
                              <span className="text-[#6A6D70] dark:text-[#9AA2AA]">
                                [DLFL] 6. Goods Issued
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#6A6D70] dark:text-[#9AA2AA]">
                            {item.finalDisposition
                              ? `Usage: ${item.finalDisposition.type.toUpperCase()}`
                              : 'Usage Decision Pending'}
                          </div>
                        </td>

                        {/* Column 7: Usage Decision (QA11) */}
                        <td className="whitespace-nowrap font-mono text-[11px]">
                          {item.qualitySignOff?.signed ? (
                            <div className="space-y-0.5">
                              <span className="text-[#107E3E] dark:text-[#36A41D] font-semibold block">
                                UD Signed ({item.qualitySignOff.badgeId})
                              </span>
                              {item.qualitySignOff.signatureDataUrl && (
                                <img
                                  src={item.qualitySignOff.signatureDataUrl}
                                  alt="QA Signature"
                                  title={`Handwritten QA Signature by ${item.qualitySignOff.signedBy}`}
                                  className="h-5 max-w-[95px] bg-white border border-[#D9D9D9] rounded-[2px] px-1 object-contain"
                                />
                              )}
                              <div className="text-[10px] text-[#6A6D70] truncate max-w-[110px]">
                                {item.exitRecord?.exited
                                  ? `Doc: ${item.exitRecord.gatePassId}`
                                  : item.qualitySignOff.digitalCertificateHash}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#E9730C] dark:text-[#F58B00]">
                              UD Open
                            </span>
                          )}
                        </td>

                        {/* Column 8: Direct SAP T-Code Action Buttons */}
                        <td className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1 font-mono text-[11px]">
                            <button
                              type="button"
                              onClick={() =>
                                openStageAction('cft_disposition', item)
                              }
                              title="QM02: Open QC Inspection & CFT Disposition"
                              className={`px-2 py-1 rounded-[3px] border transition-colors inline-flex items-center gap-1 ${
                                item.status === 'inward_logged' ||
                                item.status === 'inspection_active' ||
                                item.status === 'cft_in_review'
                                  ? 'bg-[#0A6ED1] hover:bg-[#0854A0] text-white border-[#0A6ED1] font-semibold'
                                  : 'bg-white dark:bg-[#232B32] hover:bg-[#F5F6F7] text-[#32363A] dark:text-[#EAECEE] border-[#89919A] dark:border-[#455E77]'
                              }`}
                            >
                              <Users className="w-3 h-3" />
                              <span>QM02 CFT</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openStageAction('qa_signoff', item)}
                              title="QA11: Record Mandatory Quality Usage Decision"
                              className={`px-2 py-1 rounded-[3px] border transition-colors inline-flex items-center gap-1 ${
                                item.status === 'pending_qa_signoff'
                                  ? 'bg-[#0A6ED1] hover:bg-[#0854A0] text-white border-[#0A6ED1] font-semibold'
                                  : 'bg-white dark:bg-[#232B32] hover:bg-[#F5F6F7] text-[#32363A] dark:text-[#EAECEE] border-[#89919A] dark:border-[#455E77]'
                              }`}
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>QA11 Sign</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openStageAction('exit_gate', item)}
                              title="MIGO: Post Outward Goods Movement / Exit"
                              className={`px-2 py-1 rounded-[3px] border transition-colors inline-flex items-center gap-1 ${
                                item.status === 'qa_approved'
                                  ? 'bg-[#107E3E] hover:bg-[#0D6733] text-white border-[#107E3E] font-semibold'
                                  : 'bg-white dark:bg-[#232B32] hover:bg-[#F5F6F7] text-[#32363A] dark:text-[#EAECEE] border-[#89919A] dark:border-[#455E77]'
                              }`}
                            >
                              <LogOut className="w-3 h-3" />
                              <span>MIGO Exit</span>
                            </button>

                            {isCriticalBreach && (
                              <button
                                type="button"
                                onClick={() => escalateStagnantItem(item.id)}
                                title="Trigger SAP Workflow Escalation"
                                className="px-2 py-1 bg-[#FFF0F0] dark:bg-[#BB0000]/20 hover:bg-[#FFD6D6] text-[#BB0000] dark:text-[#FF4545] border border-[#BB0000]/40 rounded-[3px] transition-colors font-semibold"
                              >
                                Escalate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredItems.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-10 text-center text-[#6A6D70] dark:text-[#9AA2AA] text-xs"
                      >
                        No SAP Quality Notifications match the current selection criteria.{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLineId('all');
                            setSelectedCategoryFilter('all');
                            setSelectedStatusFilter('all');
                            setSelectedAgeTier('all');
                            setSearchQuery('');
                          }}
                          className="text-[#0A6ED1] dark:text-[#4DB1FF] underline ml-1"
                        >
                          Reset Selection Filters
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TABULAR VIEW 2: SAP MM03 MATERIAL MASTER */}
        {activeTableMode === 'material_master' && (
          <MaterialMasterView
            embedded
            onSelectForScan={mat => {
              openStageAction('new_entry', undefined, mat);
            }}
          />
        )}

        {/* TABULAR VIEW 3: SAP CR05 WORK CENTERS (MINIFACTORIES) */}
        {activeTableMode === 'minifactories' && (
          <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="sap-alv-table font-mono">
                <thead>
                  <tr className="text-[11px]">
                    <th>Work Center</th>
                    <th>Work Center Description</th>
                    <th>Person Responsible</th>
                    <th className="text-right">Standard Cycle</th>
                    <th className="text-right">Open NCM Stock</th>
                    <th className="text-right">Blocked Value (USD)</th>
                    <th className="text-right">Max Residence (Hrs)</th>
                    <th className="text-right">ALV Action</th>
                  </tr>
                </thead>
                <tbody>
                  {minifactories.map(line => {
                    const lineItems = activeItems.filter(
                      i => i.lineId === line.id
                    );
                    const lineValue = lineItems.reduce(
                      (sum, i) => sum + (i.unitValueUsd || 0),
                      0
                    );
                    const maxDwell = lineItems.reduce(
                      (max, i) =>
                        Math.max(max, getAgeingHours(i.quarantineTimestamp)),
                      0
                    );

                    return (
                      <tr key={line.id}>
                        <td className="font-bold text-[#0A6ED1] dark:text-[#4DB1FF]">
                          {line.code}
                        </td>
                        <td className="font-sans font-medium text-[#32363A] dark:text-[#EAECEE]">
                          {line.name.replace(`${line.code} `, '')}
                        </td>
                        <td className="font-sans text-[#6A6D70] dark:text-[#9AA2AA]">
                          {line.supervisor}
                        </td>
                        <td className="text-right tabular-nums text-[#6A6D70] dark:text-[#9AA2AA]">
                          {line.currentCycleRate}
                        </td>
                        <td className="text-right tabular-nums font-bold text-[#32363A] dark:text-[#EAECEE]">
                          {lineItems.length}
                        </td>
                        <td className="text-right tabular-nums text-[#32363A] dark:text-[#EAECEE]">
                          ${lineValue.toLocaleString()}
                        </td>
                        <td
                          className={`text-right tabular-nums font-semibold ${
                            maxDwell > 24
                              ? 'text-[#BB0000] dark:text-[#FF4545]'
                              : maxDwell > 12
                              ? 'text-[#E9730C] dark:text-[#F58B00]'
                              : 'text-[#107E3E] dark:text-[#36A41D]'
                          }`}
                        >
                          {lineItems.length > 0
                            ? `${maxDwell.toFixed(1)}h`
                            : '0.0h'}
                        </td>
                        <td className="text-right font-sans">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLineId(line.id);
                              setActiveTableMode('register');
                            }}
                            className="px-2.5 py-1 bg-white dark:bg-[#232B32] hover:bg-[#E5F0FA] text-[#0A6ED1] dark:text-[#4DB1FF] border border-[#0A6ED1] rounded-[3px] text-xs transition-colors"
                          >
                            Display Notifications →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TABULAR VIEW 4: SAP SPRO CATEGORY SLA THRESHOLDS */}
        {activeTableMode === 'categories' && (
          <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="sap-alv-table font-mono">
                <thead>
                  <tr className="text-[11px]">
                    <th>Material Group / Category</th>
                    <th className="text-right">Warning SLA</th>
                    <th className="text-right">Critical SLA</th>
                    <th className="text-right">Blocked Units</th>
                    <th className="text-right">Max Residence</th>
                    <th>SAP SLA Status</th>
                    <th className="text-right">Customizing</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryThresholds.map(thresh => {
                    const catItems = activeItems.filter(
                      i => i.productCategory === thresh.categoryId
                    );
                    const maxDwell = catItems.reduce(
                      (max, i) =>
                        Math.max(max, getAgeingHours(i.quarantineTimestamp)),
                      0
                    );
                    const hasCrit = catItems.some(
                      i =>
                        getAgeingHours(i.quarantineTimestamp) >=
                        thresh.criticalHours
                    );
                    const hasWarn = catItems.some(
                      i =>
                        getAgeingHours(i.quarantineTimestamp) >=
                        thresh.warningHours
                    );

                    return (
                      <tr key={thresh.categoryId}>
                        <td className="font-sans">
                          <div className="font-semibold text-[#32363A] dark:text-[#EAECEE]">
                            {thresh.categoryName}
                          </div>
                          <div className="text-[11px] text-[#6A6D70] dark:text-[#9AA2AA] truncate max-w-md">
                            {thresh.description}
                          </div>
                        </td>
                        <td className="text-right tabular-nums text-[#E9730C] dark:text-[#F58B00]">
                          {thresh.warningHours}h
                        </td>
                        <td className="text-right tabular-nums text-[#BB0000] dark:text-[#FF4545]">
                          {thresh.criticalHours}h
                        </td>
                        <td className="text-right tabular-nums font-bold text-[#32363A] dark:text-[#EAECEE]">
                          {catItems.length}
                        </td>
                        <td className="text-right tabular-nums text-[#32363A] dark:text-[#EAECEE]">
                          {catItems.length > 0
                            ? `${maxDwell.toFixed(1)}h`
                            : '0.0h'}
                        </td>
                        <td>
                          {hasCrit ? (
                            <span className="text-[#BB0000] dark:text-[#FF4545] font-bold inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>CRITICAL SLA BREACH</span>
                            </span>
                          ) : hasWarn ? (
                            <span className="text-[#E9730C] dark:text-[#F58B00] font-semibold">
                              SLA WARNING
                            </span>
                          ) : (
                            <span className="text-[#107E3E] dark:text-[#36A41D]">
                              WITHIN SLA
                            </span>
                          )}
                        </td>
                        <td className="text-right font-sans">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCategoryFilter(thresh.categoryId);
                                setActiveTableMode('register');
                              }}
                              className="px-2.5 py-1 bg-white dark:bg-[#232B32] hover:bg-[#F5F6F7] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] rounded-[3px] text-xs transition-colors"
                            >
                              Filter ALV
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsSettingsOpen(true)}
                              className="px-2.5 py-1 bg-white dark:bg-[#232B32] hover:bg-[#E5F0FA] text-[#0A6ED1] dark:text-[#4DB1FF] border border-[#0A6ED1] rounded-[3px] text-xs transition-colors"
                            >
                              SPRO Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Unified Register Stage Action Modal */}
      <RegisterStageActionModal
        isOpen={stageModalOpen}
        mode={stageModalMode}
        setMode={setStageModalMode}
        item={activeModalItem}
        preselectedMaterial={preselectedMaterial}
        onClose={() => setStageModalOpen(false)}
      />

      {/* Quality Manager Ageing Threshold Configuration Modal */}
      <CategoryThresholdSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Audit Compliance CSV Export Modal */}
      <AuditCsvExportModal
        isOpen={isAuditCsvModalOpen}
        onClose={() => setIsAuditCsvModalOpen(false)}
        filteredItems={filteredItems}
      />

      {/* Bulk Batch Status Update / QA Sign-Off / Move to Exit Modal */}
      <BulkBatchActionModal
        isOpen={bulkModalOpen}
        mode={bulkModalMode}
        setMode={setBulkModalMode}
        selectedItems={selectedItems}
        initialTargetStatus={quickBatchStatus}
        onClose={() => setBulkModalOpen(false)}
        onSuccess={msg => {
          setBatchFeedbackBanner(msg);
          setSelectedIds([]);
        }}
      />
    </div>
  );
};
