export interface PlotterPlacedPiece {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotated: boolean;
}

export interface PlotterInput {
  mode: 'metro_lineal' | 'elementos';
  totalWidthCm: number;
  usableWidthCm: number;
  dragWasteCm: number;
  minBillableMeters: number;
  // Modo metro lineal
  linearLengthCm: number;
  // Modo elementos
  pieceWidthMm: number;
  pieceHeightMm: number;
  gapMm: number;
  quantity: number;
  allowRotation: boolean;
}

export interface PlotterLayoutResult {
  valid: boolean;
  needsInput?: boolean;
  error?: string;
  mode: 'metro_lineal' | 'elementos';
  totalWidthCm: number;
  usableWidthCm: number;
  rawLinearMeters: number;
  dragWasteMeters: number;
  calculatedLinearMeters: number;
  billableLinearMeters: number;
  minApplied: boolean;
  columns: number;
  rows: number;
  rotated: boolean;
  piecesCount: number;
  previewPieces: PlotterPlacedPiece[];
  previewLengthMm: number;
}

export function calculatePlotterLayout(input: PlotterInput): PlotterLayoutResult {
  const totalWidthCm = Math.max(10, input.totalWidthCm);
  const usableWidthCm = Math.max(5, Math.min(totalWidthCm, input.usableWidthCm));
  const usableWidthMm = usableWidthCm * 10;
  const dragWasteMeters = Math.max(0, input.dragWasteCm) / 100;
  const minBillable = Math.max(0, input.minBillableMeters);

  if (input.mode === 'metro_lineal') {
    if (input.linearLengthCm <= 0) {
      return {
        valid: false,
        needsInput: true,
        error: 'Ingresá el largo solicitado en cm.',
        mode: 'metro_lineal',
        totalWidthCm,
        usableWidthCm,
        rawLinearMeters: 0,
        dragWasteMeters,
        calculatedLinearMeters: 0,
        billableLinearMeters: 0,
        minApplied: false,
        columns: 0,
        rows: 0,
        rotated: false,
        piecesCount: 0,
        previewPieces: [],
        previewLengthMm: 0,
      };
    }

    const rawMeters = input.linearLengthCm / 100;
    const calculated = Number((rawMeters + dragWasteMeters).toFixed(3));
    const billable = Number(Math.max(calculated, minBillable).toFixed(3));
    return {
      valid: true,
      mode: 'metro_lineal',
      totalWidthCm,
      usableWidthCm,
      rawLinearMeters: Number(rawMeters.toFixed(3)),
      dragWasteMeters,
      calculatedLinearMeters: calculated,
      billableLinearMeters: billable,
      minApplied: billable > calculated,
      columns: 1,
      rows: 1,
      rotated: false,
      piecesCount: 1,
      previewPieces: [
        {
          xMm: 0,
          yMm: 0,
          widthMm: usableWidthMm,
          heightMm: Math.min(rawMeters * 1000, 2000),
          rotated: false,
        },
      ],
      previewLengthMm: rawMeters * 1000,
    };
  }

  if (input.pieceWidthMm <= 0 || input.pieceHeightMm <= 0 || input.quantity <= 0) {
    return {
      valid: false,
      needsInput: true,
      error:
        input.pieceWidthMm <= 0 || input.pieceHeightMm <= 0
          ? 'Ingresá el ancho y alto de la pieza en mm.'
          : 'Ingresá una cantidad mayor a 0.',
      mode: 'elementos',
      totalWidthCm,
      usableWidthCm,
      rawLinearMeters: 0,
      dragWasteMeters,
      calculatedLinearMeters: 0,
      billableLinearMeters: 0,
      minApplied: false,
      columns: 0,
      rows: 0,
      rotated: false,
      piecesCount: 0,
      previewPieces: [],
      previewLengthMm: 0,
    };
  }

  const pW = input.pieceWidthMm;
  const pH = input.pieceHeightMm;
  const gap = Math.max(0, input.gapMm);
  const qty = Math.round(input.quantity);

  const options: Array<{ w: number; h: number; rotated: boolean }> = [
    { w: pW, h: pH, rotated: false },
  ];
  if (input.allowRotation && pW !== pH) {
    options.push({ w: pH, h: pW, rotated: true });
  }

  interface Candidate {
    cols: number;
    rows: number;
    w: number;
    h: number;
    rotated: boolean;
    rawLengthMm: number;
  }

  const validCandidates: Candidate[] = [];
  for (const opt of options) {
    if (opt.w > usableWidthMm) continue;
    const cols = Math.floor((usableWidthMm + gap) / (opt.w + gap));
    if (cols <= 0) continue;
    const rows = Math.ceil(qty / cols);
    const rawLengthMm = rows * opt.h + Math.max(0, rows - 1) * gap;
    validCandidates.push({
      cols,
      rows,
      w: opt.w,
      h: opt.h,
      rotated: opt.rotated,
      rawLengthMm,
    });
  }

  if (validCandidates.length === 0) {
    return {
      valid: false,
      error: `La pieza (${pW}×${pH} mm) supera el ancho útil de corte (${usableWidthCm} cm).`,
      mode: 'elementos',
      totalWidthCm,
      usableWidthCm,
      rawLinearMeters: 0,
      dragWasteMeters,
      calculatedLinearMeters: 0,
      billableLinearMeters: minBillable,
      minApplied: false,
      columns: 0,
      rows: 0,
      rotated: false,
      piecesCount: qty,
      previewPieces: [],
      previewLengthMm: 0,
    };
  }

  validCandidates.sort((a, b) => a.rawLengthMm - b.rawLengthMm);
  const best = validCandidates[0];

  const rawLinearMeters = Number((best.rawLengthMm / 1000).toFixed(3));
  const calculatedLinearMeters = Number((rawLinearMeters + dragWasteMeters).toFixed(3));
  const billableLinearMeters = Number(Math.max(calculatedLinearMeters, minBillable).toFixed(3));

  // Construir vista previa hasta un tope razonable de filas para no saturar el SVG
  const previewPieces: PlotterPlacedPiece[] = [];
  const maxPreviewPieces = Math.min(qty, 120);
  for (let i = 0; i < maxPreviewPieces; i++) {
    const r = Math.floor(i / best.cols);
    const c = i % best.cols;
    previewPieces.push({
      xMm: c * (best.w + gap),
      yMm: r * (best.h + gap),
      widthMm: best.w,
      heightMm: best.h,
      rotated: best.rotated,
    });
  }
  const previewRows = Math.ceil(maxPreviewPieces / best.cols);
  const previewLengthMm = previewRows * best.h + Math.max(0, previewRows - 1) * gap;

  return {
    valid: true,
    mode: 'elementos',
    totalWidthCm,
    usableWidthCm,
    rawLinearMeters,
    dragWasteMeters,
    calculatedLinearMeters,
    billableLinearMeters,
    minApplied: billableLinearMeters > calculatedLinearMeters,
    columns: best.cols,
    rows: best.rows,
    rotated: best.rotated,
    piecesCount: qty,
    previewPieces,
    previewLengthMm,
  };
}
