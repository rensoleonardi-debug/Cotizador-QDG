import React, { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  History,
  Layers,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { db, ensureDatabaseSeeded } from './db/database';
import { DEFAULT_SETTINGS } from './db/seedData';
import { generateQuoteNumber } from './engines/formatters';
import { roundCommercial } from './engines/pricingEngine';
import { useTheme } from './hooks/useTheme';
import {
  Client,
  DesignService,
  LaserFinishing,
  PaperSubstrate,
  Quote,
  QuoteStatus,
  RoundingStep,
  StudioSettings,
  ThemeMode,
  VinylRoll,
} from './types/domain';
import { ClientsView } from './components/ClientsView';
import { HistoryView } from './components/HistoryView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { QuoteBuilderView } from './components/QuoteBuilderView';
import { SettingsView } from './components/SettingsView';
import { TariffsView } from './components/TariffsView';

type AppSection = 'presupuestador' | 'historial' | 'tarifarios' | 'clientes' | 'ajustes';

function createEmptyQuote(settings: StudioSettings): Quote {
  const now = new Date();
  const valid = new Date(now.getTime() + settings.defaultValidityDays * 86400000);
  return {
    id: `quote-${Date.now()}`,
    number: generateQuoteNumber(settings.nextQuoteSequence, now.getFullYear()),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    validUntil: valid.toISOString(),
    status: 'borrador',
    profile: 'consumidor_final',
    clientName: '',
    clientCompany: '',
    projectTitle: '',
    deliveryTimeframe: '3 a 5 días hábiles',
    depositPercent: settings.defaultDepositPercent,
    items: [],
  };
}

export default function App() {
  const { themeMode, setThemeMode } = useTheme();
  const [section, setSection] = useState<AppSection>('presupuestador');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [designServices, setDesignServices] = useState<DesignService[]>([]);
  const [papers, setPapers] = useState<PaperSubstrate[]>([]);
  const [finishings, setFinishings] = useState<LaserFinishing[]>([]);
  const [rolls, setRolls] = useState<VinylRoll[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [activeQuote, setActiveQuote] = useState<Quote>(() => createEmptyQuote(DEFAULT_SETTINGS));

  const loadAll = useCallback(async () => {
    await ensureDatabaseSeeded();
    const [s, ds, p, f, r, c, q] = await Promise.all([
      db.settings.get(DEFAULT_SETTINGS.id),
      db.designServices.toArray(),
      db.papers.toArray(),
      db.laserFinishings.toArray(),
      db.vinylRolls.toArray(),
      db.clients.toArray(),
      db.quotes.toArray(),
    ]);
    const loadedSettings = s ?? DEFAULT_SETTINGS;
    setSettings(loadedSettings);
    setDesignServices(ds);
    setPapers(p);
    setFinishings(f);
    setRolls(r);
    setClients(c);
    setQuotes(q);
    return loadedSettings;
  }, []);

  useEffect(() => {
    let mounted = true;
    loadAll()
      .then((loadedSettings) => {
        if (!mounted) return;
        setActiveQuote(createEmptyQuote(loadedSettings));
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setActiveQuote(createEmptyQuote(DEFAULT_SETTINGS));
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [loadAll]);

  const handleSaveQuote = async (quoteToSave: Quote) => {
    const exists = quotes.some((q) => q.id === quoteToSave.id);
    await db.quotes.put(quoteToSave);
    if (!exists) {
      const updatedSettings = {
        ...settings,
        nextQuoteSequence: settings.nextQuoteSequence + 1,
      };
      await db.settings.put(updatedSettings);
      setSettings(updatedSettings);
    }
    const allQuotes = await db.quotes.toArray();
    setQuotes(allQuotes);
    setActiveQuote(quoteToSave);
  };

  const handleNewQuote = () => {
    setActiveQuote(createEmptyQuote(settings));
    setSection('presupuestador');
  };

  const handleOpenQuote = (q: Quote) => {
    setActiveQuote(q);
    setSection('presupuestador');
  };

  const handleCloneQuote = async (source: Quote) => {
    const now = new Date();
    const valid = new Date(now.getTime() + settings.defaultValidityDays * 86400000);
    // Sincronizar tarifas base de ítems de diseño vigentes si tienen serviceId
    const refreshedItems = source.items.map((item) => {
      if (item.kind === 'diseno' && item.serviceId) {
        const svc = designServices.find((s) => s.id === item.serviceId);
        if (svc) {
          return {
            ...item,
            id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            baseTariff: svc.basePrice,
            extraRevisionPrice: svc.extraRevisionPrice,
          };
        }
      }
      return {
        ...item,
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
    });

    const cloned: Quote = {
      ...source,
      id: `quote-${Date.now()}`,
      number: generateQuoteNumber(settings.nextQuoteSequence, now.getFullYear()),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      validUntil: valid.toISOString(),
      status: 'borrador',
      items: refreshedItems,
    };

    const updatedSettings = {
      ...settings,
      nextQuoteSequence: settings.nextQuoteSequence + 1,
    };
    await db.quotes.put(cloned);
    await db.settings.put(updatedSettings);
    setSettings(updatedSettings);
    setQuotes(await db.quotes.toArray());
    setActiveQuote(cloned);
    setSection('presupuestador');
  };

  const handleUpdateQuoteStatus = async (quoteId: string, status: QuoteStatus) => {
    const target = quotes.find((q) => q.id === quoteId);
    if (!target) return;
    const updated = { ...target, status, updatedAt: new Date().toISOString() };
    await db.quotes.put(updated);
    setQuotes(await db.quotes.toArray());
    if (activeQuote.id === quoteId) {
      setActiveQuote(updated);
    }
  };

  const handleDeleteQuote = async (quoteId: string) => {
    await db.quotes.delete(quoteId);
    setQuotes(await db.quotes.toArray());
  };

  // CRUD Tarifarios
  const handleSaveDesignService = async (service: DesignService) => {
    await db.designServices.put(service);
    setDesignServices(await db.designServices.toArray());
  };
  const handleDeleteDesignService = async (id: string) => {
    await db.designServices.delete(id);
    setDesignServices(await db.designServices.toArray());
  };

  const handleSavePaper = async (paper: PaperSubstrate) => {
    await db.papers.put(paper);
    setPapers(await db.papers.toArray());
  };
  const handleDeletePaper = async (id: string) => {
    await db.papers.delete(id);
    setPapers(await db.papers.toArray());
  };

  const handleSaveFinishing = async (fin: LaserFinishing) => {
    await db.laserFinishings.put(fin);
    setFinishings(await db.laserFinishings.toArray());
  };
  const handleDeleteFinishing = async (id: string) => {
    await db.laserFinishings.delete(id);
    setFinishings(await db.laserFinishings.toArray());
  };

  const handleSaveRoll = async (roll: VinylRoll) => {
    await db.vinylRolls.put(roll);
    setRolls(await db.vinylRolls.toArray());
  };
  const handleDeleteRoll = async (id: string) => {
    await db.vinylRolls.delete(id);
    setRolls(await db.vinylRolls.toArray());
  };

  const handleBulkUpdatePrices = async ({
    target,
    mode,
    amount,
    rounding,
    applyToCostToo,
  }: {
    target:
      | 'all_papers'
      | 'paper_ilustracion'
      | 'all_rolls'
      | 'all_design'
      | 'all_finishings';
    mode: 'percent' | 'fixed';
    amount: number;
    rounding: RoundingStep;
    applyToCostToo: boolean;
  }) => {
    const adjust = (val: number, applyRound: boolean) => {
      const next = mode === 'percent' ? val * (1 + amount / 100) : val + amount;
      return applyRound ? roundCommercial(next, rounding) : Math.max(0, Math.round(next));
    };

    let updatedCount = 0;

    if (target === 'all_papers' || target === 'paper_ilustracion') {
      const list = papers
        .filter((p) =>
          target === 'paper_ilustracion' ? p.type.startsWith('Ilustración') : true
        )
        .map((p) => ({
          ...p,
          pricePerSheet: adjust(p.pricePerSheet, true),
          costPerSheet: applyToCostToo ? adjust(p.costPerSheet, false) : p.costPerSheet,
        }));
      await db.papers.bulkPut(list);
      setPapers(await db.papers.toArray());
      updatedCount = list.length;
    } else if (target === 'all_rolls') {
      const list = rolls.map((r) => ({
        ...r,
        pricePerLinearMeter: adjust(r.pricePerLinearMeter, true),
        costPerLinearMeter: applyToCostToo
          ? adjust(r.costPerLinearMeter, false)
          : r.costPerLinearMeter,
      }));
      await db.vinylRolls.bulkPut(list);
      setRolls(await db.vinylRolls.toArray());
      updatedCount = list.length;
    } else if (target === 'all_design') {
      const list = designServices.map((s) => ({
        ...s,
        basePrice: adjust(s.basePrice, true),
        extraRevisionPrice: adjust(s.extraRevisionPrice, true),
      }));
      await db.designServices.bulkPut(list);
      setDesignServices(await db.designServices.toArray());
      updatedCount = list.length;
    } else if (target === 'all_finishings') {
      const list = finishings.map((f) => ({
        ...f,
        pricePerUnit: adjust(f.pricePerUnit, true),
        costPerUnit: applyToCostToo ? adjust(f.costPerUnit, false) : f.costPerUnit,
      }));
      await db.laserFinishings.bulkPut(list);
      setFinishings(await db.laserFinishings.toArray());
      updatedCount = list.length;
    }

    return updatedCount;
  };

  // CRUD Clientes
  const handleSaveClient = async (client: Client) => {
    await db.clients.put(client);
    setClients(await db.clients.toArray());
  };
  const handleDeleteClient = async (id: string) => {
    await db.clients.delete(id);
    setClients(await db.clients.toArray());
  };
  const handleStartQuoteForClient = (client: Client) => {
    const fresh = createEmptyQuote(settings);
    setActiveQuote({
      ...fresh,
      clientId: client.id,
      clientName: client.name,
      clientCompany: client.company ?? '',
      clientPhone: client.phone ?? '',
      clientEmail: client.email ?? '',
      profile: client.defaultProfile,
    });
    setSection('presupuestador');
  };

  const handleSaveSettings = async (updated: StudioSettings) => {
    await db.settings.put(updated);
    setSettings(updated);
  };

  const navItems: Array<{ id: AppSection; label: string; icon: React.ReactNode }> = [
    { id: 'presupuestador', label: 'Presupuestador', icon: <Calculator className="h-4 w-4" /> },
    { id: 'historial', label: 'Historial', icon: <History className="h-4 w-4" /> },
    { id: 'tarifarios', label: 'Tarifarios', icon: <Layers className="h-4 w-4" /> },
    { id: 'clientes', label: 'Clientes', icon: <Users className="h-4 w-4" /> },
    { id: 'ajustes', label: 'Ajustes', icon: <Settings className="h-4 w-4" /> },
  ];

  const sectionTitles: Record<AppSection, string> = {
    presupuestador: 'Presupuestador Mixto',
    historial: 'Historial de Presupuestos',
    tarifarios: 'Tarifarios y Actualización Masiva',
    clientes: 'Directorio de Clientes',
    ajustes: 'Configuración del Estudio',
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F3F3] text-[#1A1A1A] dark:bg-[#202020] dark:text-[#F3F3F3]">
      {/* Barra superior Windows 11 Fluent Acrylic */}
      <header className="no-print fluent-mica sticky top-0 z-30 flex h-12 items-center justify-between gap-4 border-b border-[#E2E2E2] px-4 dark:border-[#3B3B3B]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Abrir menú de navegación"
            className="rounded-[4px] p-1.5 text-[#5C5C5C] hover:bg-black/5 lg:hidden dark:text-[#B0B0B0] dark:hover:bg-white/10 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            className="hidden rounded-[4px] p-1.5 text-[#5C5C5C] hover:bg-black/5 lg:inline-flex dark:text-[#B0B0B0] dark:hover:bg-white/10 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
          <span className="truncate text-sm font-semibold tracking-tight whitespace-nowrap">
            GrafiQuote Studio
          </span>
          <span className="hidden text-xs text-[#5C5C5C] sm:inline dark:text-[#B0B0B0]" aria-hidden="true">
            /
          </span>
          <span className="hidden truncate text-xs font-medium text-[#5C5C5C] sm:inline dark:text-[#B0B0B0]">
            {sectionTitles[section]}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Selector Tema Claro / Oscuro / Automático */}
          <div
            role="group"
            aria-label="Selector de tema visual"
            className="inline-flex items-center rounded-[4px] border border-[#E2E2E2] bg-white/70 p-0.5 dark:border-[#3B3B3B] dark:bg-[#2B2B2B]"
          >
            {(
              [
                ['light', 'Claro', Sun],
                ['dark', 'Oscuro', Moon],
                ['system', 'Auto', Monitor],
              ] as Array<[ThemeMode, string, React.ComponentType<{ className?: string }>]>
            ).map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setThemeMode(mode)}
                aria-label={`Tema ${label}`}
                className={`inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  themeMode === mode
                    ? 'bg-[#0067C0] text-white dark:bg-[#0078D4]'
                    : 'text-[#5C5C5C] hover:text-[#1A1A1A] dark:text-[#B0B0B0] dark:hover:text-[#F3F3F3]'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          <PWAInstallButton />
        </div>
      </header>

      <div className="flex flex-1">
        {/* Barra lateral de navegación colapsable */}
        <aside
          aria-label="Navegación principal"
          className={`no-print ${
            mobileMenuOpen ? 'fixed inset-y-12 left-0 z-20 flex' : 'hidden'
          } lg:static lg:flex flex-col border-r border-[#E2E2E2] bg-[#EAEAEA]/70 p-2 transition-all dark:border-[#3B3B3B] dark:bg-[#252525] ${
            sidebarCollapsed ? 'lg:w-14' : 'w-52'
          }`}
        >
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#0067C0] shadow-xs dark:bg-[#323232] dark:text-[#4CC2FF]'
                      : 'text-[#444444] hover:bg-black/5 dark:text-[#D0D0D0] dark:hover:bg-white/5'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {!sidebarCollapsed && (
            <div className="mt-auto border-t border-[#E2E2E2] pt-3 px-2 text-[11px] text-[#5C5C5C] dark:border-[#3B3B3B] dark:text-[#B0B0B0]">
              {settings.logoBase64 && (
                <div className="mb-2">
                  <img
                    src={settings.logoBase64}
                    alt={settings.studioName}
                    className="h-9 max-w-[140px] w-auto rounded-[4px] border border-[#E2E2E2] bg-white p-0.5 object-contain dark:border-[#3B3B3B]"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
              <div className="truncate font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">
                {settings.studioName}
              </div>
              <div className="mt-0.5 font-mono">{settings.cuit}</div>
            </div>
          )}
        </aside>

        {/* Área principal */}
        <main className="flex-1 p-4 md:p-5">
          {loading ? (
            <div className="fluent-card p-8 text-center text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
              Cargando base de datos local IndexedDB...
            </div>
          ) : (
            <>
              {section === 'presupuestador' && (
                <QuoteBuilderView
                  quote={activeQuote}
                  onChangeQuote={setActiveQuote}
                  onSaveQuote={handleSaveQuote}
                  onNewQuote={handleNewQuote}
                  settings={settings}
                  designServices={designServices}
                  papers={papers}
                  finishings={finishings}
                  rolls={rolls}
                  clients={clients}
                  onSaveSettings={handleSaveSettings}
                />
              )}
              {section === 'historial' && (
                <HistoryView
                  quotes={quotes}
                  settings={settings}
                  papers={papers}
                  finishings={finishings}
                  rolls={rolls}
                  onOpenQuote={handleOpenQuote}
                  onCloneQuote={handleCloneQuote}
                  onUpdateStatus={handleUpdateQuoteStatus}
                  onDeleteQuote={handleDeleteQuote}
                  onSaveSettings={handleSaveSettings}
                />
              )}
              {section === 'tarifarios' && (
                <TariffsView
                  settings={settings}
                  designServices={designServices}
                  papers={papers}
                  finishings={finishings}
                  rolls={rolls}
                  onSaveDesignService={handleSaveDesignService}
                  onDeleteDesignService={handleDeleteDesignService}
                  onSavePaper={handleSavePaper}
                  onDeletePaper={handleDeletePaper}
                  onSaveFinishing={handleSaveFinishing}
                  onDeleteFinishing={handleDeleteFinishing}
                  onSaveRoll={handleSaveRoll}
                  onDeleteRoll={handleDeleteRoll}
                  onBulkUpdatePrices={handleBulkUpdatePrices}
                />
              )}
              {section === 'clientes' && (
                <ClientsView
                  clients={clients}
                  onSaveClient={handleSaveClient}
                  onDeleteClient={handleDeleteClient}
                  onStartQuoteForClient={handleStartQuoteForClient}
                />
              )}
              {section === 'ajustes' && (
                <SettingsView
                  settings={settings}
                  onSaveSettings={handleSaveSettings}
                  onReloadDatabase={async () => {
                    await loadAll();
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      <OfflineIndicator />
    </div>
  );
}
