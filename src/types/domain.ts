export type ProfileType = 'consumidor_final' | 'gremio';
export type ThemeMode = 'light' | 'dark' | 'system';
export type QuoteStatus = 'borrador' | 'enviado' | 'aprobado' | 'rechazado' | 'vencido';
export type MetricUnit = 'mm' | 'cm' | 'm';

export type DesignCategory =
  | 'Identidad Visual'
  | 'Música y Eventos'
  | 'Editorial y Packaging'
  | 'Comunicación Digital';

export type ComplexityLevel = 'basico' | 'estandar' | 'complejo';
export type ColorMode = '4/0' | '4/1' | '4/4' | '1/0' | '1/1';
export type SheetPresetId = 'A4' | 'OFICIO' | 'A3' | 'SRA3' | 'SRA3_PLUS' | 'CUSTOM';
export type RoundingStep = 100 | 500 | 1000;
export type WeedingDifficulty = 'baja' | 'media' | 'alta';

export interface VolumeDiscountTier {
  id: string;
  minSheets: number;
  discountPercent: number;
}

export interface StudioSettings {
  id: string;
  studioName: string;
  logoBase64: string;
  cuit: string;
  taxCondition: string;
  address: string;
  phone: string;
  email: string;
  alias: string;
  cbu: string;
  defaultDepositPercent: number;
  defaultValidityDays: number;
  legalNotes: string;
  // Parámetros de costos y tarifas base
  hourlyRateDesign: number; // Valor hora de diseño al público
  hourlyCostInternalDesign: number; // Costo interno hora de diseño
  hourlyRateWorkshop: number; // Valor hora taller / pelado / armado
  hourlyCostInternalWorkshop: number; // Costo interno hora taller
  editableFilesSurchargePct: number; // ej. 35%
  expressSurchargePct: number; // ej. 30%
  complexityMultipliers: {
    basico: number;
    estandar: number;
    complejo: number;
  };
  // Láser
  clickCostColor: number; // Costo interno por clic color
  clickCostBW: number; // Costo interno por clic negro
  clickPriceColor: number; // Precio venta clic color
  clickPriceBW: number; // Precio venta clic negro
  doubleClickOverA4: boolean;
  laserMarginMultiplierConsumidor: number; // Multiplicador sobre papel + clics si se usa margen
  guildDiscountLaserPct: number; // Descuento % para Gremio en Láser
  guildDiscountDesignPct: number; // Descuento % para Gremio en Diseño
  guildDiscountPlotterPct: number; // Descuento % para Gremio en Plotter
  volumeDiscountTiers: VolumeDiscountTier[];
  // Plotter
  plotterDragWasteCm: number; // ej. 5 cm
  plotterMinBillableMeters: number; // ej. 0.5 m
  transferPaperPricePerMeter: number;
  transferPaperCostPerMeter: number;
  weedingPriceByDifficulty: {
    baja: number; // por metro lineal o m2 base
    media: number;
    alta: number;
  };
  // Numeración
  nextQuoteSequence: number;
}

export interface DesignService {
  id: string;
  category: DesignCategory;
  name: string;
  description: string;
  basePrice: number;
  estimatedHours: number;
  defaultProposals: number;
  defaultRevisionRounds: number;
  extraRevisionPrice: number;
  active: boolean;
}

export interface PaperSubstrate {
  id: string;
  name: string;
  type:
    | 'Obra'
    | 'Ilustración Mate'
    | 'Ilustración Brillo'
    | 'Opalina'
    | 'Kraft'
    | 'Autoadhesivo Papel'
    | 'Autoadhesivo OPP/Vinilo Láser'
    | 'Vegetal'
    | 'Texturados';
  grammage: number;
  costPerSheet: number; // Costo interno por pliego SRA3/A3
  pricePerSheet: number; // Precio venta base por pliego (antes de descuentos/gremio)
  defaultSheetPreset: SheetPresetId;
  active: boolean;
}

export interface LaserFinishing {
  id: string;
  name: string;
  unitType: 'por_pliego' | 'fijo' | 'por_pieza';
  costPerUnit: number;
  pricePerUnit: number;
  active: boolean;
}

