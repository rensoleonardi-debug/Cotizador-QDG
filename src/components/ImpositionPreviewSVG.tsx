import React from 'react';
import { ImpositionResult } from '../engines/impositionEngine';
import { formatMetricPair, formatMetricValue, mmToUnit } from '../engines/metricUnits';
import { MetricUnit } from '../types/domain';

interface ImpositionPreviewSVGProps {
  imposition: ImpositionResult;
  unit?: MetricUnit;
  compact?: boolean;
  forceLight?: boolean;
}

export const ImpositionPreviewSVG: React.FC<ImpositionPreviewSVGProps> = ({
  imposition,
  unit = 'mm',
  compact = false,
  forceLight = false,
}) => {
  const { sheetWidthMm, sheetHeightMm, margins, placements, guillotineCuts } = imposition;
  const pad = 16;
  const viewW = sheetWidthMm + pad * 2;
  const viewH = sheetHeightMm + pad * 2;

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
          {imposition.strategyLabel}
        </span>
        <span className="font-mono tabular-nums">
          {imposition.piecesPerSheet} u./pliego · {imposition.utilizationPercent}% aprovechado
        </span>
      </div>

      <div
        className={`relative flex items-center justify-center rounded-[4px] border p-3 ${
          forceLight
            ? 'border-[#E2E2E2] bg-[#F9F9F9]'
            : 'border-[#E2E2E2] bg-[#F9F9F9] dark:border-[#3B3B3B] dark:bg-[#202020]'
        } ${compact ? 'max-h-[210px]' : 'max-h-[280px]'}`}
      >
        {!imposition.fitsOnSheet ? (
          <div
            className={`py-8 text-center text-xs ${
              imposition.needsInput
                ? 'text-[#5C5C5C] dark:text-[#B0B0B0]'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {imposition.error ?? 'La pieza no entra en el pliego seleccionado.'}
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${viewW} ${viewH}`}
            className={`w-full ${compact ? 'max-h-[180px]' : 'max-h-[245px]'}`}
            role="img"
            aria-label={`Diagrama de imposición: ${imposition.piecesPerSheet} piezas por pliego ${sheetWidthMm} por ${sheetHeightMm} mm`}
          >
            {/* Fondo pliego */}
            <rect
              x={pad}
              y={pad}
              width={sheetWidthMm}
              height={sheetHeightMm}
              fill="#FFFFFF"
              stroke="#64748B"
              strokeWidth={1.6}
            />

            {/* Área imprimible (descontando pinzas) */}
            <rect
              x={pad + margins.left}
              y={pad + margins.top}
              width={imposition.printableWidthMm}
              height={imposition.printableHeightMm}
              fill="#F1F5F9"
              stroke="#94A3B8"
              strokeWidth={0.8}
              strokeDasharray="3 3"
            />

            {/* Piezas impuestas */}
            {placements.map((p, idx) => (
              <g key={`${p.x}-${p.y}-${idx}`}>
                <rect
                  x={pad + p.x}
                  y={pad + p.y}
                  width={p.width}
                  height={p.height}
                  fill={p.zone === 'remanente' ? '#0D9488' : '#0067C0'}
                  fillOpacity={p.zone === 'remanente' ? 0.2 : 0.16}
                  stroke={p.zone === 'remanente' ? '#0F766E' : '#0067C0'}
                  strokeWidth={1}
                />
                {p.width > 18 && p.height > 14 && (
                  <text
                    x={pad + p.x + p.width / 2}
                    y={pad + p.y + p.height / 2 + 2.5}
                    textAnchor="middle"
                    fontSize={Math.min(11, Math.max(6, Math.min(p.width, p.height) * 0.25))}
                    fill={p.zone === 'remanente' ? '#115E59' : '#004578'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {p.rotated ? '90°' : '0°'}
                  </text>
                )}
              </g>
            ))}

            {/* Líneas continuas de guillotina para corte híbrido */}
            {guillotineCuts.map((cut, i) => (
              <line
                key={i}
                x1={pad + cut.x1}
                y1={pad + cut.y1}
                x2={pad + cut.x2}
                y2={pad + cut.y2}
                stroke="#DC2626"
                strokeWidth={1.6}
                strokeDasharray="5 3"
              />
            ))}

            {/* Cotas */}
            <text
              x={pad + sheetWidthMm / 2}
              y={pad - 5}
              textAnchor="middle"
              fontSize={9.5}
              fill="#64748B"
              fontFamily="JetBrains Mono, monospace"
            >
              {formatMetricValue(sheetWidthMm, unit)}
            </text>
            <text
              x={pad - 5}
              y={pad + sheetHeightMm / 2}
              textAnchor="middle"
              fontSize={9.5}
              fill="#64748B"
              fontFamily="JetBrains Mono, monospace"
              transform={`rotate(-90 ${pad - 5} ${pad + sheetHeightMm / 2})`}
            >
              {formatMetricValue(sheetHeightMm, unit)}
            </text>
          </svg>
        )}
      </div>

      {imposition.fitsOnSheet && (
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
          {imposition.isFullPage ? (
            <span>
              Formato completo del pliego ({formatMetricPair(sheetWidthMm, sheetHeightMm, unit)}) · Sin configuración manual de márgenes
            </span>
          ) : (
            <>
              <span>
                Pinza sup/inf: {mmToUnit(margins.top, unit)}/{mmToUnit(margins.bottom, unit)} {unit}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Pinza izq/der: {mmToUnit(margins.left, unit)}/{mmToUnit(margins.right, unit)} {unit}
              </span>
              <span aria-hidden="true">·</span>
              <span>Calle: {formatMetricValue(imposition.gapMm, unit)}</span>
              {imposition.remnantCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-teal-700 dark:text-teal-400">
                    Principal: {imposition.mainCount} + Franja rotada: {imposition.remnantCount}
                  </span>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
