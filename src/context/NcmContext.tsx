import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  NcmItem,
  PlantSite,
  MinifactoryLine,
  UserProfile,
  NcmNotification,
  InspectionRecord,
  FinalDisposition,
  DispositionType,
  DefectCategory,
  SeverityLevel,
  CategoryAgeingThreshold,
  ProductCategory,
  MaterialMasterItem,
  ThemeMode,
  NcmStatus,
} from '../types/ncm';
import {
  PLANTS,
  MINIFACTORIES,
  USER_PROFILES,
  INITIAL_NCM_ITEMS,
  DEFAULT_CATEGORY_THRESHOLDS,
  INITIAL_MATERIAL_MASTER,
  NCM_QUARANTINE_LOCATIONS,
} from '../data/mockData';
import { soundManager } from '../utils/audioAlerts';
import confetti from 'canvas-confetti';

export interface InwardScanParams {
  qrCode: string;
  serialNumber: string;
  partNumber: string;
  partName: string;
  productCategory?: ProductCategory;
  lotBatch: string;
  plantId: string;
  lineId: string;
  quarantineLocation?: string;
  defectCategory: DefectCategory;
  defectDescription: string;
  severity: SeverityLevel;
  unitValueUsd?: number;
}

interface NcmContextType {
  theme: ThemeMode;
  toggleTheme: () => void;
  items: NcmItem[];
  plants: PlantSite[];
  minifactories: MinifactoryLine[];
  materialMaster: MaterialMasterItem[];
  addMaterialMasterItem: (item: Omit<MaterialMasterItem, 'id'>) => MaterialMasterItem;
  updateMaterialMasterItem: (item: MaterialMasterItem) => void;
  deleteMaterialMasterItem: (id: string) => void;
  quarantineLocations: string[];
  addQuarantineLocation: (loc: string) => void;
  currentUser: UserProfile;
  setCurrentUser: (user: UserProfile) => void;
  selectedPlantId: string;
  setSelectedPlantId: (id: string) => void;
  selectedLineId: string;
  setSelectedLineId: (id: string) => void;
  categoryThresholds: CategoryAgeingThreshold[];
  updateCategoryThreshold: (threshold: CategoryAgeingThreshold) => { success: boolean; error?: string };
  resetCategoryThresholds: () => void;
  notifications: NcmNotification[];
  unreadNotificationsCount: number;
  markNotificationAsRead: (id: string) => void;
  clearAllNotifications: () => void;
  inwardScanRegister: (params: InwardScanParams) => NcmItem;
  recordInspection: (ncrId: string, inspection: InspectionRecord) => void;
  addCftMessage: (ncrId: string, message: string, proposedDisposition?: DispositionType) => void;
  updateFinalDispositionProposal: (ncrId: string, disposition: FinalDisposition) => void;
  signOffByQualityLead: (
    ncrId: string,
    signOffData: {
      comments: string;
      digitalPin: string;
      capaCase?: string;
      signatureDataUrl?: string;
    }
  ) => { success: boolean; error?: string };
  verifyAndProcessExitScan: (qrCodeOrSerial: string) => {
    success: boolean;
    item?: NcmItem;
    error?: string;
    reason?: string;
    gatePassId?: string;
    destination?: string;
  };
  batchUpdateStatus: (
    ncrIds: string[],
    targetStatus: NcmStatus,
    options?: {
      dispositionType?: DispositionType;
      targetDestination?: string;
      routingInstructions?: string;
      notes?: string;
    }
  ) => { updatedCount: number };
  batchSignOffByQualityLead: (
    ncrIds: string[],
    signOffData: {
      comments: string;
      digitalPin: string;
      capaCase?: string;
      dispositionType?: DispositionType;
      targetDestination?: string;
      signatureDataUrl?: string;
    }
  ) => { success: boolean; signedCount: number; error?: string };
  batchMoveToExit: (
    ncrIds: string[],
    options?: {
      destinationOverride?: string;
      notes?: string;
      autoSignOffWithPin?: string;
      signatureDataUrl?: string;
    }
  ) => {
    success: boolean;
    exitedCount: number;
    skippedUnsignedIds: string[];
    gatePassBatchId: string;
    error?: string;
  };
  escalateStagnantItem: (ncrId: string) => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  getItemById: (id: string) => NcmItem | undefined;
  getAgeingHours: (quarantineTimestamp: string) => number;
  getAgeingStats: () => {
    freshCount: number;
    reviewCount: number;
    warningCount: number;
    stagnantCount: number;
    totalActiveCount: number;
    totalQuarantinedValue: number;
    avgAgeingHours: number;
  };
  resetToDefaultData: () => void;
}

const NcmContext = createContext<NcmContextType | null>(null);

