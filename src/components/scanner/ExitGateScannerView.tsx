import React, { useState, useRef, useEffect } from 'react';
import { useNcm } from '../../context/NcmContext';
import { QrCodeCard } from '../common/QrCodeCard';
import { NcmItem } from '../../types/ncm';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Barcode, 
  Camera, 
  CameraOff, 
  AlertOctagon, 
  CheckCircle, 
  ArrowRight, 
  Lock, 
  Unlock,
  Printer,
  FileCheck2,
  AlertTriangle
} from 'lucide-react';

interface ExitGateScannerViewProps {
  onNavigateToSignoff: (ncrId: string) => void;
  onNavigateToWorkflow: (ncrId: string) => void;
}

export const ExitGateScannerView: React.FC<ExitGateScannerViewProps> = ({
  onNavigateToSignoff,
  onNavigateToWorkflow,
}) => {
  const { 
    items, 
    verifyAndProcessExitScan, 
    currentUser 
  } = useNcm();

  const [inputCode, setInputCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Scan Verification State
  const [scanResult, setScanResult] = useState<{
    processed: boolean;
    success: boolean;
    item?: NcmItem;
    error?: string;
    reason?: string;
    gatePassId?: string;
    destination?: string;
  } | null>(null);

  // Start Camera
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
        setCameraError('Camera access not supported on this browser.');
      }
    } catch (err) {
      setCameraError('Camera permission not granted.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleScanSubmit = (codeToTest: string) => {
    if (!codeToTest.trim()) return;
    const res = verifyAndProcessExitScan(codeToTest);
    setScanResult({
      processed: true,
      success: res.success,
      item: res.item,
      error: res.error,
      reason: res.reason,
      gatePassId: res.gatePassId,
      destination: res.destination,
    });
    setInputCode('');
  };

  // Find sample items for quick testing
  const approvedItem = items.find(i => i.status === 'qa_approved');
  const pendingItem = items.find(i => i.status === 'pending_qa_signoff');
  const loggedItem = items.find(i => i.status === 'inward_logged');
  const alreadyExitedItem = items.find(i => i.status === 'cleared_and_issued');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-amber-400" />
            <span>NCM Area Exit Gatekeeper & Verification</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Physical exit scanner before removing any product from NCM Quarantine. The automated gate interlock strictly checks for mandatory Quality sign-off.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-slate-300">
          <Lock className="w-3.5 h-3.5 text-amber-400" />
          <span>Interlock Policy: <strong className="text-emerald-400">QA Sign-Off Mandatory</strong></span>
        </div>
      </div>

      {/* Quick Test Bar for Demo Testing */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300 font-mono">
          <Barcode className="w-4 h-4 text-amber-400" />
          <span>Quick Gate Tests:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {approvedItem && (
            <button
              onClick={() => handleScanSubmit(approvedItem.serialNumber)}
              className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded font-mono font-medium transition-colors"
            >
              Test Approved: {approvedItem.serialNumber} (Should PASS)
            </button>
          )}
          {pendingItem && (
            <button
              onClick={() => handleScanSubmit(pendingItem.serialNumber)}
              className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded font-mono font-medium transition-colors"
            >
              Test Unsigned: {pendingItem.serialNumber} (Will BLOCK)
            </button>
          )}
          {loggedItem && (
            <button
              onClick={() => handleScanSubmit(loggedItem.serialNumber)}
              className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded font-mono font-medium transition-colors"
            >
              Test Fresh: {loggedItem.serialNumber} (Will BLOCK)
            </button>
          )}
          {alreadyExitedItem && (
            <button
              onClick={() => handleScanSubmit(alreadyExitedItem.serialNumber)}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded font-mono transition-colors"
            >
              Test Duplicate: {alreadyExitedItem.serialNumber}
            </button>
          )}
        </div>
      </div>

      {/* Main Gate Scanner Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Scanner Controls */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <Barcode className="w-4 h-4 text-emerald-400" />
                <span>Gate Optical Sensor</span>
              </span>
              <button
                onClick={cameraActive ? stopCamera : startCamera}
                className={`px-2.5 py-1 text-xs rounded font-medium flex items-center gap-1.5 transition-colors ${
                  cameraActive 
                    ? 'bg-red-500/20 text-red-400 border border-red-500/40' 
                    : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700'
                }`}
              >
                {cameraActive ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                <span>{cameraActive ? 'Stop Camera' : 'Live Camera'}</span>
              </button>
            </div>

            {/* Video or Optical Standby */}
            <div className="relative aspect-video bg-slate-950 rounded-lg overflow-hidden border border-slate-800 flex items-center justify-center">
              {cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-48 border-2 border-emerald-400/80 rounded-lg relative">
                      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-400" />
                      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-400" />
                      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-400" />
                      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-400" />
                      <div className="absolute inset-x-0 h-0.5 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse top-1/2" />
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-6 text-center space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500">
                    <ShieldAlert className="w-6 h-6 text-amber-400" />
                  </div>
                  <p className="text-xs text-slate-400 font-medium">Exit Gate Optical Sensor Ready</p>
                  <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                    Scan part QR code or enter serial number below to request outward gate authorization.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <p className="text-xs text-amber-400 font-mono bg-amber-500/10 p-2 rounded">
                {cameraError}
              </p>
            )}

            {/* Manual QR / Serial input */}
            <div className="space-y-1.5 pt-2">
              <label className="text-xs font-mono text-slate-400 flex items-center justify-between">
                <span>Scan or Type QR / Serial:</span>
                <span className="text-[10px] text-slate-500">Press ENTER</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. SN-55201 or scan QR..."
                  value={inputCode}
                  onChange={e => setInputCode(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleScanSubmit(inputCode);
                    }
                  }}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  onClick={() => handleScanSubmit(inputCode)}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg transition-colors"
                >
                  Verify
                </button>
              </div>
            </div>
          </div>

          {/* Gatekeeper Interlock Explainer */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-xs text-slate-400 space-y-2">
            <h4 className="font-bold text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Plant Quality Gate Rule</span>
            </h4>
            <p>
              In accordance with IATF-16949 / ISO-9001 non-conformance standards, no quarantined material may physically depart the NCM pen without an authenticated Quality Lead sign-off digital certificate.
            </p>
            <p className="font-mono text-[11px] text-slate-500">
              Any attempt to exit without approval generates an unapproved movement audit record.
            </p>
          </div>
        </div>

        {/* Right: Verification Interlock Results View */}
        <div className="lg:col-span-7">
          {scanResult ? (
            scanResult.success ? (
              /* GREEN CLEARANCE PASS */
              <div className="bg-slate-900 border-2 border-emerald-500 rounded-xl p-6 shadow-2xl space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-emerald-400">
                      <CheckCircle className="w-7 h-7" />
                    </div>
                    <div>
                      <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest block">
                        GATE CLEARANCE APPROVED
                      </span>
                      <h3 className="text-xl font-bold text-white font-mono">
                        {scanResult.gatePassId}
                      </h3>
                    </div>
                  </div>

                  <span className="bg-emerald-500 text-slate-950 font-mono font-bold text-xs px-3 py-1 rounded">
                    RELEASE CLEARED
                  </span>
                </div>

                {/* Gate Pass Printable Card */}
                <div className="bg-emerald-950/20 border border-emerald-500/40 rounded-xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="text-xs font-mono text-emerald-400 font-semibold">
                        OFFICIAL NCM ROUTE PASS
                      </div>
                      <h4 className="text-lg font-bold text-white font-mono">
                        {scanResult.item?.partName}
                      </h4>
                      <div className="grid grid-cols-2 gap-3 text-xs font-mono text-slate-300">
                        <div>
                          <span className="text-slate-400 block text-[10px]">SERIAL NUMBER</span>
                          <span className="text-white font-bold">{scanResult.item?.serialNumber}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">AUTHORIZED ROUTE</span>
                          <span className="text-amber-400 font-bold">{scanResult.destination}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">DISPOSITION</span>
                          <span className="uppercase text-emerald-300 font-bold">
                            {scanResult.item?.finalDisposition?.type.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">QA SIGNED BY</span>
                          <span className="text-slate-200">{scanResult.item?.qualitySignOff?.signedBy}</span>
                        </div>
                      </div>
                    </div>

                    <QrCodeCard
                      value={`GATEPASS:${scanResult.gatePassId}:${scanResult.item?.serialNumber}:${scanResult.destination}`}
                      size={130}
                      label={scanResult.gatePassId}
                      sublabel="GATE AUDIT PASSED"
                      className="shrink-0"
                    />
                  </div>

                  <div className="text-[11px] font-mono text-emerald-300/80 bg-emerald-500/10 p-2.5 rounded border border-emerald-500/20">
                    <span className="font-bold">QA Certificate:</span> {scanResult.item?.qualitySignOff?.digitalCertificateHash}
                    <br />
                    <span className="font-bold">Instructions:</span> {scanResult.item?.finalDisposition?.routingInstructions}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 rounded-lg transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Gate Release Pass</span>
                  </button>

                  <button
                    onClick={() => setScanResult(null)}
                    className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold rounded-lg transition-colors font-mono"
                  >
                    Scan Next Departure →
                  </button>
                </div>
              </div>
            ) : (
              /* RED ALARM: INTERLOCK TRIGGERED / EXIT DENIED */
              <div className="bg-slate-900 border-2 border-red-500 rounded-xl p-6 shadow-2xl space-y-6 animate-pulse">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-red-500/20 border border-red-500 flex items-center justify-center text-red-500">
                      <AlertOctagon className="w-7 h-7" />
                    </div>
                    <div>
                      <span className="text-xs font-mono font-bold text-red-400 uppercase tracking-widest block">
                        EXIT INTERLOCK TRIGGERED — ACCESS DENIED
                      </span>
                      <h3 className="text-lg font-bold text-white font-mono">
                        {scanResult.error}
                      </h3>
                    </div>
                  </div>

                  <span className="bg-red-600 text-white font-mono font-bold text-xs px-3 py-1 rounded">
                    QUARANTINE LOCKED
                  </span>
                </div>

                <div className="bg-red-950/30 border border-red-500/40 rounded-xl p-5 space-y-3">
                  <p className="text-xs text-red-200 font-medium leading-relaxed">
                    {scanResult.reason || 'The scanned component does not possess authorized clearance.'}
                  </p>

                  {scanResult.item && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono pt-2 border-t border-red-500/20 text-slate-300">
                      <div>
                        <span className="text-red-400 block text-[10px]">NCR NUMBER</span>
                        <span>{scanResult.item.id}</span>
                      </div>
                      <div>
                        <span className="text-red-400 block text-[10px]">CURRENT STATUS</span>
                        <span className="uppercase text-amber-400 font-bold">
                          {scanResult.item.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div>
                        <span className="text-red-400 block text-[10px]">QUALITY SIGN-OFF</span>
                        <span className="text-red-400 font-bold">
                          {scanResult.item.qualitySignOff?.signed ? 'SIGNED' : 'NOT SIGNED ❌'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {scanResult.item && (
                    <div className="flex gap-2">
                      {scanResult.item.status === 'pending_qa_signoff' ? (
                        <button
                          onClick={() => onNavigateToSignoff(scanResult.item!.id)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg transition-colors font-mono"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Perform Quality Sign-Off</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => onNavigateToWorkflow(scanResult.item!.id)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold rounded-lg transition-colors font-mono border border-slate-700"
                        >
                          <span>Open CFT Workflow</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    onClick={() => setScanResult(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg transition-colors"
                  >
                    Dismiss & Re-scan
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
                <ShieldCheck className="w-8 h-8 text-amber-400" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">Exit Quarantine Gate Standby</h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                  Ready to verify departing parts. The gate verifies whether the Quality team has completed the mandatory sign-off before unlocking physical departure.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
