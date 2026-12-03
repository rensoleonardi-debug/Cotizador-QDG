import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateImposition, calculateLaserClicks, isSheetOverA4 } from './impositionEngine';
import { calculatePlotterLayout } from './plotterEngine';
import { computeItemPricing, computeQuoteTotals, roundCommercial } from './pricingEngine';
import { formatARS, generateQuoteNumber, generateWhatsAppMessage } from './formatters';
import {
  cmToUnit,
  formatMetricPair,
  getMetricStep,
  mmToUnit,
  unitToCm,
  unitToMm,
} from './metricUnits';
import { detectPdfImageFormat, isValidLogoFile } from './logoHelper';
import { buildShareablePriceList, formatPriceListWhatsApp } from './priceListEngine';
import {
  LaserFinishing,
  PaperSubstrate,
  Quote,
  StudioSettings,
  VinylRoll,
} from '../types/domain';

const mockSettings: StudioSettings = {
  id: 'default',
  studioName: 'Estudio Austral Gráfica',
  logoBase64: '',
  cuit: '20-34567890-1',
  taxCondition: 'Monotributo Categoría D',
  address: 'Av. Corrientes 1234, CABA',
  phone: '+54 9 11 5555-0000',
  email: 'hola@estudioaustral.com.ar',
  alias: 'ESTUDIO.AUSTRAL.MP',
  cbu: '0000003100012345678901',
  defaultDepositPercent: 50,
  defaultValidityDays: 7,
  legalNotes: 'Precios expresados en pesos argentinos.',
  hourlyRateDesign: 18000,
  hourlyCostInternalDesign: 7000,
  hourlyRateWorkshop: 12000,
  hourlyCostInternalWorkshop: 5000,
  editableFilesSurchargePct: 35,
  expressSurchargePct: 30,
  complexityMultipliers: {
    basico: 1.0,
    estandar: 1.25,
    complejo: 1.5,
  },
  clickCostColor: 140,
  clickCostBW: 35,
  clickPriceColor: 380,
  clickPriceBW: 110,
  doubleClickOverA4: true,
  laserMarginMultiplierConsumidor: 1,
  guildDiscountLaserPct: 22,
  guildDiscountDesignPct: 20,
  guildDiscountPlotterPct: 20,
  volumeDiscountTiers: [
    { id: 't1', minSheets: 50, discountPercent: 10 },
    { id: 't2', minSheets: 200, discountPercent: 20 },
  ],
  plotterDragWasteCm: 5,
  plotterMinBillableMeters: 0.5,
  transferPaperPricePerMeter: 3200,
  transferPaperCostPerMeter: 1400,
  weedingPriceByDifficulty: {
    baja: 2500,
    media: 5000,
    alta: 9000,
  },
  nextQuoteSequence: 1,
};

const mockPapers: PaperSubstrate[] = [
  {
    id: 'p1',
    name: 'Ilustración Mate 300g',
    type: 'Ilustración Mate',
    grammage: 300,
    costPerSheet: 260,
    pricePerSheet: 650,
    defaultSheetPreset: 'SRA3',
    active: true,
  },
];

const mockFinishings: LaserFinishing[] = [
  {
    id: 'f1',
    name: 'Guillotinado final',
    unitType: 'fijo',
    costPerUnit: 800,
    pricePerUnit: 2500,
    active: true,
  },
  {
    id: 'f2',
    name: 'Laminado Mate (Simple Faz)',
    unitType: 'por_pliego',
    costPerUnit: 180,
    pricePerUnit: 550,
    active: true,
  },
];

const mockRolls: VinylRoll[] = [
  {
    id: 'r1',
    name: 'Vinilo Calandrado Mate 61cm',
    materialType: 'Calandrado Mate',
    totalWidthCm: 61,
    usableWidthCm: 58,
    costPerLinearMeter: 4500,
    pricePerLinearMeter: 12000,
    active: true,
  },
];

