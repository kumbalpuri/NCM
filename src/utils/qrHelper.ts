import QRCode from 'qrcode';

export interface ParsedQrPayload {
  serialNumber: string;
  partNumber: string;
  partName: string;
  lotBatch: string;
  plantId: string;
  lineId: string;
  defectCategory?: string;
  defectDescription?: string;
  severity?: 'Minor' | 'Major' | 'Critical';
  rawString: string;
}

export async function generateQrDataUrl(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 240,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  } catch (err) {
    console.error('Failed to generate QR code', err);
    return '';
  }
}

export function parseScannedQrString(raw: string): ParsedQrPayload {
  const trimmed = raw.trim();

  // Support JSON formatted QR codes
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const data = JSON.parse(trimmed);
      return {
        serialNumber: data.serialNumber || data.sn || `SN-${Math.floor(10000 + Math.random() * 90000)}`,
        partNumber: data.partNumber || data.pn || 'PN-UNKNOWN',
        partName: data.partName || data.name || 'Component Assembly',
        lotBatch: data.lotBatch || data.lot || `LOT-2026-${Math.floor(10 + Math.random() * 89)}`,
        plantId: data.plantId || 'plant-1',
        lineId: data.lineId || 'line-mf01',
        defectCategory: data.defectCategory,
        defectDescription: data.defectDescription,
        severity: data.severity || 'Major',
        rawString: raw,
      };
    } catch {
      // fallback to delimiter parsing
    }
  }

  // Support pipe/colon delimited QR formats: e.g. "VORTEX:SN-88219:PN-STATOR-80:LOT-04B:PLANT1:MF02"
  if (trimmed.includes(':') || trimmed.includes('|')) {
    const delimiter = trimmed.includes('|') ? '|' : ':';
    const parts = trimmed.split(delimiter).map(p => p.trim());
    
    let sn = '';
    let pn = '';
    let lot = '';
    let plant = 'plant-1';
    let line = 'line-mf01';

    parts.forEach(part => {
      const upper = part.toUpperCase();
      if (upper.startsWith('SN-') || upper.startsWith('SN:')) sn = part.replace(/^SN[-:]/i, '');
      else if (upper.startsWith('PN-') || upper.startsWith('PN:')) pn = part.replace(/^PN[-:]/i, '');
      else if (upper.startsWith('LOT-') || upper.startsWith('LOT:')) lot = part.replace(/^LOT[-:]/i, '');
      else if (upper.startsWith('PLANT') || upper.startsWith('FAC')) plant = 'plant-1';
      else if (upper.startsWith('MF') || upper.startsWith('LINE')) {
        const num = upper.replace(/\D/g, '');
        line = num ? `line-mf0${Math.min(6, Math.max(1, parseInt(num, 10)))}` : 'line-mf01';
      }
    });

    return {
      serialNumber: sn ? `SN-${sn}` : `SN-${Math.floor(10000 + Math.random() * 90000)}`,
      partNumber: pn ? `PN-${pn}` : `PN-MOD-${Math.floor(100 + Math.random() * 899)}`,
      partName: 'Manufactured Sub-Assembly',
      lotBatch: lot ? `LOT-${lot}` : `LOT-2026-${Math.floor(10 + Math.random() * 89)}`,
      plantId: plant,
      lineId: line,
      rawString: raw,
    };
  }

  // Plain alphanumeric serial
  return {
    serialNumber: trimmed.toUpperCase().startsWith('SN-') ? trimmed.toUpperCase() : `SN-${trimmed.toUpperCase()}`,
    partNumber: 'PN-4480-DRV',
    partName: 'Power Electronics Inverter Unit',
    lotBatch: 'LOT-2026-03C',
    plantId: 'plant-1',
    lineId: 'line-mf03',
    rawString: raw,
  };
}
