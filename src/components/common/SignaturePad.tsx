import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Eraser, PenTool, CheckCircle2 } from 'lucide-react';

interface SignaturePadProps {
  signerName: string;
  signerBadge?: string;
  value: string | null;
  onChange: (signatureDataUrl: string | null) => void;
  height?: number;
  disabled?: boolean;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  signerName,
  signerBadge,
  value,
  onChange,
  height = 128,
  disabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState<boolean>(Boolean(value));
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (rect.width === 0) return;

    canvas.width = rect.width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#0A6ED1';
  }, [height]);

  useEffect(() => {
    setupCanvas();
    window.addEventListener('resize', setupCanvas);
    return () => window.removeEventListener('resize', setupCanvas);
  }, [setupCanvas]);

  // Sync external reset
  useEffect(() => {
    if (value === null && hasStroke) {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      setHasStroke(false);
    }
  }, [value, hasStroke]);

  const getCoords = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCoords(e);
    lastPointRef.current = pt;
    setIsDrawing(true);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = '#0A6ED1';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = '#0A6ED1';
      ctx.fill();
    }
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || disabled) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const lastPt = lastPointRef.current;
    if (!ctx || !lastPt) return;

    const currentPt = getCoords(e);
    const midPoint = {
      x: (lastPt.x + currentPt.x) / 2,
      y: (lastPt.y + currentPt.y) / 2,
    };

    ctx.strokeStyle = '#0A6ED1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(lastPt.x, lastPt.y);
    ctx.quadraticCurveTo(lastPt.x, lastPt.y, midPoint.x, midPoint.y);
    ctx.stroke();

    lastPointRef.current = currentPt;
  };

  const finishStroke = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasStroke(false);
    onChange(null);
  };

  const handleDrawSampleSignature = () => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw realistic handwritten QA Lead signature stroke + flourish
    ctx.save();
    ctx.strokeStyle = '#0A6ED1';
    ctx.fillStyle = '#0A6ED1';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const startX = Math.max(28, rect.width * 0.14);
    const baseY = height * 0.62;

    // Cursive signature text + underline stroke
    ctx.font = 'italic 600 26px "Georgia", "Times New Roman", serif';
    ctx.fillText(signerName || 'Sarah Chen', startX, baseY - 6);

    ctx.beginPath();
    ctx.moveTo(startX - 6, baseY + 6);
    ctx.bezierCurveTo(
      startX + 75,
      baseY - 4,
      startX + 150,
      baseY + 14,
      startX + 215,
      baseY - 2
    );
    ctx.quadraticCurveTo(startX + 185, baseY + 15, startX + 95, baseY + 12);
    ctx.stroke();

    if (signerBadge) {
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#515559';
      ctx.fillText(
        `QA-CERT: ${signerBadge} · ${new Date().toLocaleDateString()}`,
        startX,
        baseY + 24
      );
    }

    ctx.restore();
    setHasStroke(true);
    onChange(canvas.toDataURL('image/png'));
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <label className="font-mono text-[11px] font-semibold text-[#32363A] dark:text-[#EAECEE] flex items-center gap-1.5">
          <PenTool className="w-3.5 h-3.5 text-[#0A6ED1] dark:text-[#4DB1FF]" />
          <span>
            Mandatory QA Handwritten Signature Pad (Draw Sign Inside Box) *
          </span>
          {hasStroke ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#107E3E] dark:text-[#36A41D] ml-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Signature Captured</span>
            </span>
          ) : (
            <span className="text-[10px] text-[#E9730C] dark:text-[#F58B00] ml-1">
              [Required]
            </span>
          )}
        </label>

        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <button
            type="button"
            disabled={disabled}
            onClick={handleDrawSampleSignature}
            className="px-2 py-0.5 rounded-[2px] bg-[#E5F0FA] dark:bg-[#0A6ED1]/20 hover:bg-[#D1E8FF] text-[#0A6ED1] dark:text-[#4DB1FF] border border-[#0A6ED1]/40 transition-colors disabled:opacity-40"
            title="Apply QA Lead specimen signature stroke"
          >
            Stamp QA Signature
          </button>
          <button
            type="button"
            disabled={disabled || !hasStroke}
            onClick={handleClear}
            className="px-2 py-0.5 rounded-[2px] bg-white dark:bg-[#232B32] hover:bg-[#F5F6F7] text-[#32363A] dark:text-[#EAECEE] border border-[#89919A] dark:border-[#455E77] inline-flex items-center gap-1 transition-colors disabled:opacity-40"
          >
            <Eraser className="w-3 h-3" />
            <span>Clear Pad</span>
          </button>
        </div>
      </div>

      <div
        className={`relative rounded-[3px] border bg-white dark:bg-[#12171C] overflow-hidden select-none ${
          disabled
            ? 'opacity-60 border-[#D9D9D9] dark:border-[#2E3742]'
            : hasStroke
            ? 'border-[#107E3E] dark:border-[#36A41D]'
            : 'border-[#89919A] dark:border-[#455E77] hover:border-[#0A6ED1]'
        }`}
      >
        {/* Signature Baseline & Guide */}
        <div className="pointer-events-none absolute inset-x-4 bottom-6 border-b border-dashed border-[#B8BEC5] dark:border-[#2E3742] flex items-end justify-between pb-1">
          <span className="text-[10px] font-mono text-[#89919A]">
            X — Draw QA Lead Signature Here ({signerName}
            {signerBadge ? ` · ${signerBadge}` : ''})
          </span>
          <span className="text-[10px] font-mono text-[#89919A]">
            SAP QA11 Digital Ink
          </span>
        </div>

        <canvas
          ref={canvasRef}
          style={{ height: `${height}px` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onPointerLeave={finishStroke}
          className={`w-full block touch-none ${
            disabled ? 'cursor-not-allowed' : 'cursor-crosshair'
          }`}
        />
      </div>
    </div>
  );
};
