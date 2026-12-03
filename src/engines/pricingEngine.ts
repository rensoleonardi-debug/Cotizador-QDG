import {
  ComputedItemResult,
  DesignQuoteItem,
  LaserFinishing,
  LaserQuoteItem,
  PaperSubstrate,
  PlotterQuoteItem,
  ProfileType,
  QuoteItem,
  RoundingStep,
  ScaleBreakdown,
  StudioSettings,
  VinylRoll,
  VolumeDiscountTier,
} from '../types/domain';
import { calculateImposition, calculateLaserClicks } from './impositionEngine';
import { formatMetricPair, formatMetricValue } from './metricUnits';
import { calculatePlotterLayout } from './plotterEngine';

export function roundCommercial(value: number, step: RoundingStep): number {
  if (value <= 0) return 0;
  return Math.ceil(value / step) * step;
}

export function getVolumeDiscountPercent(totalSheets: number, tiers: VolumeDiscountTier[]): number {
  if (!tiers || tiers.length === 0) return 0;
  const sorted = [...tiers].sort((a, b) => b.minSheets - a.minSheets);
  const match = sorted.find((t) => totalSheets >= t.minSheets);
  return match ? match.discountPercent : 0;
}

function computeDesignItem(
  item: DesignQuoteItem,
  profile: ProfileType,
  settings: StudioSettings
): ComputedItemResult {
  const mult = settings.complexityMultipliers[item.complexity] ?? 1;
  const basePriceRaw =
    item.pricingMode === 'fija'
      ? item.baseTariff
      : item.estimatedHours * settings.hourlyRateDesign;

  const baseCostRaw = item.estimatedHours * settings.hourlyCostInternalDesign;

  const adjustedBase = basePriceRaw * mult;
  const extraRevTotal = Math.max(0, item.extraRevisionsCount) * Math.max(0, item.extraRevisionPrice);
  const editableSurcharge = item.includeEditableFiles
    ? adjustedBase * (settings.editableFilesSurchargePct / 100)
    : 0;
  const expressSurcharge = item.isExpress
    ? (adjustedBase + editableSurcharge) * (settings.expressSurchargePct / 100)
    : 0;

  let sellingPrice = adjustedBase + extraRevTotal + editableSurcharge + expressSurcharge;
  if (profile === 'gremio') {
    sellingPrice = sellingPrice * (1 - settings.guildDiscountDesignPct / 100);
  }

  const costTotal = baseCostRaw * mult + item.extraRevisionsCount * (settings.hourlyCostInternalDesign * 0.75);
  const netProfit = sellingPrice - costTotal;
  const marginPercent = sellingPrice > 0 ? (netProfit / sellingPrice) * 100 : 0;

  const scale: ScaleBreakdown = {
    quantity: 1,
    unitPrice: sellingPrice,
    subtotalPrice: sellingPrice,
    costTotal,
    netProfit,
    marginPercent,
  };

  const complexityLabel =
    item.complexity === 'basico' ? 'Básico' : item.complexity === 'estandar' ? 'Estándar' : 'Complejo';

  const extras: string[] = [];
  if (item.includeEditableFiles) extras.push('Archivos editables');
  if (item.isExpress) extras.push('Tarifa Express');

  return {
    itemId: item.id,
    activeScale: scale,
    scales: [scale],
    technicalSummary: `${item.category} · Complejidad ${complexityLabel} · ${item.proposalsIncluded} prop. / ${item.revisionsIncluded + item.extraRevisionsCount} rondas${extras.length ? ` · ${extras.join(', ')}` : ''}`,
    workshopSummary: `Diseño (${item.pricingMode === 'horas' ? `${item.estimatedHours} hs` : 'Tarifa fija'}) · Entregar ${item.proposalsIncluded} propuestas${item.includeEditableFiles ? ' + Editables (.ai/.eps/.pdf)' : ''}`,
  };
}

