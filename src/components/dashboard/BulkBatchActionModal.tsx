import React, { useState, useEffect } from 'react';
import { useNcm } from '../../context/NcmContext';
import { NcmItem, NcmStatus, DispositionType } from '../../types/ncm';
import { USER_PROFILES } from '../../data/mockData';
import { SignaturePad } from '../common/SignaturePad';
import {
  X,
  CheckCircle2,
  ShieldCheck,
  LogOut,
  Layers,
  AlertTriangle,
  Lock,
} from 'lucide-react';

export type BulkActionMode = 'status_update' | 'qa_signoff' | 'move_to_exit';

interface BulkBatchActionModalProps {
  isOpen: boolean;
  mode: BulkActionMode;
  setMode: (mode: BulkActionMode) => void;
  selectedItems: NcmItem[];
  initialTargetStatus?: NcmStatus;
  onClose: () => void;
  onSuccess: (summaryMessage: string) => void;
}

export const BulkBatchActionModal: React.FC<BulkBatchActionModalProps> = ({
  isOpen,
  mode,
  setMode,
  selectedItems,
  initialTargetStatus = 'cft_in_review',
  onClose,
  onSuccess,
}) => {
  const {
    currentUser,
    setCurrentUser,
    batchUpdateStatus,
    batchSignOffByQualityLead,
    batchMoveToExit,
    getAgeingHours,
  } = useNcm();

  const [targetStatus, setTargetStatus] =
    useState<NcmStatus>(initialTargetStatus);
  const [dispositionType, setDispositionType] =
    useState<DispositionType>('rework');
  const [targetDestination, setTargetDestination] = useState<string>(
    'MF Rework Bay · Dedicated Station'
  );
  const [notes, setNotes] = useState<string>('');
  const [digitalPin, setDigitalPin] = useState<string>('4829');
  const [capaCase, setCapaCase] = useState<string>('CAPA-2026-BATCH');
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [autoSignUnsignedOnExit, setAutoSignUnsignedOnExit] =
    useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTargetStatus(initialTargetStatus);
    setErrorMsg(null);
  }, [initialTargetStatus, mode, isOpen]);

  if (!isOpen || selectedItems.length === 0) return null;

  const selectedIds = selectedItems.map(i => i.id);
  const totalSelectedValue = selectedItems.reduce(
    (sum, i) => sum + (i.unitValueUsd || 0),
    0
  );
  const unsignedItems = selectedItems.filter(
    i => !i.qualitySignOff?.signed && i.status !== 'cleared_and_issued'
  );
  const readyForExitItems = selectedItems.filter(
    i => i.qualitySignOff?.signed && i.status !== 'cleared_and_issued'
  );
  const alreadyExitedItems = selectedItems.filter(
    i => i.status === 'cleared_and_issued'
  );

  const handleDispositionChange = (dtype: DispositionType) => {
    setDispositionType(dtype);
    const destMap: Record<DispositionType, string> = {
      rework: 'MF Rework Bay · Dedicated Station',
      scrap: 'Scrap Demilitarization & Recycling Cage #02',
      return_to_process: 'Main Production Line (Conditional Use)',
      return_to_vendor: 'Vendor Return Staging Dock B',
    };
    setTargetDestination(destMap[dtype]);
  };

  const handleSwitchToQaLead = () => {
    const qaUser = USER_PROFILES.find(u => u.role === 'qa_lead');
    if (qaUser) {
      setCurrentUser(qaUser);
      setErrorMsg(null);
    }
  };

  const handleExecuteBatch = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'status_update') {
      if (targetStatus === 'qa_approved') {
        const res = batchSignOffByQualityLead(selectedIds, {
          comments:
            notes.trim() ||
            `Batch QA Lead approval for ${selectedIds.length} NCM items.`,
          digitalPin,
          capaCase,
          dispositionType,
          targetDestination,
          signatureDataUrl: signatureDataUrl || undefined,
        });
        if (!res.success) {
          setErrorMsg(res.error || 'Batch QA Sign-Off failed.');
          return;
        }
        onSuccess(
          `Batch QA Sign-Off complete: ${res.signedCount} item(s) transitioned to Stage 5 (QA Approved · Exit Ready).`
        );
        onClose();
        return;
      }

      if (targetStatus === 'cleared_and_issued') {
        const res = batchMoveToExit(selectedIds, {
          destinationOverride: targetDestination,
          notes,
          autoSignOffWithPin: autoSignUnsignedOnExit ? digitalPin : undefined,
          signatureDataUrl: signatureDataUrl || undefined,
        });
        if (!res.success) {
          setErrorMsg(res.error || 'Batch Move to Exit failed.');
          return;
        }
        onSuccess(
          `Batch Move to Exit complete: ${res.exitedCount} item(s) cleared under Batch Gate Pass ${res.gatePassBatchId}.`
        );
        onClose();
        return;
      }

      const res = batchUpdateStatus(selectedIds, targetStatus, {
        dispositionType:
          targetStatus === 'pending_qa_signoff' ||
          targetStatus === 'cft_in_review'
            ? dispositionType
            : undefined,
        targetDestination:
          targetStatus === 'pending_qa_signoff' ? targetDestination : undefined,
        notes:
          notes.trim() ||
          `Batch status transition to ${targetStatus} for ${selectedIds.length} items.`,
      });

      const stageNames: Record<NcmStatus, string> = {
        inward_logged: 'Stage 1: Inward Logged',
        inspection_active: 'Stage 2: QC Inspection',
        cft_in_review: 'Stage 3: CFT Disposition',
        pending_qa_signoff: 'Stage 4: Pending QA Sign-Off',
        qa_approved: 'Stage 5: QA Approved',
        cleared_and_issued: 'Stage 6: Cleared & Exited',
      };

      onSuccess(
        `Batch status update complete: ${res.updatedCount} item(s) moved to ${stageNames[targetStatus]}.`
      );
      onClose();
      return;
    }

    if (mode === 'qa_signoff') {
      const res = batchSignOffByQualityLead(selectedIds, {
        comments:
          notes.trim() ||
          `Batch mandatory Quality Sign-Off for ${selectedIds.length} items.`,
        digitalPin,
        capaCase,
        dispositionType,
        targetDestination,
        signatureDataUrl: signatureDataUrl || undefined,
      });
      if (!res.success) {
        setErrorMsg(res.error || 'Batch QA Sign-Off failed.');
        return;
      }
      onSuccess(
        `Batch Quality Sign-Off complete: ${res.signedCount} item(s) digitally certified with handwritten QA signature and unlocked for Exit Gate.`
      );
      onClose();
      return;
    }

    if (mode === 'move_to_exit') {
      const res = batchMoveToExit(selectedIds, {
        destinationOverride: targetDestination,
        notes:
          notes.trim() ||
          `Batch Move to Exit executed for ${selectedIds.length} NCM items.`,
        autoSignOffWithPin: autoSignUnsignedOnExit ? digitalPin : undefined,
        signatureDataUrl: signatureDataUrl || undefined,
      });

      if (!res.success) {
        setErrorMsg(res.error || 'Batch Move to Exit blocked by gate interlock.');
        return;
      }

      const skippedNote =
        res.skippedUnsignedIds.length > 0
          ? ` (${res.skippedUnsignedIds.length} unsigned item(s) held by interlock)`
          : '';
      onSuccess(
        `Batch Move to Exit complete: ${res.exitedCount} item(s) issued under Batch Pass ${res.gatePassBatchId}${skippedNote}.`
      );
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#2E3742] rounded-[3px] w-full max-w-4xl shadow-xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="px-5 py-3 border-b border-[#D9D9D9] dark:border-[#2E3742] flex items-center justify-between bg-[#354A5F] text-white">
          <div className="flex items-center gap-2.5">
            <Layers className="w-4 h-4 text-[#4DB1FF]" />
            <div>
              <h2 className="text-sm font-bold">
                SAP Mass Processing · {selectedItems.length} Material Item
                {selectedItems.length > 1 ? 's' : ''} Selected
              </h2>
              <p className="text-[11px] text-[#D1E8FF] font-mono">
                Total Selected Value: ${totalSelectedValue.toLocaleString()} ·
                Operator: {currentUser.name} ({currentUser.badgeId})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#D1E8FF] hover:text-white rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-5 py-2 bg-[#F2F2F2] dark:bg-[#232B32] border-b border-[#D9D9D9] dark:border-[#2E3742] flex flex-wrap items-center gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => setMode('status_update')}
            className={`px-3 py-1.5 rounded-[3px] flex items-center gap-1.5 transition-colors ${
              mode === 'status_update'
                ? 'bg-[#0A6ED1] text-white font-bold'
                : 'bg-white dark:bg-[#1C2228] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] dark:border-[#455E77]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>1. Batch Status / Disposition Update</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('qa_signoff')}
            className={`px-3 py-1.5 rounded-[3px] flex items-center gap-1.5 transition-colors ${
              mode === 'qa_signoff'
                ? 'bg-[#0A6ED1] text-white font-bold'
                : 'bg-white dark:bg-[#1C2228] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] dark:border-[#455E77]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>2. QA11 Batch Sign-Off ({unsignedItems.length} Unsigned)</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('move_to_exit')}
            className={`px-3 py-1.5 rounded-[3px] flex items-center gap-1.5 transition-colors ${
              mode === 'move_to_exit'
                ? 'bg-[#107E3E] text-white font-bold'
                : 'bg-white dark:bg-[#1C2228] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] dark:border-[#455E77]'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>3. MIGO Batch Move to Exit ({selectedItems.length})</span>
          </button>
        </div>

        <form onSubmit={handleExecuteBatch} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-[#FFF0F0] dark:bg-[#BB0000]/15 border border-[#BB0000] rounded-[3px] flex items-start justify-between gap-3 text-xs text-[#BB0000] dark:text-[#FF8888]">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#BB0000]" />
                <span>{errorMsg}</span>
              </div>
              {currentUser.role !== 'qa_lead' && (
                <button
                  type="button"
                  onClick={handleSwitchToQaLead}
                  className="px-2.5 py-1 bg-[#0A6ED1] hover:bg-[#0854A0] text-white font-mono font-bold rounded-[3px] whitespace-nowrap shrink-0"
                >
                  Switch to QA Lead Role
                </button>
              )}
            </div>
          )}

          {/* Selected Material Items Tabular Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase text-[#6A6D70] dark:text-[#9AA2AA] font-semibold">
                Selected Material Items ({selectedItems.length})
              </span>
              <div className="flex items-center gap-3 text-[11px] font-mono">
                <span className="text-[#107E3E] dark:text-[#36A41D]">
                  QA Approved: {readyForExitItems.length}
                </span>
                <span className="text-[#E9730C] dark:text-[#F58B00]">
                  Pending QA: {unsignedItems.length}
                </span>
                {alreadyExitedItems.length > 0 && (
                  <span className="text-[#6A6D70]">
                    Already Exited: {alreadyExitedItems.length}
                  </span>
                )}
              </div>
            </div>
            <div className="max-h-40 overflow-y-auto border border-[#D9D9D9] dark:border-[#2E3742] rounded-[3px]">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-[#F2F2F2] dark:bg-[#232B32] text-[#6A6D70] dark:text-[#9AA2AA] text-[10px] border-b border-[#D9D9D9] dark:border-[#2E3742] sticky top-0">
                    <th className="py-1.5 px-2.5">NCR ID / Serial</th>
                    <th className="py-1.5 px-2.5">Material Code & Name</th>
                    <th className="py-1.5 px-2.5">Minifactory</th>
                    <th className="py-1.5 px-2.5">Ageing</th>
                    <th className="py-1.5 px-2.5">Current Stage</th>
                    <th className="py-1.5 px-2.5">QA Sign-Off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5] dark:divide-[#2E3742]">
                  {selectedItems.map(item => {
                    const hrs = getAgeingHours(item.quarantineTimestamp).toFixed(
                      1
                    );
                    return (
                      <tr
                        key={item.id}
                        className="bg-white dark:bg-[#1C2228]"
                      >
                        <td className="py-1.5 px-2.5 font-bold text-[#32363A] dark:text-white whitespace-nowrap">
                          {item.id} · {item.serialNumber}
                        </td>
                        <td className="py-1.5 px-2.5 font-sans">
                          <span className="font-mono font-bold text-[#0A6ED1] dark:text-[#4DB1FF] mr-1.5">
                            {item.partNumber}
                          </span>
                          <span className="text-[#32363A] dark:text-[#EAECEE]">
                            {item.partName}
                          </span>
                        </td>
                        <td className="py-1.5 px-2.5 text-[#6A6D70] dark:text-[#9AA2AA] whitespace-nowrap">
                          {item.lineName.split(' ')[0]}
                        </td>
                        <td className="py-1.5 px-2.5 tabular-nums whitespace-nowrap text-[#E9730C] dark:text-[#F58B00]">
                          {hrs}h
                        </td>
                        <td className="py-1.5 px-2.5 whitespace-nowrap text-[11px]">
                          {item.status}
                        </td>
                        <td className="py-1.5 px-2.5 whitespace-nowrap text-[11px]">
                          {item.qualitySignOff?.signed ? (
                            <span className="text-[#107E3E] dark:text-[#36A41D] font-bold">
                              Signed ({item.qualitySignOff.badgeId})
                            </span>
                          ) : (
                            <span className="text-[#E9730C] dark:text-[#F58B00]">
                              Unsigned
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MODE 1: BATCH STATUS UPDATE */}
          {mode === 'status_update' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F7F7F7] dark:bg-[#12171C] p-3.5 rounded-[3px] border border-[#D9D9D9] dark:border-[#2E3742]">
              <div>
                <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                  Target Workflow Stage *
                </label>
                <select
                  value={targetStatus}
                  onChange={e => setTargetStatus(e.target.value as NcmStatus)}
                  className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-white focus:outline-none focus:border-[#0A6ED1]"
                >
                  <option value="inward_logged">
                    Stage 1: Inward Logged (Quarantine Hold)
                  </option>
                  <option value="inspection_active">
                    Stage 2: QC Inspection Active
                  </option>
                  <option value="cft_in_review">
                    Stage 3: CFT Disposition Review
                  </option>
                  <option value="pending_qa_signoff">
                    Stage 4: Pending QA Sign-Off (Propose Disposition)
                  </option>
                  <option value="qa_approved">
                    Stage 5: QA Approved (Requires QA Signature & PIN)
                  </option>
                  <option value="cleared_and_issued">
                    Stage 6: Cleared & Issued (Move to Exit)
                  </option>
                </select>
              </div>

              {(targetStatus === 'cft_in_review' ||
                targetStatus === 'pending_qa_signoff' ||
                targetStatus === 'qa_approved') && (
                <div>
                  <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                    Batch CFT Disposition Decision
                  </label>
                  <select
                    value={dispositionType}
                    onChange={e =>
                      handleDispositionChange(e.target.value as DispositionType)
                    }
                    className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-white focus:outline-none focus:border-[#0A6ED1]"
                  >
                    <option value="rework">REWORK (Route to MF Rework Bay)</option>
                    <option value="scrap">
                      SCRAP (Route to Demilitarization Cage)
                    </option>
                    <option value="return_to_process">
                      RETURN TO PROCESS (Conditional Use)
                    </option>
                    <option value="return_to_vendor">
                      RTV (Return to Vendor Dock)
                    </option>
                  </select>
                </div>
              )}

              {(targetStatus === 'pending_qa_signoff' ||
                targetStatus === 'qa_approved' ||
                targetStatus === 'cleared_and_issued') && (
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                    Target Routing Destination
                  </label>
                  <input
                    type="text"
                    value={targetDestination}
                    onChange={e => setTargetDestination(e.target.value)}
                    className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-white focus:outline-none focus:border-[#0A6ED1]"
                  />
                </div>
              )}

              {targetStatus === 'qa_approved' && (
                <>
                  <div>
                    <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                      QA Lead Authorization PIN (4-Digit)
                    </label>
                    <input
                      type="password"
                      value={digitalPin}
                      onChange={e => setDigitalPin(e.target.value)}
                      maxLength={6}
                      className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-white focus:outline-none focus:border-[#0A6ED1]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <SignaturePad
                      signerName={currentUser.name}
                      signerBadge={currentUser.badgeId}
                      value={signatureDataUrl}
                      onChange={setSignatureDataUrl}
                      height={110}
                      disabled={currentUser.role !== 'qa_lead'}
                    />
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                  Batch Audit Log Note / Justification
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Enter batch transition note for ISO-9001 audit log..."
                  className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs text-[#32363A] dark:text-white focus:outline-none focus:border-[#0A6ED1]"
                />
              </div>
            </div>
          )}

          {/* MODE 2: BATCH QA SIGN-OFF */}
          {mode === 'qa_signoff' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F7F7F7] dark:bg-[#12171C] p-3.5 rounded-[3px] border border-[#D9D9D9] dark:border-[#2E3742]">
              {currentUser.role !== 'qa_lead' && (
                <div className="sm:col-span-2 p-2.5 bg-[#FFF8E6] dark:bg-[#E9730C]/15 border border-[#E9730C] rounded-[3px] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-[#8F4700] dark:text-[#F58B00]">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>
                      Current role is <strong>{currentUser.roleTitle}</strong>.
                      Mandatory Quality Sign-Off requires{' '}
                      <strong>Quality Assurance Lead</strong>.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSwitchToQaLead}
                    className="px-2.5 py-1 bg-[#0A6ED1] hover:bg-[#0854A0] text-white font-mono font-bold rounded-[3px] text-xs whitespace-nowrap"
                  >
                    Switch to QA Lead
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                  Default Disposition (if not yet set on item)
                </label>
                <select
                  value={dispositionType}
                  onChange={e =>
                    handleDispositionChange(e.target.value as DispositionType)
                  }
                  className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-white"
                >
                  <option value="rework">REWORK</option>
                  <option value="scrap">SCRAP</option>
                  <option value="return_to_process">RETURN TO PROCESS</option>
                  <option value="return_to_vendor">RTV (RETURN TO VENDOR)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                  Mandatory CAPA Reference
                </label>
                <input
                  type="text"
                  value={capaCase}
                  onChange={e => setCapaCase(e.target.value)}
                  className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                  QA Lead Digital PIN *
                </label>
                <input
                  type="password"
                  value={digitalPin}
                  onChange={e => setDigitalPin(e.target.value)}
                  maxLength={6}
                  className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                  Sign-Off Remarks
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Batch QA sign-off verification remarks..."
                  className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs text-[#32363A] dark:text-white"
                />
              </div>

              {/* Mandatory Handwritten Signature Pad */}
              <div className="sm:col-span-2">
                <SignaturePad
                  signerName={currentUser.name}
                  signerBadge={currentUser.badgeId}
                  value={signatureDataUrl}
                  onChange={setSignatureDataUrl}
                  height={115}
                  disabled={currentUser.role !== 'qa_lead'}
                />
              </div>
            </div>
          )}

          {/* MODE 3: BATCH MOVE TO EXIT */}
          {mode === 'move_to_exit' && (
            <div className="space-y-3 bg-[#F7F7F7] dark:bg-[#12171C] p-3.5 rounded-[3px] border border-[#D9D9D9] dark:border-[#2E3742]">
              {unsignedItems.length > 0 && (
                <div className="p-3 bg-[#FFF8E6] dark:bg-[#E9730C]/15 border border-[#E9730C] rounded-[3px] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#8F4700] dark:text-[#F58B00]">
                      {unsignedItems.length} of {selectedItems.length} selected
                      item(s) do not yet have Quality Sign-Off.
                    </span>
                    {currentUser.role !== 'qa_lead' && (
                      <button
                        type="button"
                        onClick={handleSwitchToQaLead}
                        className="px-2.5 py-1 bg-[#0A6ED1] hover:bg-[#0854A0] text-white font-mono font-bold rounded-[3px] text-[11px]"
                      >
                        Switch to QA Lead to Auto-Sign & Exit All
                      </button>
                    )}
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-[#32363A] dark:text-[#EAECEE]">
                    <input
                      type="checkbox"
                      checked={autoSignUnsignedOnExit}
                      onChange={e =>
                        setAutoSignUnsignedOnExit(e.target.checked)
                      }
                      className="rounded-[2px] border-[#89919A] text-[#0A6ED1] focus:ring-[#0A6ED1]"
                    />
                    <span>
                      Perform combined QA Lead Sign-Off + Move to Exit for
                      unsigned items (requires QA Lead role, PIN{' '}
                      <code className="font-mono font-bold">4829</code>, &
                      handwritten QA signature below)
                    </span>
                  </label>

                  {autoSignUnsignedOnExit && (
                    <div className="pt-1">
                      <SignaturePad
                        signerName={currentUser.name}
                        signerBadge={currentUser.badgeId}
                        value={signatureDataUrl}
                        onChange={setSignatureDataUrl}
                        height={105}
                        disabled={currentUser.role !== 'qa_lead'}
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                    Exit Gate Destination / Bay
                  </label>
                  <input
                    type="text"
                    value={targetDestination}
                    onChange={e => setTargetDestination(e.target.value)}
                    placeholder="Leave default or specify common exit destination..."
                    className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs font-mono text-[#32363A] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA] mb-1">
                    Gate Release Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Batch gate pass release remarks..."
                    className="w-full bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#455E77] rounded-[3px] px-2.5 py-1.5 text-xs text-[#32363A] dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-[#D9D9D9] dark:border-[#2E3742]">
            <span className="text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA]">
              Applies atomically to {selectedItems.length} selected NCM record
              {selectedItems.length > 1 ? 's' : ''}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#1C2228] hover:bg-[#F5F6F7] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] rounded-[3px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-4 py-1.5 text-xs font-bold font-mono rounded-[3px] flex items-center gap-1.5 shadow-2xs text-white ${
                  mode === 'move_to_exit'
                    ? 'bg-[#107E3E] hover:bg-[#0D6733]'
                    : 'bg-[#0A6ED1] hover:bg-[#0854A0]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {mode === 'move_to_exit'
                    ? `Confirm Move to Exit (${selectedItems.length})`
                    : mode === 'qa_signoff'
                    ? `Confirm Batch QA Sign-Off (${selectedItems.length})`
                    : `Apply Batch Status (${selectedItems.length})`}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

