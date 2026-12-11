export type ThemeMode = 'light' | 'dark';

export type PlantSite = {
  id: string;
  name: string;
  location: string;
  code: string;
};

export type MinifactoryLine = {
  id: string;
  plantId: string;
  name: string;
  code: string;
  supervisor: string;
  currentCycleRate: string;
};

export type UserRole = 
  | 'qa_lead' 
  | 'line_operator' 
  | 'mfg_engineer' 
  | 'design_engineer' 
  | 'plant_manager';

export type UserProfile = {
  id: string;
  name: string;
  role: UserRole;
  roleTitle: string;
  department: string;
  badgeId: string;
  avatarInitials: string;
};

export type DefectCategory = 
  | 'Dimensional Variance' 
  | 'Welding & Laser Bonding' 
  | 'Electrical & Insulation Fail' 
  | 'Surface Defect & Porosity' 
  | 'Component Incorrect/Missing' 
  | 'Fastener & Torque Spec';

export type SeverityLevel = 'Minor' | 'Major' | 'Critical';

export type NcmStatus = 
  | 'inward_logged' 
  | 'inspection_active' 
  | 'cft_in_review' 
  | 'pending_qa_signoff' 
  | 'qa_approved' 
  | 'cleared_and_issued';

export type DispositionType = 
  | 'rework' 
  | 'scrap' 
  | 'return_to_process' 
  | 'return_to_vendor';

export type CFTMessage = {
  id: string;
  authorName: string;
  role: UserRole;
  department: string;
  timestamp: string;
  message: string;
  proposedDisposition?: DispositionType;
};

export type InspectionRecord = {
  inspectedAt: string;
  inspectorName: string;
  inspectorBadge: string;
  visualDefectConfirmed: boolean;
  measuredVariance: string;
  containmentAction: string;
  notes: string;
  defectCategory: DefectCategory;
  severity: SeverityLevel;
};

export type FinalDisposition = {
  type: DispositionType;
  targetDestination: string;
  routingInstructions: string;
  estimatedHours: number;
  estimatedCost: number;
  requiresCapa8D: boolean;
  deviationPermitNumber?: string;
  approvedByCft: boolean;
};

export type QualitySignOff = {
  signed: boolean;
  signedAt?: string;
  signedBy?: string;
  badgeId?: string;
  digitalCertificateHash?: string;
  approvalRationale?: string;
  capaCaseNumber?: string;
  signatureDataUrl?: string;
};

export type ExitRecord = {
  exited: boolean;
  exitedAt?: string;
  scannedBy?: string;
  gatePassId?: string;
  clearedDestination?: string;
  notes?: string;
};

export type ProductCategory = 
  | 'Power Electronics & Inverters'
  | 'Stator & Rotor Powertrain'
  | 'Battery Packs & Busbars'
  | 'Transmission & E-Axle Gearboxes'
  | 'Structural Castings & Endplates';

export type MaterialMasterItem = {
  id: string;
  materialCode: string; // e.g. PA-8840-E
  materialDescription: string; // e.g. 800V SiC Power Inverter Enclosure
  productCategory: ProductCategory;
  defaultLineId: string; // e.g. line-mf04
  defaultQuarantineLocation: string; // e.g. Bay A · Rack 01 (HV Cage)
  uom: 'EA' | 'SET' | 'ASY' | 'PNL';
  standardCostUsd: number;
  active: boolean;
};

export type CategoryAgeingThreshold = {
  categoryId: ProductCategory;
  categoryName: string;
  warningHours: number;
  criticalHours: number;
  autoAlertEnabled: boolean;
  targetRole: UserRole | 'all';
  description: string;
};

export type NcmItem = {
  id: string; // e.g. NCR-2026-0491
  qrCode: string;
  serialNumber: string;
  partNumber: string; // Material Code
  partName: string; // Material Description
  productCategory: ProductCategory;
  lotBatch: string;
  plantId: string;
  plantName: string;
  lineId: string;
  lineName: string;
  quarantineLocation?: string; // NCM Holding Bay / Rack / Bin
  quarantineTimestamp: string;
  quarantinedBy: string;
  defectCategory: DefectCategory;
  defectCode: string;
  defectDescription: string;
  severity: SeverityLevel;
  status: NcmStatus;
  inspection?: InspectionRecord;
  cftDiscussion: CFTMessage[];
  finalDisposition?: FinalDisposition;
  qualitySignOff?: QualitySignOff;
  exitRecord?: ExitRecord;
  unitValueUsd: number;
  urgentEscalated?: boolean;
};

export type NcmNotification = {
  id: string;
  ncrId: string;
  title: string;
  message: string;
  timestamp: string;
  severity: SeverityLevel;
  isRead: boolean;
  targetRole: UserRole | 'all';
  actionType: 'inspect' | 'cft_review' | 'sign_off' | 'stagnation_alert' | 'gate_alert' | 'category_sla_breach';
  category?: ProductCategory;
  breachedThresholdHours?: number;
};
