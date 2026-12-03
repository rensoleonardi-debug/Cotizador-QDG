import React from 'react';
import { PlotterLayoutResult } from '../engines/plotterEngine';

interface PlotterPreviewSVGProps {
  layout: PlotterLayoutResult;
  compact?: boolean;
  forceLight?: boolean;
}

export const PlotterPreviewSVG: React.FC<PlotterPreviewSVGProps> = ({
  layout,
  compact = false,
  forceLight = false,
}) => {
  const totalWidthMm = layout.totalWidthCm * 10;
  const usableWidthMm = layout.usableWidthCm * 10;
  const sideMarginMm = Math.max(0, (totalWidthMm - usableWidthMm) / 2);
  const lengthMm = Math.max(120, layout.previewLengthMm || 300);
  const pad = 18;
  const viewW = totalWidthMm + pad * 2;
  const viewH = Math.min(lengthMm, 1200) + pad * 2;

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 text-xs ${
          forceLight ? 'text-[#5C5C5C]' : 'text-[#5C5C5C] dark:text-[#B0B0B0]'
        }`}
      >
        <span
          className={`font-medium ${
            forceLight ? 'text-[#1A1A1A]' : 'text-[#1A1A1A] dark:text-[#F3F3F3]'
          }`}
        >
          {layout.mode === 'metro_lineal'
            ? 'Corte por metro lineal directo'
            : `${layout.columns} col. × ${layout.rows} filas ${layout.rotated ? '(rotado 90°)' : '(0°)'}`}
        </span>
        <span className="font-mono tabular-nums">
          Facturable: {layout.billableLinearMeters.toFixed(2)} m
        </span>
      </div>

      <div
        className={`flex items-center justify-center rounded-[4px] border p-3 ${
          forceLight
            ? 'border-[#E2E2E2] bg-[#F9F9F9]'
            : 'border-[#E2E2E2] bg-[#F9F9F9] dark:border-[#3B3B3B] dark:bg-[#202020]'
        } ${compact ? 'max-h-[190px]' : 'max-h-[240px]'}`}
      >
        {!layout.valid ? (
          <div
            className={`py-6 text-center text-xs ${
              layout.needsInput
                ? 'text-[#5C5C5C] dark:text-[#B0B0B0]'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {layout.needsInput
              ? 'Ingresá las medidas o el largo en la unidad seleccionada.'
              : layout.error ?? 'Las dimensiones superan el ancho útil de la bobina.'}
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${viewW} ${viewH}`}
            className={`w-full ${compact ? 'max-h-[160px]' : 'max-h-[210px]'}`}
            role="img"
            aria-label={`Diagrama de corte en bobina de ${layout.totalWidthCm} cm con ancho útil de ${layout.usableWidthCm} cm`}
          >
            {/* Ancho total bobina */}
            <rect
              x={pad}
              y={pad}
              width={totalWidthMm}
              height={viewH - pad * 2}
              fill="#FFFFFF"
              stroke="#64748B"
              strokeWidth={2}
            />
            {/* Área útil de corte */}
            <rect
              x={pad + sideMarginMm}
              y={pad}
              width={usableWidthMm}
              height={viewH - pad * 2}
              fill="#F1F5F9"
              stroke="#94A3B8"
              strokeWidth={1.2}
              strokeDasharray="6 4"
            />

            {/* Piezas en bobina */}
            {layout.previewPieces.map((p, idx) => {
              if (p.yMm + p.heightMm > viewH - pad * 2 + 4) return null;
              return (
                <rect
                  key={idx}
                  x={pad + sideMarginMm + p.xMm}
                  y={pad + p.yMm}
                  width={p.widthMm}
                  height={Math.min(p.heightMm, viewH - pad * 2 - p.yMm)}
                  fill="#0067C0"
                  fillOpacity={0.18}
                  stroke="#0067C0"
                  strokeWidth={1.4}
                />
              );
            })}

            <text
              x={pad + totalWidthMm / 2}
              y={pad - 5}
              textAnchor="middle"
              fontSize={16}
              fill="#64748B"
              fontFamily="JetBrains Mono, monospace"
            >
              Bobina {layout.totalWidthCm} cm (útil {layout.usableWidthCm} cm)
            </text>
          </svg>
        )}
      </div>
    </div>
  );
};
