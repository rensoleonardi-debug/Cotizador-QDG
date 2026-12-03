import { ColorMode, SheetPresetId } from '../types/domain';

export interface SheetDimensions {
  widthMm: number;
  heightMm: number;
  label: string;
}

export const SHEET_PRESETS: Record<Exclude<SheetPresetId, 'CUSTOM'>, SheetDimensions> = {
  A4: { widthMm: 210, heightMm: 297, label: 'A4 (210 × 297 mm)' },
  OFICIO: { widthMm: 216, heightMm: 356, label: 'Oficio (216 × 356 mm)' },
  A3: { widthMm: 297, heightMm: 420, label: 'A3 (297 × 420 mm)' },
  SRA3: { widthMm: 320, heightMm: 450, label: 'SRA3 (320 × 450 mm)' },
  SRA3_PLUS: { widthMm: 330, heightMm: 480, label: 'SRA3+ (330 × 480 mm)' },
};

export interface ImpositionInput {
  sheetWidthMm: number;
  sheetHeightMm: number;
  pieceWidthMm: number;
  pieceHeightMm: number;
  marginTopMm: number;
  marginBottomMm: number;
  marginLeftMm: number;
  marginRightMm: number;
  gapMm: number;
  allowRotation: boolean;
  quantity: number;
  extraSpoilageSheets: number;
  fullPage?: boolean;
}

export interface PlacedPiece {
  x: number;
  y: number;
  width: number;
  height: number;
  rotated: boolean;
  zone: 'principal' | 'remanente';
}

export interface GuillotineCutLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'margin' | 'split' | 'piece';
}

export type ImpositionStrategy =
  | 'vertical'
  | 'horizontal'
  | 'hibrido_vertical'
  | 'hibrido_horizontal';

export interface ImpositionResult {
  fitsOnSheet: boolean;
  isFullPage?: boolean;
  needsInput?: boolean;
  error?: string;
  sheetWidthMm: number;
  sheetHeightMm: number;
  printableWidthMm: number;
  printableHeightMm: number;
  margins: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  gapMm: number;
  piecesPerSheet: number;
  mainCount: number;
  remnantCount: number;
  strategy: ImpositionStrategy;
  strategyLabel: string;
  placements: PlacedPiece[];
  guillotineCuts: GuillotineCutLine[];
  utilizationPercent: number;
  wastePercent: number;
  sheetsRequired: number;
  extraSpoilageSheets: number;
  totalSheetsWithSpoilage: number;
}

function fitGridCount(available: number, itemSize: number, gap: number): number {
  if (itemSize <= 0 || available < itemSize) return 0;
  return Math.floor((available + gap) / (itemSize + gap));
}

function usedSpan(count: number, itemSize: number, gap: number): number {
  if (count <= 0) return 0;
  return count * itemSize + (count - 1) * gap;
}

interface CandidateLayout {
  piecesPerSheet: number;
  mainCount: number;
  remnantCount: number;
  strategy: ImpositionStrategy;
  strategyLabel: string;
  placements: PlacedPiece[];
  guillotineCuts: GuillotineCutLine[];
}

function buildGridPlacements(
  startX: number,
  startY: number,
  cols: number,
  rows: number,
  w: number,
  h: number,
  gap: number,
  rotated: boolean,
  zone: 'principal' | 'remanente'
): PlacedPiece[] {
  const pieces: PlacedPiece[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pieces.push({
        x: startX + c * (w + gap),
        y: startY + r * (h + gap),
        width: w,
        height: h,
        rotated,
        zone,
      });
    }
  }
  return pieces;
}

/**
 * Motor matemático de imposición guillotinable.
 * Evalúa orientaciones puras (0° / 90°) y cortes híbridos en franja derecha o inferior
 * manteniendo siempre una línea recta continua de guillotina entre la zona principal y la franja remanente.
 */
