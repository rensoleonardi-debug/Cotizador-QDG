import React from 'react';
import { Trash2 } from 'lucide-react';
import { calculatePlotterLayout } from '../engines/plotterEngine';
import { formatARS } from '../engines/formatters';
import {
  ComputedItemResult,
  MetricUnit,
  PlotterQuoteItem,
  StudioSettings,
  VinylRoll,
  WeedingDifficulty,
} from '../types/domain';
import { MetricInput } from './MetricInput';
import { PlotterPreviewSVG } from './PlotterPreviewSVG';

interface PlotterItemEditorProps {
  item: PlotterQuoteItem;
  computed: ComputedItemResult;
  rolls: VinylRoll[];
  settings: StudioSettings;
  onChange: (updated: PlotterQuoteItem) => void;
  onRemove: () => void;
}

export const PlotterItemEditor: React.FC<PlotterItemEditorProps> = ({
  item,
  computed,
  rolls,
  settings,
  onChange,
  onRemove,
}) => {
  const selectedRoll = rolls.find((r) => r.id === item.rollId) ?? rolls[0];
  const unit: MetricUnit = item.dimensionUnit ?? 'mm';
  const activeQty =
    item.calculationMode === 'metro_lineal'
      ? 1
      : item.quantities[item.selectedScaleIndex] ?? item.quantities[0] ?? 0;

  const layout = calculatePlotterLayout({
    mode: item.calculationMode,
    totalWidthCm: selectedRoll?.totalWidthCm ?? 61,
    usableWidthCm: selectedRoll?.usableWidthCm ?? 58,
    dragWasteCm: settings.plotterDragWasteCm,
    minBillableMeters: settings.plotterMinBillableMeters,
    linearLengthCm: item.linearLengthCm,
    pieceWidthMm: item.pieceWidthMm,
    pieceHeightMm: item.pieceHeightMm,
    gapMm: item.gapMm,
    quantity: activeQty,
    allowRotation: item.allowRotation,
  });

  const handleRollChange = (rollId: string) => {
    const found = rolls.find((r) => r.id === rollId);
    if (!found) return;
    onChange({ ...item, rollId: found.id, rollName: found.name });
  };

  const handleQuantityChange = (idx: number, raw: string) => {
    const next = [...item.quantities];
    const parsed = Math.max(0, Math.round(Number(raw) || 0));
    next[idx] = parsed;
    const currentActiveQty = next[item.selectedScaleIndex] ?? 0;
    const nextSelectedScale =
      parsed > 0 && currentActiveQty <= 0 ? idx : item.selectedScaleIndex;
    onChange({ ...item, quantities: next, selectedScaleIndex: nextSelectedScale });
  };

  return (
    <div className="fluent-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E2E2] pb-3 dark:border-[#3B3B3B]">
        <div className="flex min-w-[240px] flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
            <span className="font-semibold text-[#0067C0] dark:text-[#4CC2FF]">
              Plotter de Corte
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.rollName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {layout.billableLinearMeters.toFixed(2)} m lineales
            </span>
          </div>
          <input
            type="text"
            aria-label={`Título del ítem ${item.title}`}
            value={item.title}
            onChange={(e) => onChange({ ...item, title: e.target.value })}
            className="mt-0.5 w-full border-b border-transparent bg-transparent text-sm font-semibold text-[#1A1A1A] hover:border-[#CCCCCC] focus:border-[#0067C0] focus:outline-none dark:text-[#F3F3F3] dark:focus:border-[#4CC2FF]"
          />
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">Subtotal venta</div>
            <div className="font-mono text-base font-semibold tabular-nums text-[#1A1A1A] dark:text-[#F3F3F3]">
              {formatARS(computed.activeScale.subtotalPrice)}
            </div>
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Eliminar ítem ${item.title}`}
            className="rounded-[4px] p-1.5 text-[#5C5C5C] hover:bg-red-50 hover:text-red-600 dark:text-[#B0B0B0] dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Bobina de vinilo
            </label>
            <select
              aria-label="Seleccionar bobina de vinilo"
              value={item.rollId}
              onChange={(e) => handleRollChange(e.target.value)}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            >
              {rolls
                .filter((r) => r.active)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · Útil {r.usableWidthCm} cm ({formatARS(r.pricePerLinearMeter)}/m)
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Modo de cálculo
              </label>
              <div className="grid grid-cols-2 gap-1 rounded-[4px] border border-[#E2E2E2] bg-[#F3F3F3] p-0.5 dark:border-[#3B3B3B] dark:bg-[#202020]">
                <button
                  type="button"
                  onClick={() => onChange({ ...item, calculationMode: 'elementos' })}
                  className={`rounded-[3px] px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    item.calculationMode === 'elementos'
                      ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2B2B2B] dark:text-[#F3F3F3]'
                      : 'text-[#5C5C5C] dark:text-[#B0B0B0]'
                  }`}
                >
                  Por Piezas
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...item, calculationMode: 'metro_lineal' })}
                  className={`rounded-[3px] px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    item.calculationMode === 'metro_lineal'
                      ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2B2B2B] dark:text-[#F3F3F3]'
                      : 'text-[#5C5C5C] dark:text-[#B0B0B0]'
                  }`}
                >
                  Metro Lineal
                </button>
              </div>
            </div>

            <div className="sm:col-span-5">
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Unidad métrica
              </label>
              <div
                role="group"
                aria-label="Unidad métrica de plotter"
                className="grid grid-cols-3 gap-0.5 rounded-[4px] border border-[#E2E2E2] bg-[#F3F3F3] p-0.5 dark:border-[#3B3B3B] dark:bg-[#202020]"
              >
                {(['mm', 'cm', 'm'] as MetricUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onChange({ ...item, dimensionUnit: u })}
                    className={`rounded-[3px] px-1.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer ${
                      unit === u
                        ? 'bg-white text-[#0067C0] shadow-xs dark:bg-[#2B2B2B] dark:text-[#4CC2FF]'
                        : 'text-[#5C5C5C] dark:text-[#B0B0B0]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {item.calculationMode === 'metro_lineal' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                  Largo solicitado ({unit})
                </label>
                <MetricInput
                  canonicalValue={item.linearLengthCm}
                  canonicalBase="cm"
                  unit={unit}
                  minCanonical={0}
                  ariaLabel={`Largo solicitado en ${unit}`}
                  className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  onChangeCanonical={(nextCm) =>
                    onChange({
                      ...item,
                      linearLengthCm: Math.max(0, nextCm),
                    })
                  }
                />
              </div>
              <div className="rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] px-3 py-1.5 text-xs dark:border-[#3B3B3B] dark:bg-[#252525]">
                <div className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                  Incluye +{settings.plotterDragWasteCm} cm arrastre
                </div>
                <div className="font-mono font-semibold tabular-nums">
                  Mín. facturable: {settings.plotterMinBillableMeters} m
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-3 items-end gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5C5C5C] dark:text-[#B0B0B0] whitespace-nowrap">
                    Ancho pieza ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.pieceWidthMm}
                    unit={unit}
                    minCanonical={0}
                    ariaLabel={`Ancho de pieza de vinilo en ${unit}`}
                    onChangeCanonical={(nextMm) =>
                      onChange({
                        ...item,
                        pieceWidthMm: Math.max(0, nextMm),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5C5C5C] dark:text-[#B0B0B0] whitespace-nowrap">
                    Alto pieza ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.pieceHeightMm}
                    unit={unit}
                    minCanonical={0}
                    ariaLabel={`Alto de pieza de vinilo en ${unit}`}
                    onChangeCanonical={(nextMm) =>
                      onChange({
                        ...item,
                        pieceHeightMm: Math.max(0, nextMm),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5C5C5C] dark:text-[#B0B0B0] whitespace-nowrap">
                    Separación ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.gapMm}
                    unit={unit}
                    minCanonical={0}
                    fineStep
                    ariaLabel={`Separación entre cortes en ${unit}`}
                    onChangeCanonical={(nextMm) =>
                      onChange({ ...item, gapMm: Math.max(0, nextMm) })
                    }
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.allowRotation}
                  onChange={(e) => onChange({ ...item, allowRotation: e.target.checked })}
                  className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
                />
                <span>Permitir rotación a 90° para optimizar consumo</span>
              </label>
            </div>
          )}

          {/* Procesos complementarios */}
          <div className="space-y-2 border-t border-[#E2E2E2] pt-2.5 dark:border-[#3B3B3B]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.includeWeeding}
                  onChange={(e) => onChange({ ...item, includeWeeding: e.target.checked })}
                  className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
                />
                <span>Pelado / Despuntillado</span>
              </label>

              {item.includeWeeding && (
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Modo de cálculo de pelado"
                    value={item.weedingMode}
                    onChange={(e) =>
                      onChange({
                        ...item,
                        weedingMode: e.target.value as 'dificultad' | 'minutos',
                      })
                    }
                    className="fluent-input px-2 py-1 text-[11px]"
                  >
                    <option value="dificultad">Por dificultad</option>
                    <option value="minutos">Por minutos</option>
                  </select>

                  {item.weedingMode === 'dificultad' ? (
                    <select
                      aria-label="Dificultad de pelado"
                      value={item.weedingDifficulty}
                      onChange={(e) =>
                        onChange({
                          ...item,
                          weedingDifficulty: e.target.value as WeedingDifficulty,
                        })
                      }
                      className="fluent-input px-2 py-1 text-[11px]"
                    >
                      <option value="baja">Baja</option>
                      <option value="media">Media</option>
                      <option value="alta">Alta</option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        aria-label="Minutos estimados de pelado"
                        value={item.weedingMinutes}
                        onChange={(e) =>
                          onChange({
                            ...item,
                            weedingMinutes: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="fluent-input w-14 px-1.5 py-1 font-mono text-[11px] tabular-nums"
                      />
                      <span className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">min</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer">
              <input
                type="checkbox"
                checked={item.includeTransfer}
                onChange={(e) => onChange({ ...item, includeTransfer: e.target.checked })}
                className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
              />
              <span>
                Papel Transfer / Posicionador ({formatARS(settings.transferPaperPricePerMeter)}/m)
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.includeInstallation}
                  onChange={(e) => onChange({ ...item, includeInstallation: e.target.checked })}
                  className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
                />
                <span>Colocación / Instalación</span>
              </label>

              {item.includeInstallation && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step={500}
                    placeholder="Venta $"
                    aria-label="Precio de venta de colocación"
                    value={item.installationPrice}
                    onChange={(e) =>
                      onChange({
                        ...item,
                        installationPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    step={500}
                    placeholder="Costo $"
                    aria-label="Costo interno de colocación"
                    value={item.installationCost}
                    onChange={(e) =>
                      onChange({
                        ...item,
                        installationCost: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Vista SVG */}
        <div className="lg:col-span-4">
          <PlotterPreviewSVG layout={layout} />
        </div>

        {/* Multi-escala en modo elementos */}
        <div className="lg:col-span-3 flex flex-col gap-2">
          <div className="text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            {item.calculationMode === 'metro_lineal'
              ? 'Resumen de consumo'
              : 'Cotización multi-escala (hasta 3 cantidades)'}
          </div>

          {item.calculationMode === 'metro_lineal' ? (
            <div className="rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] p-3 text-xs dark:border-[#3B3B3B] dark:bg-[#252525]">
              <div className="flex justify-between">
                <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Largo + arrastre:</span>
                <span className="font-mono tabular-nums">
                  {layout.calculatedLinearMeters.toFixed(2)} m
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Metros facturables:</span>
                <span className="font-mono font-semibold tabular-nums">
                  {layout.billableLinearMeters.toFixed(2)} m
                </span>
              </div>
              <div className="mt-2 border-t border-[#E2E2E2] pt-2 flex justify-between dark:border-[#3B3B3B]">
                <span>Subtotal:</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatARS(computed.activeScale.subtotalPrice)}
                </span>
              </div>
            </div>
          ) : (
            [0, 1, 2].map((idx) => {
              const qVal = item.quantities[idx] ?? 0;
              const scaleData = computed.scales[idx];
              const isActive = item.selectedScaleIndex === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-[4px] border p-2 transition-colors ${
                    isActive
                      ? 'border-[#0067C0] bg-[#0067C0]/5 dark:border-[#4CC2FF] dark:bg-[#4CC2FF]/10'
                      : 'border-[#E2E2E2] bg-white dark:border-[#3B3B3B] dark:bg-[#252525]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name={`scale-${item.id}`}
                        checked={isActive}
                        disabled={qVal <= 0}
                        onChange={() => onChange({ ...item, selectedScaleIndex: idx })}
                        aria-label={`Seleccionar escala plotter ${idx + 1}`}
                        className="accent-[#0067C0]"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder={`Escala ${idx + 1}`}
                        aria-label={`Cantidad escala plotter ${idx + 1}`}
                        value={qVal}
                        onChange={(e) => handleQuantityChange(idx, e.target.value)}
                        className="fluent-input w-14 px-1.5 py-1 font-mono text-xs tabular-nums"
                      />
                      <span className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">u.</span>
                    </div>
                    {scaleData && qVal > 0 && (
                      <div className="ml-auto text-right leading-tight">
                        <div className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                          {formatARS(scaleData.subtotalPrice)}
                        </div>
                        <div className="font-mono text-[10px] tabular-nums whitespace-nowrap text-[#5C5C5C] dark:text-[#B0B0B0]">
                          {formatARS(scaleData.unitPrice)}/u · {scaleData.linearMeters?.toFixed(2)}m
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
