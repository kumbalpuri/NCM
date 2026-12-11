import React, { useState } from 'react';
import { useNcm } from '../../context/NcmContext';
import { CategoryAgeingThreshold, ProductCategory, UserRole } from '../../types/ncm';
import { USER_PROFILES } from '../../data/mockData';
import { 
  Sliders, 
  X, 
  ShieldCheck, 
  Lock, 
  Bell, 
  AlertTriangle, 
  Clock, 
  Check, 
  RotateCcw, 
  Sparkles,
  Info,
  CheckCircle2
} from 'lucide-react';

interface CategoryThresholdSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CategoryThresholdSettingsModal: React.FC<CategoryThresholdSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { 
    categoryThresholds, 
    updateCategoryThreshold, 
    resetCategoryThresholds,
    currentUser, 
    setCurrentUser,
    items,
    getAgeingHours
  } = useNcm();

  const isQualityManager = currentUser.role === 'qa_lead' || currentUser.role === 'plant_manager';
  const qaProfile = USER_PROFILES.find(u => u.role === 'qa_lead') || USER_PROFILES[0];

  // Local draft state for editing
  const [drafts, setDrafts] = useState<CategoryAgeingThreshold[]>(categoryThresholds);
  const [activeTab, setActiveTab] = useState<ProductCategory>(categoryThresholds[0]?.categoryId || 'Power Electronics & Inverters');
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync draft when opened or categoryThresholds change
  React.useEffect(() => {
    setDrafts(categoryThresholds);
  }, [categoryThresholds, isOpen]);

  if (!isOpen) return null;

  const currentDraft = drafts.find(d => d.categoryId === activeTab) || drafts[0];

  const handleFieldChange = (field: keyof CategoryAgeingThreshold, val: unknown) => {
    setDrafts(prev => prev.map(t => {
      if (t.categoryId === activeTab) {
        return { ...t, [field]: val };
      }
      return t;
    }));
    setSaveSuccessMessage(null);
    setErrorMessage(null);
  };

  const handleSaveActive = () => {
    if (!currentDraft) return;
    const res = updateCategoryThreshold(currentDraft);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to update threshold');
    } else {
      setSaveSuccessMessage(`Ageing SLA thresholds for "${currentDraft.categoryName}" saved successfully.`);
      setTimeout(() => setSaveSuccessMessage(null), 3000);
    }
  };

  const handleApplyPreset = (preset: 'fast_track' | 'standard' | 'high_value') => {
    let warning = 16;
    let critical = 32;
    if (preset === 'fast_track') {
      warning = 8;
      critical = 16;
    } else if (preset === 'high_value') {
      warning = 6;
      critical = 12;
    }

    setDrafts(prev => prev.map(t => ({
      ...t,
      warningHours: warning,
      criticalHours: critical,
      autoAlertEnabled: true,
    })));

    // Save all drafts if QA
    if (isQualityManager) {
      drafts.forEach(d => {
        updateCategoryThreshold({
          ...d,
          warningHours: warning,
          criticalHours: critical,
          autoAlertEnabled: true,
        });
      });
      setSaveSuccessMessage(`Applied ${preset.replace('_', ' ').toUpperCase()} preset across all product categories.`);
      setTimeout(() => setSaveSuccessMessage(null), 3000);
    }
  };

  const handleResetDefaults = () => {
    resetCategoryThresholds();
    setSaveSuccessMessage('Reset all category thresholds to factory default SLAs.');
    setTimeout(() => setSaveSuccessMessage(null), 3000);
  };

  // Compute live impact: how many items currently breach this category's draft thresholds
  const categoryActiveItems = items.filter(
    i => i.productCategory === activeTab && i.status !== 'cleared_and_issued'
  );

  const breachingCriticalCount = categoryActiveItems.filter(
    i => getAgeingHours(i.quarantineTimestamp) >= (currentDraft?.criticalHours || 24)
  ).length;

  const breachingWarningCount = categoryActiveItems.filter(
    i => {
      const h = getAgeingHours(i.quarantineTimestamp);
      return h >= (currentDraft?.warningHours || 12) && h < (currentDraft?.criticalHours || 24);
    }
  ).length;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Category Ageing Threshold Settings</span>
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                  Quality Manager Only
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure custom warning and critical dwell limits to trigger visual alerts in the NotificationDrawer.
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

        {/* Role Access Banner if non-QA */}
        {!isQualityManager && (
          <div className="bg-amber-500/10 border-b border-amber-500/30 px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-amber-300">
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Active role <strong>{currentUser.name} ({currentUser.roleTitle})</strong> is in view-only mode. Quality Manager credentials required to edit thresholds.
              </span>
            </div>
            <button
              onClick={() => setCurrentUser(qaProfile)}
              className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded transition-colors whitespace-nowrap shadow-sm font-mono"
            >
              Authenticate as QA Lead
            </button>
          </div>
        )}

        {/* Quick Presets Strip */}
        <div className="bg-slate-950 px-6 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-400 font-mono text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Industrial SLA Presets:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleApplyPreset('fast_track')}
              disabled={!isQualityManager}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 rounded text-xs transition-colors"
            >
              Automotive Fast-Track (8h / 16h)
            </button>
            <button
              onClick={() => handleApplyPreset('high_value')}
              disabled={!isQualityManager}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 rounded text-xs transition-colors"
            >
              High-Value Fast SLA (6h / 12h)
            </button>
            <button
              onClick={() => handleApplyPreset('standard')}
              disabled={!isQualityManager}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 rounded text-xs transition-colors"
            >
              Standard Lean (16h / 32h)
            </button>
            <button
              onClick={handleResetDefaults}
              disabled={!isQualityManager}
              title="Reset to factory defaults"
              className="p-1 text-slate-400 hover:text-white rounded disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Content Body: Category Selector & Form */}
        <div className="p-6 space-y-6">
          {/* Category Tabs */}
          <div className="flex overflow-x-auto gap-2 pb-2 border-b border-slate-800">
            {drafts.map(t => {
              const isSelected = t.categoryId === activeTab;
              const count = items.filter(
                i => i.productCategory === t.categoryId && i.status !== 'cleared_and_issued'
              ).length;
              return (
                <button
                  key={t.categoryId}
                  onClick={() => {
                    setActiveTab(t.categoryId);
                    setSaveSuccessMessage(null);
                    setErrorMessage(null);
                  }}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap flex items-center gap-2 ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 shadow-md font-bold'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <span>{t.categoryName}</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                    isSelected ? 'bg-slate-950 text-amber-400' : 'bg-slate-900 text-slate-400'
                  }`}>
                    {count} held
                  </span>
                </button>
              );
            })}
          </div>

          {currentDraft && (
            <div className="space-y-6">
              {/* Category Scope Description */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-white block mb-0.5">{currentDraft.categoryName}</span>
                  <p className="text-slate-400">{currentDraft.description}</p>
                </div>
              </div>

              {/* Threshold Sliders and Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Warning Threshold Card */}
                <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Warning Threshold</span>
                    </span>
                    <span className="text-lg font-bold font-mono text-amber-400">
                      {currentDraft.warningHours} Hours
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Triggers high-priority warning badge and notification when quarantined parts approach SLA risk.
                  </p>

                  <input
                    type="range"
                    min="1"
                    max="48"
                    step="1"
                    disabled={!isQualityManager}
                    value={currentDraft.warningHours}
                    onChange={e => handleFieldChange('warningHours', parseInt(e.target.value, 10))}
                    className="w-full accent-amber-400 bg-slate-800 cursor-pointer disabled:opacity-50"
                  />

                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>1 Hour</span>
                    <span>24 Hours</span>
                    <span>48 Hours</span>
                  </div>
                </div>

                {/* Critical Threshold Card */}
                <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Critical SLA Threshold</span>
                    </span>
                    <span className="text-lg font-bold font-mono text-red-400">
                      {currentDraft.criticalHours} Hours
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Triggers critical stagnation alarm and dispatches immediate notification to CFT deciders.
                  </p>

                  <input
                    type="range"
                    min="2"
                    max="72"
                    step="1"
                    disabled={!isQualityManager}
                    value={currentDraft.criticalHours}
                    onChange={e => handleFieldChange('criticalHours', parseInt(e.target.value, 10))}
                    className="w-full accent-red-500 bg-slate-800 cursor-pointer disabled:opacity-50"
                  />

                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>2 Hours</span>
                    <span>36 Hours</span>
                    <span>72 Hours</span>
                  </div>
                </div>
              </div>

              {/* Notification Drawer Dispatch Options */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!isQualityManager}
                      checked={currentDraft.autoAlertEnabled}
                      onChange={e => handleFieldChange('autoAlertEnabled', e.target.checked)}
                      className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-amber-400"
                    />
                    <div>
                      <span className="text-xs font-bold text-white block">
                        Auto-Dispatch Visual Alerts to NotificationDrawer
                      </span>
                      <span className="text-[11px] text-slate-400 block">
                        Generates visual alert banners with immediate "Inspect & Review" buttons upon threshold breach.
                      </span>
                    </div>
                  </label>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 font-mono text-[11px]">Target Role:</span>
                    <select
                      disabled={!isQualityManager}
                      value={currentDraft.targetRole}
                      onChange={e => handleFieldChange('targetRole', e.target.value as UserRole | 'all')}
                      className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-amber-400"
                    >
                      <option value="qa_lead">Quality Lead & Managers</option>
                      <option value="all">All CFT Departments</option>
                      <option value="plant_manager">Plant Operations Director</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Real-Time Live SLA Impact Indicator */}
              <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <span className="font-bold text-white block">
                      Active Inventory Impact for {currentDraft.categoryName}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {categoryActiveItems.length} active parts in holding pen · {breachingWarningCount} in warning (&gt;={currentDraft.warningHours}h) · {breachingCriticalCount} critical SLA breaches (&gt;={currentDraft.criticalHours}h)
                    </span>
                  </div>
                </div>

                {breachingCriticalCount > 0 && (
                  <span className="bg-red-500/20 text-red-400 border border-red-500/30 px-2.5 py-1 rounded font-mono font-bold text-xs whitespace-nowrap">
                    {breachingCriticalCount} Will Trigger Alert
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Feedback Toasts */}
          {saveSuccessMessage && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center gap-2 font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{saveSuccessMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-300 flex items-center gap-2 font-mono">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 rounded-lg transition-colors"
          >
            Close Panel
          </button>

          <button
            onClick={handleSaveActive}
            disabled={!isQualityManager}
            className="flex items-center gap-2 px-5 py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-md font-mono"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save Custom SLA Thresholds</span>
          </button>
        </div>
      </div>
    </div>
  );
};
