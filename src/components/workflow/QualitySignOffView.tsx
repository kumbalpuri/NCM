import React, { useState } from 'react';
import { useNcm } from '../../context/NcmContext';
import { USER_PROFILES } from '../../data/mockData';
import { SignaturePad } from '../common/SignaturePad';
import {
  ShieldCheck,
  Lock,
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  KeyRound,
  ArrowRight,
  PenTool,
} from 'lucide-react';

interface QualitySignOffViewProps {
  preselectedNcrId?: string;
  onNavigateToExit: () => void;
  onNavigateToWorkflow: (ncrId: string) => void;
}

export const QualitySignOffView: React.FC<QualitySignOffViewProps> = ({
  preselectedNcrId,
  onNavigateToExit,
}) => {
  const {
    items,
    currentUser,
    setCurrentUser,
    signOffByQualityLead,
    getAgeingHours,
  } = useNcm();

  // Filter items needing QA Sign-off
  const pendingItems = items.filter(i => i.status === 'pending_qa_signoff');
  const approvedItems = items.filter(i => i.status === 'qa_approved');

  // Currently selected item for sign-off
  const [selectedId, setSelectedId] = useState<string>(
    preselectedNcrId ||
      (pendingItems.length > 0 ? pendingItems[0].id : items[0]?.id || '')
  );

  const activeItem = items.find(i => i.id === selectedId);

  // Sign-off form fields
  const [pin, setPin] = useState('8821');
  const [rationale, setRationale] = useState(
    'Disposition reviewed and approved. Rework and containment procedures comply with ISO 9001 / IATF 16949 quality specifications.'
  );
  const [capaCase, setCapaCase] = useState('CAPA-2026-088');
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [signOffStatus, setSignOffStatus] = useState<{
    success?: boolean;
    error?: string;
  } | null>(null);

  const isQaLead = currentUser.role === 'qa_lead';
  const qaProfile =
    USER_PROFILES.find(u => u.role === 'qa_lead') || USER_PROFILES[0];

  const handleExecuteSignOff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    const res = signOffByQualityLead(activeItem.id, {
      comments: rationale,
      digitalPin: pin,
      capaCase,
      signatureDataUrl: signatureDataUrl || undefined,
    });

    setSignOffStatus(res);
  };

  return (
    <div className="space-y-4">
      {/* SAP Fiori DynamicPage Header */}
      <div className="bg-white dark:bg-[#1C2228] border-b border-[#D9D9D9] dark:border-[#2E3742] px-4 sm:px-6 py-3.5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA]">
            SAP T-Code: QA11 / QA12 · Record Usage Decision & Mandatory Quality Sign-Off
          </div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#32363A] dark:text-[#EAECEE] flex items-center gap-2 mt-0.5">
            <ShieldCheck className="w-5 h-5 text-[#0A6ED1] dark:text-[#4DB1FF]" />
            <span>
              Quality Team Mandatory Sign-Off & Digital Signature Terminal (QA11)
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-2 bg-[#F2F2F2] dark:bg-[#232B32] border border-[#D9D9D9] dark:border-[#2E3742] px-3 py-1.5 rounded-[3px] text-xs font-mono">
          <span className="text-[#6A6D70] dark:text-[#9AA2AA]">
            Authorized Signatory Role:
          </span>
          <strong className="text-[#0A6ED1] dark:text-[#4DB1FF] font-semibold">
            QA Lead ({qaProfile.name} · {qaProfile.badgeId})
          </strong>
        </div>
      </div>

      <div className="px-4 sm:px-6 space-y-4">
        {/* Role Check Alert if active user is NOT QA Lead */}
        {!isQaLead && (
          <div className="bg-[#FFF8F0] dark:bg-[#E9730C]/15 border border-[#E9730C] rounded-[3px] p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <Lock className="w-4 h-4 text-[#E9730C] shrink-0" />
              <div>
                <div className="font-bold text-[#32363A] dark:text-[#EAECEE]">
                  SAP Authorization Check SU53: Active user is [{currentUser.name} — {currentUser.roleTitle}]
                </div>
                <div className="text-[#6A6D70] dark:text-[#9AA2AA]">
                  Mandatory Quality Usage Decision (QA11) and handwritten signature capture require Quality Control Leadership authorization.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCurrentUser(qaProfile)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0A6ED1] hover:bg-[#0854A0] text-white text-xs font-semibold rounded-[3px] transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Switch to QA Lead ({qaProfile.name})</span>
            </button>
          </div>
        )}

        {/* Main Grid: Pending Sign-Off Queue vs Sign-Off & Signature Pad Execution Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Column: Pending Queue & Approved List */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] overflow-hidden shadow-2xs">
              <div className="px-3.5 py-2.5 bg-[#F2F2F2] dark:bg-[#232B32] border-b border-[#D9D9D9] dark:border-[#2E3742] flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-[#32363A] dark:text-[#EAECEE]">
                  [UDPE] Pending QA Sign-Off ({pendingItems.length})
                </span>
                <span className="text-[#E9730C] dark:text-[#F58B00]">
                  Action Required
                </span>
              </div>

              <div className="divide-y divide-[#E5E5E5] dark:divide-[#2E3742]">
                {pendingItems.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#6A6D70] dark:text-[#9AA2AA] font-mono">
                    No notifications currently awaiting QA sign-off.
                  </div>
                ) : (
                  pendingItems.map(item => {
                    const isSelected = item.id === activeItem?.id;
                    const itemHours = getAgeingHours(item.quarantineTimestamp);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setSignOffStatus(null);
                        }}
                        className={`w-full text-left p-3 transition-colors text-xs ${
                          isSelected
                            ? 'bg-[#E5F0FA] dark:bg-[#0A6ED1]/25 border-l-2 border-l-[#0A6ED1]'
                            : 'hover:bg-[#F5F6F7] dark:hover:bg-[#232B32]'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono">
                          <span className="font-bold text-[#0A6ED1] dark:text-[#4DB1FF]">
                            {item.id} · {item.serialNumber}
                          </span>
                          <span className="text-[#E9730C] dark:text-[#F58B00] uppercase font-bold text-[10px]">
                            {item.finalDisposition?.type.toUpperCase()}
                          </span>
                        </div>
                        <div className="font-semibold text-[#32363A] dark:text-[#EAECEE] mt-0.5 truncate">
                          {item.partNumber} — {item.partName}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#6A6D70] dark:text-[#9AA2AA] font-mono mt-1">
                          <span>{item.lineName.split(' ')[0]}</span>
                          <span className="text-[#E9730C] dark:text-[#F58B00] font-semibold">
                            {itemHours.toFixed(1)}h dwell
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Signed & Authorized Items */}
            <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] overflow-hidden shadow-2xs">
              <div className="px-3.5 py-2.5 bg-[#F2F2F2] dark:bg-[#232B32] border-b border-[#D9D9D9] dark:border-[#2E3742] flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-[#107E3E] dark:text-[#36A41D]">
                  [UDAP] Signed & Authorized ({approvedItems.length})
                </span>
                <span className="text-[#6A6D70] dark:text-[#9AA2AA]">
                  MIGO Ready
                </span>
              </div>
              <div className="divide-y divide-[#E5E5E5] dark:divide-[#2E3742] max-h-64 overflow-y-auto">
                {approvedItems.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setSignOffStatus(null);
                    }}
                    className={`w-full text-left p-2.5 text-xs flex items-center justify-between transition-colors ${
                      item.id === activeItem?.id
                        ? 'bg-[#E5F0FA] dark:bg-[#0A6ED1]/25'
                        : 'hover:bg-[#F5F6F7] dark:hover:bg-[#232B32]'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-[#32363A] dark:text-[#EAECEE]">
                        {item.id} · {item.serialNumber}
                      </span>
                      <p className="text-[11px] text-[#6A6D70] dark:text-[#9AA2AA] truncate">
                        {item.partNumber} — {item.partName}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-[#107E3E] dark:text-[#36A41D] font-bold shrink-0">
                      [UDAP] SIGNED
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Formal SAP QA11 Usage Decision & Signature Pad Panel */}
          <div className="lg:col-span-8">
            {activeItem ? (
              <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] overflow-hidden shadow-2xs">
                {/* Notification Header */}
                <div className="px-5 py-3.5 bg-[#F2F2F2] dark:bg-[#232B32] border-b border-[#D9D9D9] dark:border-[#2E3742] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="font-bold text-[#0A6ED1] dark:text-[#4DB1FF]">
                        {activeItem.id}
                      </span>
                      <span>·</span>
                      <span className="font-bold text-[#32363A] dark:text-[#EAECEE]">
                        {activeItem.serialNumber}
                      </span>
                      <span>·</span>
                      <span className="text-[#6A6D70] dark:text-[#9AA2AA]">
                        {activeItem.partNumber}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#32363A] dark:text-[#EAECEE] mt-0.5">
                      {activeItem.partName}
                    </h3>
                  </div>

                  <div className="font-mono text-xs">
                    {activeItem.qualitySignOff?.signed ? (
                      <span className="text-[#107E3E] dark:text-[#36A41D] font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>[UDAP] QUALITY SIGNED OFF</span>
                      </span>
                    ) : (
                      <span className="text-[#E9730C] dark:text-[#F58B00] font-bold">
                        [UDPE] AWAITING QA SIGNATURE
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {/* CFT Consensus Summary Table */}
                  <div className="bg-[#F5F6F7] dark:bg-[#12171C] p-3.5 rounded-[3px] border border-[#D9D9D9] dark:border-[#2E3742] space-y-2.5">
                    <div className="text-[11px] font-mono font-bold text-[#6A6D70] dark:text-[#9AA2AA]">
                      CFT Proposed Usage Decision Summary (QM02)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                      <div>
                        <span className="text-[#6A6D70] dark:text-[#9AA2AA] block text-[10px]">
                          USAGE DECISION
                        </span>
                        <span className="text-[#0A6ED1] dark:text-[#4DB1FF] font-bold uppercase">
                          {activeItem.finalDisposition?.type || 'REWORK'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6A6D70] dark:text-[#9AA2AA] block text-[10px]">
                          TARGET DESTINATION
                        </span>
                        <span className="text-[#32363A] dark:text-[#EAECEE] font-bold truncate block">
                          {activeItem.finalDisposition?.targetDestination ||
                            'Rework Bay'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6A6D70] dark:text-[#9AA2AA] block text-[10px]">
                          EST. REWORK HOURS
                        </span>
                        <span className="text-[#32363A] dark:text-[#EAECEE] font-bold">
                          {activeItem.finalDisposition?.estimatedHours || 0} hrs
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6A6D70] dark:text-[#9AA2AA] block text-[10px]">
                          EST. COST IMPACT
                        </span>
                        <span className="text-[#107E3E] dark:text-[#36A41D] font-bold">
                          ${activeItem.finalDisposition?.estimatedCost || 0}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-[#32363A] dark:text-[#EAECEE] pt-2 border-t border-[#D9D9D9] dark:border-[#2E3742]">
                      <span className="text-[#6A6D70] dark:text-[#9AA2AA] font-mono text-[10px] block">
                        ROUTING & CONTAINMENT INSTRUCTIONS:
                      </span>
                      <p className="mt-0.5">
                        {activeItem.finalDisposition?.routingInstructions ||
                          'Standard quality rework procedure.'}
                      </p>
                    </div>
                  </div>

                  {/* If already signed off, display Certificate + Handwritten Signature */}
                  {activeItem.qualitySignOff?.signed ? (
                    <div className="bg-[#EBF7EE] dark:bg-[#107E3E]/15 border border-[#107E3E] rounded-[3px] p-4 space-y-3">
                      <div className="flex items-center gap-2.5">
                        <FileCheck2 className="w-5 h-5 text-[#107E3E] dark:text-[#36A41D] shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-[#32363A] dark:text-[#EAECEE] font-mono">
                            SAP QA11 Usage Decision & Handwritten Signature Certified
                          </h4>
                          <p className="text-[11px] text-[#6A6D70] dark:text-[#9AA2AA]">
                            Signed by {activeItem.qualitySignOff.signedBy} on{' '}
                            {new Date(
                              activeItem.qualitySignOff.signedAt || ''
                            ).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center bg-white dark:bg-[#12171C] p-3 rounded-[3px] border border-[#D9D9D9] dark:border-[#2E3742] font-mono text-xs">
                        <div className="space-y-1">
                          <div>
                            <span className="text-[#6A6D70]">CERT HASH:</span>{' '}
                            <span className="text-[#107E3E] dark:text-[#36A41D] font-bold">
                              {activeItem.qualitySignOff.digitalCertificateHash}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#6A6D70]">RATIONALE:</span> "
                            {activeItem.qualitySignOff.approvalRationale}"
                          </div>
                          {activeItem.qualitySignOff.capaCaseNumber && (
                            <div>
                              <span className="text-[#6A6D70]">CAPA CASE:</span>{' '}
                              {activeItem.qualitySignOff.capaCaseNumber}
                            </div>
                          )}
                        </div>

                        {/* Display Captured Handwritten Signature */}
                        <div className="border border-dashed border-[#89919A] dark:border-[#455E77] rounded-[3px] p-2 bg-white flex flex-col items-center justify-center min-h-[84px]">
                          {activeItem.qualitySignOff.signatureDataUrl ? (
                            <img
                              src={activeItem.qualitySignOff.signatureDataUrl}
                              alt="QA Lead Handwritten Signature"
                              className="max-h-16 object-contain"
                            />
                          ) : (
                            <div className="italic font-serif text-lg text-[#0A6ED1] font-semibold">
                              {activeItem.qualitySignOff.signedBy}
                            </div>
                          )}
                          <span className="text-[10px] font-mono text-[#6A6D70] mt-1">
                            Verified QA Lead Signature ({activeItem.qualitySignOff.badgeId})
                          </span>
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={onNavigateToExit}
                          className="flex items-center gap-1.5 px-4 py-1.5 bg-[#107E3E] hover:bg-[#0D6733] text-white text-xs font-semibold rounded-[3px] transition-colors font-mono"
                        >
                          <span>Proceed to MIGO Outward Exit Scanner</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Execution Form with Mandatory Signature Pad */
                    <form onSubmit={handleExecuteSignOff} className="space-y-3.5">
                      {signOffStatus?.error && (
                        <div className="p-3 bg-[#FFF0F0] dark:bg-[#BB0000]/20 border border-[#BB0000] rounded-[3px] text-xs text-[#BB0000] dark:text-[#FF4545] flex items-center gap-2 font-mono">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{signOffStatus.error}</span>
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-mono font-semibold text-[#32363A] dark:text-[#EAECEE] mb-1">
                          Quality Approval Rationale & Compliance Statement *
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={rationale}
                          onChange={e => setRationale(e.target.value)}
                          placeholder="Enter quality engineering justification..."
                          className="w-full bg-white dark:bg-[#12171C] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs text-[#32363A] dark:text-[#EAECEE] focus:outline-none focus:border-[#0A6ED1]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-mono font-semibold text-[#32363A] dark:text-[#EAECEE] mb-1">
                            CAPA / 8D Case Number
                          </label>
                          <input
                            type="text"
                            value={capaCase}
                            onChange={e => setCapaCase(e.target.value)}
                            className="w-full bg-white dark:bg-[#12171C] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-[#EAECEE] focus:outline-none focus:border-[#0A6ED1]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-mono font-semibold text-[#32363A] dark:text-[#EAECEE] mb-1">
                            QA Authorization PIN (Default: 8821) *
                          </label>
                          <input
                            type="password"
                            required
                            value={pin}
                            onChange={e => setPin(e.target.value)}
                            placeholder="••••"
                            className="w-full bg-white dark:bg-[#12171C] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#0A6ED1] dark:text-[#4DB1FF] font-bold focus:outline-none focus:border-[#0A6ED1] tracking-widest"
                          />
                        </div>
                      </div>

                      {/* Mandatory Interactive Signature Pad */}
                      <SignaturePad
                        signerName={currentUser.name}
                        signerBadge={currentUser.badgeId}
                        value={signatureDataUrl}
                        onChange={setSignatureDataUrl}
                        height={130}
                        disabled={!isQaLead}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#D9D9D9] dark:border-[#2E3742]">
                        <div className="text-[11px] text-[#6A6D70] dark:text-[#9AA2AA] font-mono flex items-center gap-1.5">
                          <PenTool className="w-3.5 h-3.5 text-[#0A6ED1]" />
                          <span>
                            Signatory:{' '}
                            <strong className="text-[#32363A] dark:text-[#EAECEE]">
                              {currentUser.name}
                            </strong>{' '}
                            ({currentUser.badgeId})
                          </span>
                        </div>

                        <button
                          type="submit"
                          disabled={!isQaLead}
                          className={`flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-[3px] transition-colors font-mono ${
                            isQaLead
                              ? 'bg-[#0A6ED1] hover:bg-[#0854A0] text-white cursor-pointer shadow-2xs'
                              : 'bg-[#EDEFF0] dark:bg-[#232B32] text-[#89919A] cursor-not-allowed border border-[#D9D9D9]'
                          }`}
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>
                            Record Usage Decision & Sign Off (QA11)
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#1C2228] border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px] p-12 text-center text-[#6A6D70] text-xs">
                Select a Quality Notification from the queue on the left to record a Usage Decision and draw your QA signature.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
