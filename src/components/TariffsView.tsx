import React, { useMemo, useState } from 'react';
import { Check, Plus, RefreshCw, Share2, Trash2 } from 'lucide-react';
import { formatARS } from '../engines/formatters';
import { roundCommercial } from '../engines/pricingEngine';
import {
  DesignCategory,
  DesignService,
  LaserFinishing,
  PaperSubstrate,
  RoundingStep,
  StudioSettings,
  VinylRoll,
} from '../types/domain';
import { PriceListShareModal } from './PriceListShareModal';

interface TariffsViewProps {
  settings: StudioSettings;
  designServices: DesignService[];
  papers: PaperSubstrate[];
  finishings: LaserFinishing[];
  rolls: VinylRoll[];
  onSaveDesignService: (service: DesignService) => Promise<void>;
  onDeleteDesignService: (id: string) => Promise<void>;
  onSavePaper: (paper: PaperSubstrate) => Promise<void>;
  onDeletePaper: (id: string) => Promise<void>;
  onSaveFinishing: (finishing: LaserFinishing) => Promise<void>;
  onDeleteFinishing: (id: string) => Promise<void>;
  onSaveRoll: (roll: VinylRoll) => Promise<void>;
  onDeleteRoll: (id: string) => Promise<void>;
  onBulkUpdatePrices: (params: {
    target:
      | 'all_papers'
      | 'paper_ilustracion'
      | 'all_rolls'
      | 'all_design'
      | 'all_finishings';
    mode: 'percent' | 'fixed';
    amount: number;
    rounding: RoundingStep;
    applyToCostToo: boolean;
  }) => Promise<number>;
}

type TariffTab = 'papers' | 'rolls' | 'design' | 'finishings';

