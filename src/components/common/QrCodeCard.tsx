import React, { useEffect, useState } from 'react';
import { generateQrDataUrl } from '../../utils/qrHelper';

interface QrCodeCardProps {
  value: string;
  size?: number;
  label?: string;
  sublabel?: string;
  className?: string;
}

export const QrCodeCard: React.FC<QrCodeCardProps> = ({
  value,
  size = 140,
  label,
  sublabel,
  className = '',
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    generateQrDataUrl(value).then(url => {
      if (mounted) setDataUrl(url);
    });
    return () => {
      mounted = false;
    };
  }, [value]);

  return (
    <div className={`flex flex-col items-center bg-white p-3 rounded-lg border border-slate-200 text-slate-900 shadow-sm ${className}`}>
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR Code for ${value}`}
          style={{ width: size, height: size }}
          className="object-contain"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="flex items-center justify-center bg-slate-100 text-xs text-slate-400 font-mono"
        >
          Generating QR...
        </div>
      )}
      {label && (
        <span className="mt-2 text-xs font-mono font-semibold tracking-wider text-slate-900 text-center">
          {label}
        </span>
      )}
      {sublabel && (
        <span className="text-[10px] text-slate-500 font-mono text-center">
          {sublabel}
        </span>
      )}
    </div>
  );
};