export function calculateImposition(input: ImpositionInput): ImpositionResult {
  const sheetW = Math.max(10, input.sheetWidthMm);
  const sheetH = Math.max(10, input.sheetHeightMm);
  const qty = Math.max(0, Math.round(input.quantity));
  const extra = Math.max(0, Math.round(input.extraSpoilageSheets));

  if (input.fullPage) {
    const sheetsRequired = qty;
    const totalSheetsWithSpoilage = qty > 0 ? sheetsRequired + extra : 0;
    return {
      fitsOnSheet: true,
      isFullPage: true,
      sheetWidthMm: sheetW,
      sheetHeightMm: sheetH,
      printableWidthMm: sheetW,
      printableHeightMm: sheetH,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      gapMm: 0,
      piecesPerSheet: 1,
      mainCount: 1,
      remnantCount: 0,
      strategy: 'vertical',
      strategyLabel: 'Página completa (1 u./pliego)',
      placements: [
        {
          x: 0,
          y: 0,
          width: sheetW,
          height: sheetH,
          rotated: false,
          zone: 'principal',
        },
      ],
      guillotineCuts: [],
      utilizationPercent: 100,
      wastePercent: 0,
      sheetsRequired,
      extraSpoilageSheets: extra,
      totalSheetsWithSpoilage,
    };
  }

  const mTop = Math.max(0, input.marginTopMm);
  const mBottom = Math.max(0, input.marginBottomMm);
  const mLeft = Math.max(0, input.marginLeftMm);
  const mRight = Math.max(0, input.marginRightMm);
  const gap = Math.max(0, input.gapMm);

  const printableW = sheetW - mLeft - mRight;
  const printableH = sheetH - mTop - mBottom;

  const baseEmpty: ImpositionResult = {
    fitsOnSheet: false,
    sheetWidthMm: sheetW,
    sheetHeightMm: sheetH,
    printableWidthMm: Math.max(0, printableW),
    printableHeightMm: Math.max(0, printableH),
    margins: { top: mTop, bottom: mBottom, left: mLeft, right: mRight },
    gapMm: gap,
    piecesPerSheet: 0,
    mainCount: 0,
    remnantCount: 0,
    strategy: 'vertical',
    strategyLabel: 'Sin aprovechamiento válido',
    placements: [],
    guillotineCuts: [],
    utilizationPercent: 0,
    wastePercent: 100,
    sheetsRequired: 0,
    extraSpoilageSheets: extra,
    totalSheetsWithSpoilage: 0,
  };

  if (input.pieceWidthMm <= 0 || input.pieceHeightMm <= 0) {
    return {
      ...baseEmpty,
      needsInput: true,
      strategyLabel: 'Esperando medidas',
      error: 'Ingresá el ancho y alto de la pieza en mm, o activá Página completa.',
    };
  }

  const pW = input.pieceWidthMm;
  const pH = input.pieceHeightMm;

  if (printableW <= 0 || printableH <= 0) {
    return {
      ...baseEmpty,
      error: 'Los márgenes de pinza superan el tamaño del pliego.',
    };
  }

  const candidates: CandidateLayout[] = [];

  const orientations: Array<{ w: number; h: number; rotated: boolean; label: string; pureStrategy: ImpositionStrategy }> = [
    { w: pW, h: pH, rotated: false, label: 'Vertical pura (0°)', pureStrategy: 'vertical' },
  ];
  if (input.allowRotation && pW !== pH) {
    orientations.push({
      w: pH,
      h: pW,
      rotated: true,
      label: 'Horizontal pura (90°)',
      pureStrategy: 'horizontal',
    });
  }

  for (const ori of orientations) {
    const maxCols = fitGridCount(printableW, ori.w, gap);
    const maxRows = fitGridCount(printableH, ori.h, gap);
    if (maxCols <= 0 || maxRows <= 0) continue;

    // 1. Disposición pura sin franja híbrida
    const pureCount = maxCols * maxRows;
    candidates.push({
      piecesPerSheet: pureCount,
      mainCount: pureCount,
      remnantCount: 0,
      strategy: ori.pureStrategy,
      strategyLabel: ori.label,
      placements: buildGridPlacements(mLeft, mTop, maxCols, maxRows, ori.w, ori.h, gap, ori.rotated, 'principal'),
      guillotineCuts: [],
    });

    // 2. Si se permite rotación y la pieza no es cuadrada, evaluar cortes híbridos guillotinables
    if (input.allowRotation && pW !== pH) {
      const altW = ori.h;
      const altH = ori.w;
      const altRotated = !ori.rotated;

      // 2a. Corte guillotina vertical: reducir columnas principales de maxCols hacia 1 y aprovechar franja derecha con piezas rotadas
      for (let cols = maxCols; cols >= 1; cols--) {
        const mainW = usedSpan(cols, ori.w, gap);
        const remainingW = printableW - mainW - gap;
        if (remainingW < altW) continue;

        const remCols = fitGridCount(remainingW, altW, gap);
        const remRows = fitGridCount(printableH, altH, gap);
        if (remCols > 0 && remRows > 0) {
          const mainCount = cols * maxRows;
          const remnantCount = remCols * remRows;
          const total = mainCount + remnantCount;
          const splitX = mLeft + mainW + gap / 2;

          candidates.push({
            piecesPerSheet: total,
            mainCount,
            remnantCount,
            strategy: 'hibrido_vertical',
            strategyLabel: 'Híbrido guillotinable (corte vertical)',
            placements: [
              ...buildGridPlacements(mLeft, mTop, cols, maxRows, ori.w, ori.h, gap, ori.rotated, 'principal'),
              ...buildGridPlacements(
                mLeft + mainW + gap,
                mTop,
                remCols,
                remRows,
                altW,
                altH,
                gap,
                altRotated,
                'remanente'
              ),
            ],
            guillotineCuts: [
              { x1: splitX, y1: mTop, x2: splitX, y2: sheetH - mBottom, kind: 'split' },
            ],
          });
        }
      }

      // 2b. Corte guillotina horizontal: reducir filas principales de maxRows hacia 1 y aprovechar franja inferior con piezas rotadas
      for (let rows = maxRows; rows >= 1; rows--) {
        const mainH = usedSpan(rows, ori.h, gap);
        const remainingH = printableH - mainH - gap;
        if (remainingH < altH) continue;

        const remCols = fitGridCount(printableW, altW, gap);
        const remRows = fitGridCount(remainingH, altH, gap);
        if (remCols > 0 && remRows > 0) {
          const mainCount = maxCols * rows;
          const remnantCount = remCols * remRows;
          const total = mainCount + remnantCount;
          const splitY = mTop + mainH + gap / 2;

          candidates.push({
            piecesPerSheet: total,
            mainCount,
            remnantCount,
            strategy: 'hibrido_horizontal',
            strategyLabel: 'Híbrido guillotinable (corte horizontal)',
            placements: [
              ...buildGridPlacements(mLeft, mTop, maxCols, rows, ori.w, ori.h, gap, ori.rotated, 'principal'),
              ...buildGridPlacements(
                mLeft,
                mTop + mainH + gap,
                remCols,
                remRows,
                altW,
                altH,
                gap,
                altRotated,
                'remanente'
              ),
            ],
            guillotineCuts: [
              { x1: mLeft, y1: splitY, x2: sheetW - mRight, y2: splitY, kind: 'split' },
            ],
          });
        }
      }
    }
  }

  if (candidates.length === 0) {
    return {
      ...baseEmpty,
      error: `La pieza (${pW}×${pH} mm) excede el área imprimible del pliego (${printableW.toFixed(1)}×${printableH.toFixed(1)} mm).`,
    };
  }

  // Seleccionar mejor candidato: mayor cantidad de piezas por pliego; en empate, priorizar disposición pura (sin corte híbrido extra)
  candidates.sort((a, b) => {
    if (b.piecesPerSheet !== a.piecesPerSheet) return b.piecesPerSheet - a.piecesPerSheet;
    const aPure = a.remnantCount === 0 ? 1 : 0;
    const bPure = b.remnantCount === 0 ? 1 : 0;
    if (bPure !== aPure) return bPure - aPure;
    return 0;
  });

  const best = candidates[0];
  const sheetsRequired = qty > 0 ? Math.ceil(qty / best.piecesPerSheet) : 0;
  const totalSheetsWithSpoilage = qty > 0 ? sheetsRequired + extra : 0;

  const pieceArea = pW * pH;
  const totalSheetArea = sheetW * sheetH;
  const utilizationPercent = Math.min(100, Number((((best.piecesPerSheet * pieceArea) / totalSheetArea) * 100).toFixed(1)));
  const wastePercent = Number((100 - utilizationPercent).toFixed(1));

  return {
    fitsOnSheet: true,
    sheetWidthMm: sheetW,
    sheetHeightMm: sheetH,
    printableWidthMm: printableW,
    printableHeightMm: printableH,
    margins: { top: mTop, bottom: mBottom, left: mLeft, right: mRight },
    gapMm: gap,
    piecesPerSheet: best.piecesPerSheet,
    mainCount: best.mainCount,
    remnantCount: best.remnantCount,
    strategy: best.strategy,
    strategyLabel: best.strategyLabel,
    placements: best.placements,
    guillotineCuts: best.guillotineCuts,
    utilizationPercent,
    wastePercent,
    sheetsRequired,
    extraSpoilageSheets: extra,
    totalSheetsWithSpoilage,
  };
}