test('impositionEngine optimiza corte híbrido guillotinable y respeta bloqueo de rotación', () => {
  // Pieza 120x190 en SRA3 (320x450) con 5mm de pinza -> 310x440 imprimible
  // Pura vertical: 2x2=4. Pura horizontal: 1x3=3. Híbrida vertical: 1 col (120x190 -> 2 u.) + 190mm resto (190x120 -> 3 u.) = 5 u.
  const hybrid = calculateImposition({
    sheetWidthMm: 320,
    sheetHeightMm: 450,
    pieceWidthMm: 120,
    pieceHeightMm: 190,
    marginTopMm: 5,
    marginBottomMm: 5,
    marginLeftMm: 5,
    marginRightMm: 5,
    gapMm: 0,
    allowRotation: true,
    quantity: 50,
    extraSpoilageSheets: 3,
  });

  assert.equal(hybrid.fitsOnSheet, true);
  assert.equal(hybrid.piecesPerSheet, 5);
  assert.equal(hybrid.strategy, 'hibrido_vertical');
  assert.equal(hybrid.guillotineCuts.length, 1);
  assert.equal(hybrid.sheetsRequired, 10);
  assert.equal(hybrid.totalSheetsWithSpoilage, 13);

  const locked = calculateImposition({
    sheetWidthMm: 320,
    sheetHeightMm: 450,
    pieceWidthMm: 120,
    pieceHeightMm: 190,
    marginTopMm: 5,
    marginBottomMm: 5,
    marginLeftMm: 5,
    marginRightMm: 5,
    gapMm: 0,
    allowRotation: false,
    quantity: 50,
    extraSpoilageSheets: 3,
  });

  assert.equal(locked.piecesPerSheet, 4);
  assert.equal(locked.strategy, 'vertical');
});

test('impositionEngine aplica regla de doble clic sobre A4 y modos de color', () => {
  assert.equal(isSheetOverA4(210, 297), false);
  assert.equal(isSheetOverA4(320, 450), true);

  const a4Clicks = calculateLaserClicks(10, 210, 297, '4/4', true);
  assert.equal(a4Clicks.isDoubleClickApplied, false);
  assert.equal(a4Clicks.colorClicks, 20);

  const sra3Clicks = calculateLaserClicks(10, 320, 450, '4/1', true);
  assert.equal(sra3Clicks.isDoubleClickApplied, true);
  assert.equal(sra3Clicks.clicksPerSide, 2);
  assert.equal(sra3Clicks.colorClicks, 20);
  assert.equal(sra3Clicks.bwClicks, 20);
});

test('plotterEngine calcula metro lineal directo con arrastre y mínimo, y por elementos con rotación', () => {
  const linear = calculatePlotterLayout({
    mode: 'metro_lineal',
    totalWidthCm: 61,
    usableWidthCm: 58,
    dragWasteCm: 5,
    minBillableMeters: 0.5,
    linearLengthCm: 30,
    pieceWidthMm: 100,
    pieceHeightMm: 100,
    gapMm: 4,
    quantity: 1,
    allowRotation: true,
  });

  assert.equal(linear.valid, true);
  assert.equal(linear.calculatedLinearMeters, 0.35);
  assert.equal(linear.billableLinearMeters, 0.5);
  assert.equal(linear.minApplied, true);

  const elements = calculatePlotterLayout({
    mode: 'elementos',
    totalWidthCm: 61,
    usableWidthCm: 58,
    dragWasteCm: 5,
    minBillableMeters: 0.5,
    linearLengthCm: 100,
    pieceWidthMm: 280,
    pieceHeightMm: 140,
    gapMm: 4,
    quantity: 8,
    allowRotation: true,
  });

  // Rotado (140mm) entra 4 columnas en 580mm: 140*4 + 4*3 = 572mm <= 580mm -> 2 filas * 280mm + 4mm = 564mm = 0.564m + 0.05m = 0.614m
  assert.equal(elements.valid, true);
  assert.equal(elements.columns, 4);
  assert.equal(elements.rows, 2);
  assert.equal(elements.rotated, true);
  assert.equal(elements.billableLinearMeters, 0.614);
});

