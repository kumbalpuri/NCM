import React, { useState, useRef, useEffect } from 'react';
import { useNcm } from '../../context/NcmContext';
import { parseScannedQrString } from '../../utils/qrHelper';
import { QUICK_SHOPFLOOR_BARCODES } from '../../data/mockData';
import { DefectCategory, SeverityLevel, NcmItem, ProductCategory } from '../../types/ncm';
import { QrCodeCard } from '../common/QrCodeCard';
import {
  Camera,
  CameraOff,
  Barcode,
  CheckCircle2,
  Printer,
  ArrowRight,
  Database,
  Factory,
  MapPin,
  Sparkles,
} from 'lucide-react';

interface InwardScannerViewProps {
  onNavigateToWorkflow: (ncrId: string) => void;
}

export const InwardScannerView: React.FC<InwardScannerViewProps> = ({ onNavigateToWorkflow }) => {
  const {
    plants,
    minifactories,
    materialMaster,
    quarantineLocations,
    addQuarantineLocation,
    inwardScanRegister,
    currentUser,
  } = useNcm();

  const mainFactory = plants[0];
  const defaultMat = materialMaster[0];

  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(defaultMat?.id || '');
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [scannedData, setScannedData] = useState<{
    qrCode: string;
    serialNumber: string;
    partNumber: string;
    partName: string;
    productCategory: ProductCategory;
    lotBatch: string;
    plantId: string;
    lineId: string;
    quarantineLocation: string;
    defectCategory: DefectCategory;
    defectDescription: string;
    severity: SeverityLevel;
    unitValueUsd: number;
  }>({
    qrCode: '',
    serialNumber: `SN-${Math.floor(10000 + Math.random() * 89999)}`,
    partNumber: defaultMat?.materialCode || 'PA-8840-E',
    partName: defaultMat?.materialDescription || '800V SiC Power Inverter Enclosure',
    productCategory: defaultMat?.productCategory || 'Power Electronics & Inverters',
    lotBatch: 'LOT-2026-04B',
    plantId: 'plant-1',
    lineId: defaultMat?.defaultLineId || 'line-mf04',
    quarantineLocation:
      defaultMat?.defaultQuarantineLocation || 'Bay A · Rack 01 (HV Isolation Cage)',
    defectCategory: 'Dimensional Variance',
    defectDescription: 'Non-conformance detected during inline minifactory inspection.',
    severity: 'Major',
    unitValueUsd: defaultMat?.standardCostUsd || 1450,
  });

  const [customLocation, setCustomLocation] = useState('');
  const [createdItem, setCreatedItem] = useState<NcmItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setCameraActive(true);
      } else {
        setCameraError('Camera access not supported on this device/browser.');
      }
    } catch {
      setCameraError('Camera permission not granted or device has no camera.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Step 1: Select Material Code / Product Name from Dropdown
  const handleSelectMaterialDropdown = (matId: string) => {
    setSelectedMaterialId(matId);
    const mat = materialMaster.find(m => m.id === matId);
    if (mat) {
      const mf = minifactories.find(l => l.id === mat.defaultLineId) || minifactories[0];
      const mfCode = (mf?.code || 'MF-01').replace('-', '');
      const nextSn = scannedData.serialNumber || `SN-${Math.floor(10000 + Math.random() * 89999)}`;
      setScannedData(prev => ({
        ...prev,
        partNumber: mat.materialCode,
        partName: mat.materialDescription,
        productCategory: mat.productCategory,
        lineId: mat.defaultLineId,
        quarantineLocation: mat.defaultQuarantineLocation,
        unitValueUsd: mat.standardCostUsd,
        qrCode: `VORTEX:${nextSn}:${mat.materialCode}:${prev.lotBatch}:FAC01:${mfCode}`,
      }));
    }
  };

  // Process raw QR code or Barcode payload
  const handleProcessCode = (rawText: string) => {
    if (!rawText.trim()) return;
    const parsed = parseScannedQrString(rawText);

    // Match against Material Master
    const matchedMaster = materialMaster.find(
      m => m.materialCode.toUpperCase() === parsed.partNumber.toUpperCase()
    );

    let targetLine = matchedMaster?.defaultLineId || parsed.lineId;
    if (!minifactories.some(l => l.id === targetLine)) targetLine = minifactories[0].id;

    if (matchedMaster) {
      setSelectedMaterialId(matchedMaster.id);
    }

    setScannedData({
      qrCode: rawText,
      serialNumber: parsed.serialNumber,
      partNumber: matchedMaster?.materialCode || parsed.partNumber,
      partName: matchedMaster?.materialDescription || parsed.partName,
      productCategory: matchedMaster?.productCategory || 'Power Electronics & Inverters',
      lotBatch: parsed.lotBatch,
      plantId: 'plant-1',
      lineId: targetLine,
      quarantineLocation:
        matchedMaster?.defaultQuarantineLocation ||
        scannedData.quarantineLocation ||
        'Bay A · Rack 01 (HV Isolation Cage)',
      defectCategory: (parsed.defectCategory as DefectCategory) || 'Dimensional Variance',
      defectDescription:
        parsed.defectDescription || 'Non-conformance detected during minifactory inspection.',
      severity: parsed.severity || 'Major',
      unitValueUsd: matchedMaster?.standardCostUsd || 1100,
    });

    setCreatedItem(null);
    setManualCode('');
  };

  const handleLoadPreset = (preset: (typeof QUICK_SHOPFLOOR_BARCODES)[0]) => {
    const matchedMaster = materialMaster.find(
      m => m.materialCode.toUpperCase() === preset.partNumber.toUpperCase()
    );
    if (matchedMaster) {
      setSelectedMaterialId(matchedMaster.id);
    }

    setScannedData({
      qrCode: preset.code,
      serialNumber: preset.serial,
      partNumber: preset.partNumber,
      partName: preset.partName,
      productCategory: preset.productCategory,
      lotBatch: 'LOT-2026-04B',
      plantId: 'plant-1',
      lineId: preset.lineId,
      quarantineLocation: preset.quarantineLocation,
      defectCategory: preset.category,
      defectDescription: preset.defect,
      severity: preset.severity,
      unitValueUsd: preset.unitValueUsd,
    });
    setCreatedItem(null);
  };

  const handleGenerateQrScan = () => {
    const sn = `SN-${Math.floor(10000 + Math.random() * 89999)}`;
    const mf = minifactories.find(l => l.id === scannedData.lineId) || minifactories[0];
    const mfCode = (mf?.code || 'MF-01').replace('-', '');
    const code = `VORTEX:${sn}:${scannedData.partNumber}:${scannedData.lotBatch}:FAC01:${mfCode}`;
    setScannedData(prev => ({
      ...prev,
      serialNumber: sn,
      qrCode: code,
    }));
  };

  const handleSubmitRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedData.serialNumber) return;

    const finalLocation = customLocation.trim()
      ? customLocation.trim()
      : scannedData.quarantineLocation;

    if (customLocation.trim()) {
      addQuarantineLocation(customLocation.trim());
    }

    const mf = minifactories.find(l => l.id === scannedData.lineId) || minifactories[0];
    const mfCode = (mf?.code || 'MF-01').replace('-', '');
    const finalQr =
      scannedData.qrCode.trim() ||
      `VORTEX:${scannedData.serialNumber}:${scannedData.partNumber}:${scannedData.lotBatch}:FAC01:${mfCode}`;

    setIsSubmitting(true);
    try {
      const item = inwardScanRegister({
        ...scannedData,
        qrCode: finalQr,
        quarantineLocation: finalLocation,
      });
      setCreatedItem(item);
      setCustomLocation('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="px-4 sm:px-6 py-5 space-y-5">
      {/* Minimalist Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Inward Quarantine QR Scanner & Material Intake
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {mainFactory?.name} ({mainFactory?.code}) · Select Material Code / Product Name, Minifactory, and Quarantine Location, then scan QR.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Operator: <strong className="text-amber-600 dark:text-amber-400">{currentUser.name}</strong> ({currentUser.badgeId})
        </div>
      </div>

      {/* Confirmation Banner & Hold Tag after scan registration */}
      {createdItem && (
        <div className="bg-emerald-50/70 dark:bg-slate-900 border border-emerald-400 dark:border-emerald-500/40 rounded p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Quarantine Entry Logged: <span className="font-mono text-amber-600 dark:text-amber-400">{createdItem.id}</span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Location: <strong>{createdItem.quarantineLocation}</strong> · Immediate notification dispatched to Quality Control.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Hold Tag</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateToWorkflow(createdItem.id)}
                className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-slate-950 bg-emerald-500 hover:bg-emerald-400 rounded transition-colors"
              >
                <span>Open QC / CFT Review</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-4">
            <div className="space-y-1.5 text-xs font-mono flex-1">
              <div className="text-red-600 dark:text-red-400 font-bold">
                NCM QUARANTINE HOLD · DO NOT MOVE WITHOUT MANDATORY QUALITY SIGN-OFF
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white font-sans">
                {createdItem.partNumber} — {createdItem.partName}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Serial: <strong className="text-amber-600 dark:text-amber-400">{createdItem.serialNumber}</strong> · Minifactory:{' '}
                <strong className="text-slate-800 dark:text-slate-200">{createdItem.lineName}</strong> · Location:{' '}
                <strong className="text-slate-800 dark:text-slate-200">{createdItem.quarantineLocation}</strong>
              </div>
              <div className="text-slate-700 dark:text-slate-300 font-sans italic">
                "{createdItem.defectDescription}"
              </div>
            </div>

            <QrCodeCard
              value={createdItem.qrCode}
              size={100}
              label={createdItem.id}
              className="bg-white shrink-0"
            />
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Step-by-Step Selection & Intake Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmitRegistration}
            className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Step-by-Step NCM Product Scanning & Location Intake
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  1. Select Material Code / Product Name · 2. Select Minifactory · 3. Select Location · 4. Scan QR
                </p>
              </div>
              <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                {mainFactory?.code || 'FAC-01'}
              </span>
            </div>

            {/* STEP 1, 2, 3 DROPDOWN BOX */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 dark:bg-slate-950 p-3.5 rounded border border-slate-200 dark:border-slate-800">
              {/* 1. Material Code / Product Name Dropdown */}
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-amber-500" />
                  <span>1. Select Product Name or Material Code (from Material Master) *</span>
                </label>
                <select
                  value={selectedMaterialId}
                  onChange={e => handleSelectMaterialDropdown(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                >
                  {materialMaster.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.materialCode} — {m.materialDescription} ({m.productCategory})
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Minifactory Dropdown */}
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                  <Factory className="w-3.5 h-3.5 text-amber-500" />
                  <span>2. Select Minifactory Line *</span>
                </label>
                <select
                  value={scannedData.lineId}
                  onChange={e => setScannedData({ ...scannedData, lineId: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                >
                  {minifactories.map(line => (
                    <option key={line.id} value={line.id}>
                      {line.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. NCM Quarantine Location Dropdown */}
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-500" />
                  <span>3. Select NCM Quarantine Location *</span>
                </label>
                <select
                  value={scannedData.quarantineLocation}
                  onChange={e =>
                    setScannedData({ ...scannedData, quarantineLocation: e.target.value })
                  }
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                >
                  {quarantineLocations.map(loc => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <input
                  type="text"
                  placeholder="Optional: Enter custom NCM rack/bin location if not in dropdown..."
                  value={customLocation}
                  onChange={e => setCustomLocation(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Auto-Populated Material Master Telemetry Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  Material Code
                </label>
                <input
                  type="text"
                  readOnly
                  value={scannedData.partNumber}
                  className="w-full bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-2.5 py-1.5 font-mono font-bold text-amber-600 dark:text-amber-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  Material Description
                </label>
                <input
                  type="text"
                  readOnly
                  value={scannedData.partName}
                  className="w-full bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            {/* STEP 4: QR Scan & Serial */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  4. Scanned Serial No *
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    value={scannedData.serialNumber}
                    onChange={e =>
                      setScannedData({ ...scannedData, serialNumber: e.target.value })
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono font-bold text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateQrScan}
                    title="Simulate QR Scan for selected Material & Minifactory"
                    className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded font-mono font-semibold flex items-center gap-1 shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Scan</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  Lot / Batch
                </label>
                <input
                  type="text"
                  required
                  value={scannedData.lotBatch}
                  onChange={e => setScannedData({ ...scannedData, lotBatch: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  Severity Level
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Minor', 'Major', 'Critical'] as SeverityLevel[]).map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setScannedData({ ...scannedData, severity: lvl })}
                      className={`py-1.5 text-xs font-semibold rounded border transition-colors ${
                        scannedData.severity === lvl
                          ? 'bg-amber-500 text-slate-950 border-amber-500'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  Defect Classification
                </label>
                <select
                  value={scannedData.defectCategory}
                  onChange={e =>
                    setScannedData({
                      ...scannedData,
                      defectCategory: e.target.value as DefectCategory,
                    })
                  }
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
                <label className="block text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  Defect Symptom Description
                </label>
                <input
                  type="text"
                  required
                  value={scannedData.defectDescription}
                  onChange={e =>
                    setScannedData({ ...scannedData, defectDescription: e.target.value })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded transition-colors"
              >
                <span>Scan & Register NC Material in Database</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Live Camera / Barcode Gun Input & Tabular Presets */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Barcode className="w-4 h-4 text-amber-500" />
                <span>Optical / 2D Barcode Scanner</span>
              </span>
              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCamera}
                className="px-2.5 py-1 text-xs rounded font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors"
              >
                {cameraActive ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                <span>{cameraActive ? 'Stop Camera' : 'Live Camera'}</span>
              </button>
            </div>

            {cameraActive && (
              <div className="relative aspect-video bg-slate-950 rounded overflow-hidden border border-slate-800">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              </div>
            )}

            {cameraError && (
              <p className="text-xs text-amber-600 dark:text-amber-400 font-mono bg-amber-500/10 p-2 rounded border border-amber-500/20">
                {cameraError}
              </p>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Scan QR string (e.g. VORTEX:SN-99512:ST-1100-W:FAC01:MF01)"
                value={manualCode}
                onChange={e => setManualCode(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleProcessCode(manualCode);
                  }
                }}
                className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => handleProcessCode(manualCode)}
                className="px-3.5 py-1.5 bg-slate-800 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold rounded transition-colors"
              >
                Decode
              </button>
            </div>
          </div>

          {/* Tabular Simulation Barcodes */}
          <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Quick Shopfloor QR Presets (Tabular)
              </span>
              <span className="text-[10px] font-mono text-slate-500">Click row to load</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 font-mono text-[10px] border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 px-3">Serial</th>
                    <th className="py-2 px-3">Material Code</th>
                    <th className="py-2 px-3">Minifactory & Location</th>
                    <th className="py-2 px-3 text-right">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70 font-mono">
                  {QUICK_SHOPFLOOR_BARCODES.map(preset => {
                    const mfCode = preset.lineId.replace('line-', '').toUpperCase();
                    return (
                      <tr
                        key={preset.serial}
                        onClick={() => handleLoadPreset(preset)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                      >
                        <td className="py-2 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                          {preset.serial}
                        </td>
                        <td className="py-2 px-3 font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                          <div>{preset.partNumber}</div>
                          <div className="font-sans font-normal text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                            {preset.partName}
                          </div>
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          <div>
                            {mfCode.slice(0, 2)}-{mfCode.slice(2)}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[130px]">
                            {preset.quarantineLocation}
                          </div>
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <span
                            className={`text-[11px] font-bold ${
                              preset.severity === 'Critical'
                                ? 'text-red-600 dark:text-red-400'
                                : preset.severity === 'Major'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-sky-600 dark:text-sky-400'
                            }`}
                          >
                            {preset.severity}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