/**
 * Determina si un pliego supera formato A4 (210x297 mm) para aplicar la regla de doble clic.
 */
export function isSheetOverA4(widthMm: number, heightMm: number): boolean {
  const longSide = Math.max(widthMm, heightMm);
  const shortSide = Math.min(widthMm, heightMm);
  return longSide > 297.5 || shortSide > 210.5;
}

export interface ClickBreakdown {
  clicksPerSide: number;
  colorClicks: number;
  bwClicks: number;
  totalClicks: number;
  isDoubleClickApplied: boolean;
}

export function calculateLaserClicks(
  totalSheets: number,
  sheetWidthMm: number,
  sheetHeightMm: number,
  colorMode: ColorMode,
  doubleClickOverA4: boolean
): ClickBreakdown {
  const isDouble = doubleClickOverA4 && isSheetOverA4(sheetWidthMm, sheetHeightMm);
  const clicksPerSide = isDouble ? 2 : 1;

  let colorPasses = 0;
  let bwPasses = 0;

  switch (colorMode) {
    case '4/0':
      colorPasses = 1;
      break;
    case '4/1':
      colorPasses = 1;
      bwPasses = 1;
      break;
    case '4/4':
      colorPasses = 2;
      break;
    case '1/0':
      bwPasses = 1;
      break;
    case '1/1':
      bwPasses = 2;
      break;
  }

  const colorClicks = totalSheets * clicksPerSide * colorPasses;
  const bwClicks = totalSheets * clicksPerSide * bwPasses;

  return {
    clicksPerSide,
    colorClicks,
    bwClicks,
    totalClicks: colorClicks + bwClicks,
    isDoubleClickApplied: isDouble,
  };
}