export interface VinylRoll {
  id: string;
  name: string;
  materialType:
    | 'Calandrado Mate'
    | 'Calandrado Brillo'
    | 'Esmerilado'
    | 'Textil Termotransferible'
    | 'Reflejante'
    | 'Metalizado'
    | 'Flúo';
  totalWidthCm: number;
  usableWidthCm: number;
  costPerLinearMeter: number;
  pricePerLinearMeter: number;
  active: boolean;
}

export interface Client {
  id: string;
  name: string;
  company?: string;
  cuit?: string;
  phone?: string;
  email?: string;
  defaultProfile: ProfileType;
  notes?: string;
  createdAt: string;
}

export interface DesignQuoteItem {
  id: string;
  kind: 'diseno';
  serviceId?: string;
  title: string;
  category: DesignCategory;
  description: string;
  pricingMode: 'fija' | 'horas';
  baseTariff: number;
  estimatedHours: number;
  complexity: ComplexityLevel;
  proposalsIncluded: number;
  revisionsIncluded: number;
  extraRevisionsCount: number;
  extraRevisionPrice: number;
  includeEditableFiles: boolean;
  isExpress: boolean;
  notes?: string;
}

export interface LaserQuoteItem {
  id: string;
  kind: 'laser';
  title: string;
  isFullPage?: boolean;
  dimensionUnit?: MetricUnit;
  paperId: string;
  paperName: string;
  sheetPreset: SheetPresetId;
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
  extraSpoilageSheets: number;
  colorMode: ColorMode;
  quantities: number[]; // Hasta 3 escalas (ej. [100, 250, 500])
  selectedScaleIndex: number; // Escala activa en el presupuesto principal
  includePrepressFee: boolean;
  prepressPrice: number;
  prepressCost: number;
  selectedFinishingIds: string[];
  notes?: string;
}

export interface PlotterQuoteItem {
  id: string;
  kind: 'plotter';
  title: string;
  dimensionUnit?: MetricUnit;
  rollId: string;
  rollName: string;
  calculationMode: 'metro_lineal' | 'elementos';
  // Modo metro lineal
  linearLengthCm: number;
  // Modo elementos
  pieceWidthMm: number;
  pieceHeightMm: number;
  gapMm: number;
  allowRotation: boolean;
  quantities: number[]; // Hasta 3 escalas de cantidad en modo elementos, o [1] en metro lineal
  selectedScaleIndex: number;
  // Complementarios
  includeWeeding: boolean;
  weedingMode: 'dificultad' | 'minutos';
  weedingDifficulty: WeedingDifficulty;
  weedingMinutes: number;
  includeTransfer: boolean;
  includeInstallation: boolean;
  installationPrice: number;
  installationCost: number;
  notes?: string;
}

export type QuoteItem = DesignQuoteItem | LaserQuoteItem | PlotterQuoteItem;

export interface ScaleBreakdown {
  quantity: number;
  unitPrice: number;
  subtotalPrice: number;
  costTotal: number;
  netProfit: number;
  marginPercent: number;
  // Datos técnicos para láser/plotter
  sheetsBase?: number;
  sheetsTotal?: number;
  piecesPerSheet?: number;
  colorClicks?: number;
  bwClicks?: number;
  volumeDiscountPct?: number;
  linearMeters?: number;
}

export interface ComputedItemResult {
  itemId: string;
  activeScale: ScaleBreakdown;
  scales: ScaleBreakdown[];
  technicalSummary: string;
  workshopSummary: string;
}

export interface Quote {
  id: string;
  number: string;
  createdAt: string;
  updatedAt: string;
  validUntil: string;
  status: QuoteStatus;
  profile: ProfileType;
  clientId?: string;
  clientName: string;
  clientCompany?: string;
  clientPhone?: string;
  clientEmail?: string;
  projectTitle: string;
  deliveryTimeframe: string;
  depositPercent: number;
  metricUnit?: MetricUnit;
  items: QuoteItem[];
  notes?: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings: StudioSettings;
  designServices: DesignService[];
  papers: PaperSubstrate[];
  laserFinishings: LaserFinishing[];
  vinylRolls: VinylRoll[];
  clients: Client[];
  quotes: Quote[];
}
