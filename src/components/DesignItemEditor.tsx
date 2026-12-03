import React from 'react';
import { Trash2 } from 'lucide-react';
import {
  ComplexityLevel,
  ComputedItemResult,
  DesignCategory,
  DesignQuoteItem,
  DesignService,
  StudioSettings,
} from '../types/domain';
import { formatARS } from '../engines/formatters';

interface DesignItemEditorProps {
  item: DesignQuoteItem;
  computed: ComputedItemResult;
  services: DesignService[];
  settings: StudioSettings;
  onChange: (updated: DesignQuoteItem) => void;
  onRemove: () => void;
}

const CATEGORIES: DesignCategory[] = [
  'Identidad Visual',
  'Música y Eventos',
  'Editorial y Packaging',
  'Comunicación Digital',
];

export const DesignItemEditor: React.FC<DesignItemEditorProps> = ({
  item,
  computed,
  services,
  settings,
  onChange,
  onRemove,
}) => {
  const categoryServices = services.filter((s) => s.active && s.category === item.category);

  const handleSelectService = (serviceId: string) => {
    const found = services.find((s) => s.id === serviceId);
    if (!found) return;
    onChange({
      ...item,
      serviceId: found.id,
      title: found.name,
      category: found.category,
      description: found.description,
      baseTariff: found.basePrice,
      estimatedHours: found.estimatedHours,
      proposalsIncluded: found.defaultProposals,
      revisionsIncluded: found.defaultRevisionRounds,
      extraRevisionPrice: found.extraRevisionPrice,
    });
  };

  return (
    <div className="fluent-card p-4 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E2E2] pb-3 dark:border-[#3B3B3B]">
        <div className="flex min-w-[240px] flex-1 flex-col gap-0.5">
          <div className="flex items-center gap-2 text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
            <span className="font-semibold text-[#0067C0] dark:text-[#4CC2FF]">Diseño Gráfico</span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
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

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-4">
          <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Categoría del catálogo
          </label>
          <select
            aria-label="Categoría del servicio de diseño"
            value={item.category}
            onChange={(e) =>
              onChange({ ...item, category: e.target.value as DesignCategory, serviceId: undefined })
            }
            className="fluent-input w-full px-2.5 py-1.5 text-xs"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5">
          <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Servicio preconfigurado
          </label>
          <select
            aria-label="Seleccionar servicio del catálogo"
            value={item.serviceId ?? ''}
            onChange={(e) => handleSelectService(e.target.value)}
            className="fluent-input w-full px-2.5 py-1.5 text-xs"
          >
            <option value="">Personalizado / Manual</option>
            {categoryServices.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatARS(s.basePrice)})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Modalidad de cálculo
          </label>
          <div className="grid grid-cols-2 gap-1 rounded-[4px] border border-[#E2E2E2] bg-[#F3F3F3] p-0.5 dark:border-[#3B3B3B] dark:bg-[#202020]">
            <button
              type="button"
              onClick={() => onChange({ ...item, pricingMode: 'fija' })}
              className={`rounded-[3px] px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                item.pricingMode === 'fija'
                  ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2B2B2B] dark:text-[#F3F3F3]'
                  : 'text-[#5C5C5C] dark:text-[#B0B0B0]'
              }`}
            >
              Tarifa Fija
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...item, pricingMode: 'horas' })}
              className={`rounded-[3px] px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                item.pricingMode === 'horas'
                  ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2B2B2B] dark:text-[#F3F3F3]'
                  : 'text-[#5C5C5C] dark:text-[#B0B0B0]'
              }`}
            >
              Por Horas
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
        {item.pricingMode === 'fija' ? (
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Tarifa base ($)
            </label>
            <input
              type="number"
              min={0}
              step={500}
              aria-label="Tarifa base fija en pesos"
              value={item.baseTariff}
              onChange={(e) => onChange({ ...item, baseTariff: Number(e.target.value) || 0 })}
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
        ) : (
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Horas ({formatARS(settings.hourlyRateDesign)}/h)
            </label>
            <input
              type="number"
              min={0}
              step={0.5}
              aria-label="Horas estimadas de diseño"
              value={item.estimatedHours}
              onChange={(e) =>
                onChange({ ...item, estimatedHours: Math.max(0, Number(e.target.value) || 0) })
              }
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Complejidad
          </label>
          <select
            aria-label="Nivel de complejidad"
            value={item.complexity}
            onChange={(e) => onChange({ ...item, complexity: e.target.value as ComplexityLevel })}
            className="fluent-input w-full px-2 py-1.5 text-xs"
          >
            <option value="basico">Básico ({settings.complexityMultipliers.basico}×)</option>
            <option value="estandar">Estándar ({settings.complexityMultipliers.estandar}×)</option>
            <option value="complejo">Complejo ({settings.complexityMultipliers.complejo}×)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Propuestas incl.
          </label>
          <input
            type="number"
            min={0}
            aria-label="Cantidad de propuestas incluidas"
            value={item.proposalsIncluded}
            onChange={(e) =>
              onChange({ ...item, proposalsIncluded: Math.max(0, Number(e.target.value) || 0) })
            }
            className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Rondas incl.
          </label>
          <input
            type="number"
            min={0}
            aria-label="Rondas de correcciones incluidas"
            value={item.revisionsIncluded}
            onChange={(e) =>
              onChange({ ...item, revisionsIncluded: Math.max(0, Number(e.target.value) || 0) })
            }
            className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Rondas extra
          </label>
          <input
            type="number"
            min={0}
            aria-label="Cantidad de rondas adicionales"
            value={item.extraRevisionsCount}
            onChange={(e) =>
              onChange({ ...item, extraRevisionsCount: Math.max(0, Number(e.target.value) || 0) })
            }
            className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
            Valor ronda extra ($)
          </label>
          <input
            type="number"
            min={0}
            step={500}
            aria-label="Valor por ronda adicional"
            value={item.extraRevisionPrice}
            onChange={(e) =>
              onChange({ ...item, extraRevisionPrice: Math.max(0, Number(e.target.value) || 0) })
            }
            className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E2E2] pt-3 dark:border-[#3B3B3B]">
        <div className="flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer">
            <input
              type="checkbox"
              checked={item.includeEditableFiles}
              onChange={(e) => onChange({ ...item, includeEditableFiles: e.target.checked })}
              className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
            />
            <span>
              Entrega archivos abiertos editables (.ai / .eps / .indd / .psd) (+
              {settings.editableFilesSurchargePct}%)
            </span>
          </label>

          <label className="flex items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer">
            <input
              type="checkbox"
              checked={item.isExpress}
              onChange={(e) => onChange({ ...item, isExpress: e.target.checked })}
              className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
            />
            <span>Tarifa Express / Urgencia (+{settings.expressSurchargePct}%)</span>
          </label>
        </div>

        {item.pricingMode === 'fija' && (
          <div className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
            Horas internas est.:{' '}
            <input
              type="number"
              min={0}
              step={0.5}
              aria-label="Horas internas estimadas para costo real"
              value={item.estimatedHours}
              onChange={(e) =>
                onChange({ ...item, estimatedHours: Math.max(0, Number(e.target.value) || 0) })
              }
              className="fluent-input ml-1 w-14 px-1.5 py-0.5 text-center font-mono text-[11px] tabular-nums"
            />{' '}
            hs
          </div>
        )}
      </div>

      <div className="mt-2.5">
        <input
          type="text"
          aria-label="Descripción técnica visible para el cliente"
          placeholder="Descripción o alcance del entregable..."
          value={item.description}
          onChange={(e) => onChange({ ...item, description: e.target.value })}
          className="fluent-input w-full px-2.5 py-1.5 text-xs"
        />
      </div>
    </div>
  );
};
