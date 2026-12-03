import React, { useState } from 'react';
import { Check, Copy, KeyRound, PlusCircle, Sparkles, X } from 'lucide-react';
import { getGeminiApiKey, setGeminiApiKey } from '../db/database';
import {
  DesignService,
  PaperSubstrate,
  ProfileType,
  QuoteItem,
  StudioSettings,
  VinylRoll,
} from '../types/domain';

interface DetectedAIItem {
  kind: 'diseno' | 'laser' | 'plotter';
  title: string;
  description: string;
  quantity?: number;
  widthMm?: number;
  heightMm?: number;
  colorMode?: '4/0' | '4/1' | '4/4' | '1/0' | '1/1';
  linearMeters?: number;
  notes?: string;
}

interface AIExtractionResult {
  clientName: string;
  projectTitle: string;
  suggestedProfile: ProfileType;
  items: DetectedAIItem[];
  missingTechnicalData: string[];
  clarificationMessage: string;
}

interface AIAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  designServices: DesignService[];
  papers: PaperSubstrate[];
  rolls: VinylRoll[];
  settings: StudioSettings;
  onApplyToQuote: (payload: {
    clientName?: string;
    projectTitle?: string;
    profile: ProfileType;
    items: QuoteItem[];
  }) => void;
}

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  isOpen,
  onClose,
  designServices,
  papers,
  rolls,
  settings,
  onApplyToQuote,
}) => {
  const [apiKey, setApiKeyState] = useState<string>(() => getGeminiApiKey());
  const [showKeyInput, setShowKeyInput] = useState<boolean>(() => !getGeminiApiKey());
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AIExtractionResult | null>(null);
  const [copiedClarification, setCopiedClarification] = useState(false);

  if (!isOpen) return null;

  const handleSaveKey = (val: string) => {
    setApiKeyState(val);
    setGeminiApiKey(val);
  };

  const handleAnalyze = async () => {
    setError(null);
    const key = apiKey.trim();
    if (!key) {
      setShowKeyInput(true);
      setError('Ingresá tu API Key de Google Gemini para analizar el pedido.');
      return;
    }
    if (!rawText.trim()) {
      setError('Pegá primero la conversación de WhatsApp o correo del cliente.');
      return;
    }

    setLoading(true);
    try {
      const prompt = `Sos un presupuestador experto de un estudio de diseño gráfico, impresión láser (hasta SRA3) y plotter de corte de vinilo en Argentina.
Analizá el siguiente mensaje o hilo de WhatsApp/mail de un cliente y devolvé EXCLUSIVAMENTE un JSON válido con esta estructura exacta:
{
  "clientName": "string (nombre de persona o empresa detectado, o vacío si no figura)",
  "projectTitle": "string (título breve del proyecto)",
  "suggestedProfile": "consumidor_final" | "gremio",
  "items": [
    {
      "kind": "diseno" | "laser" | "plotter",
      "title": "string (nombre claro del ítem)",
      "description": "string (especificación técnica resumida)",
      "quantity": number (cantidad principal si aplica, ej 100),
      "widthMm": number (ancho en mm si aplica),
      "heightMm": number (alto en mm si aplica),
      "colorMode": "4/0" | "4/1" | "4/4" | "1/0" | "1/1",
      "linearMeters": number (si es plotter por metro lineal),
      "notes": "string"
    }
  ],
  "missingTechnicalData": ["string (ej: Gramaje o tipo de papel deseado)", "..."],
  "clarificationMessage": "string (mensaje breve, cordial y profesional en español rioplatense para copiar y enviar por WhatsApp pidiendo exactamente los datos faltantes)"
}

Texto del cliente:
"""
${rawText}
"""`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          key
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2,
            },
          }),
        }
      );

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`Error API Gemini (${response.status}): ${errBody.slice(0, 180)}`);
      }

      const data = await response.json();
      const textOut: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      if (!textOut) {
        throw new Error('La respuesta de Gemini llegó vacía.');
      }

      const parsed = JSON.parse(textOut) as AIExtractionResult;
      setResult(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar el mensaje con Gemini.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyItems = () => {
    if (!result) return;
    const defaultPaper = papers.find((p) => p.active) ?? papers[0];
    const defaultRoll = rolls.find((r) => r.active) ?? rolls[0];
    const defaultDesign = designServices.find((s) => s.active) ?? designServices[0];

    const mapped: QuoteItem[] = (result.items ?? []).map((det, idx) => {
      const uid = `ai-${Date.now()}-${idx}`;
      if (det.kind === 'diseno') {
        return {
          id: uid,
          kind: 'diseno',
          serviceId: defaultDesign?.id,
          title: det.title || 'Servicio de Diseño Gráfico',
          category: defaultDesign?.category ?? 'Identidad Visual',
          description: det.description || det.notes || '',
          pricingMode: 'fija',
          baseTariff: defaultDesign?.basePrice ?? 85000,
          estimatedHours: defaultDesign?.estimatedHours ?? 4,
          complexity: 'estandar',
          proposalsIncluded: defaultDesign?.defaultProposals ?? 2,
          revisionsIncluded: defaultDesign?.defaultRevisionRounds ?? 2,
          extraRevisionsCount: 0,
          extraRevisionPrice: defaultDesign?.extraRevisionPrice ?? 15000,
          includeEditableFiles: false,
          isExpress: false,
        };
      }

      if (det.kind === 'plotter') {
        const hasDims = (det.widthMm ?? 0) > 0 && (det.heightMm ?? 0) > 0;
        const qty = det.quantity && det.quantity > 0 ? det.quantity : 10;
        return {
          id: uid,
          kind: 'plotter',
          title: det.title || 'Corte en Plotter de Vinilo',
          rollId: defaultRoll?.id ?? '',
          rollName: defaultRoll?.name ?? 'Vinilo Calandrado Mate',
          calculationMode: hasDims ? 'elementos' : 'metro_lineal',
          linearLengthCm: det.linearMeters ? Math.round(det.linearMeters * 100) : 100,
          pieceWidthMm: det.widthMm && det.widthMm > 0 ? det.widthMm : 100,
          pieceHeightMm: det.heightMm && det.heightMm > 0 ? det.heightMm : 100,
          gapMm: 4,
          allowRotation: true,
          quantities: [qty, qty * 2, 0],
          selectedScaleIndex: 0,
          includeWeeding: true,
          weedingMode: 'dificultad',
          weedingDifficulty: 'media',
          weedingMinutes: 20,
          includeTransfer: true,
          includeInstallation: false,
          installationPrice: 0,
          installationCost: 0,
          notes: det.notes,
        };
      }

      const qty = det.quantity && det.quantity > 0 ? det.quantity : 100;
      return {
        id: uid,
        kind: 'laser',
        title: det.title || 'Impresión Láser Digital',
        paperId: defaultPaper?.id ?? '',
        paperName: defaultPaper?.name ?? 'Ilustración Mate 300g',
        sheetPreset: 'SRA3',
        sheetWidthMm: 320,
        sheetHeightMm: 450,
        pieceWidthMm: det.widthMm && det.widthMm > 0 ? det.widthMm : 90,
        pieceHeightMm: det.heightMm && det.heightMm > 0 ? det.heightMm : 50,
        marginTopMm: 5,
        marginBottomMm: 5,
        marginLeftMm: 5,
        marginRightMm: 5,
        gapMm: 3,
        allowRotation: true,
        extraSpoilageSheets: 2,
        colorMode: det.colorMode ?? '4/0',
        quantities: [qty, qty * 2, 0],
        selectedScaleIndex: 0,
        includePrepressFee: false,
        prepressPrice: settings.hourlyRateWorkshop * 0.25,
        prepressCost: settings.hourlyCostInternalWorkshop * 0.25,
        selectedFinishingIds: [],
        notes: det.notes,
      };
    });

    onApplyToQuote({
      clientName: result.clientName || undefined,
      projectTitle: result.projectTitle || undefined,
      profile: result.suggestedProfile === 'gremio' ? 'gremio' : 'consumidor_final',
      items: mapped,
    });
    onClose();
  };

  const handleCopyClarification = async () => {
    if (!result?.clarificationMessage) return;
    await navigator.clipboard.writeText(result.clarificationMessage);
    setCopiedClarification(true);
    setTimeout(() => setCopiedClarification(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[8px] border border-[#E2E2E2] bg-white shadow-2xl dark:border-[#3B3B3B] dark:bg-[#2B2B2B]">
        <div className="flex items-center justify-between border-b border-[#E2E2E2] px-5 py-3.5 dark:border-[#3B3B3B]">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#0067C0] dark:text-[#4CC2FF]" />
            <h2 id="ai-modal-title" className="text-base font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
              Asistente de IA para Pedidos (WhatsApp / Mail)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowKeyInput((v) => !v)}
              className="inline-flex items-center gap-1 rounded-[4px] border border-[#CCCCCC] px-2.5 py-1 text-xs text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:text-[#F3F3F3] dark:hover:bg-[#353535] cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              API Key Gemini
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar asistente de IA"
              className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-[#F3F3F3] dark:text-[#B0B0B0] dark:hover:bg-[#3B3B3B] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {showKeyInput && (
            <div className="rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] p-3 text-xs dark:border-[#3B3B3B] dark:bg-[#252525]">
              <label className="mb-1 block font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">
                API Key de Google Gemini (guardada solo en el almacenamiento local de tu navegador)
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  aria-label="API Key de Google Gemini"
                  value={apiKey}
                  onChange={(e) => handleSaveKey(e.target.value)}
                  className="fluent-input flex-1 px-2.5 py-1.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowKeyInput(false)}
                  className="rounded-[4px] border border-[#CCCCCC] px-3 py-1.5 text-xs font-medium hover:bg-[#EFEFEF] dark:border-[#505050] dark:hover:bg-[#353535] cursor-pointer"
                >
                  Ocultar
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Pegá aquí el mensaje de WhatsApp o correo electrónico del cliente
            </label>
            <textarea
              rows={5}
              aria-label="Texto del pedido recibido por WhatsApp o correo"
              placeholder="Ej: Hola! Soy Lucas de Vivero Norte, necesitaría presupuesto para diseñar el logo nuevo, 500 tarjetas personales doble faz y 30 calcos de vinilo de 15x10 cm para vidriera..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="fluent-input w-full px-3 py-2 text-xs leading-relaxed"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                Modelo: gemini-2.5-flash · Respuesta estructurada JSON
              </span>
              <button
                type="button"
                disabled={loading}
                onClick={handleAnalyze}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0067C0] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] disabled:opacity-50 dark:bg-[#0078D4] dark:hover:bg-[#106EBE] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {loading ? 'Analizando pedido...' : 'Analizar con Gemini'}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[4px] border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-4 border-t border-[#E2E2E2] pt-4 dark:border-[#3B3B3B]">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                <div>
                  <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Cliente detectado:</span>
                  <div className="font-semibold">{result.clientName || 'Sin especificar'}</div>
                </div>
                <div>
                  <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Proyecto:</span>
                  <div className="font-semibold">{result.projectTitle || 'Cotización general'}</div>
                </div>
                <div>
                  <span className="text-[#5C5C5C] dark:text-[#B0B0B0]">Perfil sugerido:</span>
                  <div className="font-semibold">
                    {result.suggestedProfile === 'gremio' ? 'Gremio / Colega' : 'Consumidor Final'}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
                  Ítems detectados ({result.items.length})
                </h3>
                <div className="space-y-2">
                  {result.items.map((it, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] px-3 py-2 text-xs dark:border-[#3B3B3B] dark:bg-[#252525]"
                    >
                      <div>
                        <span className="font-semibold text-[#0067C0] dark:text-[#4CC2FF]">
                          {it.kind === 'diseno'
                            ? 'Diseño'
                            : it.kind === 'laser'
                            ? 'Láser'
                            : 'Plotter'}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-medium">{it.title}</span>
                        {it.description && (
                          <p className="mt-0.5 text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                            {it.description}
                          </p>
                        )}
                      </div>
                      <div className="font-mono text-[11px] tabular-nums text-[#5C5C5C] dark:text-[#B0B0B0]">
                        {it.quantity ? `${it.quantity} u.` : ''}{' '}
                        {it.widthMm && it.heightMm ? `· ${it.widthMm}×${it.heightMm} mm` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {result.missingTechnicalData && result.missingTechnicalData.length > 0 && (
                <div>
                  <h3 className="mb-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Datos técnicos faltantes
                  </h3>
                  <ul className="list-disc space-y-0.5 pl-5 text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
                    {result.missingTechnicalData.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.clarificationMessage && (
                <div className="rounded-[4px] border border-[#E2E2E2] bg-[#F9F9F9] p-3 text-xs dark:border-[#3B3B3B] dark:bg-[#252525]">
                  <div className="mb-1 font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">
                    Consulta sugerida para el cliente
                  </div>
                  <p className="whitespace-pre-wrap text-[#5C5C5C] dark:text-[#B0B0B0]">
                    {result.clarificationMessage}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCopyClarification}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3.5 py-2 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] cursor-pointer"
                >
                  {copiedClarification ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Consulta copiada
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar consulta de aclaración
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleApplyItems}
                  className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0067C0] px-4 py-2 text-xs font-medium text-white hover:bg-[#005A9E] dark:bg-[#0078D4] dark:hover:bg-[#106EBE] cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Volcar ítems al presupuesto
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
