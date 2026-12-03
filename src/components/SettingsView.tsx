import React, { useRef, useState } from 'react';
import { Check, Download, ImagePlus, Save, Trash2, Upload } from 'lucide-react';
import { exportFullBackup, importFullBackup } from '../db/database';
import { readLogoImageFile } from '../engines/logoHelper';
import { BackupPayload, StudioSettings } from '../types/domain';

interface SettingsViewProps {
  settings: StudioSettings;
  onSaveSettings: (updated: StudioSettings) => Promise<void>;
  onReloadDatabase: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onReloadDatabase,
}) => {
  const [draft, setDraft] = useState<StudioSettings>(settings);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings(draft);
    setSavedToast('Configuración guardada correctamente.');
    setTimeout(() => setSavedToast(null), 2500);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    try {
      const dataUrl = await readLogoImageFile(file);
      setDraft((prev) => ({ ...prev, logoBase64: dataUrl }));
    } catch (err) {
      setLogoError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la imagen. Usá un archivo JPG o PNG.'
      );
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleExportJson = async () => {
    setBackupError(null);
    const payload = await exportFullBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `grafiquote-respaldo-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSavedToast('Respaldo JSON descargado.');
    setTimeout(() => setSavedToast(null), 2500);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      await importFullBackup(parsed);
      await onReloadDatabase();
      if (parsed.settings) {
        setDraft(parsed.settings);
      }
      setSavedToast('Base de datos restaurada desde el archivo JSON.');
      setTimeout(() => setSavedToast(null), 3000);
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : 'El archivo JSON seleccionado no es válido.'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {/* Barra superior de guardado */}
      <div className="fluent-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
            Ajustes del Estudio, Parámetros Técnicos y Respaldo
          </h2>
          <p className="text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
            Datos fiscales argentinos, parámetros de cálculo y respaldo JSON
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedToast && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              {savedToast}
            </span>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0067C0] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] dark:bg-[#0078D4] dark:hover:bg-[#106EBE] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Guardar Ajustes
          </button>
        </div>
      </div>

      {/* Datos del Estudio */}
      <section className="fluent-card p-4">
        <h3 className="border-b border-[#E2E2E2] pb-2 text-sm font-semibold dark:border-[#3B3B3B]">
          Identidad y Datos Fiscales / Bancarios del Estudio
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Nombre comercial del estudio
            </label>
            <input
              type="text"
              value={draft.studioName}
              onChange={(e) => setDraft({ ...draft, studioName: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              CUIT
            </label>
            <input
              type="text"
              value={draft.cuit}
              onChange={(e) => setDraft({ ...draft, cuit: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Condición frente al IVA / Monotributo
            </label>
            <input
              type="text"
              value={draft.taxCondition}
              onChange={(e) => setDraft({ ...draft, taxCondition: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Dirección del taller / estudio
            </label>
            <input
              type="text"
              value={draft.address}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Teléfono / WhatsApp
            </label>
            <input
              type="text"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Correo electrónico
            </label>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Alias bancario / MP
            </label>
            <input
              type="text"
              value={draft.alias}
              onChange={(e) => setDraft({ ...draft, alias: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              CBU / CVU
            </label>
            <input
              type="text"
              value={draft.cbu}
              onChange={(e) => setDraft({ ...draft, cbu: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Seña por defecto (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.defaultDepositPercent}
              onChange={(e) =>
                setDraft({ ...draft, defaultDepositPercent: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Días de validez por defecto
            </label>
            <input
              type="number"
              min={1}
              value={draft.defaultValidityDays}
              onChange={(e) =>
                setDraft({ ...draft, defaultValidityDays: Number(e.target.value) || 7 })
              }
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Notas legales y condiciones al pie del PDF
            </label>
            <textarea
              rows={2}
              value={draft.legalNotes}
              onChange={(e) => setDraft({ ...draft, legalNotes: e.target.value })}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Logotipo del estudio (JPG o PNG)
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {draft.logoBase64 && (
                <img
                  src={draft.logoBase64}
                  alt="Logo del estudio"
                  className="h-11 max-w-[120px] w-auto rounded-[4px] border border-[#E2E2E2] bg-white p-1 object-contain"
                  referrerPolicy="no-referrer"
                />
              )}
              <input
                ref={logoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleLogoUpload}
                className="hidden"
                aria-label="Cargar logotipo en JPG o PNG"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] cursor-pointer"
              >
                <ImagePlus className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]" />
                {draft.logoBase64 ? 'Cambiar logo (JPG/PNG)' : 'Cargar logo (JPG / PNG)'}
              </button>
              {draft.logoBase64 && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoError(null);
                    setDraft({ ...draft, logoBase64: '' });
                  }}
                  className="inline-flex items-center gap-1 rounded-[4px] border border-[#CCCCCC] bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Quitar
                </button>
              )}
            </div>
            {logoError && (
              <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400">{logoError}</p>
            )}
          </div>
        </div>
      </section>

      {/* Parámetros de Diseño, Láser y Plotter */}
      <section className="fluent-card p-4">
        <h3 className="border-b border-[#E2E2E2] pb-2 text-sm font-semibold dark:border-[#3B3B3B]">
          Parámetros de Costos, Clics Láser, Descuentos Gremio y Plotter
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Valor hora Diseño ($)
            </label>
            <input
              type="number"
              value={draft.hourlyRateDesign}
              onChange={(e) =>
                setDraft({ ...draft, hourlyRateDesign: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Costo interno hora Diseño ($)
            </label>
            <input
              type="number"
              value={draft.hourlyCostInternalDesign}
              onChange={(e) =>
                setDraft({ ...draft, hourlyCostInternalDesign: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Recargo Editables (%)
            </label>
            <input
              type="number"
              value={draft.editableFilesSurchargePct}
              onChange={(e) =>
                setDraft({ ...draft, editableFilesSurchargePct: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Recargo Express (%)
            </label>
            <input
              type="number"
              value={draft.expressSurchargePct}
              onChange={(e) =>
                setDraft({ ...draft, expressSurchargePct: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Descuento Gremio Diseño (%)
            </label>
            <input
              type="number"
              value={draft.guildDiscountDesignPct}
              onChange={(e) =>
                setDraft({ ...draft, guildDiscountDesignPct: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Costo clic Color ($)
            </label>
            <input
              type="number"
              value={draft.clickCostColor}
              onChange={(e) => setDraft({ ...draft, clickCostColor: Number(e.target.value) || 0 })}
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Precio clic Color ($)
            </label>
            <input
              type="number"
              value={draft.clickPriceColor}
              onChange={(e) =>
                setDraft({ ...draft, clickPriceColor: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Costo clic Negro ($)
            </label>
            <input
              type="number"
              value={draft.clickCostBW}
              onChange={(e) => setDraft({ ...draft, clickCostBW: Number(e.target.value) || 0 })}
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Precio clic Negro ($)
            </label>
            <input
              type="number"
              value={draft.clickPriceBW}
              onChange={(e) => setDraft({ ...draft, clickPriceBW: Number(e.target.value) || 0 })}
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Descuento Gremio Láser (%)
            </label>
            <input
              type="number"
              value={draft.guildDiscountLaserPct}
              onChange={(e) =>
                setDraft({ ...draft, guildDiscountLaserPct: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Arrastre Plotter (cm)
            </label>
            <input
              type="number"
              value={draft.plotterDragWasteCm}
              onChange={(e) =>
                setDraft({ ...draft, plotterDragWasteCm: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Mínimo facturable Plotter (m)
            </label>
            <input
              type="number"
              step={0.1}
              value={draft.plotterMinBillableMeters}
              onChange={(e) =>
                setDraft({ ...draft, plotterMinBillableMeters: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Transfer precio/m ($)
            </label>
            <input
              type="number"
              value={draft.transferPaperPricePerMeter}
              onChange={(e) =>
                setDraft({ ...draft, transferPaperPricePerMeter: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Descuento Gremio Plotter (%)
            </label>
            <input
              type="number"
              value={draft.guildDiscountPlotterPct}
              onChange={(e) =>
                setDraft({ ...draft, guildDiscountPlotterPct: Number(e.target.value) || 0 })
              }
              className="fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums"
            />
          </div>
          <div className="flex items-end pb-1.5">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={draft.doubleClickOverA4}
                onChange={(e) => setDraft({ ...draft, doubleClickOverA4: e.target.checked })}
                className="h-3.5 w-3.5 rounded-[2px] accent-[#0067C0]"
              />
              <span>Doble clic si supera A4</span>
            </label>
          </div>
        </div>
      </section>

      {/* Respaldo JSON */}
      <section className="fluent-card p-4">
        <h3 className="border-b border-[#E2E2E2] pb-2 text-sm font-semibold dark:border-[#3B3B3B]">
          Respaldo y Restauración de Base de Datos (JSON)
        </h3>
        <p className="mt-2 text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
          Exportá todos tus presupuestos, clientes, tarifarios e insumos en un archivo único para
          resguardo o migración entre equipos.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar respaldo .JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="hidden"
            id="restore-json-input"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar respaldo .JSON
          </button>
        </div>
        {backupError && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">{backupError}</p>
        )}
      </section>
    </form>
  );
};
