import React, { useState } from 'react';
import { useNcm } from '../../context/NcmContext';
import { USER_PROFILES } from '../../data/mockData';
import {
  Bell,
  Volume2,
  VolumeX,
  QrCode,
  ChevronDown,
  Factory,
  Sun,
  Moon,
  Terminal,
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  openNotificationDrawer: () => void;
  openQuickScanModal: () => void;
}

const SAP_TCODES: {
  tcode: string;
  tab: string;
  title: string;
}[] = [
  { tcode: 'QM11', tab: 'dashboard', title: 'QM11 · Display NCM Register (ALV)' },
  { tcode: 'MM03', tab: 'material_master', title: 'MM03 · Display Material Master' },
  { tcode: 'QM01', tab: 'inward_scanner', title: 'QM01 · Create NCM Notification (Scan)' },
  { tcode: 'QM02', tab: 'cft_workflow', title: 'QM02 · Change Notification / CFT' },
  { tcode: 'QA11', tab: 'qa_signoff', title: 'QA11 · Record Usage Decision (QA Sign-Off)' },
  { tcode: 'MIGO', tab: 'exit_gate', title: 'MIGO · Goods Issue / NCM Exit Gate' },
  { tcode: 'QM15', tab: 'documentation', title: 'QM15 · Audit & 8D Compliance Reports' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  openNotificationDrawer,
}) => {
  const {
    theme,
    toggleTheme,
    currentUser,
    setCurrentUser,
    unreadNotificationsCount,
    soundEnabled,
    toggleSound,
    plants,
    minifactories,
    selectedLineId,
    setSelectedLineId,
  } = useNcm();

  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [tcodeInput, setTcodeInput] = useState('');

  const mainFactory = plants[0];
  const activeTcodeObj =
    SAP_TCODES.find(t => t.tab === currentTab) || SAP_TCODES[0];

  const handleTcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tcodeInput.trim().toUpperCase().replace(/^\/N/, '');
    if (!cleaned) return;
    const found = SAP_TCODES.find(
      t =>
        t.tcode === cleaned ||
        t.tab.toUpperCase() === cleaned ||
        t.title.toUpperCase().includes(cleaned)
    );
    if (found) {
      setCurrentTab(found.tab);
      setTcodeInput('');
    }
  };

  return (
    <header className="print:hidden sticky top-0 z-30 h-11 bg-[#354A5F] dark:bg-[#1D2D3E] text-white border-b border-[#283848] dark:border-[#2E3B4E] px-3 sm:px-5 flex items-center justify-between gap-3 select-none shadow-2xs">
      {/* Left: SAP Shell Brand + T-Code Command Field + Plant/Work Center Selector */}
      <div className="flex items-center gap-2.5 min-w-0 text-xs">
        {/* SAP Logo Badge & System Header */}
        <button
          type="button"
          onClick={() => setCurrentTab('dashboard')}
          className="flex items-center gap-2 shrink-0 hover:opacity-90 transition-opacity"
          title="Return to SAP QM11 NCM Register"
        >
          <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0A6ED1] text-white font-bold tracking-wider text-[11px] font-sans shadow-2xs">
            SAP
          </span>
          <span className="font-semibold text-white tracking-tight hidden sm:inline whitespace-nowrap">
            S/4HANA Manufacturing QM
          </span>
        </button>

        <span className="text-white/30 hidden sm:inline">|</span>

        {/* SAP Transaction Code (T-Code) Command Field & Selector */}
        <form
          onSubmit={handleTcodeSubmit}
          className="hidden md:flex items-center bg-[#283848] dark:bg-[#14202D] border border-[#455E77] rounded-[3px] overflow-hidden"
        >
          <div className="px-1.5 py-1 text-[10px] font-mono text-[#A9B4BE] flex items-center gap-1 border-r border-[#455E77]">
            <Terminal className="w-3 h-3 text-[#4DB1FF]" />
            <span>{activeTcodeObj.tcode}</span>
          </div>
          <input
            type="text"
            value={tcodeInput}
            onChange={e => setTcodeInput(e.target.value)}
            placeholder="/nQM11, /nMM03, /nQA11..."
            aria-label="SAP Transaction Code Command Field"
            className="bg-transparent px-2 py-0.5 text-[11px] font-mono text-white placeholder-[#89919A] focus:outline-none w-36"
          />
          <select
            value={currentTab}
            onChange={e => setCurrentTab(e.target.value)}
            aria-label="Select SAP Transaction"
            className="bg-[#2C3E50] text-white text-[11px] font-mono px-1.5 py-0.5 border-l border-[#455E77] focus:outline-none cursor-pointer"
          >
            {SAP_TCODES.map(tc => (
              <option key={tc.tcode} value={tc.tab}>
                {tc.title}
              </option>
            ))}
          </select>
        </form>

        <span className="text-white/30 hidden lg:inline">|</span>

        {/* Plant 1000 & Minifactory Work Center Selector */}
        <div className="flex items-center gap-1.5">
          <Factory className="w-3.5 h-3.5 text-[#4DB1FF] shrink-0" />
          <span className="hidden xl:inline text-[11px] text-[#D5DADD] font-mono whitespace-nowrap">
            Plant 1000 ({mainFactory?.code || 'FAC-01'}):
          </span>
          <select
            value={selectedLineId}
            onChange={e => setSelectedLineId(e.target.value)}
            aria-label="Filter by Minifactory Work Center"
            className="bg-[#283848] dark:bg-[#14202D] border border-[#455E77] hover:border-[#6BB5FF] rounded-[3px] px-2 py-0.5 text-xs font-mono text-white focus:outline-none focus:border-[#4DB1FF] transition-colors"
          >
            <option value="all">All Work Centers (MF-01 – MF-06)</option>
            {minifactories.map(line => (
              <option key={line.id} value={line.id}>
                {line.name} ({line.currentCycleRate})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: SAP Shell Bar Utilities, User Profile & Primary T-Code Action */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* SAP Quartz Light / Dark Mode Switch */}
        <button
          type="button"
          onClick={toggleTheme}
          title={
            theme === 'dark'
              ? 'Switch to SAP Quartz Light Theme'
              : 'Switch to SAP Quartz Dark Theme'
          }
          className="flex items-center gap-1.5 px-2 py-1 bg-[#283848] hover:bg-[#3E566E] border border-[#455E77] rounded-[3px] text-[11px] font-mono text-white transition-colors whitespace-nowrap"
          aria-label="Toggle SAP Quartz Light or Dark theme"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[#F58B00]" />
              <span className="hidden sm:inline">SAP Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span className="hidden sm:inline">SAP Dark</span>
            </>
          )}
        </button>

        {/* Audio Toggle */}
        <button
          type="button"
          onClick={toggleSound}
          title={soundEnabled ? 'SAP System Audio Enabled' : 'SAP System Audio Muted'}
          className="p-1.5 text-[#D5DADD] hover:text-white hover:bg-[#283848] rounded-[3px] transition-colors"
          aria-label="Toggle sound alerts"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[#4DB1FF]" />
          ) : (
            <VolumeX className="w-4 h-4 text-[#89919A]" />
          )}
        </button>

        {/* SAP Notification Center Bell */}
        <button
          type="button"
          onClick={openNotificationDrawer}
          className="relative p-1.5 text-[#D5DADD] hover:text-white hover:bg-[#283848] rounded-[3px] transition-colors"
          aria-label="View SAP notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-[2px] bg-[#BB0000] text-[10px] font-bold text-white font-mono tabular-nums">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* SAP User Role Switcher (SU01 / RBAC) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-[#283848] hover:bg-[#3E566E] border border-[#455E77] rounded-[3px] text-xs text-white transition-colors whitespace-nowrap"
          >
            <span className="font-mono text-[10px] font-bold text-[#4DB1FF]">
              {currentUser.badgeId}
            </span>
            <span className="hidden sm:inline font-medium text-white">
              {currentUser.name}
            </span>
            <span className="hidden lg:inline text-[11px] text-[#A9B4BE]">
              ({currentUser.roleTitle})
            </span>
            <ChevronDown className="w-3 h-3 text-[#A9B4BE]" />
          </button>

          {roleMenuOpen && (
            <div className="absolute right-0 mt-1 w-72 bg-white dark:bg-[#1C2228] border border-[#89919A] dark:border-[#2E3742] rounded-[3px] shadow-xl py-1 z-50 text-[#32363A] dark:text-[#EAECEE]">
              <div className="px-3 py-1.5 bg-[#F2F2F2] dark:bg-[#232B32] border-b border-[#D9D9D9] dark:border-[#2E3742] text-[11px] font-mono text-[#6A6D70] dark:text-[#9AA2AA]">
                SAP User Authorization Profile (SU01)
              </div>
              {USER_PROFILES.map(user => {
                const isSelected = user.id === currentUser.id;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      setCurrentUser(user);
                      setRoleMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between gap-2 hover:bg-[#E5F0FA] dark:hover:bg-[#0A6ED1]/20 transition-colors ${
                      isSelected
                        ? 'bg-[#E5F0FA] dark:bg-[#0A6ED1]/25 text-[#0A6ED1] dark:text-[#4DB1FF] font-semibold border-l-2 border-[#0A6ED1]'
                        : 'text-[#32363A] dark:text-[#EAECEE]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{user.name}</div>
                      <div className="text-[10px] text-[#6A6D70] dark:text-[#9AA2AA] truncate">
                        {user.roleTitle} · {user.department}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-[#0A6ED1] dark:text-[#4DB1FF] shrink-0">
                      {user.badgeId}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* SAP Emphasized Action Button: QM01 Create Notification */}
        <button
          type="button"
          onClick={() => setCurrentTab('inward_scanner')}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-[#0A6ED1] hover:bg-[#0854A0] border border-[#0A6ED1] rounded-[3px] transition-colors whitespace-nowrap shrink-0 shadow-2xs"
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>QM01 · Scan Inward</span>
        </button>
      </div>
    </header>
  );
};