test('pricingEngine recalcula perfil Consumidor Final vs Gremio y multi-escala', () => {
  const laserResCF = computeItemPricing(
    {
      id: 'item-1',
      kind: 'laser',
      title: 'Tarjetas Personales',
      paperId: 'p1',
      paperName: 'Ilustración Mate 300g',
      sheetPreset: 'SRA3',
      sheetWidthMm: 320,
      sheetHeightMm: 450,
      pieceWidthMm: 90,
      pieceHeightMm: 50,
      marginTopMm: 5,
      marginBottomMm: 5,
      marginLeftMm: 5,
      marginRightMm: 5,
      gapMm: 3,
      allowRotation: true,
      extraSpoilageSheets: 2,
      colorMode: '4/4',
      quantities: [100, 250, 500],
      selectedScaleIndex: 1,
      includePrepressFee: true,
      prepressPrice: 3000,
      prepressCost: 1000,
      selectedFinishingIds: ['f1', 'f2'],
    },
    'consumidor_final',
    mockSettings,
    mockPapers,
    mockFinishings,
    mockRolls
  );

  const laserResGremio = computeItemPricing(
    {
      id: 'item-1',
      kind: 'laser',
      title: 'Tarjetas Personales',
      paperId: 'p1',
      paperName: 'Ilustración Mate 300g',
      sheetPreset: 'SRA3',
      sheetWidthMm: 320,
      sheetHeightMm: 450,
      pieceWidthMm: 90,
      pieceHeightMm: 50,
      marginTopMm: 5,
      marginBottomMm: 5,
      marginLeftMm: 5,
      marginRightMm: 5,
      gapMm: 3,
      allowRotation: true,
      extraSpoilageSheets: 2,
      colorMode: '4/4',
      quantities: [100, 250, 500],
      selectedScaleIndex: 1,
      includePrepressFee: true,
      prepressPrice: 3000,
      prepressCost: 1000,
      selectedFinishingIds: ['f1', 'f2'],
    },
    'gremio',
    mockSettings,
    mockPapers,
    mockFinishings,
    mockRolls
  );

  assert.equal(laserResCF.scales.length, 3);
  assert.ok(laserResCF.activeScale.subtotalPrice > laserResGremio.activeScale.subtotalPrice);
  assert.equal(laserResCF.activeScale.costTotal, laserResGremio.activeScale.costTotal);
  assert.equal(roundCommercial(1210, 500), 1500);
  assert.equal(roundCommercial(1000, 500), 1000);
});

test('formatters genera ARS, número de presupuesto y texto WhatsApp sin errores', () => {
  assert.ok(formatARS(12500).includes('12.500'));
  assert.equal(generateQuoteNumber(42, 2026), 'PRES-2026-0042');

  const designRes = computeItemPricing(
    {
      id: 'd1',
      kind: 'diseno',
      title: 'Diseño de Logotipo',
      category: 'Identidad Visual',
      description: 'Marca principal',
      pricingMode: 'fija',
      baseTariff: 120000,
      estimatedHours: 8,
      complexity: 'estandar',
      proposalsIncluded: 3,
      revisionsIncluded: 3,
      extraRevisionsCount: 0,
      extraRevisionPrice: 15000,
      includeEditableFiles: true,
      isExpress: false,
    },
    'consumidor_final',
    mockSettings,
    mockPapers,
    mockFinishings,
    mockRolls
  );

  const totals = computeQuoteTotals([designRes], 50);
  const quote: Quote = {
    id: 'q1',
    number: 'PRES-2026-0001',
    createdAt: '2026-12-03T12:00:00.000Z',
    updatedAt: '2026-12-03T12:00:00.000Z',
    validUntil: '2026-12-10T12:00:00.000Z',
    status: 'borrador',
    profile: 'consumidor_final',
    clientName: 'María López',
    projectTitle: 'Identidad Café Sur',
    deliveryTimeframe: '5 días hábiles',
    depositPercent: 50,
    items: [
      {
        id: 'd1',
        kind: 'diseno',
        title: 'Diseño de Logotipo',
        category: 'Identidad Visual',
        description: 'Marca principal',
        pricingMode: 'fija',
        baseTariff: 120000,
        estimatedHours: 8,
        complexity: 'estandar',
        proposalsIncluded: 3,
        revisionsIncluded: 3,
        extraRevisionsCount: 0,
        extraRevisionPrice: 15000,
        includeEditableFiles: true,
        isExpress: false,
      },
    ],
  };

  const wa = generateWhatsAppMessage(quote, mockSettings, { d1: designRes }, totals);
  assert.ok(wa.includes('*Estudio Austral Gráfica*'));
  assert.ok(wa.includes('PRES-2026-0001'));
  assert.ok(wa.includes('ESTUDIO.AUSTRAL.MP'));
});

