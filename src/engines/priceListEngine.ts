import {
  DesignService,
  LaserFinishing,
  PaperSubstrate,
  ProfileType,
  StudioSettings,
  VinylRoll,
} from '../types/domain';
import { formatARS, formatDateAR } from './formatters';

export interface PriceListSelection {
  profile: ProfileType;
  selectedPaperIds: string[];
  selectedRollIds: string[];
  selectedDesignIds: string[];
  selectedFinishingIds: string[];
  includeLaserClicks: boolean;
  includeBankDetails: boolean;
  customNote: string;
}

export interface ShareablePriceEntry {
  id: string;
  name: string;
  detail: string;
  unitLabel: string;
  price: number;
}

export interface ShareablePriceSection {
  key: 'papers' | 'rolls' | 'design' | 'finishings';
  title: string;
  entries: ShareablePriceEntry[];
}

export interface ShareablePriceList {
  profile: ProfileType;
  profileLabel: string;
  generatedAt: string;
  sections: ShareablePriceSection[];
  totalItems: number;
  laserClicks: {
    included: boolean;
    colorClickPrice: number;
    bwClickPrice: number;
    doubleOverA4: boolean;
  };
  includeBankDetails: boolean;
  customNote: string;
}

const FINISHING_UNIT_LABELS: Record<LaserFinishing['unitType'], string> = {
  por_pliego: 'por pliego',
  fijo: 'cargo fijo',
  por_pieza: 'por pieza',
};

export function applyProfileDiscount(basePrice: number, discountPct: number): number {
  const safeBase = Math.max(0, Number.isFinite(basePrice) ? basePrice : 0);
  const safePct = Math.min(100, Math.max(0, Number.isFinite(discountPct) ? discountPct : 0));
  return Math.round(safeBase * (1 - safePct / 100));
}

export function buildShareablePriceList(
  selection: PriceListSelection,
  settings: StudioSettings,
  papers: PaperSubstrate[],
  rolls: VinylRoll[],
  designServices: DesignService[],
  finishings: LaserFinishing[],
  generatedAt = new Date().toISOString()
): ShareablePriceList {
  const isGremio = selection.profile === 'gremio';
  const paperSet = new Set(selection.selectedPaperIds);
  const rollSet = new Set(selection.selectedRollIds);
  const designSet = new Set(selection.selectedDesignIds);
  const finishingSet = new Set(selection.selectedFinishingIds);

  const sections: ShareablePriceSection[] = [];

  const paperEntries: ShareablePriceEntry[] = papers
    .filter((p) => p.active && paperSet.has(p.id))
    .map((p) => ({
      id: p.id,
      name: p.name,
      detail: `${p.type} · ${p.grammage} g · Formato ${p.defaultSheetPreset}`,
      unitLabel: 'por pliego',
      price: isGremio
        ? applyProfileDiscount(p.pricePerSheet, settings.guildDiscountLaserPct)
        : Math.round(p.pricePerSheet),
    }));

  if (paperEntries.length > 0) {
    sections.push({
      key: 'papers',
      title: 'Impresión Láser — Papeles y Sustratos',
      entries: paperEntries,
    });
  }

  const finishingEntries: ShareablePriceEntry[] = finishings
    .filter((f) => f.active && finishingSet.has(f.id))
    .map((f) => ({
      id: f.id,
      name: f.name,
      detail: 'Terminación / Post-impresión',
      unitLabel: FINISHING_UNIT_LABELS[f.unitType],
      price: isGremio
        ? applyProfileDiscount(f.pricePerUnit, settings.guildDiscountLaserPct)
        : Math.round(f.pricePerUnit),
    }));

  if (finishingEntries.length > 0) {
    sections.push({
      key: 'finishings',
      title: 'Terminaciones y Encuadernación',
      entries: finishingEntries,
    });
  }

  const rollEntries: ShareablePriceEntry[] = rolls
    .filter((r) => r.active && rollSet.has(r.id))
    .map((r) => ({
      id: r.id,
      name: r.name,
      detail: `${r.materialType} · Ancho útil ${r.usableWidthCm} cm`,
      unitLabel: 'por metro lineal',
      price: isGremio
        ? applyProfileDiscount(r.pricePerLinearMeter, settings.guildDiscountPlotterPct)
        : Math.round(r.pricePerLinearMeter),
    }));

  if (rollEntries.length > 0) {
    sections.push({
      key: 'rolls',
      title: 'Plotter de Corte — Vinilos por Metro Lineal',
      entries: rollEntries,
    });
  }

  const designEntries: ShareablePriceEntry[] = designServices
    .filter((s) => s.active && designSet.has(s.id))
    .map((s) => ({
      id: s.id,
      name: s.name,
      detail: `${s.category} · ${s.defaultProposals} prop. / ${s.defaultRevisionRounds} rev.`,
      unitLabel: 'tarifa base',
      price: isGremio
        ? applyProfileDiscount(s.basePrice, settings.guildDiscountDesignPct)
        : Math.round(s.basePrice),
    }));

  if (designEntries.length > 0) {
    sections.push({
      key: 'design',
      title: 'Servicios de Diseño Gráfico',
      entries: designEntries,
    });
  }

  const totalItems = sections.reduce((acc, s) => acc + s.entries.length, 0);

  return {
    profile: selection.profile,
    profileLabel: isGremio ? 'Gremio' : 'Consumidor Final',
    generatedAt,
    sections,
    totalItems,
    laserClicks: {
      included: selection.includeLaserClicks,
      colorClickPrice: isGremio
        ? applyProfileDiscount(settings.clickPriceColor, settings.guildDiscountLaserPct)
        : Math.round(settings.clickPriceColor),
      bwClickPrice: isGremio
        ? applyProfileDiscount(settings.clickPriceBW, settings.guildDiscountLaserPct)
        : Math.round(settings.clickPriceBW),
      doubleOverA4: settings.doubleClickOverA4,
    },
    includeBankDetails: selection.includeBankDetails,
    customNote: selection.customNote.trim(),
  };
}

