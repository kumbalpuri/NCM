import React, { useState } from 'react';
import { useNcm } from '../../context/NcmContext';
import { 
  NcmItem, 
  InspectionRecord, 
  FinalDisposition, 
  DispositionType, 
  DefectCategory, 
  SeverityLevel 
} from '../../types/ncm';
import { 
  Users, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Send, 
  ShieldCheck, 
  Lock, 
  FileText, 
  Wrench, 
  Trash2, 
  RotateCcw, 
  Truck,
  Building,
  UserCheck
} from 'lucide-react';

interface CftWorkflowViewProps {
  selectedNcrId?: string;
  onNavigateToSignoff: (ncrId: string) => void;
  onNavigateToExit: () => void;
}

export const CftWorkflowView: React.FC<CftWorkflowViewProps> = ({
  selectedNcrId,
  onNavigateToSignoff,
  onNavigateToExit,
}) => {
  const { 
    items, 
    currentUser, 
    recordInspection, 
    addCftMessage, 
    updateFinalDispositionProposal, 
    getAgeingHours 
  } = useNcm();

  // Find currently active item
  const [activeId, setActiveId] = useState<string>(
    selectedNcrId || (items.length > 0 ? items[0].id : '')
  );

  const activeItem = items.find(i => i.id === activeId) || items[0];

  // QC Inspection Form State
  const [inspectionData, setInspectionData] = useState<{
    visualDefectConfirmed: boolean;
    measuredVariance: string;
    containmentAction: string;
    notes: string;
    defectCategory: DefectCategory;
    severity: SeverityLevel;
  }>({
    visualDefectConfirmed: true,
    measuredVariance: '',
    containmentAction: 'Quarantined current pallet; notified line supervisor.',
    notes: '',
    defectCategory: activeItem?.defectCategory || 'Dimensional Variance',
    severity: activeItem?.severity || 'Major',
  });

  // CFT Chat Message State
  const [chatMessage, setChatMessage] = useState('');
  const [proposedType, setProposedType] = useState<DispositionType | ''>('');

  // Disposition Builder State
  const [dispType, setDispType] = useState<DispositionType>(
    activeItem?.finalDisposition?.type || 'rework'
  );
  const [destination, setDestination] = useState(
    activeItem?.finalDisposition?.targetDestination || 'Rework Bay RW-02'
  );
  const [routingInstructions, setRoutingInstructions] = useState(
    activeItem?.finalDisposition?.routingInstructions || 'Follow standard rework procedure SOP-RW-04. Perform 100% re-inspection.'
  );
  const [estHours, setEstHours] = useState(activeItem?.finalDisposition?.estimatedHours || 1.0);
  const [estCost, setEstCost] = useState(activeItem?.finalDisposition?.estimatedCost || 95);
  const [requiresCapa8D, setRequiresCapa8D] = useState(
    activeItem?.finalDisposition?.requiresCapa8D ?? true
  );

  // Submit QC Inspection
  const handleQCSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    const record: InspectionRecord = {
      inspectedAt: new Date().toISOString(),
      inspectorName: `${currentUser.name} (${currentUser.roleTitle})`,
      inspectorBadge: currentUser.badgeId,
      visualDefectConfirmed: inspectionData.visualDefectConfirmed,
      measuredVariance: inspectionData.measuredVariance || 'Visual inspection criteria failed per drawing tolerances.',
      containmentAction: inspectionData.containmentAction,
      notes: inspectionData.notes || 'Defect verified. Escalating to CFT for disposition consensus.',
      defectCategory: inspectionData.defectCategory,
      severity: inspectionData.severity,
    };

    recordInspection(activeItem.id, record);
  };

  // Submit CFT Message
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || !activeItem) return;

    addCftMessage(
      activeItem.id, 
      chatMessage, 
      proposedType ? (proposedType as DispositionType) : undefined
    );
    setChatMessage('');
    setProposedType('');
  };

  // Submit Disposition Proposal to QA Lead
  const handleSaveDisposition = () => {
    if (!activeItem) return;

    const disposition: FinalDisposition = {
      type: dispType,
      targetDestination: destination,
      routingInstructions,
      estimatedHours: Number(estHours),
      estimatedCost: Number(estCost),
      requiresCapa8D,
      approvedByCft: true,
    };

    updateFinalDispositionProposal(activeItem.id, disposition);
  };

  if (!activeItem) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-slate-400">
        No NCM items found. Please scan an item to begin.
      </div>
    );
  }

  const hours = getAgeingHours(activeItem.quarantineTimestamp);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-400" />
            <span>Cross-Functional Team (CFT) Disposition Portal</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Immediate QC inspection, multi-department deliberation, and disposition resolution (Rework, Scrap, Return to Process).
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <span>Active User: <strong className="text-amber-400">{currentUser.name}</strong> ({currentUser.department})</span>
        </div>
      </div>

      {/* Main Grid: Left Queue / Right Active Item Resolution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: NCM Queue */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 pb-2 border-b border-slate-800">
            <span>QUARANTINE QUEUE</span>
            <span>{items.length} Items</span>
          </div>

          <div className="space-y-2 max-h-[750px] overflow-y-auto pr-1">
            {items.map(item => {
              const isSelected = item.id === activeItem.id;
              const itemHours = getAgeingHours(item.quarantineTimestamp);
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveId(item.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-all text-xs ${
                    isSelected
                      ? 'bg-slate-800 border-amber-400 shadow-sm'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-white">{item.serialNumber}</span>
                    <span className="text-[10px] text-slate-400">{item.id}</span>
                  </div>

                  <p className="font-medium text-slate-200 truncate mt-1">{item.partName}</p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 font-mono">
                    <span>{item.lineName.split(' ')[0]}</span>
                    <span className={`px-1.5 py-0.2 rounded font-semibold ${
                      itemHours > 24 ? 'text-red-400 bg-red-500/15' : 'text-amber-400 bg-amber-500/10'
                    }`}>
                      {itemHours.toFixed(1)}h dwell
                    </span>
                  </div>

                  {/* Status Indicator */}
                  <div className="mt-2 text-[10px] font-mono">
                    {item.status === 'inward_logged' && (
                      <span className="text-sky-400 font-semibold">● Inward Logged (QC Next)</span>
                    )}
                    {item.status === 'cft_in_review' && (
                      <span className="text-purple-400 font-semibold">● CFT Discussion Active</span>
                    )}
                    {item.status === 'pending_qa_signoff' && (
                      <span className="text-orange-400 font-bold animate-pulse">● Pending QA Sign-Off</span>
                    )}
                    {item.status === 'qa_approved' && (
                      <span className="text-emerald-400 font-bold">● QA Approved (Gate Pass Issued)</span>
                    )}
                    {item.status === 'cleared_and_issued' && (
                      <span className="text-slate-400">● Exited NCM Area</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Resolution Panel */}
        <div className="lg:col-span-8 space-y-6">
          {/* Top Bar for Selected Item */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-white font-mono">{activeItem.serialNumber}</span>
                  <span className="text-xs font-mono text-slate-400">({activeItem.id})</span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                    activeItem.severity === 'Critical' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {activeItem.severity}
                  </span>
                </div>
                <h2 className="text-base font-bold text-white mt-0.5">{activeItem.partName}</h2>
              </div>

              <div className="flex items-center gap-2">
                {activeItem.status === 'pending_qa_signoff' && (
                  <button
                    onClick={() => onNavigateToSignoff(activeItem.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg transition-colors font-mono"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Perform QA Sign-Off</span>
                  </button>
                )}
                {activeItem.status === 'qa_approved' && (
                  <button
                    onClick={onNavigateToExit}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg transition-colors font-mono"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Scan Exit Gate</span>
                  </button>
                )}
              </div>
            </div>

            {/* Part Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono text-slate-300">
              <div>
                <span className="text-slate-500 block text-[10px]">PART NUMBER</span>
                <span className="text-white font-semibold">{activeItem.partNumber}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">ORIGIN LINE</span>
                <span className="text-white font-semibold">{activeItem.lineName.split(' ')[0]}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">MANUFACTURING PLANT</span>
                <span className="text-white truncate block">{activeItem.plantName.split(':')[0]}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">QUARANTINE DWELL</span>
                <span className={`font-bold ${hours > 24 ? 'text-red-400' : 'text-amber-400'}`}>
                  {hours.toFixed(1)} Hours
                </span>
              </div>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs text-slate-300">
              <span className="text-slate-400 font-mono text-[11px] block">DEFECT DESCRIPTION:</span>
              <p className="mt-0.5">{activeItem.defectDescription}</p>
            </div>
          </div>

          {/* STAGE 1: QC INITIAL INSPECTION */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>1. Quality Control Inspection</span>
              </h3>
              {activeItem.inspection ? (
                <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Inspection Verified by {activeItem.inspection.inspectorBadge}
                </span>
              ) : (
                <span className="text-xs font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 animate-pulse">
                  Immediate QC Inspection Required
                </span>
              )}
            </div>

            {activeItem.inspection ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-slate-300 bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <div>
                    <span className="text-slate-500 block text-[10px]">INSPECTOR</span>
                    <span className="text-white font-medium">{activeItem.inspection.inspectorName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">MEASURED VARIANCE</span>
                    <span className="text-amber-400 font-bold">{activeItem.inspection.measuredVariance}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">TIMESTAMP</span>
                    <span className="text-slate-300">{new Date(activeItem.inspection.inspectedAt).toLocaleTimeString()}</span>
                  </div>
                </div>
                <p className="text-slate-300 italic bg-slate-950/60 p-2.5 rounded">
                  "{activeItem.inspection.notes}"
                </p>
              </div>
            ) : (
              /* Inspection Form for QC Team */
              <form onSubmit={handleQCSubmit} className="space-y-4 bg-slate-950 p-4 rounded-lg border border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1">Measured Variance / CMM or Gauge Value</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. +0.14mm runout or 12 MOhm breakdown"
                      value={inspectionData.measuredVariance}
                      onChange={e => setInspectionData({ ...inspectionData, measuredVariance: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1">Containment Action on Line</label>
                    <input
                      type="text"
                      required
                      value={inspectionData.containmentAction}
                      onChange={e => setInspectionData({ ...inspectionData, containmentAction: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">QC Defect Analysis Notes</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Enter detailed observation from optical comparator, micrometers, or electrical bench..."
                    value={inspectionData.notes}
                    onChange={e => setInspectionData({ ...inspectionData, notes: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold rounded-lg transition-colors font-mono"
                  >
                    Confirm QC Inspection & Open CFT Discussion →
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* STAGE 2: CROSS-FUNCTIONAL TEAM (CFT) DISCUSSION */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" />
                <span>2. CFT Collaborative Discussion Forum</span>
              </h3>
              <span className="text-xs font-mono text-slate-400">
                {activeItem.cftDiscussion.length} Department Notes
              </span>
            </div>

            {/* Message Thread */}
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {activeItem.cftDiscussion.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 font-mono">
                  No discussion entries yet. Manufacturing, R&D, and Quality team members can post proposals below.
                </div>
              ) : (
                activeItem.cftDiscussion.map(msg => (
                  <div 
                    key={msg.id}
                    className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between font-mono">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{msg.authorName}</span>
                        <span className="text-[10px] text-slate-400">({msg.department})</span>
                      </div>
                      <span className="text-[10px] text-slate-500">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <p className="text-slate-300 leading-relaxed font-sans">{msg.message}</p>

                    {msg.proposedDisposition && (
                      <div className="pt-1">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-semibold uppercase">
                          Recommended Disposition: {msg.proposedDisposition.replace(/_/g, ' ')}
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Message Composer */}
            <form onSubmit={handleSendMessage} className="pt-2 space-y-3 border-t border-slate-800">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder={`Comment as ${currentUser.name} (${currentUser.roleTitle})...`}
                  value={chatMessage}
                  onChange={e => setChatMessage(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
                <select
                  value={proposedType}
                  onChange={e => setProposedType(e.target.value as DispositionType | '')}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-300 focus:outline-none focus:border-amber-400"
                >
                  <option value="">Recommend Disposition...</option>
                  <option value="rework">Rework</option>
                  <option value="scrap">Scrap</option>
                  <option value="return_to_process">Return to Process (Concession)</option>
                  <option value="return_to_vendor">Return to Vendor (RMA)</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post</span>
                </button>
              </div>
            </form>
          </div>

          {/* STAGE 3: CFT FINAL DISPOSITION DECISION */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-amber-400" />
                  <span>3. Final Disposition Decision Proposal</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Consensus disposition to be routed to Quality Control for mandatory formal sign-off.
                </p>
              </div>

              {activeItem.finalDisposition?.approvedByCft && (
                <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  CFT Consensus Logged
                </span>
              )}
            </div>

            {/* Disposition Selector Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { type: 'rework', label: 'Rework', icon: Wrench, desc: 'Repair / Polish / Re-weld' },
                { type: 'scrap', label: 'Scrap', icon: Trash2, desc: 'Disposal & Material Loss' },
                { type: 'return_to_process', label: 'Concession / Use As-Is', icon: RotateCcw, desc: 'Engineering Waiver' },
                { type: 'return_to_vendor', label: 'Return to Vendor', icon: Truck, desc: 'Supplier RMA Claim' },
              ].map(card => {
                const Icon = card.icon;
                const isSelected = dispType === card.type;
                return (
                  <button
                    key={card.type}
                    type="button"
                    onClick={() => setDispType(card.type as DispositionType)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-400 text-white shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-2 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`} />
                    <div className="font-bold text-xs">{card.label}</div>
                    <div className="text-[10px] text-slate-500 leading-tight mt-0.5">{card.desc}</div>
                  </button>
                );
              })}
            </div>

            {/* Routing & Execution Parameters */}
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono text-slate-400 mb-1">Target Destination / Workstation</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                    placeholder="e.g. SMT Rework Cleanroom Bay 1 or Scrap Yard B"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">Est. Rework Hours</label>
                  <input
                    type="number"
                    step="0.1"
                    value={estHours}
                    onChange={e => setEstHours(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Routing & Work Instructions</label>
                <textarea
                  rows={2}
                  value={routingInstructions}
                  onChange={e => setRoutingInstructions(e.target.value)}
                  placeholder="Detail exact handling, tools, torque specs, or re-test parameters..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={requiresCapa8D}
                    onChange={e => setRequiresCapa8D(e.target.checked)}
                    className="rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-amber-400"
                  />
                  <span>Trigger Corrective Action (CAPA / 8D Investigation)</span>
                </label>

                <button
                  type="button"
                  onClick={handleSaveDisposition}
                  className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg transition-colors font-mono"
                >
                  Submit Proposal to Quality Lead for Sign-Off →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
