import { NcmItem, CategoryAgeingThreshold } from '../types/ncm';
import { soundManager } from './audioAlerts';

export interface CsvExportOptions {
  scope: 'filtered' | 'all';
  includeQcInspection: boolean;
  includeCftDeliberation: boolean;
  includeQaDigitalCert: boolean;
  includeSlaMetrics: boolean;
  includeExitGateTrail: boolean;
  auditorRef?: string;
}

const escapeCsvField = (value: unknown): string => {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/\r?\n|\r/g, ' ').trim();
  return `"${str.replace(/"/g, '""')}"`;
};

export function generateNcmAuditCsv(
  items: NcmItem[],
  categoryThresholds: CategoryAgeingThreshold[],
  getAgeingHours: (timestamp: string) => number,
  options: CsvExportOptions = {
    scope: 'all',
    includeQcInspection: true,
    includeCftDeliberation: true,
    includeQaDigitalCert: true,
    includeSlaMetrics: true,
    includeExitGateTrail: true,
  }
): { csvContent: string; rowCount: number; columnCount: number; filename: string } {
  const headers: string[] = [
    'NCR ID',
    'Serial Number',
    'Material Code',
    'Material Description',
    'Product Category',
    'Lot / Batch',
    'Manufacturing Plant',
    'Minifactory Line',
    'NCM Quarantine Location',
    'Quarantine Inward Timestamp',
    'Quarantined By',
    'Defect Code',
    'Defect Category',
    'Severity Level',
    'Defect Symptom Description',
    'Workflow Status',
    'Unit Value (USD)',
  ];

  if (options.includeSlaMetrics) {
    headers.push(
      'Quarantine Dwell (Hours)',
      'Category Warning SLA (Hours)',
      'Category Critical SLA (Hours)',
      'SLA Compliance Status',
      'Urgent Escalated'
    );
  }

  if (options.includeQcInspection) {
    headers.push(
      'QC Inspection Completed',
      'QC Inspector Name',
      'QC Inspector Badge',
      'QC Inspected Timestamp',
      'Measured Variance',
      'Containment Action',
      'QC Inspection Notes'
    );
  }

  if (options.includeCftDeliberation) {
    headers.push(
      'CFT Discussion Entries',
      'Latest CFT Entry',
      'Final Disposition Type',
      'Target Routing Destination',
      'Routing & Rework Instructions',
      'Estimated Rework Hours',
      'Estimated Rework Cost (USD)',
      'CAPA / 8D Required'
    );
  }

  if (options.includeQaDigitalCert) {
    headers.push(
      'Mandatory QA Sign-Off',
      'QA Signer Name',
      'QA Signer Badge ID',
      'QA Sign-Off Timestamp',
      'Digital Certificate Hash (SHA-256)',
      'CAPA Case Number',
      'QA Approval Rationale'
    );
  }

  if (options.includeExitGateTrail) {
    headers.push(
      'Exit Gate Status',
      'Exit Gate Pass ID',
      'Exit Timestamp',
      'Exit Scanned By',
      'Cleared Destination Route'
    );
  }

  if (options.auditorRef) {
    headers.push('Audit Reference / Exported By');
  }

  const rows = items.map(item => {
    const hours = getAgeingHours(item.quarantineTimestamp);
    const thresh = categoryThresholds.find(t => t.categoryId === item.productCategory);
    const warnLimit = thresh ? thresh.warningHours : 12;
    const critLimit = thresh ? thresh.criticalHours : 24;

    let slaStatus = 'COMPLIANT';
    if (item.status === 'cleared_and_issued') {
      slaStatus = 'CLOSED / CLEARED';
    } else if (hours >= critLimit) {
      slaStatus = 'CRITICAL SLA BREACH';
    } else if (hours >= warnLimit) {
      slaStatus = 'SLA WARNING';
    }

    const latestCft =
      item.cftDiscussion.length > 0
        ? `${item.cftDiscussion[item.cftDiscussion.length - 1].authorName}: ${
            item.cftDiscussion[item.cftDiscussion.length - 1].message
          }`
        : 'None';

    const row: string[] = [
      escapeCsvField(item.id),
      escapeCsvField(item.serialNumber),
      escapeCsvField(item.partNumber),
      escapeCsvField(item.partName),
      escapeCsvField(item.productCategory),
      escapeCsvField(item.lotBatch),
      escapeCsvField(item.plantName),
      escapeCsvField(item.lineName),
      escapeCsvField(item.quarantineLocation || 'Bay A · Rack 01'),
      escapeCsvField(item.quarantineTimestamp),
      escapeCsvField(item.quarantinedBy),
      escapeCsvField(item.defectCode),
      escapeCsvField(item.defectCategory),
      escapeCsvField(item.severity),
      escapeCsvField(item.defectDescription),
      escapeCsvField(item.status.toUpperCase()),
      escapeCsvField(item.unitValueUsd),
    ];

    if (options.includeSlaMetrics) {
      row.push(
        escapeCsvField(hours.toFixed(2)),
        escapeCsvField(warnLimit),
        escapeCsvField(critLimit),
        escapeCsvField(slaStatus),
        escapeCsvField(item.urgentEscalated ? 'YES' : 'NO')
      );
    }

    if (options.includeQcInspection) {
      row.push(
        escapeCsvField(item.inspection ? 'YES' : 'NO'),
        escapeCsvField(item.inspection?.inspectorName || 'Pending'),
        escapeCsvField(item.inspection?.inspectorBadge || 'N/A'),
        escapeCsvField(item.inspection?.inspectedAt || 'N/A'),
        escapeCsvField(item.inspection?.measuredVariance || 'N/A'),
        escapeCsvField(item.inspection?.containmentAction || 'N/A'),
        escapeCsvField(item.inspection?.notes || 'N/A')
      );
    }

    if (options.includeCftDeliberation) {
      row.push(
        escapeCsvField(item.cftDiscussion.length),
        escapeCsvField(latestCft),
        escapeCsvField(item.finalDisposition?.type?.toUpperCase() || 'PENDING'),
        escapeCsvField(item.finalDisposition?.targetDestination || 'TBD'),
        escapeCsvField(item.finalDisposition?.routingInstructions || 'N/A'),
        escapeCsvField(item.finalDisposition?.estimatedHours ?? 0),
        escapeCsvField(item.finalDisposition?.estimatedCost ?? 0),
        escapeCsvField(item.finalDisposition?.requiresCapa8D ? 'YES' : 'NO')
      );
    }

    if (options.includeQaDigitalCert) {
      row.push(
        escapeCsvField(item.qualitySignOff?.signed ? 'SIGNED' : 'UNSIGNED'),
        escapeCsvField(item.qualitySignOff?.signedBy || 'Pending QA Lead'),
        escapeCsvField(item.qualitySignOff?.badgeId || 'N/A'),
        escapeCsvField(item.qualitySignOff?.signedAt || 'N/A'),
        escapeCsvField(item.qualitySignOff?.digitalCertificateHash || 'UNSIGNED'),
        escapeCsvField(item.qualitySignOff?.capaCaseNumber || 'N/A'),
        escapeCsvField(item.qualitySignOff?.approvalRationale || 'N/A')
      );
    }

    if (options.includeExitGateTrail) {
      row.push(
        escapeCsvField(item.exitRecord?.exited ? 'CLEARED & EXITED' : 'HELD IN QUARANTINE'),
        escapeCsvField(item.exitRecord?.gatePassId || 'N/A'),
        escapeCsvField(item.exitRecord?.exitedAt || 'N/A'),
        escapeCsvField(item.exitRecord?.scannedBy || 'N/A'),
        escapeCsvField(item.exitRecord?.clearedDestination || 'N/A')
      );
    }

    if (options.auditorRef) {
      row.push(escapeCsvField(options.auditorRef));
    }

    return row.join(',');
  });

  // Add UTF-8 BOM (\uFEFF) so Excel / SAP / ERP audit tools open UTF-8 characters cleanly
  const csvContent = '\uFEFF' + [headers.map(escapeCsvField).join(','), ...rows].join('\r\n');
  const datePart = new Date().toISOString().split('T')[0];
  const scopeTag = options.scope === 'filtered' ? 'Filtered_Register' : 'Full_Audit_Register';
  const filename = `VORTEX_NCM_${scopeTag}_${datePart}.csv`;

  return {
    csvContent,
    rowCount: items.length,
    columnCount: headers.length,
    filename,
  };
}

