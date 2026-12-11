import React, { useState, useMemo } from 'react';
import { useNcm } from '../../context/NcmContext';
import { NcmItem } from '../../types/ncm';
import { CsvExportOptions, generateNcmAuditCsv, triggerCsvDownload } from '../../utils/csvExport';
import { 
  FileSpreadsheet, 
  Download, 
  X, 
  CheckCircle2, 
  ShieldCheck, 
  Sliders, 
  Clock, 
  FileCheck2, 
  Copy,
  Check
} from 'lucide-react';

interface AuditCsvExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  filteredItems: NcmItem[];
  activeFilterDescription?: string;
}

export const AuditCsvExportModal: React.FC<AuditCsvExportModalProps> = ({
  isOpen,
  onClose,
  filteredItems,
  activeFilterDescription,
}) => {
  const { items, categoryThresholds, getAgeingHours, currentUser } = useNcm();

  const [scope, setScope] = useState<'filtered' | 'all'>(
    filteredItems.length < items.length ? 'filtered' : 'all'
  );
  const [includeSlaMetrics, setIncludeSlaMetrics] = useState<boolean>(true);
  const [includeQcInspection, setIncludeQcInspection] = useState<boolean>(true);
  const [includeCftDeliberation, setIncludeCftDeliberation] = useState<boolean>(true);
  const [includeQaDigitalCert, setIncludeQaDigitalCert] = useState<boolean>(true);
  const [includeExitGateTrail, setIncludeExitGateTrail] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [downloadedNotice, setDownloadedNotice] = useState<boolean>(false);

  const targetItems = scope === 'filtered' ? filteredItems : items;

  const exportResult = useMemo(() => {
    const opts: CsvExportOptions = {
      scope,
      includeSlaMetrics,
      includeQcInspection,
      includeCftDeliberation,
      includeQaDigitalCert,
      includeExitGateTrail,
      auditorRef: `${currentUser.name} (${currentUser.badgeId} - ${currentUser.roleTitle})`,
    };
    return generateNcmAuditCsv(targetItems, categoryThresholds, getAgeingHours, opts);
  }, [
    targetItems,
    categoryThresholds,
    getAgeingHours,
    scope,
    includeSlaMetrics,
    includeQcInspection,
    includeCftDeliberation,
    includeQaDigitalCert,
    includeExitGateTrail,
    currentUser,
  ]);

  if (!isOpen) return null;

  const handleDownload = () => {
    triggerCsvDownload(exportResult.csvContent, exportResult.filename);
    setDownloadedNotice(true);
    setTimeout(() => setDownloadedNotice(false), 3500);
  };

  const handleCopyCsv = () => {
    navigator.clipboard.writeText(exportResult.csvContent.replace(/^\uFEFF/, '')).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const signedCount = targetItems.filter(i => i.qualitySignOff?.signed).length;
  const exitedCount = targetItems.filter(i => i.exitRecord?.exited).length;
  const totalValue = targetItems.reduce((sum, i) => sum + (i.unitValueUsd || 0), 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Export NCM Audit Compliance CSV Report</span>
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-slate-800 text-emerald-400 border border-slate-700">
                  IATF 16949 / ISO 9001
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Generate a structured, tamper-evident CSV register with QA digital signature hashes and SLA compliance status.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Scope Selection: Current Filtered Register vs Full Multi-Site Register */}
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-400 block">
              1. Select Register Export Scope
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setScope('filtered')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  scope === 'filtered'
                    ? 'bg-emerald-500/15 border-emerald-400 text-white shadow'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold text-white">Current Filtered Register View</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-400 font-bold">
                    {filteredItems.length} rows
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {activeFilterDescription || 'Exports records matching your active dashboard site, line, category, and status filters.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setScope('all')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  scope === 'all'
                    ? 'bg-emerald-500/15 border-emerald-400 text-white shadow'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold text-white">Complete Multi-Site NCM Ledger</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-bold">
                    {items.length} rows
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Exports all quarantined, QA-approved, and exited NCM records across all 3 plants and 5 minifactory lines.
                </p>
              </button>
            </div>
          </div>

          {/* Audit Documentation Field Groups */}
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-400 block">
              2. Audit Compliance Telemetry Columns ({exportResult.columnCount} Total Columns)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
              <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={includeSlaMetrics}
                  onChange={e => setIncludeSlaMetrics(e.target.checked)}
                  className="mt-0.5 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-emerald-400"
                />
                <div>
                  <span className="font-semibold text-white block">Ageing & SLA Metrics</span>
                  <span className="text-[11px] text-slate-400">Dwell hours, category warning/critical thresholds, breach status</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={includeQcInspection}
                  onChange={e => setIncludeQcInspection(e.target.checked)}
                  className="mt-0.5 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-emerald-400"
                />
                <div>
                  <span className="font-semibold text-white block">QC Inspection Findings</span>
                  <span className="text-[11px] text-slate-400">Inspector badge, CMM/gauge variance, containment actions</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={includeCftDeliberation}
                  onChange={e => setIncludeCftDeliberation(e.target.checked)}
                  className="mt-0.5 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-emerald-400"
                />
                <div>
                  <span className="font-semibold text-white block">CFT Disposition & Cost</span>
                  <span className="text-[11px] text-slate-400">Disposition type, workstation route, rework hours, CAPA/8D flag</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={includeQaDigitalCert}
                  onChange={e => setIncludeQaDigitalCert(e.target.checked)}
                  className="mt-0.5 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-emerald-400"
                />
                <div>
                  <span className="font-semibold text-white block">QA Digital Sign-Off Hash</span>
                  <span className="text-[11px] text-slate-400">SHA-256 signature certificate, QA Lead badge, CAPA case ID</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg hover:bg-slate-900 transition-colors">
                <input
                  type="checkbox"
                  checked={includeExitGateTrail}
                  onChange={e => setIncludeExitGateTrail(e.target.checked)}
                  className="mt-0.5 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-emerald-400"
                />
                <div>
                  <span className="font-semibold text-white block">Exit Gate Pass Trail</span>
                  <span className="text-[11px] text-slate-400">Outward scan timestamp, Gate Pass ID, cleared destination</span>
                </div>
              </label>

              <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-800/80 flex flex-col justify-center">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Auditor Stamp</span>
                <span className="text-xs font-mono text-amber-400 font-bold truncate mt-0.5">
                  {currentUser.name} ({currentUser.badgeId})
                </span>
              </div>
            </div>
          </div>

          {/* Audit Summary Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800 font-mono text-xs">
            <div>
              <span className="text-[10px] text-slate-500 block">EXPORT RECORDS</span>
              <span className="text-white font-bold text-sm">{exportResult.rowCount} NCR Units</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">QA SIGNED OFF</span>
              <span className="text-emerald-400 font-bold text-sm">{signedCount} / {exportResult.rowCount} Verified</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">GATE CLEARED</span>
              <span className="text-amber-400 font-bold text-sm">{exitedCount} Issued</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">TOTAL STOCK VALUE</span>
              <span className="text-white font-bold text-sm">${totalValue.toLocaleString()} USD</span>
            </div>
          </div>

          {/* Live CSV Raw Preview Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span>CSV Payload Preview ({exportResult.filename})</span>
              <button
                type="button"
                onClick={handleCopyCsv}
                className="flex items-center gap-1 text-[11px] text-slate-300 hover:text-white bg-slate-800 px-2 py-0.5 rounded border border-slate-700 transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied to Clipboard' : 'Copy Raw CSV'}</span>
              </button>
            </div>
            <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-[10px] font-mono text-slate-300 overflow-x-auto max-h-32 leading-relaxed">
              {exportResult.csvContent.replace(/^\uFEFF/, '')}
            </pre>
          </div>

          {downloadedNotice && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center gap-2 font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Audit compliance CSV report ({exportResult.filename}) downloaded successfully.</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 rounded-lg transition-colors"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-2 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-md font-mono"
          >
            <Download className="w-4 h-4" />
            <span>Download Audit CSV ({exportResult.rowCount} Rows)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
