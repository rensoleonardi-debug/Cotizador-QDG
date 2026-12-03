import React from 'react';
import { Trash2 } from 'lucide-react';
import {
  calculateImposition,
  calculateLaserClicks,
  SHEET_PRESETS,
} from '../engines/impositionEngine';
import { formatARS } from '../engines/formatters';
import { formatMetricPair } from '../engines/metricUnits';
import {
  ColorMode,
  ComputedItemResult,
  LaserFinishing,
  LaserQuoteItem,
  MetricUnit,
  PaperSubstrate,
  SheetPresetId,
  StudioSettings,
} from '../types/domain';
import { ImpositionPreviewSVG } from './ImpositionPreviewSVG';
import { MetricInput } from './MetricInput';

interface LaserItemEditorProps {
  item: LaserQuoteItem;
  computed: ComputedItemResult;
  papers: PaperSubstrate[];
  finishings: LaserFinishing[];
  settings: StudioSettings;
  onChange: (updated: LaserQuoteItem) => void;
  onRemove: () => void;
}

const COLOR_MODES: Array<{ value: ColorMode; label: string }> = [
  { value: '4/0', label: '4/0 (Frente Color)' },
  { value: '4/1', label: '4/1 (Frente Color / Dorso Negro)' },
  { value: '4/4', label: '4/4 (Ambas Caras Color)' },
  { value: '1/0', label: '1/0 (Frente Negro)' },
  { value: '1/1', label: '1/1 (Ambas Caras Negro)' },
];

