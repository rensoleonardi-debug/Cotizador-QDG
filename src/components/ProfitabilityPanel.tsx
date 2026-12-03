import React from 'react';
import { Lock } from 'lucide-react';
import { ComputedItemResult, ProfileType, QuoteItem } from '../types/domain';
import { QuoteTotals } from '../engines/pricingEngine';
import { formatARS } from '../engines/formatters';

interface ProfitabilityPanelProps {
  items: QuoteItem[];
  results: Record<string, ComputedItemResult>;
  totals: QuoteTotals;
  profile: ProfileType;
  depositPercent: number;
}

export const ProfitabilityPanel: React.FC<ProfitabilityPanelProps> = ({
  items,
  results,
  totals,
  profile,
  depositPercent,
}) => {
  const marginHealthy = totals.grossMarginPercent >= 35;
  const marginLow = totals.grossMarginPercent < 20;

  return (
    <aside
      aria-label="Panel interno de rentabilidad"
      className="fluent-card flex flex-col gap-3 p-4 lg:sticky lg:top-16"
    >
      <div className="flex items-center justify-between border-b border-[#E2E2E2] pb-2.5 dark:border-[#3B3B3B]">
        <div>
          <h2 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
            Rentabilidad Interna
          </h2>
          <p className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
            Uso exclusivo operador · No se exporta
          </p>
        </div>
        <Lock className="h-4 w-4 text-[#5C5C5C] dark:text-[#B0B0B0]" aria-hidden="true" />
      </div>

      {/* Resumen general */}
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Perfil activo</span>
          <span className="font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">
            {profile === 'consumidor_final' ? 'Consumidor Final' : 'Gremio / Colega'}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Costo Real de Producción</span>
          <span className="font-mono font-medium tabular-nums text-[#1A1A1A] dark:text-[#F3F3F3]">
            {formatARS(totals.totalCost)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Precio de Venta Total</span>
          <span className="font-mono text-sm font-semibold tabular-nums text-[#0067C0] dark:text-[#4CC2FF]">
            {formatARS(totals.totalPrice)}
          </span>
        </div>

        <div className="border-t border-[#E2E2E2] pt-2 dark:border-[#3B3B3B]">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">Ganancia Neta</span>
            <span
              className={`font-mono text-sm font-semibold tabular-nums ${
                totals.totalProfit >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {formatARS(totals.totalProfit)}
            </span>
          </div>

          <div className="mt-1 flex items-center justify-between">
            <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Margen Bruto</span>
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                marginLow
                  ? 'text-red-600 dark:text-red-400'
                  : marginHealthy
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {totals.grossMarginPercent.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Seña / Saldo */}
      <div className="rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] p-2.5 text-xs dark:border-[#3B3B3B] dark:bg-[#252525]">
        <div className="flex items-center justify-between">
          <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Seña ({depositPercent}%)</span>
          <span className="font-mono font-medium tabular-nums">
            {formatARS(totals.depositAmount)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Saldo contra entrega</span>
          <span className="font-mono tabular-nums">{formatARS(totals.balanceAmount)}</span>
        </div>
      </div>

      {/* Desglose por renglón */}
      <div className="border-t border-[#E2E2E2] pt-2.5 dark:border-[#3B3B3B]">
        <div className="mb-2 text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
          Desglose por renglón ({items.length})
        </div>
        {items.length === 0 ? (
          <p className="text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
            Agregá ítems para ver su rentabilidad.
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => {
              const res = results[item.id];
              if (!res) return null;
              const s = res.activeScale;
              return (
                <div
                  key={item.id}
                  className="border-b border-[#E2E2E2]/70 pb-2 last:border-b-0 last:pb-0 dark:border-[#3B3B3B]/70"
                >
                  <div className="truncate text-xs font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">
                    {item.title}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between font-mono text-[11px] tabular-nums text-[#5C5C5C] dark:text-[#B0B0B0]">
                    <span>C: {formatARS(s.costTotal)}</span>
                    <span>V: {formatARS(s.subtotalPrice)}</span>
                    <span
                      className={
                        s.marginPercent >= 30
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }
                    >
                      {s.marginPercent.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