const STORAGE_KEY = 'vortex_ncm_items_v4';
const NOTIF_STORAGE_KEY = 'vortex_ncm_notifs_v4';
const THRESHOLDS_STORAGE_KEY = 'vortex_ncm_thresholds_v4';
const MATERIAL_MASTER_STORAGE_KEY = 'vortex_ncm_material_master_v4';
const LOCATIONS_STORAGE_KEY = 'vortex_ncm_locations_v4';
const THEME_STORAGE_KEY = 'vortex_ncm_theme_sap_v5';

export const NcmProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Light / Dark Mode Theme State (Default: SAP Quartz Light)
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [plants] = useState<PlantSite[]>(PLANTS);
  const [minifactories] = useState<MinifactoryLine[]>(MINIFACTORIES);
  const [currentUser, setCurrentUser] = useState<UserProfile>(USER_PROFILES[0]);
  const [selectedPlantId, setSelectedPlantId] = useState<string>('plant-1');
  const [selectedLineId, setSelectedLineId] = useState<string>('all');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Material Master Register (Material Code & Material Description)
  const [materialMaster, setMaterialMaster] = useState<MaterialMasterItem[]>(() => {
    try {
      const saved = localStorage.getItem(MATERIAL_MASTER_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load material master', e);
    }
    return INITIAL_MATERIAL_MASTER;
  });

  // Quarantine Holding Locations
  const [quarantineLocations, setQuarantineLocations] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LOCATIONS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return NCM_QUARANTINE_LOCATIONS;
  });

  // Category Ageing Thresholds
  const [categoryThresholds, setCategoryThresholds] = useState<CategoryAgeingThreshold[]>(() => {
    try {
      const saved = localStorage.getItem(THRESHOLDS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load thresholds from storage', e);
    }
    return DEFAULT_CATEGORY_THRESHOLDS;
  });

  // Initialize Items
  const [items, setItems] = useState<NcmItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load items from storage', e);
    }
    return INITIAL_NCM_ITEMS;
  });

  // Initialize Notifications
  const [notifications, setNotifications] = useState<NcmNotification[]>(() => {
    try {
      const saved = localStorage.getItem(NOTIF_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load notifs from storage', e);
    }
    return [
      {
        id: 'notif-1',
        ncrId: 'NCR-2026-0842',
        title: 'QC Inspection Required (Immediate)',
        message: 'Product SN-99420 (PA-8840-E) scanned into NCM Bay A · Rack 01 from Line MF-04.',
        timestamp: new Date(Date.now() - 22 * 60 * 1000).toISOString(),
        severity: 'Critical',
        isRead: false,
        targetRole: 'qa_lead',
        actionType: 'inspect',
      },
      {
        id: 'notif-2',
        ncrId: 'NCR-2026-0740',
        title: 'Inventory Ageing Stagnation Warning',
        message: 'Endplate SN-44910 (HV-7700-B) has remained in quarantine for 42+ hours without QA sign-off!',
        timestamp: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
        severity: 'Critical',
        isRead: false,
        targetRole: 'all',
        actionType: 'stagnation_alert',
      },
      {
        id: 'notif-3',
        ncrId: 'NCR-2026-0810',
        title: 'Quality Sign-Off Pending',
        message: 'CFT consensus reached for SN-66104 (CB-9020-X). Mandatory Quality Lead sign-off required.',
        timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        severity: 'Critical',
        isRead: false,
        targetRole: 'qa_lead',
        actionType: 'sign_off',
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save items', e);
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(notifications));
    } catch (e) {
      console.error('Failed to save notifications', e);
    }
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(THRESHOLDS_STORAGE_KEY, JSON.stringify(categoryThresholds));
    } catch (e) {
      console.error('Failed to save thresholds', e);
    }
  }, [categoryThresholds]);

  useEffect(() => {
    try {
      localStorage.setItem(MATERIAL_MASTER_STORAGE_KEY, JSON.stringify(materialMaster));
    } catch (e) {
      console.error('Failed to save material master', e);
    }
  }, [materialMaster]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCATIONS_STORAGE_KEY, JSON.stringify(quarantineLocations));
    } catch {
      // ignore
    }
  }, [quarantineLocations]);

  // Material Master CRUD
  const addMaterialMasterItem = (itemData: Omit<MaterialMasterItem, 'id'>): MaterialMasterItem => {
    const newItem: MaterialMasterItem = {
      ...itemData,
      id: `mat-${Date.now()}`,
    };
    setMaterialMaster(prev => [newItem, ...prev]);
    soundManager.playScanBeep();
    return newItem;
  };

  const updateMaterialMasterItem = (updated: MaterialMasterItem) => {
    setMaterialMaster(prev => prev.map(m => (m.id === updated.id ? updated : m)));
    soundManager.playScanBeep();
  };

  const deleteMaterialMasterItem = (id: string) => {
    setMaterialMaster(prev => prev.filter(m => m.id !== id));
  };

  const addQuarantineLocation = (loc: string) => {
    const trimmed = loc.trim();
    if (!trimmed) return;
    setQuarantineLocations(prev => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
  };

  // Automated Ageing Evaluation against Custom Category Thresholds
  useEffect(() => {
    const evaluateCustomSlaThresholds = () => {
      const activeItems = items.filter(i => i.status !== 'cleared_and_issued');
      const now = Date.now();

      activeItems.forEach(item => {
        const threshold = categoryThresholds.find(t => t.categoryId === item.productCategory);
        if (!threshold || !threshold.autoAlertEnabled) return;

        const hours = (now - new Date(item.quarantineTimestamp).getTime()) / (1000 * 3600);

        if (hours >= threshold.criticalHours) {
          const alertId = `notif-crit-${item.id}-${threshold.criticalHours}`;
          setNotifications(prev => {
            if (prev.some(n => n.id === alertId)) return prev;
            return [
              {
                id: alertId,
                ncrId: item.id,
                title: `Custom SLA Breach: ${item.productCategory}`,
                message: `Product ${item.serialNumber} (${item.partNumber} - ${item.partName}) has exceeded the ${threshold.criticalHours}h critical threshold (Current Dwell: ${hours.toFixed(1)}h).`,
                timestamp: new Date().toISOString(),
                severity: 'Critical',
                isRead: false,
                targetRole: threshold.targetRole,
                actionType: 'category_sla_breach',
                category: item.productCategory,
                breachedThresholdHours: threshold.criticalHours,
              },
              ...prev,
            ];
          });
        } else if (hours >= threshold.warningHours) {
          const alertId = `notif-warn-${item.id}-${threshold.warningHours}`;
          setNotifications(prev => {
            if (prev.some(n => n.id === alertId)) return prev;
            return [
              {
                id: alertId,
                ncrId: item.id,
                title: `Custom SLA Warning: ${item.productCategory}`,
                message: `Product ${item.serialNumber} (${item.partNumber} - ${item.partName}) has exceeded the ${threshold.warningHours}h warning limit (Current Dwell: ${hours.toFixed(1)}h).`,
                timestamp: new Date().toISOString(),
                severity: 'Major',
                isRead: false,
                targetRole: threshold.targetRole,
                actionType: 'category_sla_breach',
                category: item.productCategory,
                breachedThresholdHours: threshold.warningHours,
              },
              ...prev,
            ];
          });
        }
      });
    };

    evaluateCustomSlaThresholds();
    const interval = setInterval(evaluateCustomSlaThresholds, 20000);
    return () => clearInterval(interval);
  }, [items, categoryThresholds]);

  const updateCategoryThreshold = (
    threshold: CategoryAgeingThreshold
  ): { success: boolean; error?: string } => {
    if (currentUser.role !== 'qa_lead' && currentUser.role !== 'plant_manager') {
      return {
        success: false,
        error: `Permission Denied: Custom Ageing SLA Thresholds may only be configured by Quality Managers / QA Leads (Current Role: ${currentUser.roleTitle}).`,
      };
    }

    if (threshold.warningHours <= 0 || threshold.criticalHours <= 0) {
      return { success: false, error: 'Threshold hours must be greater than zero.' };
    }
    if (threshold.warningHours >= threshold.criticalHours) {
      return {
        success: false,
        error: 'Warning SLA threshold must be strictly less than Critical SLA threshold.',
      };
    }

    setCategoryThresholds(prev =>
      prev.map(t => (t.categoryId === threshold.categoryId ? threshold : t))
    );
    soundManager.playScanBeep();
    return { success: true };
  };

  const resetCategoryThresholds = () => {
    localStorage.removeItem(THRESHOLDS_STORAGE_KEY);
    setCategoryThresholds(DEFAULT_CATEGORY_THRESHOLDS);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundManager.setSoundEnabled(next);
  };

  const getAgeingHours = (timestamp: string): number => {
    const elapsedMs = Date.now() - new Date(timestamp).getTime();
    return Math.max(0, elapsedMs / (1000 * 3600));
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const clearAllNotifications = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const inwardScanRegister = (params: InwardScanParams): NcmItem => {
    const plantObj = plants[0];
    const lineObj = minifactories.find(l => l.id === params.lineId) || minifactories[0];
    const masterMatch = materialMaster.find(
      m => m.materialCode.toUpperCase() === params.partNumber.toUpperCase()
    );

    const year = new Date().getFullYear();
    const count = items.length + 1;
    const ncrId = `NCR-${year}-${String(840 + count).padStart(4, '0')}`;
    const timestamp = new Date().toISOString();

    const newItem: NcmItem = {
      id: ncrId,
      qrCode: params.qrCode,
      serialNumber: params.serialNumber,
      partNumber: params.partNumber,
      partName: params.partName || masterMatch?.materialDescription || 'Manufactured Subassembly',
      productCategory:
        params.productCategory ||
        masterMatch?.productCategory ||
        'Power Electronics & Inverters',
      lotBatch: params.lotBatch,
      plantId: plantObj.id,
      plantName: plantObj.name,
      lineId: lineObj.id,
      lineName: lineObj.name,
      quarantineLocation:
        params.quarantineLocation ||
        masterMatch?.defaultQuarantineLocation ||
        'Bay A · Rack 01 (HV Isolation Cage)',
      quarantineTimestamp: timestamp,
      quarantinedBy: `${currentUser.name} (${currentUser.roleTitle})`,
      defectCategory: params.defectCategory,
      defectCode: `DEF-${params.defectCategory.substring(0, 4).toUpperCase()}-${Math.floor(
        10 + Math.random() * 89
      )}`,
      defectDescription: params.defectDescription,
      severity: params.severity,
      status: 'inward_logged',
      unitValueUsd: params.unitValueUsd || masterMatch?.standardCostUsd || 1200,
      urgentEscalated: params.severity === 'Critical',
      cftDiscussion: [],
    };

    setItems(prev => [newItem, ...prev]);

    soundManager.playScanBeep();
    setTimeout(() => {
      soundManager.playQcAlertChime();
    }, 250);

    const newNotif: NcmNotification = {
      id: `notif-${Date.now()}`,
      ncrId: newItem.id,
      title: `QC Inspection Triggered: ${newItem.serialNumber}`,
      message: `Inward scan logged at ${newItem.quarantineLocation}. Material ${newItem.partNumber} (${newItem.partName}) from ${lineObj.code}.`,
      timestamp,
      severity: newItem.severity,
      isRead: false,
      targetRole: 'qa_lead',
      actionType: 'inspect',
    };

    setNotifications(prev => [newNotif, ...prev]);
    return newItem;
  };

  const recordInspection = (ncrId: string, inspection: InspectionRecord) => {
    setItems(prev =>
      prev.map(item => {
        if (item.id === ncrId) {
          return {
            ...item,
            status: 'cft_in_review',
            defectCategory: inspection.defectCategory,
            severity: inspection.severity,
            inspection,
            cftDiscussion: [
              ...item.cftDiscussion,
              {
                id: `msg-insp-${Date.now()}`,
                authorName: inspection.inspectorName,
                role: 'qa_lead',
                department: 'Quality Assurance',
                timestamp: new Date().toISOString(),
                message: `QC Initial Inspection Complete: ${inspection.notes} | Measured Variance: ${inspection.measuredVariance}`,
              },
            ],
          };
        }
        return item;
      })
    );

    soundManager.playScanBeep();

    const notif: NcmNotification = {
      id: `notif-cft-${Date.now()}`,
      ncrId,
      title: `CFT Review Initiated: ${ncrId}`,
      message: `QC inspection completed. Cross-Functional Team discussion required for final disposition.`,
      timestamp: new Date().toISOString(),
      severity: inspection.severity,
      isRead: false,
      targetRole: 'all',
      actionType: 'cft_review',
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const addCftMessage = (
    ncrId: string,
    message: string,
    proposedDisposition?: DispositionType
  ) => {
    setItems(prev =>
      prev.map(item => {
        if (item.id === ncrId) {
          const newMsg = {
            id: `msg-${Date.now()}`,
            authorName: currentUser.name,
            role: currentUser.role,
            department: currentUser.department,
            timestamp: new Date().toISOString(),
            message,
            proposedDisposition,
          };

          return {
            ...item,
            cftDiscussion: [...item.cftDiscussion, newMsg],
          };
        }
        return item;
      })
    );

    soundManager.playScanBeep();
  };

  const updateFinalDispositionProposal = (ncrId: string, disposition: FinalDisposition) => {
    setItems(prev =>
      prev.map(item => {
        if (item.id === ncrId) {
          return {
            ...item,
            status: 'pending_qa_signoff',
            finalDisposition: disposition,
          };
        }
        return item;
      })
    );

    const notif: NcmNotification = {
      id: `notif-sign-${Date.now()}`,
      ncrId,
      title: `Mandatory QA Sign-Off Required`,
      message: `CFT has proposed [${disposition.type.toUpperCase()}] for ${ncrId}. Quality sign-off required to finalize.`,
      timestamp: new Date().toISOString(),
      severity: 'Critical',
      isRead: false,
      targetRole: 'qa_lead',
      actionType: 'sign_off',
    };
    setNotifications(prev => [notif, ...prev]);
    soundManager.playQcAlertChime();
  };

  const signOffByQualityLead = (
    ncrId: string,
    signOffData: {
      comments: string;
      digitalPin: string;
      capaCase?: string;
      signatureDataUrl?: string;
    }
  ): { success: boolean; error?: string } => {
    if (currentUser.role !== 'qa_lead') {
      return {
        success: false,
        error: `Permission Denied: Quality sign-off is restricted exclusively to Quality Control Leadership. Current role is [${currentUser.roleTitle}]. Please switch role to Quality Lead to sign off.`,
      };
    }

    if (!signOffData.digitalPin || signOffData.digitalPin.length < 4) {
      return {
        success: false,
        error: 'Digital authentication PIN is required (minimum 4 digits) for regulatory sign-off.',
      };
    }

    if (!signOffData.signatureDataUrl) {
      return {
        success: false,
        error: 'Mandatory QA Signature Missing: Please draw your signature on the Signature Pad before executing sign-off.',
      };
    }

    const timestamp = new Date().toISOString();
    const certHash = `SHA256:${Math.random()
      .toString(36)
      .substring(2, 10)
      .toUpperCase()}${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    setItems(prev =>
      prev.map(item => {
        if (item.id === ncrId) {
          return {
            ...item,
            status: 'qa_approved',
            qualitySignOff: {
              signed: true,
              signedAt: timestamp,
              signedBy: `${currentUser.name} (Lead QA Inspector)`,
              badgeId: currentUser.badgeId,
              digitalCertificateHash: certHash,
              approvalRationale:
                signOffData.comments || 'Disposition approved per Quality Compliance specification.',
              capaCaseNumber:
                signOffData.capaCase ||
                (item.finalDisposition?.requiresCapa8D
                  ? `CAPA-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`
                  : undefined),
              signatureDataUrl: signOffData.signatureDataUrl,
            },
          };
        }
        return item;
      })
    );

    soundManager.playApprovalChime();

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch {
      // Ignore
    }

    return { success: true };
  };

  const verifyAndProcessExitScan = (qrCodeOrSerial: string) => {
    const raw = qrCodeOrSerial.trim().toUpperCase();

    const found = items.find(
      item =>
        item.qrCode.toUpperCase().includes(raw) ||
        item.serialNumber.toUpperCase() === raw ||
        item.id.toUpperCase() === raw
    );

    if (!found) {
      soundManager.playGateSecurityAlarm();
      return {
        success: false,
        error: `GATE ACCESS DENIED: Unknown Item. Scanned identifier [${qrCodeOrSerial}] does not exist in NCM database.`,
      };
    }

    if (found.status === 'cleared_and_issued' || found.exitRecord?.exited) {
      return {
        success: false,
        item: found,
        error: `DUPLICATE EXIT SCAN: Product [${found.serialNumber}] was already issued and cleared from NCM area at ${new Date(
          found.exitRecord?.exitedAt || ''
        ).toLocaleTimeString()}.`,
      };
    }

    if (!found.qualitySignOff?.signed || found.status !== 'qa_approved') {
      soundManager.playGateSecurityAlarm();
      return {
        success: false,
        item: found,
        error: `GATE INTERLOCK TRIGGERED: Mandatory Quality sign-off MISSING!`,
        reason: `Product ${found.serialNumber} (${found.partNumber} - ${found.partName}) has NOT received formal sign-off from Quality Control. Current status is [${found.status
          .replace(/_/g, ' ')
          .toUpperCase()}]. Physical removal from NCM Quarantine area is STRICTLY PROHIBITED.`,
      };
    }

    const gatePassId = `GATEPASS-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;
    const destination = found.finalDisposition?.targetDestination || 'Designated Material Route';
    const timestamp = new Date().toISOString();

    setItems(prev =>
      prev.map(item => {
        if (item.id === found.id) {
          return {
            ...item,
            status: 'cleared_and_issued',
            exitRecord: {
              exited: true,
              exitedAt: timestamp,
              scannedBy: `${currentUser.name} (${currentUser.roleTitle})`,
              gatePassId,
              clearedDestination: destination,
              notes: `Physical exit scan verified at NCM Outward Gate. Operator: ${currentUser.name}. Route: ${destination}.`,
            },
          };
        }
        return item;
      })
    );

    soundManager.playApprovalChime();

    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {
      // Ignore
    }

    return {
      success: true,
      item: found,
      gatePassId,
      destination,
    };
  };

  const escalateStagnantItem = (ncrId: string) => {
    setItems(prev =>
      prev.map(item => {
        if (item.id === ncrId) {
          return {
            ...item,
            urgentEscalated: true,
            cftDiscussion: [
              ...item.cftDiscussion,
              {
                id: `msg-esc-${Date.now()}`,
                authorName: currentUser.name,
                role: currentUser.role,
                department: currentUser.department,
                timestamp: new Date().toISOString(),
                message: `STAGNATION ESCALATION TRIGGERED: Product has exceeded quarantine dwell threshold. Direct notification dispatched to Factory Operations and Quality Leadership.`,
              },
            ],
          };
        }
        return item;
      })
    );

    soundManager.playQcAlertChime();

    const notif: NcmNotification = {
      id: `notif-esc-${Date.now()}`,
      ncrId,
      title: `URGENT ESCALATION: ${ncrId}`,
      message: `Product residence time exceeded quarantine threshold. Immediate disposition action required to prevent inventory stagnation.`,
      timestamp: new Date().toISOString(),
      severity: 'Critical',
      isRead: false,
      targetRole: 'all',
      actionType: 'stagnation_alert',
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const getItemById = (id: string) => items.find(i => i.id === id);

  const getAgeingStats = () => {
    const activeItems = items.filter(i => i.status !== 'cleared_and_issued');
    let freshCount = 0;
    let reviewCount = 0;
    let warningCount = 0;
    let stagnantCount = 0;
    let totalQuarantinedValue = 0;
    let totalHours = 0;

    activeItems.forEach(item => {
      const hours = getAgeingHours(item.quarantineTimestamp);
      totalHours += hours;
      totalQuarantinedValue += item.unitValueUsd || 1000;

      if (hours < 4) freshCount++;
      else if (hours <= 24) reviewCount++;
      else if (hours <= 48) warningCount++;
      else stagnantCount++;
    });

    const avgAgeingHours = activeItems.length > 0 ? totalHours / activeItems.length : 0;

    return {
      freshCount,
      reviewCount,
      warningCount,
      stagnantCount,
      totalActiveCount: activeItems.length,
      totalQuarantinedValue,
      avgAgeingHours,
    };
  };

  const resetToDefaultData = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(NOTIF_STORAGE_KEY);
    localStorage.removeItem(MATERIAL_MASTER_STORAGE_KEY);
    setItems(INITIAL_NCM_ITEMS);
    setMaterialMaster(INITIAL_MATERIAL_MASTER);
  };

  const batchUpdateStatus = (
    ncrIds: string[],
    targetStatus: NcmStatus,
    options?: {
      dispositionType?: DispositionType;
      targetDestination?: string;
      routingInstructions?: string;
      notes?: string;
    }
  ): { updatedCount: number } => {
    if (ncrIds.length === 0) return { updatedCount: 0 };
    const idSet = new Set(ncrIds);
    const nowIso = new Date().toISOString();

    const defaultDestMap: Record<DispositionType, string> = {
      rework: 'MF Rework Bay · Dedicated Station',
      scrap: 'Scrap Demilitarization & Recycling Cage #02',
      return_to_process: 'Main Production Line (Conditional Use)',
      return_to_vendor: 'Vendor Return Staging Dock B',
    };

    const dispType = options?.dispositionType || 'rework';
    const targetDest = options?.targetDestination || defaultDestMap[dispType];

    setItems(prev =>
      prev.map(item => {
        if (!idSet.has(item.id)) return item;

        const updatedInspection: InspectionRecord | undefined =
          targetStatus === 'inspection_active' && !item.inspection
            ? {
                inspectedAt: nowIso,
                inspectorName: currentUser.name,
                inspectorBadge: currentUser.badgeId,
                visualDefectConfirmed: true,
                measuredVariance: 'Batch QC Verification Active',
                containmentAction:
                  'Batch quarantine tag verified & segregated in NCM bay.',
                notes:
                  options?.notes ||
                  `Batch status updated to ${targetStatus} by ${currentUser.name}.`,
                defectCategory: item.defectCategory,
                severity: item.severity,
              }
            : item.inspection;

        const updatedDisposition: FinalDisposition | undefined =
          targetStatus === 'pending_qa_signoff' ||
          targetStatus === 'qa_approved' ||
          options?.dispositionType
            ? {
                type: dispType,
                targetDestination: targetDest,
                routingInstructions:
                  options?.routingInstructions ||
                  item.finalDisposition?.routingInstructions ||
                  `Route to ${targetDest}`,
                estimatedHours: item.finalDisposition?.estimatedHours ?? 2.5,
                estimatedCost:
                  item.finalDisposition?.estimatedCost ??
                  Math.round((item.unitValueUsd || 500) * 0.2),
                requiresCapa8D: item.severity === 'Critical',
                approvedByCft: true,
              }
            : item.finalDisposition;

        const batchMsg = {
          id: `cft-batch-${Date.now()}-${item.id}`,
          authorName: currentUser.name,
          role: currentUser.role,
          department: currentUser.department,
          timestamp: nowIso,
          message:
            options?.notes ||
            `[BATCH UPDATE] Status transitioned to ${targetStatus.toUpperCase()}${
              options?.dispositionType
                ? ` with disposition ${options.dispositionType.toUpperCase()}`
                : ''
            }.`,
          proposedDisposition: options?.dispositionType,
        };

        return {
          ...item,
          status: targetStatus,
          inspection: updatedInspection,
          finalDisposition: updatedDisposition,
          cftDiscussion: [...item.cftDiscussion, batchMsg],
        };
      })
    );

    soundManager.playScanBeep();

    const notif: NcmNotification = {
      id: `notif-batch-status-${Date.now()}`,
      ncrId: ncrIds[0],
      title: `Batch Status Updated (${ncrIds.length} Items) → ${targetStatus.replace(/_/g, ' ').toUpperCase()}`,
      message: `${currentUser.name} updated ${ncrIds.length} NCM items (${ncrIds.slice(0, 4).join(', ')}${ncrIds.length > 4 ? '...' : ''}) to stage ${targetStatus}.`,
      timestamp: nowIso,
      severity: 'Minor',
      isRead: false,
      targetRole: 'all',
      actionType: 'cft_review',
    };
    setNotifications(prev => [notif, ...prev]);

    return { updatedCount: ncrIds.length };
  };

  const batchSignOffByQualityLead = (
    ncrIds: string[],
    signOffData: {
      comments: string;
      digitalPin: string;
      capaCase?: string;
      dispositionType?: DispositionType;
      targetDestination?: string;
      signatureDataUrl?: string;
    }
  ): { success: boolean; signedCount: number; error?: string } => {
    if (currentUser.role !== 'qa_lead') {
      soundManager.playGateSecurityAlarm();
      return {
        success: false,
        signedCount: 0,
        error:
          'RBAC Violation: Only Quality Assurance Lead (QA Lead) is authorized for batch mandatory sign-off.',
      };
    }

    if (!signOffData.digitalPin || signOffData.digitalPin.length < 4) {
      return {
        success: false,
        signedCount: 0,
        error: 'Valid 4-digit Quality Authorization PIN is required.',
      };
    }

    if (!signOffData.signatureDataUrl) {
      return {
        success: false,
        signedCount: 0,
        error:
          'Mandatory QA Signature Missing: Please draw your signature on the Signature Pad before confirming batch sign-off.',
      };
    }

    const idSet = new Set(ncrIds);
    const nowIso = new Date().toISOString();
    const dispType = signOffData.dispositionType || 'rework';
    const targetDest =
      signOffData.targetDestination ||
      (dispType === 'scrap'
        ? 'Scrap Demilitarization & Recycling Cage #02'
        : dispType === 'return_to_process'
        ? 'Main Production Line (Conditional Use)'
        : dispType === 'return_to_vendor'
        ? 'Vendor Return Staging Dock B'
        : 'MF Rework Bay · Dedicated Station');

    setItems(prev =>
      prev.map(item => {
        if (!idSet.has(item.id) || item.status === 'cleared_and_issued') {
          return item;
        }
        const certHash = `SHA256-QA-BATCH-${Math.random()
          .toString(36)
          .substring(2, 8)
          .toUpperCase()}-${Date.now().toString().slice(-4)}`;

        return {
          ...item,
          status: 'qa_approved',
          finalDisposition: item.finalDisposition || {
            type: dispType,
            targetDestination: targetDest,
            routingInstructions: `Route to ${targetDest}`,
            estimatedHours: 2.0,
            estimatedCost: Math.round((item.unitValueUsd || 500) * 0.2),
            requiresCapa8D: item.severity === 'Critical',
            approvedByCft: true,
          },
          qualitySignOff: {
            signed: true,
            signedAt: nowIso,
            signedBy: `${currentUser.name} (${currentUser.roleTitle})`,
            badgeId: currentUser.badgeId,
            digitalCertificateHash: certHash,
            approvalRationale:
              signOffData.comments ||
              'Batch QA Lead disposition & authorization.',
            capaCaseNumber: signOffData.capaCase || 'CAPA-2026-BATCH',
            signatureDataUrl: signOffData.signatureDataUrl,
          },
        };
      })
    );

    soundManager.playApprovalChime();
    try {
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch {
      // ignore
    }

    const notif: NcmNotification = {
      id: `notif-batch-qa-${Date.now()}`,
      ncrId: ncrIds[0] || 'BATCH',
      title: `Batch QA Sign-Off Complete (${ncrIds.length} Items)`,
      message: `${currentUser.name} (${currentUser.badgeId}) digitally signed off ${ncrIds.length} NCM items. Exit Gate interlocks unlocked.`,
      timestamp: nowIso,
      severity: 'Minor',
      isRead: false,
      targetRole: 'all',
      actionType: 'sign_off',
    };
    setNotifications(prev => [notif, ...prev]);

    return { success: true, signedCount: ncrIds.length };
  };

  const batchMoveToExit = (
    ncrIds: string[],
    options?: {
      destinationOverride?: string;
      notes?: string;
      autoSignOffWithPin?: string;
      signatureDataUrl?: string;
    }
  ): {
    success: boolean;
    exitedCount: number;
    skippedUnsignedIds: string[];
    gatePassBatchId: string;
    error?: string;
  } => {
    const idSet = new Set(ncrIds);
    const nowIso = new Date().toISOString();
    const gatePassBatchId = `GATEPASS-2026-B${Math.floor(1000 + Math.random() * 9000)}`;

    const canAutoSign =
      Boolean(options?.autoSignOffWithPin && options.autoSignOffWithPin.length >= 4) &&
      currentUser.role === 'qa_lead';

    const skippedUnsignedIds: string[] = [];
    let exitedCount = 0;

    // Inspect target items first
    items.forEach(item => {
      if (!idSet.has(item.id)) return;
      if (item.status === 'cleared_and_issued' && item.exitRecord?.exited) {
        return;
      }
      const isSigned = Boolean(item.qualitySignOff?.signed);
      if (!isSigned && !canAutoSign) {
        skippedUnsignedIds.push(item.id);
      } else {
        exitedCount++;
      }
    });

    if (exitedCount === 0) {
      soundManager.playGateSecurityAlarm();
      return {
        success: false,
        exitedCount: 0,
        skippedUnsignedIds,
        gatePassBatchId,
        error:
          skippedUnsignedIds.length > 0
            ? `Gate Interlock Blocked: ${skippedUnsignedIds.length} selected item(s) lack mandatory Quality Lead Sign-Off. Approve them first or authorize with QA Lead PIN.`
            : 'Selected items have already exited the NCM area.',
      };
    }

    let seq = 1;
    setItems(prev =>
      prev.map(item => {
        if (!idSet.has(item.id)) return item;
        if (item.status === 'cleared_and_issued' && item.exitRecord?.exited) {
          return item;
        }
        const isSigned = Boolean(item.qualitySignOff?.signed);
        if (!isSigned && !canAutoSign) {
          return item;
        }

        const itemGatePassId = `${gatePassBatchId}-${String(seq++).padStart(2, '0')}`;
        const destination =
          options?.destinationOverride?.trim() ||
          item.finalDisposition?.targetDestination ||
          'Minifactory Rework & Material Staging Bay';

        const certHash = `SHA256-QA-AUTO-${Math.random()
          .toString(36)
          .substring(2, 7)
          .toUpperCase()}`;

        const ensuredSignOff = item.qualitySignOff?.signed
          ? item.qualitySignOff
          : {
              signed: true,
              signedAt: nowIso,
              signedBy: `${currentUser.name} (${currentUser.roleTitle})`,
              badgeId: currentUser.badgeId,
              digitalCertificateHash: certHash,
              approvalRationale:
                options?.notes ||
                'Combined Batch QA Lead Sign-Off & Exit Gate Release.',
              capaCaseNumber: 'CAPA-2026-BATCH-EXIT',
              signatureDataUrl: options?.signatureDataUrl,
            };

        const ensuredDisposition: FinalDisposition = item.finalDisposition || {
          type: 'rework',
          targetDestination: destination,
          routingInstructions: `Issue to ${destination}`,
          estimatedHours: 1.5,
          estimatedCost: Math.round((item.unitValueUsd || 500) * 0.15),
          requiresCapa8D: false,
          approvedByCft: true,
        };

        return {
          ...item,
          status: 'cleared_and_issued',
          finalDisposition: ensuredDisposition,
          qualitySignOff: ensuredSignOff,
          exitRecord: {
            exited: true,
            exitedAt: nowIso,
            scannedBy: `${currentUser.name} (${currentUser.roleTitle})`,
            gatePassId: itemGatePassId,
            clearedDestination: destination,
            notes:
              options?.notes ||
              `Batch Move to Exit executed by ${currentUser.name}.`,
          },
        };
      })
    );

    soundManager.playApprovalChime();
    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.7 },
      });
    } catch {
      // ignore
    }

    const notif: NcmNotification = {
      id: `notif-batch-exit-${Date.now()}`,
      ncrId: ncrIds[0] || 'BATCH-EXIT',
      title: `Batch Move to Exit Complete: ${exitedCount} Item(s) Issued`,
      message: `${exitedCount} NCM material item(s) cleared NCM quarantine under Batch Pass ${gatePassBatchId} by ${currentUser.name}.`,
      timestamp: nowIso,
      severity: 'Minor',
      isRead: false,
      targetRole: 'all',
      actionType: 'gate_alert',
    };
    setNotifications(prev => [notif, ...prev]);

    return {
      success: true,
      exitedCount,
      skippedUnsignedIds,
      gatePassBatchId,
    };
  };

  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

  return (
    <NcmContext.Provider
      value={{
        theme,
        toggleTheme,
        items,
        plants,
        minifactories,
        materialMaster,
        addMaterialMasterItem,
        updateMaterialMasterItem,
        deleteMaterialMasterItem,
        quarantineLocations,
        addQuarantineLocation,
        currentUser,
        setCurrentUser,
        selectedPlantId,
        setSelectedPlantId,
        selectedLineId,
        setSelectedLineId,
        categoryThresholds,
        updateCategoryThreshold,
        resetCategoryThresholds,
        notifications,
        unreadNotificationsCount,
        markNotificationAsRead,
        clearAllNotifications,
        inwardScanRegister,
        recordInspection,
        addCftMessage,
        updateFinalDispositionProposal,
        signOffByQualityLead,
        verifyAndProcessExitScan,
        batchUpdateStatus,
        batchSignOffByQualityLead,
        batchMoveToExit,
        escalateStagnantItem,
        soundEnabled,
        toggleSound,
        getItemById,
        getAgeingHours,
        getAgeingStats,
        resetToDefaultData,
      }}
    >
      {children}
    </NcmContext.Provider>
  );
};

export const useNcm = () => {
  const context = useContext(NcmContext);
  if (!context) {
    throw new Error('useNcm must be used within an NcmProvider');
  }
  return context;
};
