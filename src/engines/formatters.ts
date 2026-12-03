import { ComputedItemResult, Quote, StudioSettings } from '../types/domain';
import { QuoteTotals } from './pricingEngine';

export function formatARS(amount: number, decimals = 0): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
  return `$ ${formatted}`;
}

export function formatNumberAR(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatDateAR(isoDate: string): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function generateQuoteNumber(sequence: number, year = new Date().getFullYear()): string {
  const padded = String(Math.max(1, sequence)).padStart(4, '0');
  return `PRES-${year}-${padded}`;
}

export function generateWhatsAppMessage(
  quote: Quote,
  settings: StudioSettings,
  itemResults: Record<string, ComputedItemResult>,
  totals: QuoteTotals
): string {
  const lines: string[] = [];
  lines.push(`*${settings.studioName}*`);
  lines.push(`*Presupuesto ${quote.number}* — _${quote.projectTitle || 'Cotización gráfica'}_`);
  if (quote.clientName) {
    lines.push(`Cliente: *${quote.clientName}*${quote.clientCompany ? ` (${quote.clientCompany})` : ''}`);
  }
  lines.push(`Fecha: ${formatDateAR(quote.createdAt)} · Validez hasta: ${formatDateAR(quote.validUntil)}`);
  lines.push('');
  lines.push('*Detalle de ítems:*');

  quote.items.forEach((item, idx) => {
    const res = itemResults[item.id];
    if (!res) return;
    lines.push(`${idx + 1}. *${item.title}*`);
    lines.push(`   _${res.technicalSummary}_`);
    const positiveScales = res.scales.filter((sc) => sc.quantity > 0);
    if (positiveScales.length > 1 && item.kind !== 'diseno') {
      res.scales.forEach((sc, sIdx) => {
        if (sc.quantity <= 0) return;
        const mark = sIdx === item.selectedScaleIndex ? '✓ ' : '• ';
        lines.push(
          `   ${mark}${sc.quantity} u.: *${formatARS(sc.subtotalPrice)}* (${formatARS(sc.unitPrice)} c/u)`
        );
      });
    } else if (item.kind === 'diseno') {
      lines.push(`   Subtotal: *${formatARS(res.activeScale.subtotalPrice)}*`);
    } else {
      lines.push(
        `   Cantidad: ${res.activeScale.quantity} u. · Subtotal: *${formatARS(res.activeScale.subtotalPrice)}*`
      );
    }
  });

  lines.push('');
  lines.push(`*TOTAL PRESUPUESTO: ${formatARS(totals.totalPrice)}*`);
  if (quote.depositPercent > 0) {
    lines.push(
      `Seña para iniciar producción (${quote.depositPercent}%): *${formatARS(totals.depositAmount)}*`
    );
  }
  if (quote.deliveryTimeframe) {
    lines.push(`Plazo estimado de entrega: _${quote.deliveryTimeframe}_`);
  }

  if (settings.alias || settings.cbu) {
    lines.push('');
    lines.push('*Datos para transferencia:*');
    if (settings.alias) lines.push(`Alias: \`${settings.alias}\``);
    if (settings.cbu) lines.push(`CBU: \`${settings.cbu}\``);
    if (settings.cuit) lines.push(`CUIT: ${settings.cuit} (${settings.taxCondition})`);
  }

  lines.push('');
  lines.push('_Cualquier consulta o ajuste quedo a disposición._');
  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continuar con fallback clásico si el iframe bloquea permisos de clipboard
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

