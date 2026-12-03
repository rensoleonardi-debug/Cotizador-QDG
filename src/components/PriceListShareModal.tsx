import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  MessageSquareText,
  Search,
  X,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { copyTextToClipboard, formatARS, formatDateAR } from '../engines/formatters';
import { detectPdfImageFormat } from '../engines/logoHelper';
import {
  applyProfileDiscount,
  buildShareablePriceList,
  formatPriceListWhatsApp,
} from '../engines/priceListEngine';
import {
  DesignService,
  LaserFinishing,
  PaperSubstrate,
  ProfileType,
  StudioSettings,
  VinylRoll,
} from '../types/domain';

interface PriceListShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StudioSettings;
  papers: PaperSubstrate[];
  rolls: VinylRoll[];
  designServices: DesignService[];
  finishings: LaserFinishing[];
}

type CategoryKey = 'papers' | 'finishings' | 'rolls' | 'design';

export const PriceListShareModal: React.FC<PriceListShareModalProps> = ({
  isOpen,
  onClose,
  settings,
  papers,
  rolls,
  designServices,
  finishings,
}) => {
  const activePapers = useMemo(() => papers.filter((p) => p.active), [papers]);
  const activeFinishings = useMemo(() => finishings.filter((f) => f.active), [finishings]);
  const activeRolls = useMemo(() => rolls.filter((r) => r.active), [rolls]);
  const activeDesign = useMemo(() => designServices.filter((s) => s.active), [designServices]);

  const [profile, setProfile] = useState<ProfileType>('consumidor_final');
  const [selectedPaperIds, setSelectedPaperIds] = useState<string[]>(() =>
    activePapers.map((p) => p.id)
  );
  const [selectedFinishingIds, setSelectedFinishingIds] = useState<string[]>(() =>
    activeFinishings.map((f) => f.id)
  );
  const [selectedRollIds, setSelectedRollIds] = useState<string[]>(() =>
    activeRolls.map((r) => r.id)
  );
  const [selectedDesignIds, setSelectedDesignIds] = useState<string[]>(() =>
    activeDesign.map((s) => s.id)
  );

  const [includeLaserClicks, setIncludeLaserClicks] = useState<boolean>(true);
  const [includeBankDetails, setIncludeBankDetails] = useState<boolean>(false);
  const [customNote, setCustomNote] = useState<string>(
    'Valores expresados en pesos argentinos ($). Precios sujetos a actualización sin previo aviso.'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewTab, setPreviewTab] = useState<'pdf' | 'whatsapp'>('pdf');
  const [copiedWA, setCopiedWA] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<Record<CategoryKey, boolean>>({
    papers: true,
    finishings: true,
    rolls: true,
    design: true,
  });

  const priceList = useMemo(
    () =>
      buildShareablePriceList(
        {
          profile,
          selectedPaperIds,
          selectedRollIds,
          selectedDesignIds,
          selectedFinishingIds,
          includeLaserClicks,
          includeBankDetails,
          customNote,
        },
        settings,
        papers,
        rolls,
        designServices,
        finishings
      ),
    [
      profile,
      selectedPaperIds,
      selectedRollIds,
      selectedDesignIds,
      selectedFinishingIds,
      includeLaserClicks,
      includeBankDetails,
      customNote,
      settings,
      papers,
      rolls,
      designServices,
      finishings,
    ]
  );

  const whatsappText = useMemo(
    () => formatPriceListWhatsApp(priceList, settings),
    [priceList, settings]
  );

  if (!isOpen) return null;

  const toggleId = (list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>, id: string) => {
    setter(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  };

  const queryLower = searchQuery.trim().toLowerCase();

  const handleCopyWhatsApp = async () => {
    if (priceList.totalItems === 0 && !priceList.laserClicks.included) return;
    await copyTextToClipboard(whatsappText);
    setCopiedWA(true);
    setTimeout(() => setCopiedWA(false), 2200);
  };

  const handleDownloadPdf = () => {
    if (priceList.totalItems === 0 && !priceList.laserClicks.included) return;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 16;
    let y = 18;

    let logoOffsetMm = 0;
    if (settings.logoBase64 && settings.logoBase64.startsWith('data:image')) {
      try {
        const format = detectPdfImageFormat(settings.logoBase64);
        const props = doc.getImageProperties(settings.logoBase64);
        const maxW = 28;
        const maxH = 18;
        const ratio =
          props.width > 0 && props.height > 0
            ? Math.min(maxW / props.width, maxH / props.height)
            : 1;
        const drawW = props.width > 0 ? props.width * ratio : 18;
        const drawH = props.height > 0 ? props.height * ratio : 18;
        doc.addImage(settings.logoBase64, format, margin, y - 4, drawW, drawH);
        logoOffsetMm = drawW + 4;
      } catch {
        logoOffsetMm = 0;
      }
    }

    const textStartX = margin + logoOffsetMm;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(26, 26, 26);
    doc.text(settings.studioName, textStartX, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(92, 92, 92);
    doc.text(`${settings.taxCondition} · CUIT ${settings.cuit}`, textStartX, y + 5);
    doc.text(`${settings.address} · ${settings.phone}`, textStartX, y + 9.5);
    doc.text(settings.email, textStartX, y + 14);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 103, 192);
    doc.text('LISTA DE PRECIOS', pageW - margin, y, { align: 'right' });
    doc.setFontSize(11);
    doc.setTextColor(26, 26, 26);
    doc.text(priceList.profileLabel.toUpperCase(), pageW - margin, y + 5.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(92, 92, 92);
    doc.text(`Actualizada: ${formatDateAR(priceList.generatedAt)}`, pageW - margin, y + 10.5, {
      align: 'right',
    });

    y += 22;
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, y, pageW - margin, y);
    y += 7;

    const ensureSpace = (neededMm: number) => {
      if (y + neededMm > pageH - 18) {
        doc.addPage();
        y = 18;
      }
    };

    for (const section of priceList.sections) {
      ensureSpace(18);
      doc.setFillColor(243, 243, 243);
      doc.rect(margin, y, pageW - margin * 2, 7.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(26, 26, 26);
      doc.text(section.title.toUpperCase(), margin + 2.5, y + 5.2);
      doc.text('PRECIO', pageW - margin - 2.5, y + 5.2, { align: 'right' });
      y += 10.5;

      for (const entry of section.entries) {
        ensureSpace(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(26, 26, 26);
        doc.text(entry.name, margin + 2.5, y);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(`${formatARS(entry.price)}`, pageW - margin - 2.5, y, { align: 'right' });

        y += 4;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(95, 95, 95);
        doc.text(`${entry.detail} · ${entry.unitLabel}`, margin + 2.5, y);

        doc.setDrawColor(238, 238, 238);
        doc.line(margin, y + 2, pageW - margin, y + 2);
        y += 5.5;
      }
      y += 3;
    }

    if (priceList.laserClicks.included) {
      ensureSpace(24);
      doc.setFillColor(249, 249, 249);
      doc.rect(margin, y, pageW - margin * 2, 16, 'F');
      doc.setDrawColor(226, 226, 226);
      doc.rect(margin, y, pageW - margin * 2, 16, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(26, 26, 26);
      doc.text('Referencia de Clics Impresión Láser (por faz A4):', margin + 3, y + 5.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text(
        `Color: ${formatARS(priceList.laserClicks.colorClickPrice)}   ·   Blanco y Negro: ${formatARS(
          priceList.laserClicks.bwClickPrice
        )}${priceList.laserClicks.doubleOverA4 ? '   ·   A3/SRA3 computa doble clic por faz' : ''}`,
        margin + 3,
        y + 11.5
      );
      y += 21;
    }

    if (priceList.includeBankDetails && (settings.alias || settings.cbu)) {
      ensureSpace(14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(26, 26, 26);
      doc.text('Datos bancarios para transferencia:', margin, y);
      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      doc.text(`Alias: ${settings.alias || '-'}   ·   CBU: ${settings.cbu || '-'}`, margin, y);
      y += 7;
    }

    if (priceList.customNote) {
      ensureSpace(14);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(110, 110, 110);
      const noteLines = doc.splitTextToSize(priceList.customNote, pageW - margin * 2);
      doc.text(noteLines, margin, y);
    }

    const slug = profile === 'gremio' ? 'gremio' : 'consumidor-final';
    doc.save(`lista-precios-${slug}.pdf`);
  };

  const hasContentToShare = priceList.totalItems > 0 || priceList.laserClicks.included;
  const isGremio = profile === 'gremio';

  const categoriesConfig: Array<{
    key: CategoryKey;
    title: string;
    totalCount: number;
    selectedIds: string[];
    setter: React.Dispatch<React.SetStateAction<string[]>>;
    allIds: string[];
    items: Array<{ id: string; label: string; sub: string; price: number }>;
  }> = [
    {
      key: 'papers',
      title: 'Papeles Láser',
      totalCount: activePapers.length,
      selectedIds: selectedPaperIds,
      setter: setSelectedPaperIds,
      allIds: activePapers.map((p) => p.id),
      items: activePapers
        .filter((p) => !queryLower || p.name.toLowerCase().includes(queryLower))
        .map((p) => ({
          id: p.id,
          label: p.name,
          sub: `${p.grammage} g · ${p.defaultSheetPreset}`,
          price: isGremio
            ? applyProfileDiscount(p.pricePerSheet, settings.guildDiscountLaserPct)
            : Math.round(p.pricePerSheet),
        })),
    },
    {
      key: 'finishings',
      title: 'Terminaciones',
      totalCount: activeFinishings.length,
      selectedIds: selectedFinishingIds,
      setter: setSelectedFinishingIds,
      allIds: activeFinishings.map((f) => f.id),
      items: activeFinishings
        .filter((f) => !queryLower || f.name.toLowerCase().includes(queryLower))
        .map((f) => ({
          id: f.id,
          label: f.name,
          sub: f.unitType === 'por_pliego' ? 'Por pliego' : f.unitType === 'fijo' ? 'Fijo' : 'Por pieza',
          price: isGremio
            ? applyProfileDiscount(f.pricePerUnit, settings.guildDiscountLaserPct)
            : Math.round(f.pricePerUnit),
        })),
    },
    {
      key: 'rolls',
      title: 'Bobinas Plotter',
      totalCount: activeRolls.length,
      selectedIds: selectedRollIds,
      setter: setSelectedRollIds,
      allIds: activeRolls.map((r) => r.id),
      items: activeRolls
        .filter((r) => !queryLower || r.name.toLowerCase().includes(queryLower))
        .map((r) => ({
          id: r.id,
          label: r.name,
          sub: `Útil ${r.usableWidthCm} cm · por m`,
          price: isGremio
            ? applyProfileDiscount(r.pricePerLinearMeter, settings.guildDiscountPlotterPct)
            : Math.round(r.pricePerLinearMeter),
        })),
    },
    {
      key: 'design',
      title: 'Diseño Gráfico',
      totalCount: activeDesign.length,
      selectedIds: selectedDesignIds,
      setter: setSelectedDesignIds,
      allIds: activeDesign.map((s) => s.id),
      items: activeDesign
        .filter((s) => !queryLower || s.name.toLowerCase().includes(queryLower))
        .map((s) => ({
          id: s.id,
          label: s.name,
          sub: s.category,
          price: isGremio
            ? applyProfileDiscount(s.basePrice, settings.guildDiscountDesignPct)
            : Math.round(s.basePrice),
        })),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-pricelist-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[8px] border border-[#E2E2E2] bg-white shadow-2xl dark:border-[#3B3B3B] dark:bg-[#2B2B2B]">
        {/* Cabecera del modal */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E2E2] px-5 py-3 dark:border-[#3B3B3B]">
          <div className="flex flex-wrap items-center gap-3">
            <h2
              id="share-pricelist-title"
              className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]"
            >
              Compartir Lista de Precios
            </h2>

            <div
              role="group"
              aria-label="Perfil de lista de precios"
              className="inline-flex rounded-[4px] border border-[#E2E2E2] bg-[#F3F3F3] p-0.5 dark:border-[#3B3B3B] dark:bg-[#202020]"
            >
              <button
                type="button"
                onClick={() => setProfile('consumidor_final')}
                className={`rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  profile === 'consumidor_final'
                    ? 'bg-[#0067C0] text-white dark:bg-[#0078D4]'
                    : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                }`}
              >
                Consumidor Final
              </button>
              <button
                type="button"
                onClick={() => setProfile('gremio')}
                className={`rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  profile === 'gremio'
                    ? 'bg-[#0067C0] text-white dark:bg-[#0078D4]'
                    : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                }`}
              >
                Gremio
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              disabled={!hasContentToShare}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedWA ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copiado para WhatsApp
                </>
              ) : (
                <>
                  <MessageSquareText className="h-3.5 w-3.5" />
                  Copiar para WhatsApp
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!hasContentToShare}
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0067C0] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#0078D4] dark:hover:bg-[#106EBE] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar selector de lista de precios"
              className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-[#F3F3F3] dark:text-[#B0B0B0] dark:hover:bg-[#3B3B3B] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Cuerpo dividido: selector a la izquierda y vista previa en vivo a la derecha */}
        <div className="grid flex-1 min-h-0 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Panel izquierdo: qué incluir */}
          <div className="no-print flex flex-col overflow-y-auto border-b border-[#E2E2E2] bg-[#F9F9F9] p-4 lg:col-span-5 lg:border-r lg:border-b-0 dark:border-[#3B3B3B] dark:bg-[#242424]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
                Elegí qué incluir ({priceList.totalItems} ítems seleccionados)
              </span>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPaperIds(activePapers.map((p) => p.id));
                    setSelectedFinishingIds(activeFinishings.map((f) => f.id));
                    setSelectedRollIds(activeRolls.map((r) => r.id));
                    setSelectedDesignIds(activeDesign.map((s) => s.id));
                  }}
                  className="text-[#0067C0] hover:underline dark:text-[#4CC2FF] cursor-pointer"
                >
                  Seleccionar todo
                </button>
                <span aria-hidden="true" className="text-[#CCCCCC] dark:text-[#505050]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPaperIds([]);
                    setSelectedFinishingIds([]);
                    setSelectedRollIds([]);
                    setSelectedDesignIds([]);
                  }}
                  className="text-[#5C5C5C] hover:underline dark:text-[#B0B0B0] cursor-pointer"
                >
                  Limpiar
                </button>
              </div>
            </div>

            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#5C5C5C] dark:text-[#B0B0B0]" />
              <input
                type="search"
                aria-label="Filtrar ítems de la lista de precios"
                placeholder="Filtrar ítems..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="fluent-input w-full py-1.5 pl-8 pr-2.5 text-xs"
              />
            </div>

            {/* Opciones complementarias */}
            <div className="mt-3 space-y-2 border-b border-[#E2E2E2] pb-3 text-xs dark:border-[#3B3B3B]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLaserClicks}
                  onChange={(e) => setIncludeLaserClicks(e.target.checked)}
                  className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
                />
                <span>Incluir referencia de clics Láser (Color / Negro)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBankDetails}
                  onChange={(e) => setIncludeBankDetails(e.target.checked)}
                  className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
                />
                <span>Incluir datos bancarios (Alias / CBU)</span>
              </label>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
                  Nota / Vigencia comercial al pie
                </label>
                <textarea
                  rows={2}
                  aria-label="Nota o vigencia de la lista de precios"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  className="fluent-input w-full px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* Categorías y selección granular */}
            <div className="mt-3 space-y-2.5">
              {categoriesConfig.map((cat) => {
                const isOpenCat = expanded[cat.key];
                return (
                  <div
                    key={cat.key}
                    className="rounded-[6px] border border-[#E2E2E2] bg-white dark:border-[#3B3B3B] dark:bg-[#2B2B2B]"
                  >
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpanded((prev) => ({ ...prev, [cat.key]: !prev[cat.key] }))
                        }
                        aria-expanded={isOpenCat}
                        className="flex flex-1 items-center gap-1.5 text-left text-xs font-semibold text-[#1A1A1A] dark:text-[#F3F3F3] cursor-pointer"
                      >
                        {isOpenCat ? (
                          <ChevronDown className="h-3.5 w-3.5 text-[#5C5C5C]" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-[#5C5C5C]" />
                        )}
                        <span>{cat.title}</span>
                        <span className="font-mono text-[11px] font-normal text-[#5C5C5C] dark:text-[#B0B0B0]">
                          ({cat.selectedIds.length}/{cat.totalCount})
                        </span>
                      </button>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => cat.setter(cat.allIds)}
                          className="text-[#0067C0] hover:underline dark:text-[#4CC2FF] cursor-pointer"
                        >
                          Todos
                        </button>
                        <button
                          type="button"
                          onClick={() => cat.setter([])}
                          className="text-[#5C5C5C] hover:underline dark:text-[#B0B0B0] cursor-pointer"
                        >
                          Ninguno
                        </button>
                      </div>
                    </div>

                    {isOpenCat && (
                      <div className="divide-y divide-[#ECECEC] border-t border-[#E2E2E2] dark:divide-[#383838] dark:border-[#3B3B3B]">
                        {cat.items.length === 0 ? (
                          <div className="px-3 py-2 text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                            Sin coincidencias para el filtro actual.
                          </div>
                        ) : (
                          cat.items.map((entry) => {
                            const checked = cat.selectedIds.includes(entry.id);
                            return (
                              <label
                                key={entry.id}
                                className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs hover:bg-[#F5F5F5] dark:hover:bg-[#323232] cursor-pointer"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      toggleId(cat.selectedIds, cat.setter, entry.id)
                                    }
                                    className="h-3.5 w-3.5 shrink-0 rounded-[2px] accent-[#0067C0]"
                                  />
                                  <div className="min-w-0">
                                    <div className="truncate font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">
                                      {entry.label}
                                    </div>
                                    <div className="truncate text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                                      {entry.sub}
                                    </div>
                                  </div>
                                </div>
                                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#1A1A1A] dark:text-[#F3F3F3]">
                                  {formatARS(entry.price)}
                                </span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Panel derecho: Vista previa en vivo PDF / WhatsApp */}
          <div className="flex flex-col overflow-hidden bg-[#EBEBEB] lg:col-span-7 dark:bg-[#1A1A1A]">
            <div className="no-print flex items-center justify-between border-b border-[#DCDCDC] bg-[#F3F3F3] px-4 py-2 dark:border-[#3B3B3B] dark:bg-[#202020]">
              <div
                role="tablist"
                aria-label="Formato de vista previa"
                className="inline-flex rounded-[4px] border border-[#E2E2E2] bg-[#EAEAEA] p-0.5 dark:border-[#3B3B3B] dark:bg-[#2B2B2B]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewTab === 'pdf'}
                  onClick={() => setPreviewTab('pdf')}
                  className={`rounded-[3px] px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewTab === 'pdf'
                      ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#383838] dark:text-[#F3F3F3]'
                      : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                  }`}
                >
                  Vista previa PDF
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewTab === 'whatsapp'}
                  onClick={() => setPreviewTab('whatsapp')}
                  className={`rounded-[3px] px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewTab === 'whatsapp'
                      ? 'bg-white text-[#1A1A1A] shadow-xs dark:bg-[#383838] dark:text-[#F3F3F3]'
                      : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                  }`}
                >
                  Vista previa WhatsApp
                </button>
              </div>
              <span className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                Tarifa: {priceList.profileLabel}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {!hasContentToShare ? (
                <div className="mx-auto max-w-md rounded-[6px] border border-[#E2E2E2] bg-white p-8 text-center text-xs text-[#5C5C5C] dark:border-[#3B3B3B] dark:bg-[#2B2B2B] dark:text-[#B0B0B0]">
                  Seleccioná al menos un ítem de la lista para generar la vista previa en PDF o
                  WhatsApp.
                </div>
              ) : previewTab === 'pdf' ? (
                <div className="print-only-sheet mx-auto max-w-[700px] rounded-[4px] bg-white p-7 text-[#1A1A1A] shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E2E2] pb-4">
                    <div className="flex items-start gap-3.5">
                      {settings.logoBase64 && (
                        <img
                          src={settings.logoBase64}
                          alt={settings.studioName}
                          className="h-12 max-w-[120px] w-auto rounded-[4px] object-contain"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div>
                        <h3 className="text-base font-bold tracking-tight text-[#1A1A1A]">
                          {settings.studioName}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[#5C5C5C]">
                          {settings.taxCondition} · CUIT {settings.cuit}
                        </p>
                        <p className="text-[11px] text-[#5C5C5C]">
                          {settings.address} · {settings.phone}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-semibold tracking-wider text-[#0067C0]">
                        LISTA DE PRECIOS
                      </div>
                      <div className="text-sm font-bold text-[#1A1A1A]">
                        {priceList.profileLabel}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#5C5C5C]">
                        Actualizada: {formatDateAR(priceList.generatedAt)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-5">
                    {priceList.sections.map((section) => (
                      <div key={section.key}>
                        <div className="border-b border-[#CCCCCC] bg-[#F5F5F5] px-2.5 py-1.5 text-[11px] font-semibold text-[#1A1A1A]">
                          {section.title}
                        </div>
                        <table className="w-full border-collapse text-left text-xs">
                          <tbody>
                            {section.entries.map((entry) => (
                              <tr key={entry.id} className="border-b border-[#ECECEC]">
                                <td className="py-2 pr-3">
                                  <div className="font-medium text-[#1A1A1A]">{entry.name}</div>
                                  <div className="text-[11px] text-[#5C5C5C]">
                                    {entry.detail} · {entry.unitLabel}
                                  </div>
                                </td>
                                <td className="py-2 pl-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-[#1A1A1A]">
                                  {formatARS(entry.price)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}

                    {priceList.laserClicks.included && (
                      <div className="rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] px-3.5 py-2.5 text-xs text-[#333333]">
                        <div className="font-semibold text-[#1A1A1A]">
                          Referencia de Clics Impresión Láser (por faz A4)
                        </div>
                        <div className="mt-1 font-mono tabular-nums">
                          Color: {formatARS(priceList.laserClicks.colorClickPrice)} · Blanco y
                          Negro: {formatARS(priceList.laserClicks.bwClickPrice)}
                        </div>
                        {priceList.laserClicks.doubleOverA4 && (
                          <div className="mt-0.5 text-[11px] text-[#5C5C5C]">
                            Pliegos superiores a A4 (A3 / SRA3) computan doble clic por faz.
                          </div>
                        )}
                      </div>
                    )}

                    {priceList.includeBankDetails && (settings.alias || settings.cbu) && (
                      <div className="text-xs text-[#444444]">
                        <strong>Transferencia bancaria:</strong> Alias{' '}
                        <span className="font-mono">{settings.alias || '-'}</span> · CBU{' '}
                        <span className="font-mono">{settings.cbu || '-'}</span>
                      </div>
                    )}

                    {priceList.customNote && (
                      <p className="border-t border-[#ECECEC] pt-3 text-[11px] text-[#707070]">
                        {priceList.customNote}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-[700px] rounded-[6px] border border-[#E2E2E2] bg-white p-5 dark:border-[#3B3B3B] dark:bg-[#2B2B2B]">
                  <div className="mb-2 flex items-center justify-between text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
                    <span>Mensaje listo para pegar en WhatsApp</span>
                    <span className="font-mono tabular-nums">
                      {whatsappText.length} caracteres
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] p-4 font-mono text-xs leading-relaxed text-[#1A1A1A] dark:border-[#3B3B3B] dark:bg-[#202020] dark:text-[#F3F3F3]">
                    {whatsappText}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
