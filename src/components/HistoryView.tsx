import React, { useMemo, useState } from 'react';
import {
  Check,
  CopyPlus,
  FileText,
  FolderOpen,
  MessageSquareText,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { computeItemPricing, computeQuoteTotals } from '../engines/pricingEngine';
import { copyTextToClipboard, formatARS, formatDateAR, generateWhatsAppMessage } from '../engines/formatters';
import {
  ComputedItemResult,
  LaserFinishing,
  PaperSubstrate,
  Quote,
  QuoteStatus,
  StudioSettings,
  VinylRoll,
} from '../types/domain';
import { PdfExportModal } from './PdfExportModal';
import { WorkshopOrderModal } from './WorkshopOrderModal';

interface HistoryViewProps {
  quotes: Quote[];
  settings: StudioSettings;
  papers: PaperSubstrate[];
  finishings: LaserFinishing[];
  rolls: VinylRoll[];
  onOpenQuote: (quote: Quote) => void;
  onCloneQuote: (quote: Quote) => Promise<void>;
  onUpdateStatus: (quoteId: string, status: QuoteStatus) => Promise<void>;
  onDeleteQuote: (quoteId: string) => Promise<void>;
  onSaveSettings?: (updated: StudioSettings) => Promise<void>;
}

const STATUS_LABELS: Record<QuoteStatus, string> = {
  borrador: 'Borrador',
  enviado: 'Enviado',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
  vencido: 'Vencido',
};

const STATUS_CLASSES: Record<QuoteStatus, string> = {
  borrador: 'text-[#5C5C5C] dark:text-[#B0B0B0]',
  enviado: 'text-[#0067C0] dark:text-[#4CC2FF]',
  aprobado: 'text-emerald-700 dark:text-emerald-400 font-semibold',
  rechazado: 'text-red-600 dark:text-red-400',
  vencido: 'text-amber-700 dark:text-amber-400',
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  quotes,
  settings,
  papers,
  finishings,
  rolls,
  onOpenQuote,
  onCloneQuote,
  onUpdateStatus,
  onDeleteQuote,
  onSaveSettings,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | QuoteStatus>('todos');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pdfQuote, setPdfQuote] = useState<Quote | null>(null);
  const [workshopQuote, setWorkshopQuote] = useState<Quote | null>(null);

  const computedByQuote = useMemo(() => {
    const out: Record<
      string,
      {
        itemResults: Record<string, ComputedItemResult>;
        totalPrice: number;
        totalProfit: number;
        marginPercent: number;
      }
    > = {};

    for (const q of quotes) {
      const itemResults: Record<string, ComputedItemResult> = {};
      const list: ComputedItemResult[] = [];
      for (const item of q.items) {
        const res = computeItemPricing(item, q.profile, settings, papers, finishings, rolls);
        itemResults[item.id] = res;
        list.push(res);
      }
      const tot = computeQuoteTotals(list, q.depositPercent);
      out[q.id] = {
        itemResults,
        totalPrice: tot.totalPrice,
        totalProfit: tot.totalProfit,
        marginPercent: tot.grossMarginPercent,
      };
    }
    return out;
  }, [quotes, settings, papers, finishings, rolls]);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return [...quotes]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((q) => {
        if (statusFilter !== 'todos' && q.status !== statusFilter) return false;
        if (!qLower) return true;
        return (
          q.number.toLowerCase().includes(qLower) ||
          q.clientName.toLowerCase().includes(qLower) ||
          (q.clientCompany ?? '').toLowerCase().includes(qLower) ||
          q.projectTitle.toLowerCase().includes(qLower)
        );
      });
  }, [quotes, query, statusFilter]);

  const handleCopyWA = async (q: Quote) => {
    const data = computedByQuote[q.id];
    if (!data) return;
    const totals = computeQuoteTotals(Object.values(data.itemResults), q.depositPercent);
    const msg = generateWhatsAppMessage(q, settings, data.itemResults, totals);
    await copyTextToClipboard(msg);
    setCopiedId(q.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="fluent-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
              Historial de Presupuestos
            </h2>
            <p className="text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              {quotes.length} cotizaciones almacenadas localmente · Cloná para recotizar con
              tarifas actuales
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#5C5C5C] dark:text-[#B0B0B0]" />
              <input
                type="search"
                aria-label="Buscar por cliente, número o proyecto"
                placeholder="Buscar cliente, número o proyecto..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="fluent-input w-64 py-1.5 pl-8 pr-3 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-[4px] border border-[#E2E2E2] bg-[#F3F3F3] p-0.5 dark:border-[#3B3B3B] dark:bg-[#202020]">
              {(['todos', 'borrador', 'enviado', 'aprobado', 'rechazado', 'vencido'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      statusFilter === st
                        ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#2B2B2B] dark:text-[#F3F3F3]'
                        : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                    }`}
                  >
                    {st === 'todos' ? 'Todos' : STATUS_LABELS[st]}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="fluent-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
            No se encontraron presupuestos con los filtros aplicados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E2E2] bg-[#F9F9F9] text-[11px] font-semibold text-[#5C5C5C] dark:border-[#3B3B3B] dark:bg-[#252525] dark:text-[#B0B0B0]">
                  <th className="px-4 py-2.5">Número</th>
                  <th className="px-4 py-2.5">Fecha</th>
                  <th className="px-4 py-2.5">Cliente / Proyecto</th>
                  <th className="px-4 py-2.5">Perfil</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Total Venta</th>
                  <th className="px-4 py-2.5 text-right">Margen</th>
                  <th className="px-4 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((q) => {
                  const stats = computedByQuote[q.id];
                  return (
                    <tr
                      key={q.id}
                      className="border-b border-[#E2E2E2] last:border-b-0 hover:bg-[#F9F9F9] dark:border-[#3B3B3B] dark:hover:bg-[#323232]"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-[#0067C0] dark:text-[#4CC2FF]">
                        {q.number}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#5C5C5C] dark:text-[#B0B0B0]">
                        {formatDateAR(q.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">
                          {q.clientName || 'Consumidor Final'}
                          {q.clientCompany ? ` · ${q.clientCompany}` : ''}
                        </div>
                        <div className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                          {q.projectTitle || 'Sin título'} ({q.items.length} ítems)
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#5C5C5C] dark:text-[#B0B0B0]">
                        {q.profile === 'gremio' ? 'Gremio' : 'Consumidor Final'}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Cambiar estado de ${q.number}`}
                          value={q.status}
                          onChange={(e) => onUpdateStatus(q.id, e.target.value as QuoteStatus)}
                          className={`fluent-input px-2 py-1 text-xs ${STATUS_CLASSES[q.status]}`}
                        >
                          {Object.entries(STATUS_LABELS).map(([val, label]) => (
                            <option key={val} value={val}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatARS(stats?.totalPrice ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5C5C5C] dark:text-[#B0B0B0]">
                        {(stats?.marginPercent ?? 0).toFixed(0)}%
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenQuote(q)}
                            title="Abrir en editor"
                            aria-label={`Abrir ${q.number}`}
                            className="rounded-[4px] p-1.5 text-[#1A1A1A] hover:bg-[#EAEAEA] dark:text-[#F3F3F3] dark:hover:bg-[#404040] cursor-pointer"
                          >
                            <FolderOpen className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onCloneQuote(q)}
                            title="Clonar y Recotizar"
                            aria-label={`Clonar y recotizar ${q.number}`}
                            className="rounded-[4px] p-1.5 text-[#0067C0] hover:bg-[#0067C0]/10 dark:text-[#4CC2FF] cursor-pointer"
                          >
                            <CopyPlus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPdfQuote(q)}
                            title="Exportar PDF"
                            aria-label={`Exportar PDF de ${q.number}`}
                            className="rounded-[4px] p-1.5 text-[#1A1A1A] hover:bg-[#EAEAEA] dark:text-[#F3F3F3] dark:hover:bg-[#404040] cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyWA(q)}
                            title="Copiar para WhatsApp"
                            aria-label={`Copiar mensaje WhatsApp de ${q.number}`}
                            className="rounded-[4px] p-1.5 text-[#1A1A1A] hover:bg-[#EAEAEA] dark:text-[#F3F3F3] dark:hover:bg-[#404040] cursor-pointer"
                          >
                            {copiedId === q.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <MessageSquareText className="h-3.5 w-3.5" />
                            )}
                          </button>
                          {q.status === 'aprobado' && (
                            <button
                              type="button"
                              onClick={() => setWorkshopQuote(q)}
                              title="Orden de Trabajo (Hoja de Taller)"
                              aria-label={`Orden de trabajo de ${q.number}`}
                              className="rounded-[4px] p-1.5 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400 cursor-pointer"
                            >
                              <Wrench className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteQuote(q.id)}
                            title="Eliminar presupuesto"
                            aria-label={`Eliminar ${q.number}`}
                            className="rounded-[4px] p-1.5 text-[#5C5C5C] hover:bg-red-50 hover:text-red-600 dark:text-[#B0B0B0] dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pdfQuote && computedByQuote[pdfQuote.id] && (
        <PdfExportModal
          isOpen={true}
          onClose={() => setPdfQuote(null)}
          quote={pdfQuote}
          settings={settings}
          itemResults={computedByQuote[pdfQuote.id].itemResults}
          totals={computeQuoteTotals(
            Object.values(computedByQuote[pdfQuote.id].itemResults),
            pdfQuote.depositPercent
          )}
          onSaveSettings={onSaveSettings}
        />
      )}

      {workshopQuote && (
        <WorkshopOrderModal
          isOpen={true}
          onClose={() => setWorkshopQuote(null)}
          quote={workshopQuote}
          settings={settings}
          finishings={finishings}
          rolls={rolls}
        />
      )}
    </div>
  );
};
