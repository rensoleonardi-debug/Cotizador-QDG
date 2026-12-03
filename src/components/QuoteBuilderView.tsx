import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  Layers,
  MessageSquareText,
  PenTool,
  Printer,
  Save,
  Scissors,
  Wrench,
} from 'lucide-react';
import { computeItemPricing, computeQuoteTotals } from '../engines/pricingEngine';
import { copyTextToClipboard, generateWhatsAppMessage } from '../engines/formatters';
import {
  Client,
  ComputedItemResult,
  DesignQuoteItem,
  DesignService,
  LaserFinishing,
  LaserQuoteItem,
  MetricUnit,
  PaperSubstrate,
  PlotterQuoteItem,
  Quote,
  QuoteItem,
  QuoteStatus,
  StudioSettings,
  VinylRoll,
} from '../types/domain';
import { DesignItemEditor } from './DesignItemEditor';
import { LaserItemEditor } from './LaserItemEditor';
import { PdfExportModal } from './PdfExportModal';
import { PlotterItemEditor } from './PlotterItemEditor';
import { ProfitabilityPanel } from './ProfitabilityPanel';
import { WorkshopOrderModal } from './WorkshopOrderModal';

interface QuoteBuilderViewProps {
  quote: Quote;
  onChangeQuote: (updated: Quote) => void;
  onSaveQuote: (quoteToSave: Quote) => Promise<void>;
  onNewQuote: () => void;
  onSaveSettings?: (updated: StudioSettings) => Promise<void>;
  settings: StudioSettings;
  designServices: DesignService[];
  papers: PaperSubstrate[];
  finishings: LaserFinishing[];
  rolls: VinylRoll[];
  clients: Client[];
}

const STATUS_OPTIONS: Array<{ value: QuoteStatus; label: string }> = [
  { value: 'borrador', label: 'Borrador' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'aprobado', label: 'Aprobado' },
  { value: 'rechazado', label: 'Rechazado' },
  { value: 'vencido', label: 'Vencido' },
];

