import React, { useState } from 'react';
import { useNcm } from '../../context/NcmContext';
import {
  Table2,
  QrCode,
  Users,
  ShieldCheck,
  LogOut,
  FileText,
  Factory,
  Pin,
  PinOff,
  ChevronRight,
  Layers,
  Database,
  Sun,
  Moon,
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab }) => {
  const {
    theme,
    toggleTheme,
    items,
    plants,
    minifactories,
    materialMaster,
    selectedLineId,
    setSelectedLineId,
  } = useNcm();

  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const isExpanded = isPinned || isHovered;
  const mainFactory = plants[0];

  const activeItems = items.filter(i => i.status !== 'cleared_and_issued');
  const pendingSignOffCount = items.filter(
    i => i.status === 'pending_qa_signoff'
  ).length;
  const readyForExitCount = items.filter(i => i.status === 'qa_approved').length;

  const navItems = [
    {
      id: 'dashboard',
      tcode: 'QM11',
      label: 'NCM Register (ALV)',
      icon: Table2,
      count: activeItems.length,
    },
    {
      id: 'material_master',
      tcode: 'MM03',
      label: 'Material Master',
      icon: Database,
      count: materialMaster.length,
    },
    {
      id: 'inward_scanner',
      tcode: 'QM01',
      label: 'Create NCM Scan',
      icon: QrCode,
    },
    {
      id: 'cft_workflow',
      tcode: 'QM02',
      label: 'CFT Disposition',
      icon: Users,
      count: items.filter(
        i => i.status === 'cft_in_review' || i.status === 'inspection_active'
      ).length,
    },
    {
      id: 'qa_signoff',
      tcode: 'QA11',
      label: 'Usage Decision (QA)',
      icon: ShieldCheck,
      count: pendingSignOffCount,
      alert: pendingSignOffCount > 0,
    },
    {
      id: 'exit_gate',
      tcode: 'MIGO',
      label: 'Goods Issue / Exit',
      icon: LogOut,
      count: readyForExitCount,
    },
    {
      id: 'documentation',
      tcode: 'QM15',
      label: 'Audit & 8D Reports',
      icon: FileText,
    },
  ];

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`print:hidden sticky top-0 h-screen z-40 bg-white dark:bg-[#1C2228] border-r border-[#D9D9D9] dark:border-[#2E3742] flex flex-col justify-between shrink-0 select-none transition-all duration-150 ease-out ${
        isExpanded ? 'w-60' : 'w-14'
      }`}
    >
      {/* Top Section: SAP Fiori Launchpad Side Header + Transactions */}
      <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {/* Top Brand Band (Matches 44px SAP Shell Bar) */}
        <div className="h-11 px-3 bg-[#354A5F] dark:bg-[#1D2D3E] border-b border-[#283848] dark:border-[#2E3B4E] flex items-center justify-between gap-2 shrink-0 text-white">
          <button
            type="button"
            onClick={() => setCurrentTab('dashboard')}
            className="flex items-center gap-2 min-w-0 text-left focus:outline-none"
          >
            <div className="w-7 h-7 rounded-[2px] bg-[#0A6ED1] text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
              QM
            </div>
            {isExpanded && (
              <div className="min-w-0">
                <div className="text-xs font-bold tracking-tight text-white truncate">
                  SAP QM-NCM
                </div>
                <div className="text-[10px] font-mono text-[#A9B4BE] truncate">
                  Plant 1000 · {mainFactory?.code || 'FAC-01'}
                </div>
              </div>
            )}
          </button>

          {isExpanded && (
            <button
              type="button"
              onClick={() => setIsPinned(!isPinned)}
              title={
                isPinned
                  ? 'Unpin SAP Side Navigation (auto-collapse)'
                  : 'Pin SAP Side Navigation open'
              }
              className={`p-1 rounded-[2px] transition-colors shrink-0 ${
                isPinned
                  ? 'text-[#4DB1FF] bg-[#283848]'
                  : 'text-[#A9B4BE] hover:text-white hover:bg-[#283848]'
              }`}
            >
              {isPinned ? (
                <Pin className="w-3.5 h-3.5" />
              ) : (
                <PinOff className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

        {/* SAP Transaction Navigation Links */}
        <div className="p-1.5 space-y-0.5">
          {isExpanded && (
            <div className="px-2 py-1 text-[10px] font-mono font-semibold text-[#6A6D70] dark:text-[#9AA2AA] border-b border-[#E5E5E5] dark:border-[#2E3742] mb-1">
              SAP QM Transactions
            </div>
          )}
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentTab(item.id)}
                title={!isExpanded ? `${item.tcode} · ${item.label}` : undefined}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[3px] text-xs transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E5F0FA] dark:bg-[#0A6ED1]/25 text-[#0A6ED1] dark:text-[#4DB1FF] font-semibold border border-[#0A6ED1]/35'
                    : 'text-[#32363A] dark:text-[#EAECEE] hover:bg-[#F5F6F7] dark:hover:bg-[#232B32] border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? 'text-[#0A6ED1] dark:text-[#4DB1FF]'
                        : 'text-[#6A6D70] dark:text-[#9AA2AA]'
                    }`}
                  />
                  {isExpanded && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[10px] font-bold text-[#0A6ED1] dark:text-[#4DB1FF] shrink-0">
                        {item.tcode}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </div>
                  )}
                </div>

                {isExpanded && item.count !== undefined && item.count > 0 && (
                  <span
                    className={`font-mono text-[10px] tabular-nums shrink-0 ${
                      item.alert
                        ? 'text-[#E9730C] dark:text-[#F58B00] font-bold'
                        : 'text-[#6A6D70] dark:text-[#9AA2AA]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Work Centers (Minifactories MF-01 to MF-06) under Plant 1000 */}
        <div className="mt-1 pt-1.5 border-t border-[#D9D9D9] dark:border-[#2E3742] p-1.5 space-y-0.5">
          {isExpanded ? (
            <div className="px-2 py-1 flex items-center justify-between text-[10px] font-mono font-semibold text-[#6A6D70] dark:text-[#9AA2AA]">
              <span>Work Centers (6)</span>
              <span>Plant 1000</span>
            </div>
          ) : (
            <div
              className="flex justify-center py-1 text-[#6A6D70]"
              title="Work Centers / Minifactories"
            >
              <Factory className="w-3.5 h-3.5" />
            </div>
          )}

          {/* All Work Centers */}
          <button
            type="button"
            onClick={() => setSelectedLineId('all')}
            title={!isExpanded ? 'All Work Centers (MF-01 – MF-06)' : undefined}
            className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[3px] text-xs transition-colors whitespace-nowrap ${
              selectedLineId === 'all'
                ? 'bg-[#E5F0FA] dark:bg-[#0A6ED1]/25 text-[#0A6ED1] dark:text-[#4DB1FF] font-semibold border border-[#0A6ED1]/35'
                : 'text-[#32363A] dark:text-[#EAECEE] hover:bg-[#F5F6F7] dark:hover:bg-[#232B32] border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Layers className="w-3.5 h-3.5 shrink-0 text-[#6A6D70]" />
              {isExpanded && <span className="truncate">All Work Centers</span>}
            </div>
            {isExpanded && (
              <span className="font-mono text-[10px] tabular-nums text-[#6A6D70] dark:text-[#9AA2AA]">
                {activeItems.length}
              </span>
            )}
          </button>

          {/* Individual Work Centers MF-01 to MF-06 */}
          {minifactories.map(line => {
            const lineActiveCount = activeItems.filter(
              i => i.lineId === line.id
            ).length;
            const isSelected = selectedLineId === line.id;

            return (
              <button
                key={line.id}
                type="button"
                onClick={() => setSelectedLineId(isSelected ? 'all' : line.id)}
                title={
                  !isExpanded
                    ? `${line.name} (${lineActiveCount} active)`
                    : line.name
                }
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[3px] text-xs transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#E5F0FA] dark:bg-[#0A6ED1]/25 text-[#0A6ED1] dark:text-[#4DB1FF] font-semibold border border-[#0A6ED1]/35'
                    : 'text-[#32363A] dark:text-[#EAECEE] hover:bg-[#F5F6F7] dark:hover:bg-[#232B32] border border-transparent'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`font-mono text-[10px] font-bold shrink-0 ${
                      isSelected
                        ? 'text-[#0A6ED1] dark:text-[#4DB1FF]'
                        : 'text-[#6A6D70] dark:text-[#9AA2AA]'
                    }`}
                  >
                    {line.code}
                  </span>
                  {isExpanded && (
                    <span className="truncate text-[11px]">
                      {line.name.replace(`${line.code} `, '')}
                    </span>
                  )}
                </div>

                {isExpanded && (
                  <span
                    className={`font-mono text-[10px] tabular-nums shrink-0 ${
                      lineActiveCount > 0
                        ? 'text-[#32363A] dark:text-[#EAECEE] font-semibold'
                        : 'text-[#89919A]'
                    }`}
                  >
                    {lineActiveCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom SAP Theme Switcher & Collapse Control */}
      <div className="p-1.5 border-t border-[#D9D9D9] dark:border-[#2E3742] bg-[#F2F2F2] dark:bg-[#232B32] space-y-1 shrink-0">
        <button
          type="button"
          onClick={toggleTheme}
          title={
            theme === 'dark'
              ? 'Switch to SAP Quartz Light'
              : 'Switch to SAP Quartz Dark'
          }
          className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[3px] text-[11px] font-mono text-[#32363A] dark:text-[#EAECEE] hover:bg-[#E5F0FA] dark:hover:bg-[#0A6ED1]/20 transition-colors whitespace-nowrap"
        >
          <div className="flex items-center gap-2 min-w-0">
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 shrink-0 text-[#F58B00]" />
            ) : (
              <Moon className="w-3.5 h-3.5 shrink-0 text-[#0A6ED1]" />
            )}
            {isExpanded && (
              <span className="truncate">
                {theme === 'dark' ? 'SAP Quartz Light' : 'SAP Quartz Dark'}
              </span>
            )}
          </div>
          {isExpanded && (
            <span className="text-[10px] text-[#6A6D70] dark:text-[#9AA2AA] uppercase">
              {theme}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setIsPinned(!isPinned)}
          className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[3px] text-[11px] font-mono text-[#32363A] dark:text-[#EAECEE] hover:bg-[#E5F0FA] dark:hover:bg-[#0A6ED1]/20 transition-colors whitespace-nowrap"
          title={
            isPinned
              ? 'Sidebar Pinned (Click for Auto-Collapse)'
              : 'Auto-Collapse Active (Click to Pin)'
          }
        >
          <div className="flex items-center gap-2 min-w-0">
            <ChevronRight
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                isExpanded ? 'rotate-180 text-[#0A6ED1]' : 'text-[#6A6D70]'
              }`}
            />
            {isExpanded && (
              <span className="truncate">
                {isPinned ? 'Pinned Open' : 'Auto-Collapse'}
              </span>
            )}
          </div>
          {isExpanded && (
            <span className="text-[10px] text-[#6A6D70] dark:text-[#9AA2AA]">
              {isPinned ? 'PIN' : 'AUTO'}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};
