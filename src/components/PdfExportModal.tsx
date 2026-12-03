import React, { useRef, useState } from 'react';
import { Download, ImagePlus, Printer, Trash2, X } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { ComputedItemResult, Quote, StudioSettings } from '../types/domain';
import { QuoteTotals } from '../engines/pricingEngine';
import { formatARS, formatDateAR } from '../engines/formatters';
import { detectPdfImageFormat, readLogoImageFile } from '../engines/logoHelper';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  quote: Quote;
  settings: StudioSettings;
  itemResults: Record<string, ComputedItemResult>;
  totals: QuoteTotals;
  onSaveSettings?: (updated: StudioSettings) => Promise<void>;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  isOpen,
  onClose,
  quote,
  settings,
  itemResults,
  totals,
  onSaveSettings,
}) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleQuickLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onSaveSettings) return;
    setLogoError(null);
    try {
      const dataUrl = await readLogoImageFile(file);
      await onSaveSettings({ ...settings, logoBase64: dataUrl });
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : 'Error al cargar el logotipo JPG o PNG.'
      );
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    if (!onSaveSettings) return;
    setLogoError(null);
    await onSaveSettings({ ...settings, logoBase64: '' });
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 16;
    let y = 18;

    // Logo si existe (JPG o PNG manteniendo proporción original)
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

    // Bloque derecho numeración
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 103, 192);
    doc.text('PRESUPUESTO', pageW - margin, y, { align: 'right' });
    doc.setFontSize(12);
    doc.setTextColor(26, 26, 26);
    doc.text(quote.number, pageW - margin, y + 5.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(92, 92, 92);
    doc.text(`Emisión: ${formatDateAR(quote.createdAt)}`, pageW - margin, y + 10.5, {
      align: 'right',
    });
    doc.text(`Validez: ${formatDateAR(quote.validUntil)}`, pageW - margin, y + 14.5, {
      align: 'right',
    });

    y += 22;
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, y, pageW - margin, y);
    y += 7;

    // Cliente y Proyecto
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(26, 26, 26);
    doc.text(`Cliente: ${quote.clientName || 'Consumidor Final'}`, margin, y);
    if (quote.clientCompany) {
      doc.setFont('helvetica', 'normal');
      doc.text(`Empresa: ${quote.clientCompany}`, pageW - margin, y, { align: 'right' });
    }
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(60, 60, 60);
    doc.text(`Proyecto: ${quote.projectTitle || 'Cotización de servicios gráficos'}`, margin, y);
    y += 8;

    // Encabezado de tabla
    doc.setFillColor(243, 243, 243);
    doc.rect(margin, y, pageW - margin * 2, 7.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(40, 40, 40);
    doc.text('ÍTEM Y ESPECIFICACIÓN TÉCNICA', margin + 2.5, y + 5);
    doc.text('CANT.', pageW - margin - 52, y + 5, { align: 'right' });
    doc.text('UNITARIO', pageW - margin - 26, y + 5, { align: 'right' });
    doc.text('SUBTOTAL', pageW - margin - 2.5, y + 5, { align: 'right' });
    y += 11;

    quote.items.forEach((item, idx) => {
      const res = itemResults[item.id];
      if (!res) return;

      if (y > 245) {
        doc.addPage();
        y = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(26, 26, 26);
      doc.text(`${idx + 1}. ${item.title}`, margin + 2, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(
        item.kind === 'diseno' ? '1' : String(res.activeScale.quantity),
        pageW - margin - 52,
        y,
        { align: 'right' }
      );
      doc.text(formatARS(res.activeScale.unitPrice), pageW - margin - 26, y, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.text(formatARS(res.activeScale.subtotalPrice), pageW - margin - 2.5, y, {
        align: 'right',
      });

      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(92, 92, 92);
      const specLines = doc.splitTextToSize(res.technicalSummary, pageW - margin * 2 - 60);
      doc.text(specLines, margin + 4, y);
      y += specLines.length * 3.8 + 1;

      const positiveScales = res.scales.filter((sc) => sc.quantity > 0);
      if (positiveScales.length > 1) {
        const altText =
          'Escalas alternativas: ' +
          positiveScales
            .map((sc) => `${sc.quantity} u.: ${formatARS(sc.subtotalPrice)} (${formatARS(sc.unitPrice)} c/u)`)
            .join('  |  ');
        const altLines = doc.splitTextToSize(altText, pageW - margin * 2 - 10);
        doc.setTextColor(0, 103, 192);
        doc.text(altLines, margin + 4, y);
        y += altLines.length * 3.8 + 1;
      }

      doc.setDrawColor(235, 235, 235);
      doc.line(margin, y + 1, pageW - margin, y + 1);
      y += 5;
    });

    y += 4;
    if (y > 235) {
      doc.addPage();
      y = 20;
    }

    // Totales y condiciones
    doc.setFillColor(249, 249, 249);
    doc.rect(margin, y, pageW - margin * 2, 26, 'F');
    doc.setDrawColor(226, 226, 226);
    doc.rect(margin, y, pageW - margin * 2, 26, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(60, 60, 60);
    doc.text(`Plazo estimado de entrega: ${quote.deliveryTimeframe}`, margin + 4, y + 6.5);
    doc.text(
      `Seña requerida (${quote.depositPercent}%): ${formatARS(totals.depositAmount)}`,
      margin + 4,
      y + 12.5
    );
    doc.text(`Saldo contra entrega: ${formatARS(totals.balanceAmount)}`, margin + 4, y + 18.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(0, 103, 192);
    doc.text(`TOTAL: ${formatARS(totals.totalPrice)}`, pageW - margin - 4, y + 15, {
      align: 'right',
    });

    y += 33;

    if (settings.alias || settings.cbu) {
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

    if (settings.legalNotes) {
      doc.setFontSize(7.5);
      doc.setTextColor(115, 115, 115);
      const noteLines = doc.splitTextToSize(settings.legalNotes, pageW - margin * 2);
      doc.text(noteLines, margin, y);
    }

    doc.save(`${quote.number}.pdf`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#E2E2E2] bg-white shadow-2xl dark:border-[#3B3B3B] dark:bg-[#2B2B2B]">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2E2] px-5 py-3 dark:border-[#3B3B3B]">
          <h2 id="pdf-modal-title" className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
            Vista Previa Presupuesto Editorial — {quote.number}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {onSaveSettings && (
              <>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={handleQuickLogoUpload}
                  className="hidden"
                  aria-label="Cargar logotipo JPG o PNG para el presupuesto"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]" />
                  {settings.logoBase64 ? 'Cambiar logo' : 'Cargar logo JPG/PNG'}
                </button>
                {settings.logoBase64 && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    title="Quitar logotipo"
                    aria-label="Quitar logotipo"
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#CCCCCC] bg-white px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0067C0] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] dark:bg-[#0078D4] dark:hover:bg-[#106EBE] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista previa PDF"
              className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-[#F3F3F3] dark:text-[#B0B0B0] dark:hover:bg-[#3B3B3B] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {logoError && (
          <div className="no-print border-b border-red-200 bg-red-50 px-5 py-1.5 text-xs text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
            {logoError}
          </div>
        )}

        {/* Hoja A4 editorial limpia (sin costos internos ni márgenes) */}
        <div className="flex-1 overflow-y-auto bg-[#EBEBEB] p-6 dark:bg-[#1A1A1A]">
          <div className="print-only-sheet mx-auto max-w-[760px] rounded-[4px] bg-white p-8 text-[#1A1A1A] shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E2E2] pb-5">
              <div className="flex items-start gap-4">
                {settings.logoBase64 && (
                  <img
                    src={settings.logoBase64}
                    alt={settings.studioName}
                    className="h-14 max-w-[140px] w-auto rounded-[4px] object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-[#1A1A1A]">
                    {settings.studioName}
                  </h1>
                  <p className="mt-0.5 text-xs text-[#5C5C5C]">
                    {settings.taxCondition} · CUIT {settings.cuit}
                  </p>
                  <p className="text-xs text-[#5C5C5C]">
                    {settings.address} · {settings.phone}
                  </p>
                  <p className="text-xs text-[#5C5C5C]">{settings.email}</p>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs font-semibold tracking-wider text-[#0067C0]">
                  PRESUPUESTO
                </div>
                <div className="font-mono text-lg font-bold tabular-nums">{quote.number}</div>
                <div className="mt-1 text-xs text-[#5C5C5C]">
                  Emisión: {formatDateAR(quote.createdAt)}
                </div>
                <div className="text-xs text-[#5C5C5C]">
                  Validez: {formatDateAR(quote.validUntil)}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 rounded-[4px] bg-[#F9F9F9] px-4 py-3 text-xs sm:grid-cols-2">
              <div>
                <span className="text-[#5C5C5C]">Cliente: </span>
                <span className="font-semibold">{quote.clientName || 'Consumidor Final'}</span>
                {quote.clientCompany && (
                  <span className="text-[#5C5C5C]"> · {quote.clientCompany}</span>
                )}
              </div>
              <div className="sm:text-right">
                <span className="text-[#5C5C5C]">Proyecto: </span>
                <span className="font-semibold">{quote.projectTitle || 'Servicios Gráficos'}</span>
              </div>
            </div>

            <table className="mt-5 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#CCCCCC] text-[11px] font-semibold text-[#5C5C5C]">
                  <th className="py-2 pr-3">Descripción del ítem</th>
                  <th className="py-2 px-2 text-right">Cant.</th>
                  <th className="py-2 px-2 text-right">Unitario</th>
                  <th className="py-2 pl-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {quote.items.map((item, idx) => {
                  const res = itemResults[item.id];
                  if (!res) return null;
                  return (
                    <tr key={item.id} className="border-b border-[#ECECEC] align-top">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[#1A1A1A]">
                          {idx + 1}. {item.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5C5C5C]">
                          {res.technicalSummary}
                        </div>
                        {res.scales.filter((sc) => sc.quantity > 0).length > 1 && (
                          <div className="mt-1.5 font-mono text-[11px] text-[#0067C0]">
                            Opciones de escala:{' '}
                            {res.scales
                              .filter((sc) => sc.quantity > 0)
                              .map(
                                (sc) =>
                                  `${sc.quantity} u.: ${formatARS(sc.subtotalPrice)} (${formatARS(
                                    sc.unitPrice
                                  )} c/u)`
                              )
                              .join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {item.kind === 'diseno' ? 1 : res.activeScale.quantity}
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatARS(res.activeScale.unitPrice)}
                      </td>
                      <td className="py-3 pl-2 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                        {formatARS(res.activeScale.subtotalPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] p-4">
              <div className="space-y-1 text-xs text-[#444444]">
                <div>
                  <strong>Plazo estimado:</strong> {quote.deliveryTimeframe}
                </div>
                <div>
                  <strong>Seña ({quote.depositPercent}%):</strong>{' '}
                  <span className="font-mono tabular-nums">{formatARS(totals.depositAmount)}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <strong>Saldo:</strong>{' '}
                  <span className="font-mono tabular-nums">{formatARS(totals.balanceAmount)}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[#5C5C5C]">TOTAL GENERAL</div>
                <div className="font-mono text-2xl font-bold tabular-nums text-[#0067C0]">
                  {formatARS(totals.totalPrice)}
                </div>
              </div>
            </div>

            {(settings.alias || settings.cbu) && (
              <div className="mt-4 text-xs text-[#444444]">
                <strong>Transferencia bancaria:</strong> Alias{' '}
                <span className="font-mono">{settings.alias || '-'}</span> · CBU{' '}
                <span className="font-mono">{settings.cbu || '-'}</span>
              </div>
            )}

            {settings.legalNotes && (
              <p className="mt-4 border-t border-[#ECECEC] pt-3 text-[11px] text-[#707070]">
                {settings.legalNotes}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