export const TariffsView: React.FC<TariffsViewProps> = ({
  settings,
  designServices,
  papers,
  finishings,
  rolls,
  onSaveDesignService,
  onDeleteDesignService,
  onSavePaper,
  onDeletePaper,
  onSaveFinishing,
  onDeleteFinishing,
  onSaveRoll,
  onDeleteRoll,
  onBulkUpdatePrices,
}) => {
  const [activeTab, setActiveTab] = useState<TariffTab>('papers');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [bulkTarget, setBulkTarget] = useState<
    'all_papers' | 'paper_ilustracion' | 'all_rolls' | 'all_design' | 'all_finishings'
  >('all_papers');
  const [bulkMode, setBulkMode] = useState<'percent' | 'fixed'>('percent');
  const [bulkAmount, setBulkAmount] = useState<number>(10);
  const [bulkRounding, setBulkRounding] = useState<RoundingStep>(500);
  const [applyToCostToo, setApplyToCostToo] = useState<boolean>(true);
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

  const previewSample = useMemo(() => {
    const samplePrice =
      bulkTarget === 'all_rolls'
        ? rolls[0]?.pricePerLinearMeter ?? 14500
        : bulkTarget === 'all_design'
        ? designServices[0]?.basePrice ?? 120000
        : bulkTarget === 'all_finishings'
        ? finishings[0]?.pricePerUnit ?? 3500
        : papers[0]?.pricePerSheet ?? 780;

    const raw =
      bulkMode === 'percent' ? samplePrice * (1 + bulkAmount / 100) : samplePrice + bulkAmount;
    const rounded = roundCommercial(raw, bulkRounding);
    return { before: samplePrice, after: rounded };
  }, [bulkTarget, bulkMode, bulkAmount, bulkRounding, rolls, designServices, finishings, papers]);

  const handleBulkSubmit = async () => {
    const count = await onBulkUpdatePrices({
      target: bulkTarget,
      mode: bulkMode,
      amount: bulkAmount,
      rounding: bulkRounding,
      applyToCostToo,
    });
    setBulkFeedback(`Se actualizaron ${count} ítems con redondeo a $${bulkRounding}.`);
    setTimeout(() => setBulkFeedback(null), 3500);
  };

  const handleAddPaper = () => {
    onSavePaper({
      id: `pap-${Date.now()}`,
      name: 'Nuevo Papel SRA3',
      type: 'Ilustración Mate',
      grammage: 250,
      costPerSheet: 280,
      pricePerSheet: 700,
      defaultSheetPreset: 'SRA3',
      active: true,
    });
  };

  const handleAddRoll = () => {
    onSaveRoll({
      id: `vin-${Date.now()}`,
      name: 'Nueva Bobina Vinilo 61 cm',
      materialType: 'Calandrado Mate',
      totalWidthCm: 61,
      usableWidthCm: 58,
      costPerLinearMeter: 5000,
      pricePerLinearMeter: 14000,
      active: true,
    });
  };

  const handleAddDesign = () => {
    onSaveDesignService({
      id: `ds-${Date.now()}`,
      category: 'Identidad Visual',
      name: 'Nuevo Servicio de Diseño',
      description: 'Descripción del entregable',
      basePrice: 80000,
      estimatedHours: 4,
      defaultProposals: 2,
      defaultRevisionRounds: 2,
      extraRevisionPrice: 14000,
      active: true,
    });
  };

  const handleAddFinishing = () => {
    onSaveFinishing({
      id: `fin-${Date.now()}`,
      name: 'Nueva Terminación',
      unitType: 'por_pliego',
      costPerUnit: 200,
      pricePerUnit: 550,
      active: true,
    });
  };

  return (
    <div className="space-y-4">
      {/* Actualización Masiva de Precios */}
      <section className="fluent-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] pb-3 dark:border-[#3B3B3B]">
          <div>
            <h2 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
              Actualización Masiva de Precios (Redondeo Comercial)
            </h2>
            <p className="text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Aplicá aumentos porcentuales o fijos por categoría con redondeo automático hacia arriba
            </p>
          </div>
          {bulkFeedback && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              {bulkFeedback}
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Categoría a actualizar
            </label>
            <select
              aria-label="Categoría para actualización masiva"
              value={bulkTarget}
              onChange={(e) => setBulkTarget(e.target.value as typeof bulkTarget)}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            >
              <option value="all_papers">Todos los papeles láser</option>
              <option value="paper_ilustracion">Solo papeles Ilustración</option>
              <option value="all_rolls">Todas las bobinas de vinilo</option>
              <option value="all_design">Todos los servicios de diseño</option>
              <option value="all_finishings">Todas las terminaciones</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Tipo de ajuste
            </label>
            <select
              aria-label="Tipo de aumento"
              value={bulkMode}
              onChange={(e) => setBulkMode(e.target.value as 'percent' | 'fixed')}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            >
              <option value="percent">Porcentaje (%)</option>
              <option value="fixed">Monto fijo ($)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Valor ({bulkMode === 'percent' ? '%' : '$'})
            </label>
            <input
              type="number"
              aria-label="Valor del ajuste masivo"
              value={bulkAmount}
              onChange={(e) => setBulkAmount(Number(e.target.value) || 0)}
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Redondeo hacia arriba
            </label>
            <select
              aria-label="Múltiplo de redondeo comercial"
              value={bulkRounding}
              onChange={(e) => setBulkRounding(Number(e.target.value) as RoundingStep)}
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs"
            >
              <option value={100}>Múltiplos de $ 100</option>
              <option value={500}>Múltiplos de $ 500</option>
              <option value={1000}>Múltiplos de $ 1.000</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <button
              type="button"
              onClick={handleBulkSubmit}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#0067C0] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] dark:bg-[#0078D4] dark:hover:bg-[#106EBE] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Aplicar aumento
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={applyToCostToo}
              onChange={(e) => setApplyToCostToo(e.target.checked)}
              className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
            />
            <span>Actualizar también los costos internos proporcionalmente</span>
          </label>
          <span className="font-mono tabular-nums">
            Ejemplo en primer ítem: {formatARS(previewSample.before)} →{' '}
            <strong className="text-[#1A1A1A] dark:text-[#F3F3F3]">
              {formatARS(previewSample.after)}
            </strong>
          </span>
        </div>
      </section>

      {/* Navegación por catálogos */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-[4px] border border-[#E2E2E2] bg-[#EAEAEA] p-0.5 dark:border-[#3B3B3B] dark:bg-[#252525]">
          {(
            [
              ['papers', `Papeles Láser (${papers.length})`],
              ['rolls', `Bobinas Plotter (${rolls.length})`],
              ['design', `Diseño Gráfico (${designServices.length})`],
              ['finishings', `Terminaciones (${finishings.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === id
                  ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2B2B2B] dark:text-[#F3F3F3]'
                  : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0067C0] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] dark:bg-[#0078D4] dark:hover:bg-[#106EBE] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Compartir lista de precios
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeTab === 'papers') handleAddPaper();
              else if (activeTab === 'rolls') handleAddRoll();
              else if (activeTab === 'design') handleAddDesign();
              else handleAddFinishing();
            }}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar nuevo ítem
          </button>
        </div>
      </div>

      {/* Tabla del catálogo activo */}
      <div className="fluent-card overflow-x-auto">
        {activeTab === 'papers' && (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F9F9F9] text-[11px] font-semibold text-[#5C5C5C] dark:border-[#3B3B3B] dark:bg-[#252525] dark:text-[#B0B0B0]">
                <th className="px-3 py-2.5">Nombre del Papel</th>
                <th className="px-3 py-2.5">Tipo</th>
                <th className="px-3 py-2.5">Gramaje</th>
                <th className="px-3 py-2.5">Costo Pliego ($)</th>
                <th className="px-3 py-2.5">Precio Venta ($)</th>
                <th className="px-3 py-2.5 text-right">Quitar</th>
              </tr>
            </thead>
            <tbody>
              {papers.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-[#E2E2E2] last:border-b-0 dark:border-[#3B3B3B]"
                >
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      aria-label={`Nombre de ${p.name}`}
                      value={p.name}
                      onChange={(e) => onSavePaper({ ...p, name: e.target.value })}
                      className="fluent-input w-full px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      aria-label={`Tipo de papel ${p.name}`}
                      value={p.type}
                      onChange={(e) =>
                        onSavePaper({ ...p, type: e.target.value as PaperSubstrate['type'] })
                      }
                      className="fluent-input px-2 py-1 text-xs"
                    >
                      {[
                        'Obra',
                        'Ilustración Mate',
                        'Ilustración Brillo',
                        'Opalina',
                        'Kraft',
                        'Autoadhesivo Papel',
                        'Autoadhesivo OPP/Vinilo Láser',
                        'Vegetal',
                        'Texturados',
                      ].map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Gramaje de ${p.name}`}
                      value={p.grammage}
                      onChange={(e) =>
                        onSavePaper({ ...p, grammage: Number(e.target.value) || 80 })
                      }
                      className="fluent-input w-20 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Costo por pliego de ${p.name}`}
                      value={p.costPerSheet}
                      onChange={(e) =>
                        onSavePaper({ ...p, costPerSheet: Number(e.target.value) || 0 })
                      }
                      className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Precio de venta de ${p.name}`}
                      value={p.pricePerSheet}
                      onChange={(e) =>
                        onSavePaper({ ...p, pricePerSheet: Number(e.target.value) || 0 })
                      }
                      className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onDeletePaper(p.id)}
                      aria-label={`Eliminar ${p.name}`}
                      className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-red-50 hover:text-red-600 dark:text-[#B0B0B0] dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'rolls' && (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F9F9F9] text-[11px] font-semibold text-[#5C5C5C] dark:border-[#3B3B3B] dark:bg-[#252525] dark:text-[#B0B0B0]">
                <th className="px-3 py-2.5">Material / Bobina</th>
                <th className="px-3 py-2.5">Ancho Total (cm)</th>
                <th className="px-3 py-2.5">Ancho Útil (cm)</th>
                <th className="px-3 py-2.5">Costo/m ($)</th>
                <th className="px-3 py-2.5">Precio/m ($)</th>
                <th className="px-3 py-2.5 text-right">Quitar</th>
              </tr>
            </thead>
            <tbody>
              {rolls.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-[#E2E2E2] last:border-b-0 dark:border-[#3B3B3B]"
                >
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      aria-label={`Nombre de ${r.name}`}
                      value={r.name}
                      onChange={(e) => onSaveRoll({ ...r, name: e.target.value })}
                      className="fluent-input w-full px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Ancho total de ${r.name}`}
                      value={r.totalWidthCm}
                      onChange={(e) =>
                        onSaveRoll({ ...r, totalWidthCm: Number(e.target.value) || 50 })
                      }
                      className="fluent-input w-20 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Ancho útil de ${r.name}`}
                      value={r.usableWidthCm}
                      onChange={(e) =>
                        onSaveRoll({ ...r, usableWidthCm: Number(e.target.value) || 47 })
                      }
                      className="fluent-input w-20 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Costo por metro de ${r.name}`}
                      value={r.costPerLinearMeter}
                      onChange={(e) =>
                        onSaveRoll({ ...r, costPerLinearMeter: Number(e.target.value) || 0 })
                      }
                      className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Precio por metro de ${r.name}`}
                      value={r.pricePerLinearMeter}
                      onChange={(e) =>
                        onSaveRoll({ ...r, pricePerLinearMeter: Number(e.target.value) || 0 })
                      }
                      className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteRoll(r.id)}
                      aria-label={`Eliminar ${r.name}`}
                      className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-red-50 hover:text-red-600 dark:text-[#B0B0B0] dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'design' && (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F9F9F9] text-[11px] font-semibold text-[#5C5C5C] dark:border-[#3B3B3B] dark:bg-[#252525] dark:text-[#B0B0B0]">
                <th className="px-3 py-2.5">Servicio</th>
                <th className="px-3 py-2.5">Categoría</th>
                <th className="px-3 py-2.5">Tarifa Base ($)</th>
                <th className="px-3 py-2.5">Horas Est.</th>
                <th className="px-3 py-2.5">Ronda Extra ($)</th>
                <th className="px-3 py-2.5 text-right">Quitar</th>
              </tr>
            </thead>
            <tbody>
              {designServices.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-[#E2E2E2] last:border-b-0 dark:border-[#3B3B3B]"
                >
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      aria-label={`Nombre de ${s.name}`}
                      value={s.name}
                      onChange={(e) => onSaveDesignService({ ...s, name: e.target.value })}
                      className="fluent-input w-full px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      aria-label={`Categoría de ${s.name}`}
                      value={s.category}
                      onChange={(e) =>
                        onSaveDesignService({ ...s, category: e.target.value as DesignCategory })
                      }
                      className="fluent-input px-2 py-1 text-xs"
                    >
                      {[
                        'Identidad Visual',
                        'Música y Eventos',
                        'Editorial y Packaging',
                        'Comunicación Digital',
                      ].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Tarifa base de ${s.name}`}
                      value={s.basePrice}
                      onChange={(e) =>
                        onSaveDesignService({ ...s, basePrice: Number(e.target.value) || 0 })
                      }
                      className="fluent-input w-28 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step={0.5}
                      aria-label={`Horas estimadas de ${s.name}`}
                      value={s.estimatedHours}
                      onChange={(e) =>
                        onSaveDesignService({ ...s, estimatedHours: Number(e.target.value) || 1 })
                      }
                      className="fluent-input w-20 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Valor ronda adicional de ${s.name}`}
                      value={s.extraRevisionPrice}
                      onChange={(e) =>
                        onSaveDesignService({
                          ...s,
                          extraRevisionPrice: Number(e.target.value) || 0,
                        })
                      }
                      className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteDesignService(s.id)}
                      aria-label={`Eliminar ${s.name}`}
                      className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-red-50 hover:text-red-600 dark:text-[#B0B0B0] dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'finishings' && (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F9F9F9] text-[11px] font-semibold text-[#5C5C5C] dark:border-[#3B3B3B] dark:bg-[#252525] dark:text-[#B0B0B0]">
                <th className="px-3 py-2.5">Terminación</th>
                <th className="px-3 py-2.5">Unidad</th>
                <th className="px-3 py-2.5">Costo ($)</th>
                <th className="px-3 py-2.5">Precio Venta ($)</th>
                <th className="px-3 py-2.5 text-right">Quitar</th>
              </tr>
            </thead>
            <tbody>
              {finishings.map((f) => (
                <tr
                  key={f.id}
                  className="border-b border-[#E2E2E2] last:border-b-0 dark:border-[#3B3B3B]"
                >
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      aria-label={`Nombre de ${f.name}`}
                      value={f.name}
                      onChange={(e) => onSaveFinishing({ ...f, name: e.target.value })}
                      className="fluent-input w-full px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      aria-label={`Unidad de cobro de ${f.name}`}
                      value={f.unitType}
                      onChange={(e) =>
                        onSaveFinishing({
                          ...f,
                          unitType: e.target.value as LaserFinishing['unitType'],
                        })
                      }
                      className="fluent-input px-2 py-1 text-xs"
                    >
                      <option value="fijo">Cargo fijo</option>
                      <option value="por_pliego">Por pliego</option>
                      <option value="por_pieza">Por pieza</option>
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Costo de ${f.name}`}
                      value={f.costPerUnit}
                      onChange={(e) =>
                        onSaveFinishing({ ...f, costPerUnit: Number(e.target.value) || 0 })
                      }
                      className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      aria-label={`Precio de venta de ${f.name}`}
                      value={f.pricePerUnit}
                      onChange={(e) =>
                        onSaveFinishing({ ...f, pricePerUnit: Number(e.target.value) || 0 })
                      }
                      className="fluent-input w-24 px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteFinishing(f.id)}
                      aria-label={`Eliminar ${f.name}`}
                      className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-red-50 hover:text-red-600 dark:text-[#B0B0B0] dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {shareModalOpen && (
        <PriceListShareModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          settings={settings}
          papers={papers}
          rolls={rolls}
          designServices={designServices}
          finishings={finishings}
        />
      )}
    </div>
  );
};