function computeLaserItem(
  item: LaserQuoteItem,
  profile: ProfileType,
  settings: StudioSettings,
  papers: PaperSubstrate[],
  finishings: LaserFinishing[]
): ComputedItemResult {
  const paper = papers.find((p) => p.id === item.paperId) ?? papers[0];
  const selectedFinishings = finishings.filter((f) => item.selectedFinishingIds.includes(f.id));
  const rawQuantities = item.quantities.slice(0, 3);
  const quantities = rawQuantities.length > 0 ? rawQuantities : [0, 0, 0];

  const scales: ScaleBreakdown[] = quantities.map((qty) => {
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

    if (qty <= 0 || !imp.fitsOnSheet) {
      return {
        quantity: Math.max(0, qty),
        unitPrice: 0,
        subtotalPrice: 0,
        costTotal: 0,
        netProfit: 0,
        marginPercent: 0,
        sheetsBase: 0,
        sheetsTotal: 0,
        piecesPerSheet: imp.piecesPerSheet,
        colorClicks: 0,
        bwClicks: 0,
        volumeDiscountPct: 0,
      };
    }

    const clicks = calculateLaserClicks(
      imp.totalSheetsWithSpoilage,
      item.sheetWidthMm,
      item.sheetHeightMm,
      item.colorMode,
      settings.doubleClickOverA4
    );

    const paperCost = imp.totalSheetsWithSpoilage * (paper?.costPerSheet ?? 0);
    const paperPrice = imp.totalSheetsWithSpoilage * (paper?.pricePerSheet ?? 0);

    const clicksCost =
      clicks.colorClicks * settings.clickCostColor + clicks.bwClicks * settings.clickCostBW;
    const clicksPrice =
      clicks.colorClicks * settings.clickPriceColor + clicks.bwClicks * settings.clickPriceBW;

    const volumeDiscountPct = getVolumeDiscountPercent(
      imp.totalSheetsWithSpoilage,
      settings.volumeDiscountTiers
    );

    const printSubtotalPrice = (paperPrice + clicksPrice) * (1 - volumeDiscountPct / 100);

    let finishingCost = item.includePrepressFee ? item.prepressCost : 0;
    let finishingPrice = item.includePrepressFee ? item.prepressPrice : 0;

    for (const fin of selectedFinishings) {
      if (fin.unitType === 'fijo') {
        finishingCost += fin.costPerUnit;
        finishingPrice += fin.pricePerUnit;
      } else if (fin.unitType === 'por_pliego') {
        finishingCost += fin.costPerUnit * imp.totalSheetsWithSpoilage;
        finishingPrice += fin.pricePerUnit * imp.totalSheetsWithSpoilage;
      } else {
        finishingCost += fin.costPerUnit * qty;
        finishingPrice += fin.pricePerUnit * qty;
      }
    }

    const costTotal = paperCost + clicksCost + finishingCost;
    let subtotalPrice = printSubtotalPrice + finishingPrice;

    if (profile === 'gremio') {
      subtotalPrice = subtotalPrice * (1 - settings.guildDiscountLaserPct / 100);
    }

    const netProfit = subtotalPrice - costTotal;
    const marginPercent = subtotalPrice > 0 ? (netProfit / subtotalPrice) * 100 : 0;
    const unitPrice = qty > 0 ? subtotalPrice / qty : 0;

    return {
      quantity: qty,
      unitPrice,
      subtotalPrice,
      costTotal,
      netProfit,
      marginPercent,
      sheetsBase: imp.sheetsRequired,
      sheetsTotal: imp.totalSheetsWithSpoilage,
      piecesPerSheet: imp.piecesPerSheet,
      colorClicks: clicks.colorClicks,
      bwClicks: clicks.bwClicks,
      volumeDiscountPct,
    };
  });

  const safeIdx = Math.min(Math.max(0, item.selectedScaleIndex), scales.length - 1);
  const activeScale = scales[safeIdx];
  const finNames = selectedFinishings.map((f) => f.name);
  const unit = item.dimensionUnit ?? 'mm';
  const sizeSummary = item.isFullPage
    ? `Página completa (${item.sheetPreset === 'CUSTOM' ? formatMetricPair(item.sheetWidthMm, item.sheetHeightMm, unit) : item.sheetPreset})`
    : formatMetricPair(item.pieceWidthMm, item.pieceHeightMm, unit);

  return {
    itemId: item.id,
    activeScale,
    scales,
    technicalSummary: `${sizeSummary} · ${paper?.name ?? item.paperName} · Impresión ${item.colorMode}${finNames.length ? ` · ${finNames.join(', ')}` : ''}`,
    workshopSummary: `Pliego ${formatMetricPair(item.sheetWidthMm, item.sheetHeightMm, unit)} · ${item.isFullPage ? 'Página completa (1 u./pliego)' : `${activeScale.piecesPerSheet ?? 0} u./pliego`} · ${activeScale.sheetsBase ?? 0} pliegos + ${item.extraSpoilageSheets} demasía = ${activeScale.sheetsTotal ?? 0} pliegos · Modo ${item.colorMode}`,
  };
}