export const LaserItemEditor: React.FC<LaserItemEditorProps> = ({
  item,
  computed,
  papers,
  finishings,
  settings,
  onChange,
  onRemove,
}) => {
  const isFullPage = Boolean(item.isFullPage);
  const unit: MetricUnit = item.dimensionUnit ?? 'mm';
  const activeQty = item.quantities[item.selectedScaleIndex] ?? item.quantities[0] ?? 0;

  const imposition = calculateImposition({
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
    quantity: activeQty,
    extraSpoilageSheets: item.extraSpoilageSheets,
    fullPage: isFullPage,
  });

  const clicks = calculateLaserClicks(
    imposition.totalSheetsWithSpoilage,
    item.sheetWidthMm,
    item.sheetHeightMm,
    item.colorMode,
    settings.doubleClickOverA4
  );

  const handlePaperChange = (paperId: string) => {
    const found = papers.find((p) => p.id === paperId);
    if (!found) return;
    onChange({
      ...item,
      paperId: found.id,
      paperName: found.name,
    });
  };

  const handlePresetChange = (preset: SheetPresetId) => {
    if (preset === 'CUSTOM') {
      onChange({ ...item, sheetPreset: 'CUSTOM' });
      return;
    }
    const dims = SHEET_PRESETS[preset];
    onChange({
      ...item,
      sheetPreset: preset,
      sheetWidthMm: dims.widthMm,
      sheetHeightMm: dims.heightMm,
    });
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

  const toggleFinishing = (finId: string) => {
    const exists = item.selectedFinishingIds.includes(finId);
    const next = exists
      ? item.selectedFinishingIds.filter((id) => id !== finId)
      : [...item.selectedFinishingIds, finId];
    onChange({ ...item, selectedFinishingIds: next });
  };

  return (
    <div className="fluent-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E2E2] pb-3 dark:border-[#3B3B3B]">
        <div className="flex min-w-[240px] flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
            <span className="font-semibold text-[#0067C0] dark:text-[#4CC2FF]">
              Impresión Láser
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.paperName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {isFullPage
                ? `Página completa (${formatMetricPair(item.sheetWidthMm, item.sheetHeightMm, unit)})`
                : item.pieceWidthMm > 0 && item.pieceHeightMm > 0
                ? formatMetricPair(item.pieceWidthMm, item.pieceHeightMm, unit)
                : 'Sin medida'}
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
            <div className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
              Escala activa ({activeQty} u.)
            </div>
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

      {/* Selector de papel, formato pliego y modo color */}
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Papel / Sustrato
              </label>
              <select
                aria-label="Papel o sustrato"
                value={item.paperId}
                onChange={(e) => handlePaperChange(e.target.value)}
                className="fluent-input w-full px-2.5 py-1.5 text-xs"
              >
                {papers
                  .filter((p) => p.active)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatARS(p.pricePerSheet)}/pliego)
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Modo de color
              </label>
              <select
                aria-label="Modo de impresión color"
                value={item.colorMode}
                onChange={(e) => onChange({ ...item, colorMode: e.target.value as ColorMode })}
                className="fluent-input w-full px-2.5 py-1.5 text-xs"
              >
                {COLOR_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Modo de armado en pliego
              </label>
              <div
                role="group"
                aria-label="Modo de armado en pliego"
                className="grid grid-cols-2 gap-1 rounded-[4px] border border-[#E2E2E2] bg-[#F3F3F3] p-0.5 dark:border-[#3B3B3B] dark:bg-[#202020]"
              >
                <button
                  type="button"
                  onClick={() => onChange({ ...item, isFullPage: false })}
                  className={`rounded-[3px] px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    !isFullPage
                      ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2B2B2B] dark:text-[#F3F3F3]'
                      : 'text-[#5C5C5C] dark:text-[#B0B0B0]'
                  }`}
                >
                  Por piezas
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...item, isFullPage: true })}
                  className={`rounded-[3px] px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isFullPage
                      ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2B2B2B] dark:text-[#F3F3F3]'
                      : 'text-[#5C5C5C] dark:text-[#B0B0B0]'
                  }`}
                >
                  Página completa
                </button>
              </div>
            </div>

            <div className="sm:col-span-5">
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Unidad métrica
              </label>
              <div
                role="group"
                aria-label="Unidad métrica de impresión láser"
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

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Pliego
              </label>
              <select
                aria-label="Formato de pliego"
                value={item.sheetPreset}
                onChange={(e) => handlePresetChange(e.target.value as SheetPresetId)}
                className="fluent-input w-full px-2 py-1.5 text-xs"
              >
                {Object.entries(SHEET_PRESETS).map(([id, dims]) => (
                  <option key={id} value={id}>
                    {dims.label}
                  </option>
                ))}
                <option value="CUSTOM">Personalizado</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Ancho pliego ({unit})
              </label>
              <MetricInput
                canonicalValue={item.sheetWidthMm}
                unit={unit}
                minCanonical={10}
                ariaLabel={`Ancho del pliego en ${unit}`}
                onChangeCanonical={(nextMm) =>
                  onChange({
                    ...item,
                    sheetPreset: 'CUSTOM',
                    sheetWidthMm: Math.max(10, nextMm),
                  })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Alto pliego ({unit})
              </label>
              <MetricInput
                canonicalValue={item.sheetHeightMm}
                unit={unit}
                minCanonical={10}
                ariaLabel={`Alto del pliego en ${unit}`}
                onChangeCanonical={(nextMm) =>
                  onChange({
                    ...item,
                    sheetPreset: 'CUSTOM',
                    sheetHeightMm: Math.max(10, nextMm),
                  })
                }
              />
            </div>
          </div>

          {isFullPage ? (
            <div className="space-y-2 rounded-[4px] border border-[#0067C0]/30 bg-[#0067C0]/5 p-2.5 text-xs dark:border-[#4CC2FF]/30 dark:bg-[#4CC2FF]/10">
              <p className="text-[#1A1A1A] dark:text-[#F3F3F3]">
                Modo <strong>Página completa</strong> activo: 1 unidad ocupa el pliego entero (
                <span className="font-mono">
                  {formatMetricPair(item.sheetWidthMm, item.sheetHeightMm, unit)}
                </span>
                ), sin configurar medidas ni márgenes manuales.
              </p>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                  Demasía (+pliegos):
                </label>
                <input
                  type="number"
                  min={0}
                  aria-label="Pliegos extra de demasía y calibración"
                  value={item.extraSpoilageSheets}
                  onChange={(e) =>
                    onChange({
                      ...item,
                      extraSpoilageSheets: Math.max(0, Math.round(Number(e.target.value) || 0)),
                    })
                  }
                  className="fluent-input w-20 px-2 py-1 font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-4 items-end gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5C5C5C] dark:text-[#B0B0B0] whitespace-nowrap">
                    Pieza An. ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.pieceWidthMm}
                    unit={unit}
                    minCanonical={0}
                    ariaLabel={`Ancho de la pieza en ${unit}`}
                    onChangeCanonical={(nextMm) =>
                      onChange({ ...item, pieceWidthMm: Math.max(0, nextMm) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5C5C5C] dark:text-[#B0B0B0] whitespace-nowrap">
                    Pieza Al. ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.pieceHeightMm}
                    unit={unit}
                    minCanonical={0}
                    ariaLabel={`Alto de la pieza en ${unit}`}
                    onChangeCanonical={(nextMm) =>
                      onChange({ ...item, pieceHeightMm: Math.max(0, nextMm) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5C5C5C] dark:text-[#B0B0B0] whitespace-nowrap">
                    Calle ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.gapMm}
                    unit={unit}
                    minCanonical={0}
                    fineStep
                    ariaLabel={`Separación entre piezas en ${unit}`}
                    onChangeCanonical={(nextMm) => onChange({ ...item, gapMm: Math.max(0, nextMm) })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5C5C5C] dark:text-[#B0B0B0] whitespace-nowrap">
                    Demasía (+pl.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    aria-label="Pliegos extra de demasía y calibración"
                    value={item.extraSpoilageSheets}
                    onChange={(e) =>
                      onChange({
                        ...item,
                        extraSpoilageSheets: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      })
                    }
                    className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                    Pinza Sup. ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.marginTopMm}
                    unit={unit}
                    minCanonical={0}
                    fineStep
                    ariaLabel={`Margen superior no imprimible en ${unit}`}
                    className="fluent-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                    onChangeCanonical={(nextMm) =>
                      onChange({ ...item, marginTopMm: Math.max(0, nextMm) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                    Pinza Inf. ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.marginBottomMm}
                    unit={unit}
                    minCanonical={0}
                    fineStep
                    ariaLabel={`Margen inferior no imprimible en ${unit}`}
                    className="fluent-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                    onChangeCanonical={(nextMm) =>
                      onChange({ ...item, marginBottomMm: Math.max(0, nextMm) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                    Pinza Izq. ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.marginLeftMm}
                    unit={unit}
                    minCanonical={0}
                    fineStep
                    ariaLabel={`Margen izquierdo no imprimible en ${unit}`}
                    className="fluent-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                    onChangeCanonical={(nextMm) =>
                      onChange({ ...item, marginLeftMm: Math.max(0, nextMm) })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                    Pinza Der. ({unit})
                  </label>
                  <MetricInput
                    canonicalValue={item.marginRightMm}
                    unit={unit}
                    minCanonical={0}
                    fineStep
                    ariaLabel={`Margen derecho no imprimible en ${unit}`}
                    className="fluent-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                    onChangeCanonical={(nextMm) =>
                      onChange({ ...item, marginRightMm: Math.max(0, nextMm) })
                    }
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={!item.allowRotation}
                  onChange={(e) => onChange({ ...item, allowRotation: !e.target.checked })}
                  className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
                />
                <span>Bloquear rotación (respetar sentido de fibra del papel)</span>
              </label>
            </>
          )}
        </div>

        {/* Diagrama SVG en vivo + Clics */}
        <div className="lg:col-span-4">
          <ImpositionPreviewSVG imposition={imposition} unit={unit} />
          <div className="mt-2 space-y-1 rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] px-3 py-2 text-xs dark:border-[#3B3B3B] dark:bg-[#252525]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Pliegos c/demasía:</span>
              <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                {imposition.sheetsRequired} + {imposition.extraSpoilageSheets} ={' '}
                {imposition.totalSheetsWithSpoilage}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">
                Clics ({clicks.isDoubleClickApplied ? '2× > A4' : '1× A4'}):
              </span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                {clicks.colorClicks} color · {clicks.bwClicks} negro
              </span>
            </div>
          </div>
        </div>

        {/* Multi-Escala (hasta 3 cantidades) */}
        <div className="lg:col-span-3 flex flex-col gap-2">
          <div className="text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Cotización multi-escala (hasta 3 cantidades)
          </div>
          {[0, 1, 2].map((idx) => {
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
                      aria-label={`Seleccionar escala ${idx + 1}`}
                      className="accent-[#0067C0]"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder={`Escala ${idx + 1}`}
                      aria-label={`Cantidad escala ${idx + 1}`}
                      value={qVal}
                      onChange={(e) => handleQuantityChange(idx, e.target.value)}
                      className="fluent-input w-16 px-1.5 py-1 font-mono text-xs tabular-nums"
                    />
                    <span className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">u.</span>
                  </div>
                  {scaleData && qVal > 0 && (
                    <div className="ml-auto text-right leading-tight">
                      <div className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {formatARS(scaleData.subtotalPrice)}
                      </div>
                      <div className="font-mono text-[10px] tabular-nums whitespace-nowrap text-[#5C5C5C] dark:text-[#B0B0B0]">
                        {formatARS(scaleData.unitPrice)} c/u
                        {scaleData.volumeDiscountPct ? ` · -${scaleData.volumeDiscountPct}%` : ''}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Preprensa y Terminaciones */}
      <div className="mt-3 border-t border-[#E2E2E2] pt-3 dark:border-[#3B3B3B]">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Preprensa y terminaciones
          </span>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer">
              <input
                type="checkbox"
                checked={item.includePrepressFee}
                onChange={(e) => onChange({ ...item, includePrepressFee: e.target.checked })}
                className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
              />
              <span>Armado / revisión de originales</span>
            </label>
            {item.includePrepressFee && (
              <input
                type="number"
                min={0}
                step={500}
                aria-label="Cargo por armado y revisión de originales"
                value={item.prepressPrice}
                onChange={(e) =>
                  onChange({ ...item, prepressPrice: Math.max(0, Number(e.target.value) || 0) })
                }
                className="fluent-input w-24 px-2 py-0.5 font-mono text-xs tabular-nums"
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {finishings
            .filter((f) => f.active)
            .map((fin) => {
              const checked = item.selectedFinishingIds.includes(fin.id);
              const unitLabel =
                fin.unitType === 'fijo'
                  ? 'fijo'
                  : fin.unitType === 'por_pliego'
                  ? '/pliego'
                  : '/u.';
              return (
                <label
                  key={fin.id}
                  className={`flex items-start gap-2 rounded-[4px] border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                    checked
                      ? 'border-[#0067C0] bg-[#0067C0]/5 dark:border-[#4CC2FF] dark:bg-[#4CC2FF]/10'
                      : 'border-[#E2E2E2] hover:bg-[#F9F9F9] dark:border-[#3B3B3B] dark:hover:bg-[#333333]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFinishing(fin.id)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-[2px] accent-[#0067C0]"
                  />
                  <span className="leading-tight">
                    <span className="block font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">
                      {fin.name}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-[#5C5C5C] dark:text-[#B0B0B0]">
                      {formatARS(fin.pricePerUnit)} {unitLabel}
                    </span>
                  </span>
                </label>
              );
            })}
        </div>
      </div>
    </div>
  );
};