export function formatPriceListWhatsApp(
  list: ShareablePriceList,
  settings: StudioSettings
): string {
  const lines: string[] = [];
  lines.push(`*${settings.studioName}*`);
  lines.push(`*Lista de Precios — ${list.profileLabel}*`);
  lines.push(`Actualizada: ${formatDateAR(list.generatedAt)}`);

  for (const section of list.sections) {
    lines.push('');
    lines.push(`*${section.title.toUpperCase()}*`);
    for (const entry of section.entries) {
      lines.push(`• *${entry.name}*: *${formatARS(entry.price)}* (${entry.unitLabel})`);
    }
  }

  if (list.laserClicks.included) {
    lines.push('');
    lines.push('*VALOR CLIC IMPRESIÓN LÁSER (por faz A4)*');
    lines.push(`• Color: *${formatARS(list.laserClicks.colorClickPrice)}*`);
    lines.push(`• Blanco y Negro: *${formatARS(list.laserClicks.bwClickPrice)}*`);
    if (list.laserClicks.doubleOverA4) {
      lines.push('_Pliegos superiores a A4 (A3 / SRA3) computan doble clic por faz._');
    }
  }

  if (list.customNote) {
    lines.push('');
    lines.push(`_${list.customNote}_`);
  }

  if (list.includeBankDetails && (settings.alias || settings.cbu)) {
    lines.push('');
    lines.push('*Datos para transferencia:*');
    if (settings.alias) lines.push(`Alias: \`${settings.alias}\``);
    if (settings.cbu) lines.push(`CBU: \`${settings.cbu}\``);
  }

  if (settings.phone || settings.email) {
    lines.push('');
    const contactParts = [settings.phone, settings.email].filter(Boolean);
    lines.push(`Consultas y pedidos: ${contactParts.join(' · ')}`);
  }

  return lines.join('\n');
}
