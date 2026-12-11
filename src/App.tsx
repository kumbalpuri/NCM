import React, { useState } from 'react';
import { NcmProvider } from './context/NcmContext';
import { Sidebar } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { AgeingDashboardView } from './components/dashboard/AgeingDashboardView';
import { MaterialMasterView } from './components/master/MaterialMasterView';
import { InwardScannerView } from './components/scanner/InwardScannerView';
import { ExitGateScannerView } from './components/scanner/ExitGateScannerView';
import { CftWorkflowView } from './components/workflow/CftWorkflowView';
import { QualitySignOffView } from './components/workflow/QualitySignOffView';
import { AutomatedDocumentationView } from './components/reports/AutomatedDocumentationView';
import { NotificationDrawer } from './components/notifications/NotificationDrawer';

function AppContent() {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [selectedWorkflowNcrId, setSelectedWorkflowNcrId] = useState<string | undefined>(undefined);
  const [selectedSignoffNcrId, setSelectedSignoffNcrId] = useState<string | undefined>(undefined);
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState(false);

  const navigateToWorkflow = (ncrId: string) => {
    setSelectedWorkflowNcrId(ncrId);
    setCurrentTab('cft_workflow');
  };

  const navigateToSignoff = (ncrId: string) => {
    setSelectedSignoffNcrId(ncrId);
    setCurrentTab('qa_signoff');
  };

  const navigateToExit = () => {
    setCurrentTab('exit_gate');
  };

  const navigateToScanner = () => {
    setCurrentTab('inward_scanner');
  };

  return (
    <div className="min-h-screen bg-[#F5F6F7] dark:bg-[#12171C] text-[#32363A] dark:text-[#EAECEE] flex font-sans selection:bg-[#0A6ED1] selection:text-white transition-colors">
      {/* Left Auto-Collapsible SAP Side Navigation */}
      <Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} />

      {/* Right SAP Launchpad / Object Page Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* SAP Fiori Shell Bar */}
        <Navbar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          openNotificationDrawer={() => setIsNotifDrawerOpen(true)}
          openQuickScanModal={navigateToScanner}
        />

        {/* Main Content Viewport */}
        <main className="flex-1 pb-10">
          {currentTab === 'dashboard' && (
            <AgeingDashboardView
              onNavigateToWorkflow={navigateToWorkflow}
              onNavigateToSignoff={navigateToSignoff}
              onNavigateToExit={navigateToExit}
              onNavigateToScanner={navigateToScanner}
            />
          )}

          {currentTab === 'material_master' && (
            <MaterialMasterView
              onSelectForScan={() => {
                setCurrentTab('inward_scanner');
              }}
            />
          )}

          {currentTab === 'inward_scanner' && (
            <InwardScannerView onNavigateToWorkflow={navigateToWorkflow} />
          )}

          {currentTab === 'cft_workflow' && (
            <CftWorkflowView
              selectedNcrId={selectedWorkflowNcrId}
              onNavigateToSignoff={navigateToSignoff}
              onNavigateToExit={navigateToExit}
            />
          )}

          {currentTab === 'qa_signoff' && (
            <QualitySignOffView
              preselectedNcrId={selectedSignoffNcrId}
              onNavigateToExit={navigateToExit}
              onNavigateToWorkflow={navigateToWorkflow}
            />
          )}

          {currentTab === 'exit_gate' && (
            <ExitGateScannerView
              onNavigateToSignoff={navigateToSignoff}
              onNavigateToWorkflow={navigateToWorkflow}
            />
          )}

          {currentTab === 'documentation' && (
            <AutomatedDocumentationView />
          )}
        </main>

        {/* Standard SAP Status Bar Footer */}
        <footer className="print:hidden border-t border-[#D9D9D9] dark:border-[#2E3742] bg-[#EDEFF0] dark:bg-[#1C2228] py-1.5 px-4 text-[11px] text-[#6A6D70] dark:text-[#9AA2AA] font-mono flex flex-wrap items-center justify-between gap-2">
          <div>
            SAP S/4HANA QM · Plant 1000 (Vortex Central Manufacturing Facility · FAC-01) · Storage Loc: NCM1 · Work Centers: MF-01 – MF-06
          </div>
          <div>
            Client 100 · IATF 16949 / ISO 9001 Quality Notification & Usage Decision (QA11)
          </div>
        </footer>
      </div>

      {/* Slide-out Real-time Notification Center */}
      <NotificationDrawer
        isOpen={isNotifDrawerOpen}
        onClose={() => setIsNotifDrawerOpen(false)}
        onNavigateToWorkflow={navigateToWorkflow}
        onNavigateToSignoff={navigateToSignoff}
      />
    </div>
  );
}

export default function App() {
  return (
    <NcmProvider>
      <AppContent />
    </NcmProvider>
  );
}