test('impositionEngine y pricingEngine soportan página completa y valores iniciales en 0', () => {
  const fullImp = calculateImposition({
    sheetWidthMm: 320,
    sheetHeightMm: 450,
    pieceWidthMm: 0,
    pieceHeightMm: 0,
    marginTopMm: 10,
    marginBottomMm: 10,
    marginLeftMm: 10,
    marginRightMm: 10,
    gapMm: 5,
    allowRotation: false,
    quantity: 40,
    extraSpoilageSheets: 2,
    fullPage: true,
  });

  assert.equal(fullImp.fitsOnSheet, true);
  assert.equal(fullImp.isFullPage, true);
  assert.equal(fullImp.piecesPerSheet, 1);
  assert.equal(fullImp.utilizationPercent, 100);
  assert.equal(fullImp.sheetsRequired, 40);
  assert.equal(fullImp.totalSheetsWithSpoilage, 42);

  const zeroImp = calculateImposition({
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
    quantity: 0,
    extraSpoilageSheets: 0,
    fullPage: false,
  });

  assert.equal(zeroImp.fitsOnSheet, false);
  assert.equal(zeroImp.needsInput, true);
  assert.equal(zeroImp.totalSheetsWithSpoilage, 0);

  const fullPagePricing = computeItemPricing(
    {
      id: 'fp-1',
      kind: 'laser',
      title: 'Afiches A3 Página Completa',
      isFullPage: true,
      paperId: 'p1',
      paperName: 'Ilustración Mate 300g',
      sheetPreset: 'A3',
      sheetWidthMm: 297,
      sheetHeightMm: 420,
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
      quantities: [50, 0, 0],
      selectedScaleIndex: 0,
      includePrepressFee: false,
      prepressPrice: 0,
      prepressCost: 0,
      selectedFinishingIds: [],
    },
    'consumidor_final',
    mockSettings,
    mockPapers,
    mockFinishings,
    mockRolls
  );

  assert.equal(fullPagePricing.activeScale.quantity, 50);
  assert.equal(fullPagePricing.activeScale.piecesPerSheet, 1);
  assert.equal(fullPagePricing.activeScale.sheetsTotal, 50);
  assert.ok(fullPagePricing.activeScale.subtotalPrice > 0);
  assert.ok(fullPagePricing.technicalSummary.includes('Página completa (A3)'));
  assert.equal(fullPagePricing.scales[1].subtotalPrice, 0);

  const zeroLaserPricing = computeItemPricing(
    {
      id: 'zl-1',
      kind: 'laser',
      title: 'Impresión Láser',
      isFullPage: false,
      paperId: 'p1',
      paperName: 'Ilustración Mate 300g',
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
    },
    'consumidor_final',
    mockSettings,
    mockPapers,
    mockFinishings,
    mockRolls
  );

  assert.equal(zeroLaserPricing.activeScale.subtotalPrice, 0);
  assert.equal(zeroLaserPricing.activeScale.costTotal, 0);

  const zeroPlotterPricing = computeItemPricing(
    {
      id: 'zp-1',
      kind: 'plotter',
      title: 'Plotter de Corte',
      rollId: 'r1',
      rollName: 'Vinilo Calandrado Mate 61cm',
      calculationMode: 'metro_lineal',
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
    },
    'consumidor_final',
    mockSettings,
    mockPapers,
    mockFinishings,
    mockRolls
  );

  assert.equal(zeroPlotterPricing.activeScale.subtotalPrice, 0);
});

test('metricUnits convierte entre mm, cm y m y formatea resúmenes correctamente', () => {
  assert.equal(mmToUnit(320, 'mm'), 320);
  assert.equal(mmToUnit(320, 'cm'), 32);
  assert.equal(mmToUnit(320, 'm'), 0.32);

  assert.equal(unitToMm(9.5, 'cm'), 95);
  assert.equal(unitToMm(0.45, 'm'), 450);
  assert.equal(unitToMm(50, 'mm'), 50);

  assert.equal(cmToUnit(120, 'm'), 1.2);
  assert.equal(cmToUnit(120, 'cm'), 120);
  assert.equal(cmToUnit(120, 'mm'), 1200);

  assert.equal(unitToCm(1.5, 'm'), 150);
  assert.equal(unitToCm(500, 'mm'), 50);

  assert.equal(formatMetricPair(90, 50, 'cm'), '9×5 cm');
  assert.equal(formatMetricPair(320, 450, 'm'), '0.32×0.45 m');
  assert.equal(getMetricStep('m'), 0.01);
  assert.equal(getMetricStep('cm'), 0.1);
  assert.equal(getMetricStep('mm'), 1);

  const cmLaser = computeItemPricing(
    {
      id: 'cm-1',
      kind: 'laser',
      title: 'Tarjetas en cm',
      isFullPage: false,
      dimensionUnit: 'cm',
      paperId: 'p1',
      paperName: 'Ilustración Mate 300g',
      sheetPreset: 'SRA3',
      sheetWidthMm: 320,
      sheetHeightMm: 450,
      pieceWidthMm: 90,
      pieceHeightMm: 50,
      marginTopMm: 5,
      marginBottomMm: 5,
      marginLeftMm: 5,
      marginRightMm: 5,
      gapMm: 3,
      allowRotation: true,
      extraSpoilageSheets: 0,
      colorMode: '4/0',
      quantities: [100, 0, 0],
      selectedScaleIndex: 0,
      includePrepressFee: false,
      prepressPrice: 0,
      prepressCost: 0,
      selectedFinishingIds: [],
    },
    'consumidor_final',
    mockSettings,
    mockPapers,
    mockFinishings,
    mockRolls
  );

  assert.ok(cmLaser.technicalSummary.includes('9×5 cm'));
  assert.ok(cmLaser.workshopSummary.includes('32×45 cm'));
});