export function generateSapAlvCsv(
  items: NcmItem[],
  categoryThresholds: CategoryAgeingThreshold[],
  getAgeingHours: (timestamp: string) => number,
  exportedBy?: string
): { csvContent: string; rowCount: number; columnCount: number; filename: string } {
  // Standard SAP S/4HANA ALV Grid Column Headers (SAP Technical Field + Label)
  const headers: string[] = [
    'MANDT (Client)',
    'QMNUM (Notification No.)',
    'STTXT (System Status)',
    'STAT_DESC (Workflow Stage)',
    'MATNR (Material Number)',
    'MAKTX (Material Description)',
    'MATKL (Material Group)',
    'SERNR (Serial Number)',
    'CHARG (Batch / Lot)',
    'WERKS (Plant)',
    'NAME1 (Plant Name)',
    'ARBPL (Work Center)',
    'KTEXT (Work Center Description)',
    'LGORT (Storage Location)',
    'LGPBE (Storage Bin / NCM Location)',
    'ERDAT (Created On Date)',
    'ERZET (Created At Time)',
    'ERNAM (Created By)',
    'AGE_HRS (Residence Time Hrs)',
    'AGE_DAYS (Residence Time Days)',
    'SLA_WARN (Warning SLA Hrs)',
    'SLA_CRIT (Critical SLA Hrs)',
    'SLA_STAT (SLA Compliance Status)',
    'PRIOK (Priority / Severity)',
    'FECOD (Defect Code)',
    'FEGRP (Defect Category)',
    'QMTXT (Defect Short Text)',
    'VCODE (Usage Decision / Disposition)',
    'DEST_LOC (Target Routing Destination)',
    'UD_SIGNED (QA Usage Decision Indicator)',
    'UD_NAM (QA Signer Name)',
    'UD_BDG (QA Signer Badge)',
    'UD_HASH (Digital Certificate Hash)',
    'MBLNR (Material Doc / Gate Pass ID)',
    'DMBTR (Valuation Amount)',
    'WAERS (Currency Key)',
    'USNAM (Exported By User)',
  ];

  const sapStatusMap: Record<string, { code: string; desc: string }> = {
    inward_logged: { code: 'OSNO', desc: '1. Inward Logged' },
    inspection_active: { code: 'QCPA', desc: '2. QC Inspection Active' },
    cft_in_review: { code: 'CFTR', desc: '3. CFT Disposition Review' },
    pending_qa_signoff: { code: 'UDPE', desc: '4. Pending QA Usage Decision' },
    qa_approved: { code: 'UDAP', desc: '5. UD Approved (Exit Ready)' },
    cleared_and_issued: { code: 'DLFL', desc: '6. Goods Issued / Exited' },
  };

  const rows = items.map(item => {
    const hours = getAgeingHours(item.quarantineTimestamp);
    const days = hours / 24;
    const thresh = categoryThresholds.find(
      t => t.categoryId === item.productCategory
    );
    const warnLimit = thresh ? thresh.warningHours : 12;
    const critLimit = thresh ? thresh.criticalHours : 24;

    let slaStatus = 'WITHIN_SLA';
    if (item.status === 'cleared_and_issued') {
      slaStatus = 'CLOSED';
    } else if (hours >= critLimit) {
      slaStatus = 'CRITICAL_BREACH';
    } else if (hours >= warnLimit) {
      slaStatus = 'SLA_WARNING';
    }

    const dt = new Date(item.quarantineTimestamp);
    const erdat = dt.toISOString().split('T')[0];
    const erzet = dt.toISOString().split('T')[1]?.slice(0, 8) || '00:00:00';
    const workCenterCode = item.lineName.split(' ')[0] || 'MF-01';
    const statusInfo = sapStatusMap[item.status] || {
      code: 'OSNO',
      desc: item.status,
    };
    const priorityCode =
      item.severity === 'Critical'
        ? '1-Critical'
        : item.severity === 'Major'
        ? '2-Major'
        : '3-Minor';

    const row: string[] = [
      escapeCsvField('100'),
      escapeCsvField(item.id),
      escapeCsvField(statusInfo.code),
      escapeCsvField(statusInfo.desc),
      escapeCsvField(item.partNumber),
      escapeCsvField(item.partName),
      escapeCsvField(item.productCategory),
      escapeCsvField(item.serialNumber),
      escapeCsvField(item.lotBatch),
      escapeCsvField('1000'),
      escapeCsvField(item.plantName),
      escapeCsvField(workCenterCode),
      escapeCsvField(item.lineName),
      escapeCsvField('NCM1'),
      escapeCsvField(item.quarantineLocation || 'Bay A · Rack 01'),
      escapeCsvField(erdat),
      escapeCsvField(erzet),
      escapeCsvField(item.quarantinedBy),
      escapeCsvField(hours.toFixed(2)),
      escapeCsvField(days.toFixed(2)),
      escapeCsvField(warnLimit),
      escapeCsvField(critLimit),
      escapeCsvField(slaStatus),
      escapeCsvField(priorityCode),
      escapeCsvField(item.defectCode),
      escapeCsvField(item.defectCategory),
      escapeCsvField(item.defectDescription),
      escapeCsvField(item.finalDisposition?.type?.toUpperCase() || 'PENDING'),
      escapeCsvField(item.finalDisposition?.targetDestination || ''),
      escapeCsvField(item.qualitySignOff?.signed ? 'X' : ''),
      escapeCsvField(item.qualitySignOff?.signedBy || ''),
      escapeCsvField(item.qualitySignOff?.badgeId || ''),
      escapeCsvField(item.qualitySignOff?.digitalCertificateHash || ''),
      escapeCsvField(item.exitRecord?.gatePassId || ''),
      escapeCsvField(item.unitValueUsd.toFixed(2)),
      escapeCsvField('USD'),
      escapeCsvField(exportedBy || 'SAP_USER'),
    ];

    return row.join(',');
  });

  // Include UTF-8 BOM for direct opening in Microsoft Excel / SAP GUI Spreadsheet
  const csvContent =
    '\uFEFF' + [headers.map(escapeCsvField).join(','), ...rows].join('\r\n');
  const datePart = new Date().toISOString().split('T')[0].replace(/-/g, '');
  const filename = `SAP_ALV_QM11_NCM_REGISTER_${datePart}.csv`;

  return {
    csvContent,
    rowCount: items.length,
    columnCount: headers.length,
    filename,
  };
}

export function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  soundManager.playScanBeep();
}
