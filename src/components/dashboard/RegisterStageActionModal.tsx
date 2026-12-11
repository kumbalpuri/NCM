import React, { useState, useEffect } from 'react';
import { useNcm } from '../../context/NcmContext';
import {
  NcmItem,
  DefectCategory,
  SeverityLevel,
  DispositionType,
  MaterialMasterItem,
} from '../../types/ncm';
import { USER_PROFILES } from '../../data/mockData';
import { QrCodeCard } from '../common/QrCodeCard';
import { SignaturePad } from '../common/SignaturePad';
import {
  X,
  QrCode,
  Users,
  ShieldCheck,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Send,
  KeyRound,
  ArrowRight,
  MapPin,
  Factory,
  Database,
  Sparkles,
} from 'lucide-react';

export type RegisterModalMode =
  | 'new_entry'
  | 'cft_disposition'
  | 'qa_signoff'
  | 'exit_gate';

interface RegisterStageActionModalProps {
  isOpen: boolean;
  mode: RegisterModalMode;
  setMode: (m: RegisterModalMode) => void;
  item?: NcmItem;
  preselectedMaterial?: MaterialMasterItem | null;
  onClose: () => void;
}

export const RegisterStageActionModal: React.FC<RegisterStageActionModalProps> = ({
  isOpen,
  mode,
  setMode,
  item,
  preselectedMaterial,
  onClose,
}) => {
  const {
    materialMaster,
    minifactories,
    quarantineLocations,
    addQuarantineLocation,
    inwardScanRegister,
    recordInspection,
    addCftMessage,
    updateFinalDispositionProposal,
    signOffByQualityLead,
    verifyAndProcessExitScan,
    currentUser,
    setCurrentUser,
  } = useNcm();

  // --- STAGE 1: NEW NC MATERIAL ENTRY STATE ---
  const defaultMat = preselectedMaterial || materialMaster[0];
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    defaultMat?.id || ''
  );
  const [selectedLineId, setSelectedLineId] = useState<string>(
    defaultMat?.defaultLineId || minifactories[0]?.id || 'line-mf01'
  );
  const [selectedLocation, setSelectedLocation] = useState<string>(
    defaultMat?.defaultQuarantineLocation ||
      quarantineLocations[0] ||
      'Bay A · Rack 01 (HV Isolation Cage)'
  );
  const [customLocation, setCustomLocation] = useState<string>('');
  const [scannedQr, setScannedQr] = useState<string>('');
  const [serialNumber, setSerialNumber] = useState<string>('');
  const [lotBatch, setLotBatch] = useState<string>('LOT-2026-04B');
  const [defectCategory, setDefectCategory] = useState<DefectCategory>(
    'Dimensional Variance'
  );
  const [severity, setSeverity] = useState<SeverityLevel>('Major');
  const [defectDescription, setDefectDescription] = useState<string>(
    'Non-conformance detected during inline minifactory quality check.'
  );
  const [createdItem, setCreatedItem] = useState<NcmItem | null>(null);

  useEffect(() => {
    if (preselectedMaterial) {
      setSelectedMaterialId(preselectedMaterial.id);
      setSelectedLineId(preselectedMaterial.defaultLineId);
      setSelectedLocation(preselectedMaterial.defaultQuarantineLocation);
    }
  }, [preselectedMaterial]);

  // Update defaults when Material Code dropdown changes
  const handleSelectMaterial = (matId: string) => {
    setSelectedMaterialId(matId);
    const mat = materialMaster.find(m => m.id === matId);
    if (mat) {
      setSelectedLineId(mat.defaultLineId);
      setSelectedLocation(mat.defaultQuarantineLocation);
      const mfCode = (
        minifactories.find(l => l.id === mat.defaultLineId)?.code || 'MF-01'
      ).replace('-', '');
      const autoSn = `SN-${Math.floor(10000 + Math.random() * 89999)}`;
      setSerialNumber(autoSn);
      setScannedQr(
        `VORTEX:${autoSn}:${mat.materialCode}:LOT-26B:FAC01:${mfCode}`
      );
    }
  };

  // Generate / Simulate QR Scan for currently selected Material & Minifactory
  const handleSimulateQrScan = () => {
    const mat =
      materialMaster.find(m => m.id === selectedMaterialId) || materialMaster[0];
    const mf =
      minifactories.find(l => l.id === selectedLineId) || minifactories[0];
    const autoSn = `SN-${Math.floor(10000 + Math.random() * 89999)}`;
    const qrPayload = `VORTEX:${autoSn}:${mat?.materialCode || 'PA-8840-E'}:${lotBatch}:FAC01:${
      mf?.code.replace('-', '') || 'MF01'
    }`;
    setSerialNumber(autoSn);
    setScannedQr(qrPayload);
  };

  const activeItem = item || createdItem || undefined;

  // --- STAGE 2: QC & CFT DISPOSITION STATE ---
  const [measuredVariance, setMeasuredVariance] = useState<string>(
    activeItem?.inspection?.measuredVariance || '+0.15mm variance vs spec'
  );
  const [containmentAction, setContainmentAction] = useState<string>(
    activeItem?.inspection?.containmentAction ||
      'Isolated affected lot in NCM holding rack; notified line supervisor.'
  );
  const [qcNotes, setQcNotes] = useState<string>(
    activeItem?.inspection?.notes ||
      'Defect verified on metrology bench. Forwarded to CFT for disposition.'
  );
  const [cftChatMsg, setCftChatMsg] = useState<string>('');
  const [dispType, setDispType] = useState<DispositionType>(
    activeItem?.finalDisposition?.type || 'rework'
  );
  const [targetDestination, setTargetDestination] = useState<string>(
    activeItem?.finalDisposition?.targetDestination || 'Rework Bay RW-02'
  );
  const [routingInstructions, setRoutingInstructions] = useState<string>(
    activeItem?.finalDisposition?.routingInstructions ||
      'Execute standard rework SOP and perform 100% re-verification prior to release.'
  );
  const [estHours, setEstHours] = useState<number>(
    activeItem?.finalDisposition?.estimatedHours || 1.0
  );
  const [estCost, setEstCost] = useState<number>(
    activeItem?.finalDisposition?.estimatedCost || 95
  );
  const [requiresCapa, setRequiresCapa] = useState<boolean>(
    activeItem?.finalDisposition?.requiresCapa8D ?? true
  );

  // --- STAGE 3: QUALITY SIGN-OFF STATE ---
  const [qaPin, setQaPin] = useState<string>('8821');
  const [qaRationale, setQaRationale] = useState<string>(
    'CFT disposition verified against IATF-16949 / ISO-9001 quality criteria. Approved for release.'
  );
  const [capaCase, setCapaCase] = useState<string>('CAPA-2026-092');
  const [qaSignatureDataUrl, setQaSignatureDataUrl] = useState<string | null>(
    null
  );
  const [qaError, setQaError] = useState<string | null>(null);
  const [qaSuccess, setQaSuccess] = useState<boolean>(false);

  // --- STAGE 4: EXIT GATE SCAN STATE ---
  const [exitScanInput, setExitScanInput] = useState<string>(
    activeItem?.serialNumber || ''
  );
  const [exitResult, setExitResult] = useState<{
    success: boolean;
    error?: string;
    reason?: string;
    gatePassId?: string;
    destination?: string;
  } | null>(null);

  useEffect(() => {
    if (activeItem) {
      setMeasuredVariance(
        activeItem.inspection?.measuredVariance || '+0.15mm variance vs spec'
      );
      setContainmentAction(
        activeItem.inspection?.containmentAction ||
          'Isolated affected lot in NCM holding rack; notified line supervisor.'
      );
      setQcNotes(
        activeItem.inspection?.notes ||
          'Defect verified on metrology bench. Forwarded to CFT for disposition.'
      );
      setDispType(activeItem.finalDisposition?.type || 'rework');
      setTargetDestination(
        activeItem.finalDisposition?.targetDestination || 'Rework Bay RW-02'
      );
      setRoutingInstructions(
        activeItem.finalDisposition?.routingInstructions ||
          'Execute standard rework SOP and perform 100% re-verification prior to release.'
      );
      setEstHours(activeItem.finalDisposition?.estimatedHours || 1.0);
      setEstCost(activeItem.finalDisposition?.estimatedCost || 95);
      setExitScanInput(activeItem.serialNumber);
      setQaError(null);
      setQaSuccess(false);
      setExitResult(null);
    }
  }, [activeItem?.id, mode]);

  if (!isOpen) return null;

  const selectedMasterObj =
    materialMaster.find(m => m.id === selectedMaterialId) || materialMaster[0];

  // Submit Stage 1: New NC Material Entry
  const handleCreateNewNcm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMasterObj) return;

    const finalLoc = customLocation.trim()
      ? customLocation.trim()
      : selectedLocation;
    if (customLocation.trim()) {
      addQuarantineLocation(customLocation.trim());
    }

    const finalSn =
      serialNumber.trim() || `SN-${Math.floor(10000 + Math.random() * 89999)}`;
    const mfCode = (
      minifactories.find(l => l.id === selectedLineId)?.code || 'MF-01'
    ).replace('-', '');
    const finalQr =
      scannedQr.trim() ||
      `VORTEX:${finalSn}:${selectedMasterObj.materialCode}:${lotBatch}:FAC01:${mfCode}`;

    const registered = inwardScanRegister({
      qrCode: finalQr,
      serialNumber: finalSn,
      partNumber: selectedMasterObj.materialCode,
      partName: selectedMasterObj.materialDescription,
      productCategory: selectedMasterObj.productCategory,
      lotBatch,
      plantId: 'plant-1',
      lineId: selectedLineId,
      quarantineLocation: finalLoc,
      defectCategory,
      defectDescription,
      severity,
      unitValueUsd: selectedMasterObj.standardCostUsd,
    });

    setCreatedItem(registered);
  };

  // Submit Stage 2A: QC Inspection
  const handleRecordQcInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    recordInspection(activeItem.id, {
      inspectedAt: new Date().toISOString(),
      inspectorName: `${currentUser.name} (${currentUser.roleTitle})`,
      inspectorBadge: currentUser.badgeId,
      visualDefectConfirmed: true,
      measuredVariance,
      containmentAction,
      notes: qcNotes,
      defectCategory: activeItem.defectCategory,
      severity: activeItem.severity,
    });
  };

  // Submit Stage 2B: CFT Comment
  const handleAddCftComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem || !cftChatMsg.trim()) return;
    addCftMessage(activeItem.id, cftChatMsg.trim(), dispType);
    setCftChatMsg('');
  };

  // Submit Stage 2C: Finalize CFT Disposition -> Pending QA Sign-Off
  const handleSubmitDisposition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    updateFinalDispositionProposal(activeItem.id, {
      type: dispType,
      targetDestination,
      routingInstructions,
      estimatedHours: Number(estHours) || 1,
      estimatedCost: Number(estCost) || 50,
      requiresCapa8D: requiresCapa,
      approvedByCft: true,
    });
    setMode('qa_signoff');
  };

  // Submit Stage 3: Mandatory Quality Sign-Off
  const handleExecuteQaSignOff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    setQaError(null);
    const res = signOffByQualityLead(activeItem.id, {
      comments: qaRationale,
      digitalPin: qaPin,
      capaCase,
      signatureDataUrl: qaSignatureDataUrl || undefined,
    });
    if (!res.success) {
      setQaError(res.error || 'Quality Sign-Off failed.');
    } else {
      setQaSuccess(true);
    }
  };

  // Submit Stage 4: Exit Gate Scan
  const handleExecuteExitScan = (e: React.FormEvent) => {
    e.preventDefault();
    const code = exitScanInput.trim() || activeItem?.serialNumber || '';
    if (!code) return;
    const res = verifyAndProcessExitScan(code);
    setExitResult(res);
  };

  const qaLeadUser =
    USER_PROFILES.find(u => u.role === 'qa_lead') || USER_PROFILES[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl max-w-4xl w-full overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Top Stage Stepper Header */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
              {activeItem ? activeItem.id : 'NEW NCM ENTRY'}
            </span>
            {activeItem && (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                · {activeItem.serialNumber} · {activeItem.partNumber} ({activeItem.partName})
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Stage Switcher Bar */}
        <div className="px-5 py-2 bg-slate-100/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5 text-xs font-mono">
          <button
            type="button"
            onClick={() => setMode('new_entry')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors ${
              mode === 'new_entry'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>1. Inward Scan & Entry</span>
          </button>

          <button
            type="button"
            disabled={!activeItem}
            onClick={() => setMode('cft_disposition')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
              mode === 'cft_disposition'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>2. QC & CFT Disposition</span>
          </button>

          <button
            type="button"
            disabled={!activeItem}
            onClick={() => setMode('qa_signoff')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
              mode === 'qa_signoff'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>3. Quality Sign-Off</span>
          </button>

          <button
            type="button"
            disabled={!activeItem}
            onClick={() => setMode('exit_gate')}
            className={`px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
              mode === 'exit_gate'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>4. Exit Gate Scan</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-5 text-xs">
          {/* =========================================================
              STAGE 1: NEW NC MATERIAL ENTRY (Material Dropdown -> Minifactory -> Location -> Scan)
             ========================================================= */}
          {mode === 'new_entry' && (
            <div className="space-y-4">
              {createdItem ? (
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-500/40 rounded p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          NC Material Logged: <span className="font-mono text-amber-600 dark:text-amber-400">{createdItem.id}</span>
                        </div>
                        <div className="text-slate-600 dark:text-slate-400">
                          Material: <strong>{createdItem.partNumber}</strong> ({createdItem.partName}) · Location: <strong>{createdItem.quarantineLocation}</strong>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMode('cft_disposition')}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded flex items-center gap-1"
                    >
                      <span>Proceed to Stage 2: QC & CFT Disposition</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateNewNcm} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-950 p-3.5 rounded border border-slate-200 dark:border-slate-800">
                    {/* Step 1: Select Material Code / Product Name from Master Dropdown */}
                    <div>
                      <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                        <Database className="w-3.5 h-3.5 text-amber-500" />
                        <span>1. Select Material Code / Product *</span>
                      </label>
                      <select
                        value={selectedMaterialId}
                        onChange={e => handleSelectMaterial(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      >
                        {materialMaster.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.materialCode} — {m.materialDescription}
                          </option>
                        ))}
                      </select>
                      {selectedMasterObj && (
                        <div className="mt-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          Category: {selectedMasterObj.productCategory} · Std Value: ${selectedMasterObj.standardCostUsd}
                        </div>
                      )}
                    </div>

                    {/* Step 2: Select Minifactory Line */}
                    <div>
                      <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                        <Factory className="w-3.5 h-3.5 text-amber-500" />
                        <span>2. Select Minifactory Line *</span>
                      </label>
                      <select
                        value={selectedLineId}
                        onChange={e => setSelectedLineId(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      >
                        {minifactories.map(line => (
                          <option key={line.id} value={line.id}>
                            {line.name}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        Single Facility: Vortex Central Factory (FAC-01)
                      </div>
                    </div>

                    {/* Step 3: Select NCM Quarantine Holding Location */}
                    <div>
                      <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-500" />
                        <span>3. Select NCM Location / Bin *</span>
                      </label>
                      <select
                        value={selectedLocation}
                        onChange={e => setSelectedLocation(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      >
                        {quarantineLocations.map(loc => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Or type custom bin/rack location..."
                        value={customLocation}
                        onChange={e => setCustomLocation(e.target.value)}
                        className="mt-1.5 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-1 text-[11px] font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Step 4: Scan QR Code & Defect Details */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 mb-1">
                        4. Scan Product QR / Barcode Payload
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Scan QR or click 'Simulate Scan'..."
                          value={scannedQr}
                          onChange={e => setScannedQr(e.target.value)}
                          className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={handleSimulateQrScan}
                          className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded font-mono font-semibold flex items-center gap-1 whitespace-nowrap"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Scan QR</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                        Serial Number & Lot
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="SN-99501"
                          value={serialNumber}
                          onChange={e => setSerialNumber(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1.5 font-mono font-bold text-amber-600 dark:text-amber-400"
                        />
                        <input
                          type="text"
                          value={lotBatch}
                          onChange={e => setLotBatch(e.target.value)}
                          className="w-28 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1.5 font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                        Defect Classification
                      </label>
                      <select
                        value={defectCategory}
                        onChange={e => setDefectCategory(e.target.value as DefectCategory)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-900 dark:text-white"
                      >
                        <option value="Dimensional Variance">Dimensional Variance</option>
                        <option value="Welding & Laser Bonding">Welding & Laser Bonding</option>
                        <option value="Electrical & Insulation Fail">Electrical & Insulation Fail</option>
                        <option value="Surface Defect & Porosity">Surface Defect & Porosity</option>
                        <option value="Component Incorrect/Missing">Component Incorrect/Missing</option>
                        <option value="Fastener & Torque Spec">Fastener & Torque Spec</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                        Severity Level
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['Minor', 'Major', 'Critical'] as SeverityLevel[]).map(lvl => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setSeverity(lvl)}
                            className={`py-1.5 rounded font-semibold border transition-colors ${
                              severity === lvl
                                ? 'bg-amber-500 text-slate-950 border-amber-500'
                                : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-800'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                      Defect Description
                    </label>
                    <input
                      type="text"
                      required
                      value={defectDescription}
                      onChange={e => setDefectDescription(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3.5 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded flex items-center gap-1.5"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Log NC Material to Register & Notify QC</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* =========================================================
              STAGE 2: QC INSPECTION & CFT DISPOSITION
             ========================================================= */}
          {mode === 'cft_disposition' && activeItem && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left: QC Inspection & CFT Discussion */}
              <div className="space-y-4">
                <form
                  onSubmit={handleRecordQcInspection}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Stage 2A: QC Inspection Verification
                    </span>
                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                      {activeItem.inspection ? '✓ QC Verified' : 'Pending QC Check'}
                    </span>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      Measured Variance
                    </label>
                    <input
                      type="text"
                      value={measuredVariance}
                      onChange={e => setMeasuredVariance(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      Containment Action
                    </label>
                    <input
                      type="text"
                      value={containmentAction}
                      onChange={e => setContainmentAction(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded font-medium"
                  >
                    {activeItem.inspection ? 'Update QC Inspection' : 'Save QC Inspection & Open CFT'}
                  </button>
                </form>

                {/* CFT Discussion Log */}
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-3.5 space-y-2.5">
                  <div className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    CFT Deliberation Notes ({activeItem.cftDiscussion.length})
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1.5">
                    {activeItem.cftDiscussion.map(msg => (
                      <div
                        key={msg.id}
                        className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-[11px]"
                      >
                        <span className="font-bold text-slate-900 dark:text-white">
                          {msg.authorName}
                        </span>{' '}
                        <span className="text-slate-400 font-mono text-[10px]">
                          ({msg.department})
                        </span>
                        : <span className="text-slate-700 dark:text-slate-300">{msg.message}</span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddCftComment} className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="Add CFT engineering note..."
                      value={cftChatMsg}
                      onChange={e => setCftChatMsg(e.target.value)}
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 bg-slate-800 text-white rounded flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Post</span>
                    </button>
                  </form>
                </div>
              </div>

              {/* Right: Final CFT Disposition Decision */}
              <form
                onSubmit={handleSubmitDisposition}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-3.5 space-y-3"
              >
                <div className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
                  Stage 2B: Assign CFT Final Disposition
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'rework', label: 'Rework' },
                      { id: 'scrap', label: 'Scrap' },
                      { id: 'return_to_process', label: 'Return to Process' },
                      { id: 'return_to_vendor', label: 'Return to Vendor' },
                    ] as const
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDispType(opt.id)}
                      className={`py-2 px-2.5 rounded font-mono font-bold text-xs border transition-colors ${
                        dispType === opt.id
                          ? 'bg-amber-500 text-slate-950 border-amber-500'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    Target Routing Destination
                  </label>
                  <input
                    type="text"
                    required
                    value={targetDestination}
                    onChange={e => setTargetDestination(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    Routing & Rework Instructions
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={routingInstructions}
                    onChange={e => setRoutingInstructions(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      Est. Rework Hours
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={estHours}
                      onChange={e => setEstHours(Number(e.target.value))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      Est. Cost (USD)
                    </label>
                    <input
                      type="number"
                      value={estCost}
                      onChange={e => setEstCost(Number(e.target.value))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={requiresCapa}
                    onChange={e => setRequiresCapa(e.target.checked)}
                  />
                  <span>Requires Formal 8D / CAPA Corrective Action</span>
                </label>

                <button
                  type="submit"
                  className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded flex items-center justify-center gap-1.5"
                >
                  <span>Submit CFT Disposition & Proceed to QA Sign-Off</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          {/* =========================================================
              STAGE 3: MANDATORY QUALITY SIGN-OFF
             ========================================================= */}
          {mode === 'qa_signoff' && activeItem && (
            <div className="space-y-4">
              {currentUser.role !== 'qa_lead' && (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-500/40 rounded p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Mandatory Quality Sign-Off requires <strong>Quality Assurance Lead</strong> role. Active user is {currentUser.name} ({currentUser.roleTitle}).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrentUser(qaLeadUser)}
                    className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded flex items-center gap-1 whitespace-nowrap"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Switch to QA Lead ({qaLeadUser.name})</span>
                  </button>
                </div>
              )}

              {activeItem.qualitySignOff?.signed || qaSuccess ? (
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-500/40 rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mandatory Quality Sign-Off & Signature Completed</span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      Signed By: {activeItem.qualitySignOff?.signedBy} · Hash: {activeItem.qualitySignOff?.digitalCertificateHash}
                    </div>
                    {(activeItem.qualitySignOff?.signatureDataUrl ||
                      qaSignatureDataUrl) && (
                      <div className="inline-block bg-white border border-dashed border-slate-300 rounded px-3 py-1.5 mt-1">
                        <img
                          src={
                            activeItem.qualitySignOff?.signatureDataUrl ||
                            qaSignatureDataUrl ||
                            ''
                          }
                          alt="QA Lead Drawn Signature"
                          className="h-12 object-contain"
                        />
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setMode('exit_gate')}
                    className="px-3.5 py-1.5 bg-[#107E3E] hover:bg-[#0D6733] text-white font-bold rounded flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Proceed to Stage 4: Exit Gate Scan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleExecuteQaSignOff}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-4 space-y-3"
                >
                  <div className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2 flex items-center justify-between">
                    <span>Stage 3: Mandatory Quality Lead Authorization & Signature Pad</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400">
                      Proposed Disposition: {activeItem.finalDisposition?.type?.toUpperCase() || 'REWORK'}
                    </span>
                  </div>

                  {qaError && (
                    <div className="p-2.5 bg-red-500/15 border border-red-500/40 text-red-600 dark:text-red-300 rounded font-mono">
                      {qaError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-500 mb-1">
                        QA Lead Digital PIN (4+ digits) *
                      </label>
                      <input
                        type="password"
                        required
                        value={qaPin}
                        onChange={e => setQaPin(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-500 mb-1">
                        CAPA / 8D Case Number
                      </label>
                      <input
                        type="text"
                        value={capaCase}
                        onChange={e => setCapaCase(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-1">
                      Quality Approval Rationale
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={qaRationale}
                      onChange={e => setQaRationale(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Mandatory Interactive Signature Pad */}
                  <SignaturePad
                    signerName={currentUser.name}
                    signerBadge={currentUser.badgeId}
                    value={qaSignatureDataUrl}
                    onChange={setQaSignatureDataUrl}
                    height={115}
                    disabled={currentUser.role !== 'qa_lead'}
                  />

                  <button
                    type="submit"
                    className="w-full py-2 bg-[#0A6ED1] hover:bg-[#0854A0] text-white font-bold rounded flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Authorize Mandatory Quality Sign-Off & Unlock Exit Gate</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* =========================================================
              STAGE 4: EXIT GATE SCAN & ISSUE
             ========================================================= */}
          {mode === 'exit_gate' && activeItem && (
            <div className="space-y-4">
              <form
                onSubmit={handleExecuteExitScan}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Stage 4: Outward Exit Gate QR Scan & Issue
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      activeItem.qualitySignOff?.signed
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {activeItem.qualitySignOff?.signed
                      ? 'GATE INTERLOCK: CLEARED'
                      : 'GATE INTERLOCK: LOCKED (QA Sign-Off Missing)'}
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={exitScanInput}
                    onChange={e => setExitScanInput(e.target.value)}
                    placeholder="Scan QR or enter Serial Number..."
                    className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-3 py-1.5 font-mono font-bold text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded font-mono"
                  >
                    Scan & Verify Exit
                  </button>
                </div>
              </form>

              {exitResult && (
                <div
                  className={`p-4 rounded border ${
                    exitResult.success
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 text-emerald-900 dark:text-emerald-200'
                      : 'bg-red-50 dark:bg-red-950/30 border-red-400 text-red-900 dark:text-red-200'
                  }`}
                >
                  {exitResult.success ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 font-mono">
                        <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          ✓ EXIT AUTHORIZED · GATE PASS: {exitResult.gatePassId}
                        </div>
                        <div className="text-xs">
                          Destination Route: <strong>{exitResult.destination}</strong>
                        </div>
                        <div className="text-[11px] opacity-80">
                          Material removed from NCM Location [{activeItem.quarantineLocation || 'Bay A'}] and issued.
                        </div>
                      </div>
                      <QrCodeCard
                        value={`GATEPASS:${exitResult.gatePassId}:${activeItem.serialNumber}`}
                        size={80}
                        label={exitResult.gatePassId}
                        className="bg-white shrink-0"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="font-mono font-bold text-red-600 dark:text-red-400">
                        {exitResult.error}
                      </div>
                      {exitResult.reason && <p className="text-xs">{exitResult.reason}</p>}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