test('logoHelper valida archivos JPG/PNG y detecta formato PDF correctamente', () => {
  assert.equal(isValidLogoFile({ type: 'image/jpeg', name: 'logo.jpg' }), true);
  assert.equal(isValidLogoFile({ type: 'image/png', name: 'logo.png' }), true);
  assert.equal(isValidLogoFile({ type: '', name: 'MARCA.JPEG' }), true);
  assert.equal(isValidLogoFile({ type: 'image/svg+xml', name: 'logo.svg' }), false);
  assert.equal(isValidLogoFile({ type: 'application/pdf', name: 'archivo.pdf' }), false);

  assert.equal(detectPdfImageFormat('data:image/jpeg;base64,/9j/4AAQ'), 'JPEG');
  assert.equal(detectPdfImageFormat('data:image/jpg;base64,/9j/4AAQ'), 'JPEG');
  assert.equal(detectPdfImageFormat('data:image/png;base64,iVBORw0KGgo'), 'PNG');
});

test('priceListEngine aplica descuentos Gremio vs Consumidor Final y respeta ítems seleccionados', () => {
  const designCatalog = [
    {
      id: 'ds1',
      category: 'Identidad Visual' as const,
      name: 'Diseño de Logotipo',
      description: 'Marca',
      basePrice: 100000,
      estimatedHours: 6,
      defaultProposals: 3,
      defaultRevisionRounds: 2,
      extraRevisionPrice: 15000,
      active: true,
    },
  ];

  const cfList = buildShareablePriceList(
    {
      profile: 'consumidor_final',
      selectedPaperIds: ['p1'],
      selectedRollIds: ['r1'],
      selectedDesignIds: ['ds1'],
      selectedFinishingIds: [],
      includeLaserClicks: true,
      includeBankDetails: false,
      customNote: 'Precios vigentes.',
    },
    mockSettings,
    mockPapers,
    mockRolls,
    designCatalog,
    mockFinishings,
    '2026-12-03T12:00:00.000Z'
  );

  assert.equal(cfList.profileLabel, 'Consumidor Final');
  assert.equal(cfList.totalItems, 3);
  assert.equal(cfList.sections.length, 3); // papers, rolls, design (finishings excluido)
  assert.equal(cfList.sections[0].entries[0].price, 650);
  assert.equal(cfList.sections[1].entries[0].price, 12000);
  assert.equal(cfList.sections[2].entries[0].price, 100000);
  assert.equal(cfList.laserClicks.colorClickPrice, 380);

  const gremioList = buildShareablePriceList(
    {
      profile: 'gremio',
      selectedPaperIds: ['p1'],
      selectedRollIds: [],
      selectedDesignIds: ['ds1'],
      selectedFinishingIds: ['f1'],
      includeLaserClicks: true,
      includeBankDetails: true,
      customNote: '',
    },
    mockSettings,
    mockPapers,
    mockRolls,
    designCatalog,
    mockFinishings,
    '2026-12-03T12:00:00.000Z'
  );

  assert.equal(gremioList.profileLabel, 'Gremio');
  assert.equal(gremioList.sections.find((s) => s.key === 'rolls'), undefined);
  // Descuento Gremio Láser 22%: 650 * 0.78 = 507; Diseño 20%: 100000 * 0.8 = 80000
  assert.equal(gremioList.sections[0].entries[0].price, 507);
  assert.equal(gremioList.sections[2].entries[0].price, 80000);
  assert.equal(gremioList.laserClicks.colorClickPrice, 296);

  const wa = formatPriceListWhatsApp(gremioList, mockSettings);
  assert.ok(wa.includes('*Lista de Precios — Gremio*'));
  assert.ok(wa.includes('Ilustración Mate 300g'));
  assert.ok(!wa.includes('Vinilo Calandrado Mate 61cm'));
  assert.ok(wa.includes('ESTUDIO.AUSTRAL.MP'));
});