export const QuoteBuilderView: React.FC<QuoteBuilderViewProps> = ({
  quote,
  onChangeQuote,
  onSaveQuote,
  onNewQuote,
  onSaveSettings,
  settings,
  designServices,
  papers,
  finishings,
  rolls,
  clients,
}) => {
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedWA, setCopiedWA] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showWorkshopModal, setShowWorkshopModal] = useState(false);

  const itemResults = useMemo(() => {
    const map: Record<string, ComputedItemResult> = {};
    for (const item of quote.items) {
      map[item.id] = computeItemPricing(
        item,
        quote.profile,
        settings,
        papers,
        finishings,
        rolls
      );
    }
    return map;
  }, [quote.items, quote.profile, settings, papers, finishings, rolls]);

  const totals = useMemo(() => {
    const list = quote.items.map((it) => itemResults[it.id]).filter(Boolean);
    return computeQuoteTotals(list, quote.depositPercent);
  }, [quote.items, itemResults, quote.depositPercent]);

  const handleSelectClient = (clientId: string) => {
    if (!clientId) {
      onChangeQuote({ ...quote, clientId: undefined });
      return;
    }
    const found = clients.find((c) => c.id === clientId);
    if (!found) return;
    onChangeQuote({
      ...quote,
      clientId: found.id,
      clientName: found.name,
      clientCompany: found.company ?? '',
      clientPhone: found.phone ?? '',
      clientEmail: found.email ?? '',
      profile: found.defaultProfile,
    });
  };

  const addDesignItem = () => {
    const newItem: DesignQuoteItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'diseno',
      serviceId: undefined,
      title: 'Servicio de Diseño Gráfico',
      category: 'Identidad Visual',
      description: '',
      pricingMode: 'fija',
      baseTariff: 0,
      estimatedHours: 0,
      complexity: 'basico',
      proposalsIncluded: 0,
      revisionsIncluded: 0,
      extraRevisionsCount: 0,
      extraRevisionPrice: 0,
      includeEditableFiles: false,
      isExpress: false,
    };
    onChangeQuote({ ...quote, items: [...quote.items, newItem] });
  };

  const activeMetricUnit: MetricUnit = quote.metricUnit ?? 'mm';

  const handleGlobalMetricUnit = (unit: MetricUnit) => {
    onChangeQuote({
      ...quote,
      metricUnit: unit,
      items: quote.items.map((it) =>
        it.kind === 'laser' || it.kind === 'plotter'
          ? { ...it, dimensionUnit: unit }
          : it
      ),
    });
  };

  const addLaserItem = () => {
    const pap =
      papers.find((p) => p.active && p.id === 'pap-ilu-mate-300') ??
      papers.find((p) => p.active) ??
      papers[0];
    const newItem: LaserQuoteItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'laser',
      title: 'Impresión Láser',
      isFullPage: false,
      dimensionUnit: activeMetricUnit,
      paperId: pap?.id ?? '',
      paperName: pap?.name ?? 'Ilustración Mate 300g',
      sheetPreset: 'SRA3',
      sheetWidthMm: 320,
      sheetHeightMm: 450,
      pieceWidthMm: 0,
      pieceHeightMm: 0,
      marginTopMm: 0,
      marginBottomMm: 0,
      marginLeftMm: 0,
      marginRightMm: 0,
      gapMm: 0,
      allowRotation: true,
      extraSpoilageSheets: 0,
      colorMode: '4/0',
      quantities: [0, 0, 0],
      selectedScaleIndex: 0,
      includePrepressFee: false,
      prepressPrice: 0,
      prepressCost: 0,
      selectedFinishingIds: [],
    };
    onChangeQuote({ ...quote, items: [...quote.items, newItem] });
  };

  const addPlotterItem = () => {
    const roll =
      rolls.find((r) => r.active && r.id === 'vin-cal-mate-61') ??
      rolls.find((r) => r.active) ??
      rolls[0];
    const newItem: PlotterQuoteItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'plotter',
      title: 'Plotter de Corte',
      dimensionUnit: activeMetricUnit,
      rollId: roll?.id ?? '',
      rollName: roll?.name ?? 'Vinilo Calandrado Mate (61 cm)',
      calculationMode: 'elementos',
      linearLengthCm: 0,
      pieceWidthMm: 0,
      pieceHeightMm: 0,
      gapMm: 0,
      allowRotation: true,
      quantities: [0, 0, 0],
      selectedScaleIndex: 0,
      includeWeeding: false,
      weedingMode: 'dificultad',
      weedingDifficulty: 'baja',
      weedingMinutes: 0,
      includeTransfer: false,
      includeInstallation: false,
      installationPrice: 0,
      installationCost: 0,
    };
    onChangeQuote({ ...quote, items: [...quote.items, newItem] });
  };

  const updateItem = (updated: QuoteItem) => {
    onChangeQuote({
      ...quote,
      items: quote.items.map((it) => (it.id === updated.id ? updated : it)),
    });
  };

  const removeItem = (itemId: string) => {
    onChangeQuote({
      ...quote,
      items: quote.items.filter((it) => it.id !== itemId),
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveQuote({
        ...quote,
        updatedAt: new Date().toISOString(),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    const text = generateWhatsAppMessage(quote, settings, itemResults, totals);
    await copyTextToClipboard(text);
    setCopiedWA(true);
    setTimeout(() => setCopiedWA(false), 2500);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Columna principal: Cabecera + Ítems */}
      <div className="space-y-4 lg:col-span-9">
        {/* Cabecera del Presupuesto */}
        <section className="fluent-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E2E2] pb-3 dark:border-[#3B3B3B]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-bold text-[#0067C0] dark:text-[#4CC2FF]">
                {quote.number}
              </span>
              <span className="text-xs text-[#5C5C5C] dark:text-[#B0B0B0]" aria-hidden="true">
                ·
              </span>
              <select
                aria-label="Estado del presupuesto"
                value={quote.status}
                onChange={(e) =>
                  onChangeQuote({ ...quote, status: e.target.value as QuoteStatus })
                }
                className="fluent-input px-2.5 py-1 text-xs font-medium"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st.value} value={st.value}>
                    Estado: {st.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Selector Global Unidad Métrica + Consumidor Final vs Gremio */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                  Unidad:
                </span>
                <div
                  role="group"
                  aria-label="Selector global de unidad métrica"
                  className="inline-flex rounded-[4px] border border-[#E2E2E2] bg-[#F3F3F3] p-0.5 dark:border-[#3B3B3B] dark:bg-[#202020]"
                >
                  {(['mm', 'cm', 'm'] as MetricUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleGlobalMetricUnit(u)}
                      className={`rounded-[3px] px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        activeMetricUnit === u
                          ? 'bg-[#0067C0] text-white dark:bg-[#0078D4]'
                          : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                      }`}
                    >
                      {u === 'm' ? 'metros' : u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                  Tarifa global:
                </span>
                <div
                  role="group"
                  aria-label="Selector global Consumidor Final o Gremio"
                  className="inline-flex rounded-[4px] border border-[#E2E2E2] bg-[#F3F3F3] p-0.5 dark:border-[#3B3B3B] dark:bg-[#202020]"
                >
                  <button
                    type="button"
                    onClick={() => onChangeQuote({ ...quote, profile: 'consumidor_final' })}
                    className={`rounded-[3px] px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      quote.profile === 'consumidor_final'
                        ? 'bg-[#0067C0] text-white dark:bg-[#0078D4]'
                        : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                    }`}
                  >
                    Consumidor Final
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeQuote({ ...quote, profile: 'gremio' })}
                    className={`rounded-[3px] px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      quote.profile === 'gremio'
                        ? 'bg-[#0067C0] text-white dark:bg-[#0078D4]'
                        : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                    }`}
                  >
                    Gremio
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Cliente registrado
              </label>
              <select
                aria-label="Seleccionar cliente guardado"
                value={quote.clientId ?? ''}
                onChange={(e) => handleSelectClient(e.target.value)}
                className="fluent-input w-full px-2.5 py-1.5 text-xs"
              >
                <option value="">Cliente nuevo / Ocasional</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.company ? ` (${c.company})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Nombre del cliente
              </label>
              <input
                type="text"
                placeholder="Ej: Sofía Martínez"
                aria-label="Nombre del cliente"
                value={quote.clientName}
                onChange={(e) => onChangeQuote({ ...quote, clientName: e.target.value })}
                className="fluent-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Proyecto / Referencia
              </label>
              <input
                type="text"
                placeholder="Ej: Papelería + Vidriera local"
                aria-label="Título del proyecto"
                value={quote.projectTitle}
                onChange={(e) => onChangeQuote({ ...quote, projectTitle: e.target.value })}
                className="fluent-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Plazo de entrega
              </label>
              <input
                type="text"
                aria-label="Plazo estimado de entrega"
                value={quote.deliveryTimeframe}
                onChange={(e) => onChangeQuote({ ...quote, deliveryTimeframe: e.target.value })}
                className="fluent-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E2E2] pt-3 dark:border-[#3B3B3B]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={addDesignItem}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] whitespace-nowrap cursor-pointer"
              >
                <PenTool className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]" />
                + Diseño Gráfico
              </button>
              <button
                type="button"
                onClick={addLaserItem}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] whitespace-nowrap cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]" />
                + Impresión Láser
              </button>
              <button
                type="button"
                onClick={addPlotterItem}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] whitespace-nowrap cursor-pointer"
              >
                <Scissors className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]" />
                + Plotter de Corte
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onNewQuote}
                className="rounded-[4px] border border-[#CCCCCC] px-2.5 py-1.5 text-xs font-medium text-[#5C5C5C] hover:bg-[#F3F3F3] dark:border-[#505050] dark:text-[#B0B0B0] dark:hover:bg-[#353535] cursor-pointer"
              >
                Nuevo
              </button>
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                disabled={quote.items.length === 0}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] disabled:opacity-50 dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] whitespace-nowrap cursor-pointer"
              >
                {copiedWA ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copiado WhatsApp
                  </>
                ) : (
                  <>
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Copiar WhatsApp
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowPdfModal(true)}
                disabled={quote.items.length === 0}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] disabled:opacity-50 dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] whitespace-nowrap cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                Exportar PDF
              </button>
              {quote.status === 'aprobado' && (
                <button
                  type="button"
                  onClick={() => setShowWorkshopModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-emerald-600/40 bg-emerald-600/10 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-600/20 dark:border-emerald-400/40 dark:text-emerald-400 whitespace-nowrap cursor-pointer"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Orden de Trabajo
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0067C0] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] disabled:opacity-60 dark:bg-[#0078D4] dark:hover:bg-[#106EBE] whitespace-nowrap cursor-pointer"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Guardado
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Guardando...' : 'Guardar'}
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Lista unificada de ítems mixtos */}
        {quote.items.length === 0 ? (
          <div className="fluent-card flex flex-col items-center justify-center px-6 py-14 text-center">
            <Printer className="h-8 w-8 text-[#5C5C5C] dark:text-[#B0B0B0]" />
            <h3 className="mt-3 text-sm font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
              El presupuesto está vacío
            </h3>
            <p className="mt-1 max-w-md text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Combiná ítems de Diseño Gráfico, Impresión Láser (hasta SRA3+) y Plotter de Corte en
              una misma cotización.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={addDesignItem}
                className="rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:hover:bg-[#353535] cursor-pointer"
              >
                Agregar Diseño
              </button>
              <button
                type="button"
                onClick={addLaserItem}
                className="rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:hover:bg-[#353535] cursor-pointer"
              >
                Agregar Impresión Láser
              </button>
              <button
                type="button"
                onClick={addPlotterItem}
                className="rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:hover:bg-[#353535] cursor-pointer"
              >
                Agregar Plotter de Corte
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {quote.items.map((item) => {
              const computed = itemResults[item.id];
              if (!computed) return null;
              if (item.kind === 'diseno') {
                return (
                  <DesignItemEditor
                    key={item.id}
                    item={item}
                    computed={computed}
                    services={designServices}
                    settings={settings}
                    onChange={updateItem}
                    onRemove={() => removeItem(item.id)}
                  />
                );
              }
              if (item.kind === 'laser') {
                return (
                  <LaserItemEditor
                    key={item.id}
                    item={item}
                    computed={computed}
                    papers={papers}
                    finishings={finishings}
                    settings={settings}
                    onChange={updateItem}
                    onRemove={() => removeItem(item.id)}
                  />
                );
              }
              return (
                <PlotterItemEditor
                  key={item.id}
                  item={item}
                  computed={computed}
                  rolls={rolls}
                  settings={settings}
                  onChange={updateItem}
                  onRemove={() => removeItem(item.id)}
                />
              );
            })}
          </div>
        )}

        {/* Notas y condiciones del presupuesto */}
        <section className="fluent-card p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Notas internas / Especificaciones adicionales
              </label>
              <input
                type="text"
                aria-label="Notas adicionales del presupuesto"
                placeholder="Ej: Entregar en cajas rotuladas, cliente retira por taller..."
                value={quote.notes ?? ''}
                onChange={(e) => onChangeQuote({ ...quote, notes: e.target.value })}
                className="fluent-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                Seña requerida (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                aria-label="Porcentaje de seña"
                value={quote.depositPercent}
                onChange={(e) =>
                  onChangeQuote({
                    ...quote,
                    depositPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                  })
                }
                className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Columna derecha: Panel Interno de Rentabilidad */}
      <div className="lg:col-span-3">
        <ProfitabilityPanel
          items={quote.items}
          results={itemResults}
          totals={totals}
          profile={quote.profile}
          depositPercent={quote.depositPercent}
        />
      </div>

      <PdfExportModal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        quote={quote}
        settings={settings}
        itemResults={itemResults}
        totals={totals}
        onSaveSettings={onSaveSettings}
      />

      <WorkshopOrderModal
        isOpen={showWorkshopModal}
        onClose={() => setShowWorkshopModal(false)}
        quote={quote}
        settings={settings}
        finishings={finishings}
        rolls={rolls}
      />
    </div>
  );
};
