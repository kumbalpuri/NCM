import React, { useState } from 'react';
import { useNcm } from '../../context/NcmContext';
import { QrCodeCard } from '../common/QrCodeCard';
import { AuditCsvExportModal } from '../dashboard/AuditCsvExportModal';
import { generateNcmAuditCsv, triggerCsvDownload } from '../../utils/csvExport';
import { 
  FileText, 
  Printer, 
  Download, 
  FileSpreadsheet,
  CheckCircle2, 
  ShieldCheck, 
  Tag, 
  Clock, 
  AlertTriangle 
} from 'lucide-react';

export const AutomatedDocumentationView: React.FC = () => {
  const { items, categoryThresholds, currentUser, getAgeingHours } = useNcm();

  const [selectedId, setSelectedId] = useState<string>(items[0]?.id || '');
  const [documentMode, setDocumentMode] = useState<'ncr_report' | 'hold_tag'>('ncr_report');
  const [showAuditExportModal, setShowAuditExportModal] = useState<boolean>(false);

  const activeItem = items.find(i => i.id === selectedId) || items[0];

  // Quick 1-click export of all NCM records for audit compliance
  const handleExportCsv = () => {
    const result = generateNcmAuditCsv(items, categoryThresholds, getAgeingHours, {
      scope: 'all',
      includeSlaMetrics: true,
      includeQcInspection: true,
      includeCftDeliberation: true,
      includeQaDigitalCert: true,
      includeExitGateTrail: true,
      auditorRef: `${currentUser.name} (${currentUser.badgeId} - ${currentUser.roleTitle})`,
    });

    triggerCsvDownload(result.csvContent, result.filename);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!activeItem) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-slate-400">
        No NCM items available to generate documentation.
      </div>
    );
  }

  const hours = getAgeingHours(activeItem.quarantineTimestamp);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Control Header (Hidden when printing) */}
      <div className="print:hidden border-b border-slate-800 pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-amber-400" />
            <span>Automated NCR Documentation & Audit Trail</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Eliminates shopfloor manual paperwork by auto-compiling serial telemetry, QC findings, CFT notes, and QA sign-off stamps into IATF-16949 reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Document Format Switcher */}
          <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-1">
            <button
              onClick={() => setDocumentMode('ncr_report')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                documentMode === 'ncr_report' ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Official NCR 8D Form
            </button>
            <button
              onClick={() => setDocumentMode('hold_tag')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                documentMode === 'hold_tag' ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Printable Hold Tag
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>

          <button
            onClick={() => setShowAuditExportModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 rounded-lg transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Configure Audit CSV</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Quick Export CSV ({items.length})</span>
          </button>
        </div>
      </div>

      {/* Select Item Bar (Hidden in Print) */}
      <div className="print:hidden bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300 font-mono">
          <span>Select Quarantine Record:</span>
          <select
            value={selectedId}
            onChange={e => setSelectedId(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-amber-400 font-bold focus:outline-none focus:border-amber-400"
          >
            {items.map(item => (
              <option key={item.id} value={item.id}>
                {item.id} — {item.serialNumber} ({item.partName}) [{item.status.toUpperCase()}]
              </option>
            ))}
          </select>
        </div>

        <div className="text-slate-400 font-mono text-[11px]">
          Status: <strong className="text-white uppercase">{activeItem.status.replace(/_/g, ' ')}</strong>
        </div>
      </div>

      {/* DOCUMENT PREVIEW CONTAINER */}
      {documentMode === 'ncr_report' ? (
        /* OFFICIAL IATF 16949 / ISO 9001 NON-CONFORMANCE REPORT */
        <div className="bg-white text-slate-900 rounded-xl shadow-2xl p-8 sm:p-12 max-w-4xl mx-auto border border-slate-300 font-sans print:p-0 print:border-none print:shadow-none">
          {/* Document Header */}
          <div className="border-b-2 border-slate-900 pb-5 mb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest">
                STANDARD OPERATING PROCEDURE QA-SOP-802 · IATF 16949 COMPLIANT
              </div>
              <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
                NON-CONFORMANCE REPORT (NCR)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Automated Manufacturing Discrepancy & Quarantine Material Disposition
              </p>
            </div>

            <div className="text-right font-mono">
              <div className="text-lg font-black text-slate-900">{activeItem.id}</div>
              <div className="text-xs text-slate-500">Date: {new Date(activeItem.quarantineTimestamp).toLocaleDateString()}</div>
              <div className="text-xs font-bold text-red-600 mt-1">
                SEVERITY: {activeItem.severity.toUpperCase()}
              </div>
            </div>
          </div>

          {/* SECTION 1: COMPONENT & PROCESS ORIGIN TELEMETRY */}
          <div className="mb-6">
            <h3 className="text-xs font-mono font-bold bg-slate-100 text-slate-800 px-3 py-1 uppercase tracking-wider mb-3 border border-slate-200">
              1. Component Identification & Line Origin (Auto-Scanned)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px]">SERIAL NUMBER</span>
                <span className="font-bold text-slate-900">{activeItem.serialNumber}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">PART NUMBER</span>
                <span className="font-bold text-slate-900">{activeItem.partNumber}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">LOT / BATCH</span>
                <span>{activeItem.lotBatch}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">EST. UNIT VALUE</span>
                <span className="font-bold">${activeItem.unitValueUsd} USD</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 block text-[10px]">PART DESCRIPTION</span>
                <span className="font-bold font-sans text-slate-900">{activeItem.partName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">PRODUCT CATEGORY</span>
                <span className="font-bold text-slate-900">{activeItem.productCategory}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">MINIFACTORY LINE</span>
                <span className="font-bold">{activeItem.lineName}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 block text-[10px]">PLANT FACILITY</span>
                <span>{activeItem.plantName}</span>
              </div>
            </div>
          </div>

          {/* SECTION 2: DEFECT ANALYSIS & QC INSPECTION */}
          <div className="mb-6">
            <h3 className="text-xs font-mono font-bold bg-slate-100 text-slate-800 px-3 py-1 uppercase tracking-wider mb-3 border border-slate-200">
              2. Defect Classification & Immediate QC Inspection Findings
            </h3>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono">
                <div>
                  <span className="text-slate-500 block text-[10px]">DEFECT CODE</span>
                  <span className="font-bold text-red-700">{activeItem.defectCode}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">CATEGORY</span>
                  <span className="font-semibold">{activeItem.defectCategory}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">QUARANTINED AT</span>
                  <span>{new Date(activeItem.quarantineTimestamp).toLocaleString()}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <span className="text-[10px] font-mono text-slate-500 block">SYMPTOM DESCRIPTION</span>
                <p className="text-slate-900 font-medium mt-0.5">{activeItem.defectDescription}</p>
              </div>

              {activeItem.inspection && (
                <div className="bg-emerald-50 p-3 rounded border border-emerald-200 text-emerald-950 font-mono">
                  <div className="flex items-center justify-between text-[11px] font-bold border-b border-emerald-200 pb-1 mb-1">
                    <span>QC INSPECTOR VERIFICATION: {activeItem.inspection.inspectorName} ({activeItem.inspection.inspectorBadge})</span>
                    <span>{new Date(activeItem.inspection.inspectedAt).toLocaleTimeString()}</span>
                  </div>
                  <div><span className="text-emerald-800 font-semibold">Measured Variance:</span> {activeItem.inspection.measuredVariance}</div>
                  <div><span className="text-emerald-800 font-semibold">Containment Action:</span> {activeItem.inspection.containmentAction}</div>
                  <div className="mt-1 font-sans italic text-slate-700">"{activeItem.inspection.notes}"</div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 3: CROSS-FUNCTIONAL TEAM MINUTES */}
          <div className="mb-6">
            <h3 className="text-xs font-mono font-bold bg-slate-100 text-slate-800 px-3 py-1 uppercase tracking-wider mb-3 border border-slate-200">
              3. Cross-Functional Team (CFT) Resolution Deliberations
            </h3>
            <div className="space-y-2 text-xs">
              {activeItem.cftDiscussion.length === 0 ? (
                <p className="text-slate-500 italic">No formal CFT comments recorded.</p>
              ) : (
                activeItem.cftDiscussion.map(msg => (
                  <div key={msg.id} className="p-2 border-b border-slate-100 flex items-start justify-between gap-4">
                    <div>
                      <span className="font-bold text-slate-900">{msg.authorName}</span>
                      <span className="text-slate-500 font-mono text-[10px] ml-1">({msg.department})</span>:
                      <span className="text-slate-700 ml-1.5">{msg.message}</span>
                    </div>
                    {msg.proposedDisposition && (
                      <span className="font-mono text-[10px] uppercase font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded shrink-0">
                        {msg.proposedDisposition}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* SECTION 4: FINAL DISPOSITION & MANDATORY QUALITY SIGN-OFF */}
          <div className="border-t-2 border-slate-900 pt-4">
            <h3 className="text-xs font-mono font-bold bg-slate-100 text-slate-800 px-3 py-1 uppercase tracking-wider mb-3 border border-slate-200">
              4. Final Disposition Authorization & Mandatory Quality Sign-Off
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              {/* Disposition specs */}
              <div className="space-y-2 font-mono">
                <div>
                  <span className="text-slate-500 block text-[10px]">AUTHORIZED DISPOSITION</span>
                  <span className="text-base font-black text-slate-900 uppercase">
                    {activeItem.finalDisposition?.type || 'PENDING CFT CONSENSUS'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">ROUTING DESTINATION</span>
                  <span className="font-bold text-slate-800">
                    {activeItem.finalDisposition?.targetDestination || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">INSTRUCTIONS</span>
                  <span className="font-sans text-slate-700">
                    {activeItem.finalDisposition?.routingInstructions || 'Standard SOP applies.'}
                  </span>
                </div>
              </div>

              {/* Quality Sign-off Stamp Box */}
              <div className="border-2 border-slate-900 p-4 rounded-lg bg-slate-50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-900 border-b border-slate-300 pb-1 mb-2">
                    <span>MANDATORY QUALITY SIGN-OFF</span>
                    <span className={activeItem.qualitySignOff?.signed ? 'text-emerald-700' : 'text-red-600'}>
                      {activeItem.qualitySignOff?.signed ? '✓ VERIFIED & APPROVED' : '⚠ PENDING SIGNATURE'}
                    </span>
                  </div>

                  {activeItem.qualitySignOff?.signed ? (
                    <div className="space-y-1 font-mono text-[11px] text-slate-700">
                      <div><span className="font-semibold">QA Lead:</span> {activeItem.qualitySignOff.signedBy}</div>
                      <div><span className="font-semibold">Badge ID:</span> {activeItem.qualitySignOff.badgeId}</div>
                      <div><span className="font-semibold">Digital Hash:</span> {activeItem.qualitySignOff.digitalCertificateHash}</div>
                      <div><span className="font-semibold">Signed At:</span> {new Date(activeItem.qualitySignOff.signedAt || '').toLocaleString()}</div>
                    </div>
                  ) : (
                    <div className="py-4 text-center text-red-600 font-mono text-xs font-semibold">
                      DOCUMENT CANNOT BE CLOSED WITHOUT QUALITY LEAD SIGN-OFF
                    </div>
                  )}
                </div>

                {activeItem.exitRecord?.exited && (
                  <div className="mt-3 pt-2 border-t border-slate-300 text-[10px] font-mono text-slate-600 flex justify-between">
                    <span>GATE RELEASE: {activeItem.exitRecord.gatePassId}</span>
                    <span>EXITED: {new Date(activeItem.exitRecord.exitedAt || '').toLocaleTimeString()}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer QR code */}
          <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] font-mono text-slate-500">
            <div>
              <span>VORTEX NCM AUTOMATED AUDIT SYSTEM</span>
              <br />
              <span>RECORD HASH: {activeItem.qrCode.substring(0, 32)}...</span>
            </div>

            <QrCodeCard
              value={`VORTEX:NCR:${activeItem.id}:${activeItem.serialNumber}`}
              size={70}
              label={activeItem.id}
              className="p-1 border border-slate-300 shadow-none"
            />
          </div>
        </div>
      ) : (
        /* PRINTABLE INDUSTRIAL NCM HOLD TAG */
        <div className="bg-white text-slate-900 rounded-xl shadow-2xl p-8 max-w-lg mx-auto border-4 border-amber-500 font-mono print:border-amber-500">
          <div className="bg-red-600 text-white text-center py-2 px-4 font-black text-lg tracking-widest uppercase rounded mb-4">
            QUARANTINE HOLD TAG
          </div>

          <div className="space-y-4">
            <div className="text-center pb-2 border-b-2 border-slate-900">
              <span className="text-xs text-slate-500">NCR TRACKING NUMBER</span>
              <h2 className="text-2xl font-black text-slate-950">{activeItem.id}</h2>
              <span className="text-xs font-bold text-red-600 uppercase">
                DO NOT REMOVE FROM QUARANTINE PEN
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px]">SERIAL NUMBER</span>
                <span className="font-bold text-base text-slate-900">{activeItem.serialNumber}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">PART NUMBER</span>
                <span className="font-bold text-sm text-slate-900">{activeItem.partNumber}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500 block text-[10px]">DESCRIPTION</span>
                <span className="font-sans font-semibold text-slate-800">{activeItem.partName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">ORIGIN LINE</span>
                <span className="font-bold">{activeItem.lineName.split(' ')[0]}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">DEFECT CODE</span>
                <span className="font-bold text-red-600">{activeItem.defectCode}</span>
              </div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs">
              <span className="text-[10px] text-amber-800 font-bold block">DEFECT NOTE</span>
              <p className="font-sans text-slate-800 italic mt-0.5">{activeItem.defectDescription}</p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t-2 border-slate-900">
              <div className="text-[10px] space-y-1">
                <div>DATE: {new Date(activeItem.quarantineTimestamp).toLocaleDateString()}</div>
                <div>LOGGED BY: {activeItem.quarantinedBy}</div>
                <div>GATE STATUS: <strong className={activeItem.qualitySignOff?.signed ? 'text-emerald-700' : 'text-red-600'}>
                  {activeItem.qualitySignOff?.signed ? 'CLEARED' : 'LOCKED'}
                </strong></div>
              </div>

              <QrCodeCard
                value={activeItem.qrCode}
                size={110}
                label={activeItem.serialNumber}
                className="shrink-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Audit Compliance CSV Export Modal */}
      <AuditCsvExportModal
        isOpen={showAuditExportModal}
        onClose={() => setShowAuditExportModal(false)}
        filteredItems={items}
        activeFilterDescription="Complete Multi-Site NCM Register (Automated Documentation View)"
      />
    </div>
  );
};
