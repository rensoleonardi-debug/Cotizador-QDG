import React from 'react';
import { Printer, Wrench, X } from 'lucide-react';
import { calculateImposition } from '../engines/impositionEngine';
import { calculatePlotterLayout } from '../engines/plotterEngine';
import { formatDateAR } from '../engines/formatters';
import { formatMetricPair, formatMetricValue } from '../engines/metricUnits';
import {
  LaserFinishing,
  Quote,
  StudioSettings,
  VinylRoll,
} from '../types/domain';
import { ImpositionPreviewSVG } from './ImpositionPreviewSVG';
import { PlotterPreviewSVG } from './PlotterPreviewSVG';

interface WorkshopOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  quote: Quote;
  settings: StudioSettings;
  finishings: LaserFinishing[];
  rolls: VinylRoll[];
}

export const WorkshopOrderModal: React.FC<WorkshopOrderModalProps> = ({
  isOpen,
  onClose,
  quote,
  settings,
  finishings,
  rolls,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workshop-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#E2E2E2] bg-white shadow-2xl dark:border-[#3B3B3B] dark:bg-[#2B2B2B]">
        <div className="no-print flex items-center justify-between border-b border-[#E2E2E2] px-5 py-3 dark:border-[#3B3B3B]">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#0067C0] dark:text-[#4CC2FF]" />
            <h2 id="workshop-modal-title" className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
              Orden de Trabajo Interna (Hoja de Taller) — {quote.number}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0067C0] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] dark:bg-[#0078D4] dark:hover:bg-[#106EBE] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir Hoja de Taller
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar orden de trabajo"
              className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-[#F3F3F3] dark:text-[#B0B0B0] dark:hover:bg-[#3B3B3B] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Ficha técnica sin precios */}
        <div className="flex-1 overflow-y-auto bg-[#EBEBEB] p-6 dark:bg-[#1A1A1A]">
          <div className="print-only-sheet mx-auto max-w-[780px] rounded-[4px] bg-white p-8 text-[#1A1A1A] shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#1A1A1A] pb-4">
              <div className="flex items-start gap-3">
                {settings.logoBase64 && (
                  <img
                    src={settings.logoBase64}
                    alt={settings.studioName}
                    className="h-12 max-w-[110px] w-auto rounded-[4px] object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div>
                  <div className="text-xs font-semibold tracking-wider text-[#0067C0]">
                    ORDEN DE PRODUCCIÓN INTERNA · SIN PRECIOS
                  </div>
                  <h1 className="mt-1 text-xl font-bold">{quote.projectTitle || 'Orden de Taller'}</h1>
                  <p className="mt-0.5 text-xs text-[#5C5C5C]">
                    Cliente: <strong>{quote.clientName || 'Sin especificar'}</strong>
                    {quote.clientCompany ? ` (${quote.clientCompany})` : ''}
                  </p>
                </div>
              </div>
              <div className="text-right font-mono text-xs">
                <div className="text-base font-bold">{quote.number}</div>
                <div className="text-[#5C5C5C]">Ingreso: {formatDateAR(quote.createdAt)}</div>
                <div className="mt-0.5 font-sans font-semibold text-[#1A1A1A]">
                  Entrega: {quote.deliveryTimeframe}
                </div>
              </div>
            </div>

            {quote.notes && (
              <div className="mt-4 rounded-[4px] border border-[#CCCCCC] bg-[#F9F9F9] px-3 py-2 text-xs">
                <strong>Observaciones generales:</strong> {quote.notes}
              </div>
            )}

            <div className="mt-5 space-y-5">
              {quote.items.map((item, idx) => {
                if (item.kind === 'diseno') {
                  return (
                    <div
                      key={item.id}
                      className="rounded-[4px] border border-[#CCCCCC] p-4 text-xs"
                    >
                      <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2">
                        <span className="font-bold">
                          {idx + 1}. [DISEÑO] {item.title}
                        </span>
                        <span className="font-mono">
                          {item.proposalsIncluded} prop. ·{' '}
                          {item.revisionsIncluded + item.extraRevisionsCount} rondas
                        </span>
                      </div>
                      <p className="mt-2 text-[#444444]">{item.description || '-'}</p>
                      <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-[#5C5C5C]">
                        <span>Categoría: {item.category}</span>
                        <span>Editables: {item.includeEditableFiles ? 'SÍ' : 'No'}</span>
                        <span>Urgencia: {item.isExpress ? 'EXPRESS' : 'Normal'}</span>
                      </div>
                    </div>
                  );
                }

                if (item.kind === 'laser') {
                  const qty = item.quantities[item.selectedScaleIndex] ?? item.quantities[0] ?? 0;
                  const imp = calculateImposition({
                    sheetWidthMm: item.sheetWidthMm,
                    sheetHeightMm: item.sheetHeightMm,
                    pieceWidthMm: item.pieceWidthMm,
                    pieceHeightMm: item.pieceHeightMm,
                    marginTopMm: item.marginTopMm,
                    marginBottomMm: item.marginBottomMm,
                    marginLeftMm: item.marginLeftMm,
                    marginRightMm: item.marginRightMm,
                    gapMm: item.gapMm,
                    allowRotation: item.allowRotation,
                    quantity: qty,
                    extraSpoilageSheets: item.extraSpoilageSheets,
                    fullPage: item.isFullPage,
                  });

                  const itemFins = finishings.filter((f) =>
                    item.selectedFinishingIds.includes(f.id)
                  );

                  const laserUnit = item.dimensionUnit ?? 'mm';

                  return (
                    <div
                      key={item.id}
                      className="rounded-[4px] border border-[#CCCCCC] p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-2">
                        <span className="text-sm font-bold">
                          {idx + 1}. [IMPRESIÓN LÁSER] {item.title}
                        </span>
                        <span className="font-mono font-bold">
                          Cantidad final: {qty} unidades
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <div>
                            <strong>Sustrato exacto:</strong> {item.paperName}
                          </div>
                          <div>
                            <strong>Pliego de máquina:</strong>{' '}
                            {formatMetricPair(item.sheetWidthMm, item.sheetHeightMm, laserUnit)} (
                            {item.sheetPreset})
                          </div>
                          <div>
                            <strong>Medida de pieza:</strong>{' '}
                            {item.isFullPage
                              ? `Página completa (${formatMetricPair(
                                  item.sheetWidthMm,
                                  item.sheetHeightMm,
                                  laserUnit
                                )})`
                              : `${formatMetricPair(
                                  item.pieceWidthMm,
                                  item.pieceHeightMm,
                                  laserUnit
                                )} (calle ${formatMetricValue(item.gapMm, laserUnit)})`}
                          </div>
                          <div>
                            <strong>Configuración impresión:</strong> {item.colorMode} ·{' '}
                            {item.allowRotation ? 'Rotación libre' : 'Fibra bloqueada (0°)'}
                          </div>
                          <div className="rounded-[4px] bg-[#F3F3F3] px-2.5 py-1.5 font-mono font-semibold">
                            Tirada: {imp.sheetsRequired} pliegos netos + {item.extraSpoilageSheets}{' '}
                            demasía = {imp.totalSheetsWithSpoilage} pliegos totales
                          </div>
                          <div className="pt-1">
                            <strong>Checklist de terminaciones:</strong>
                            <ul className="mt-1 space-y-1">
                              {item.includePrepressFee && (
                                <li>[ ] Revisión / armado de originales</li>
                              )}
                              {itemFins.length === 0 && !item.includePrepressFee && (
                                <li className="text-[#5C5C5C]">Sin terminaciones adicionales</li>
                              )}
                              {itemFins.map((f) => (
                                <li key={f.id}>[ ] {f.name}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <ImpositionPreviewSVG imposition={imp} unit={laserUnit} compact forceLight />
                      </div>
                    </div>
                  );
                }

                // Plotter
                const roll = rolls.find((r) => r.id === item.rollId) ?? rolls[0];
                const qty =
                  item.calculationMode === 'metro_lineal'
                    ? 1
                    : item.quantities[item.selectedScaleIndex] ?? item.quantities[0] ?? 1;
                const layout = calculatePlotterLayout({
                  mode: item.calculationMode,
                  totalWidthCm: roll?.totalWidthCm ?? 61,
                  usableWidthCm: roll?.usableWidthCm ?? 58,
                  dragWasteCm: settings.plotterDragWasteCm,
                  minBillableMeters: settings.plotterMinBillableMeters,
                  linearLengthCm: item.linearLengthCm,
                  pieceWidthMm: item.pieceWidthMm,
                  pieceHeightMm: item.pieceHeightMm,
                  gapMm: item.gapMm,
                  quantity: qty,
                  allowRotation: item.allowRotation,
                });

                return (
                  <div
                    key={item.id}
                    className="rounded-[4px] border border-[#CCCCCC] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-2">
                      <span className="text-sm font-bold">
                        {idx + 1}. [PLOTTER DE CORTE] {item.title}
                      </span>
                      <span className="font-mono font-bold">
                        {item.calculationMode === 'metro_lineal'
                          ? `${layout.billableLinearMeters.toFixed(2)} m lineales`
                          : `${qty} unidades`}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <div>
                          <strong>Material / Bobina:</strong> {item.rollName} (útil{' '}
                          {roll?.usableWidthCm ?? 58} cm)
                        </div>
                        <div>
                          <strong>Consumo estimado:</strong> {layout.billableLinearMeters.toFixed(2)}{' '}
                          m lineales (incluye {settings.plotterDragWasteCm} cm arrastre)
                        </div>
                        {item.calculationMode === 'elementos' && (
                          <div>
                            <strong>Medida pieza:</strong>{' '}
                            {formatMetricPair(
                              item.pieceWidthMm,
                              item.pieceHeightMm,
                              item.dimensionUnit ?? 'mm'
                            )}{' '}
                            · Calle {formatMetricValue(item.gapMm, item.dimensionUnit ?? 'mm')}
                          </div>
                        )}
                        <div className="pt-1">
                          <strong>Procesos de taller:</strong>
                          <ul className="mt-1 space-y-1">
                            <li>[ ] Corte en plotter ({layout.rotated ? 'rotado 90°' : '0°'})</li>
                            {item.includeWeeding && <li>[ ] Pelado / Despuntillado</li>}
                            {item.includeTransfer && <li>[ ] Aplicación Papel Transfer</li>}
                            {item.includeInstallation && <li>[ ] Colocación / Instalación</li>}
                          </ul>
                        </div>
                      </div>

                      <PlotterPreviewSVG layout={layout} compact forceLight />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