function computePlotterItem(
  item: PlotterQuoteItem,
  profile: ProfileType,
  settings: StudioSettings,
  rolls: VinylRoll[]
): ComputedItemResult {
  const roll = rolls.find((r) => r.id === item.rollId) ?? rolls[0];
  const quantities =
    item.calculationMode === 'metro_lineal'
      ? [1]
      : item.quantities.slice(0, 3).length > 0
      ? item.quantities.slice(0, 3)
      : [0, 0, 0];

  const scales: ScaleBreakdown[] = quantities.map((qty) => {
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

    if (qty <= 0 || !layout.valid) {
      return {
        quantity: Math.max(0, qty),
        unitPrice: 0,
        subtotalPrice: 0,
        costTotal: 0,
        netProfit: 0,
        marginPercent: 0,
        linearMeters: 0,
      };
    }

    const meters = layout.billableLinearMeters;
    const vinylCost = meters * (roll?.costPerLinearMeter ?? 0);
    const vinylPrice = meters * (roll?.pricePerLinearMeter ?? 0);

    let transferCost = 0;
    let transferPrice = 0;
    if (item.includeTransfer) {
      transferCost = meters * settings.transferPaperCostPerMeter;
      transferPrice = meters * settings.transferPaperPricePerMeter;
    }

    let weedingCost = 0;
    let weedingPrice = 0;
    if (item.includeWeeding) {
      if (item.weedingMode === 'minutos') {
        const hours = Math.max(0, item.weedingMinutes) / 60;
        weedingCost = hours * settings.hourlyCostInternalWorkshop;
        weedingPrice = hours * settings.hourlyRateWorkshop;
      } else {
        const ratePerMeter = settings.weedingPriceByDifficulty[item.weedingDifficulty] ?? 0;
        weedingPrice = meters * ratePerMeter;
        weedingCost = weedingPrice * 0.4;
      }
    }

    const installCost = item.includeInstallation ? item.installationCost : 0;
    const installPrice = item.includeInstallation ? item.installationPrice : 0;

    const costTotal = vinylCost + transferCost + weedingCost + installCost;
    let subtotalPrice = vinylPrice + transferPrice + weedingPrice + installPrice;

    if (profile === 'gremio') {
      subtotalPrice = subtotalPrice * (1 - settings.guildDiscountPlotterPct / 100);
    }

    const netProfit = subtotalPrice - costTotal;
    const marginPercent = subtotalPrice > 0 ? (netProfit / subtotalPrice) * 100 : 0;
    const unitPrice = qty > 0 ? subtotalPrice / qty : subtotalPrice;

    return {
      quantity: qty,
      unitPrice,
      subtotalPrice,
      costTotal,
      netProfit,
      marginPercent,
      linearMeters: meters,
    };
  });

  const safeIdx = Math.min(Math.max(0, item.selectedScaleIndex), scales.length - 1);
  const activeScale = scales[safeIdx];

  const processes: string[] = [];
  if (item.includeWeeding) processes.push('Pelado');
  if (item.includeTransfer) processes.push('Papel Transfer');
  if (item.includeInstallation) processes.push('Colocación');

  const unit = item.dimensionUnit ?? 'mm';
  const sizeInfo =
    item.calculationMode === 'metro_lineal'
      ? `Corte por metro lineal (${formatMetricValue(item.linearLengthCm * 10, item.dimensionUnit ?? 'm')})`
      : formatMetricPair(item.pieceWidthMm, item.pieceHeightMm, unit);

  return {
    itemId: item.id,
    activeScale,
    scales,
    technicalSummary: `${roll?.name ?? item.rollName} · ${sizeInfo}${processes.length ? ` · ${processes.join(' + ')}` : ''}`,
    workshopSummary: `Bobina ${roll?.usableWidthCm ?? 58} cm útil · Consumo ${activeScale.linearMeters?.toFixed(2) ?? '0.00'} m lineales${processes.length ? ` · ${processes.join(' + ')}` : ''}`,
  };
}

export function computeItemPricing(
  item: QuoteItem,
  profile: ProfileType,
  settings: StudioSettings,
  papers: PaperSubstrate[],
  finishings: LaserFinishing[],
  rolls: VinylRoll[]
): ComputedItemResult {
  if (item.kind === 'diseno') {
    return computeDesignItem(item, profile, settings);
  }
  if (item.kind === 'laser') {
    return computeLaserItem(item, profile, settings, papers, finishings);
  }
  return computePlotterItem(item, profile, settings, rolls);
}

export interface QuoteTotals {
  totalCost: number;
  totalPrice: number;
  totalProfit: number;
  grossMarginPercent: number;
  depositAmount: number;
  balanceAmount: number;
}

export function computeQuoteTotals(
  results: ComputedItemResult[],
  depositPercent: number
): QuoteTotals {
  const totalCost = results.reduce((sum, r) => sum + r.activeScale.costTotal, 0);
  const totalPrice = results.reduce((sum, r) => sum + r.activeScale.subtotalPrice, 0);
  const totalProfit = totalPrice - totalCost;
  const grossMarginPercent = totalPrice > 0 ? (totalProfit / totalPrice) * 100 : 0;
  const depositAmount = totalPrice * (Math.min(100, Math.max(0, depositPercent)) / 100);
  const balanceAmount = totalPrice - depositAmount;

  return {
    totalCost,
    totalPrice,
    totalProfit,
    grossMarginPercent,
    depositAmount,
    balanceAmount,
  };
}
