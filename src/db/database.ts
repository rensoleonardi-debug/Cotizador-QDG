import Dexie, { Table } from 'dexie';
import {
  BackupPayload,
  Client,
  DesignService,
  LaserFinishing,
  PaperSubstrate,
  Quote,
  StudioSettings,
  VinylRoll,
} from '../types/domain';
import {
  DEFAULT_SETTINGS,
  SEED_CLIENTS,
  SEED_DESIGN_SERVICES,
  SEED_FINISHINGS,
  SEED_PAPERS,
  SEED_QUOTES,
  SEED_VINYL_ROLLS,
} from './seedData';

const GEMINI_KEY_STORAGE = 'grafiquote_gemini_api_key';

export class GrafiQuoteDB extends Dexie {
  settings!: Table<StudioSettings, string>;
  designServices!: Table<DesignService, string>;
  papers!: Table<PaperSubstrate, string>;
  laserFinishings!: Table<LaserFinishing, string>;
  vinylRolls!: Table<VinylRoll, string>;
  clients!: Table<Client, string>;
  quotes!: Table<Quote, string>;

  constructor() {
    super('GrafiQuoteStudioDB');
    this.version(1).stores({
      settings: 'id',
      designServices: 'id, category, active',
      papers: 'id, type, active',
      laserFinishings: 'id, unitType, active',
      vinylRolls: 'id, materialType, active',
      clients: 'id, name, defaultProfile',
      quotes: 'id, number, status, profile, createdAt, clientId',
    });
  }
}

export const db = new GrafiQuoteDB();

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const existingSettings = await db.settings.get(DEFAULT_SETTINGS.id);
    if (!existingSettings) {
      await db.transaction(
        'rw',
        [
          db.settings,
          db.designServices,
          db.papers,
          db.laserFinishings,
          db.vinylRolls,
          db.clients,
          db.quotes,
        ],
        async () => {
          await db.settings.put(DEFAULT_SETTINGS);
          if ((await db.designServices.count()) === 0) {
            await db.designServices.bulkPut(SEED_DESIGN_SERVICES);
          }
          if ((await db.papers.count()) === 0) {
            await db.papers.bulkPut(SEED_PAPERS);
          }
          if ((await db.laserFinishings.count()) === 0) {
            await db.laserFinishings.bulkPut(SEED_FINISHINGS);
          }
          if ((await db.vinylRolls.count()) === 0) {
            await db.vinylRolls.bulkPut(SEED_VINYL_ROLLS);
          }
          if ((await db.clients.count()) === 0) {
            await db.clients.bulkPut(SEED_CLIENTS);
          }
          if ((await db.quotes.count()) === 0) {
            await db.quotes.bulkPut(SEED_QUOTES);
          }
        }
      );
    }
  })();

  return seedPromise;
}

export async function exportFullBackup(): Promise<BackupPayload> {
  await ensureDatabaseSeeded();
  const [settings, designServices, papers, laserFinishings, vinylRolls, clients, quotes] =
    await Promise.all([
      db.settings.get(DEFAULT_SETTINGS.id),
      db.designServices.toArray(),
      db.papers.toArray(),
      db.laserFinishings.toArray(),
      db.vinylRolls.toArray(),
      db.clients.toArray(),
      db.quotes.toArray(),
    ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: settings ?? DEFAULT_SETTINGS,
    designServices,
    papers,
    laserFinishings,
    vinylRolls,
    clients,
    quotes,
  };
}

export async function importFullBackup(payload: BackupPayload): Promise<void> {
  if (!payload || typeof payload !== 'object' || !payload.settings) {
    throw new Error('El archivo JSON no corresponde a un respaldo válido de GrafiQuote Studio.');
  }

  await db.transaction(
    'rw',
    [
      db.settings,
      db.designServices,
      db.papers,
      db.laserFinishings,
      db.vinylRolls,
      db.clients,
      db.quotes,
    ],
    async () => {
      await db.settings.clear();
      await db.designServices.clear();
      await db.papers.clear();
      await db.laserFinishings.clear();
      await db.vinylRolls.clear();
      await db.clients.clear();
      await db.quotes.clear();

      await db.settings.put({ ...DEFAULT_SETTINGS, ...payload.settings, id: DEFAULT_SETTINGS.id });
      if (Array.isArray(payload.designServices) && payload.designServices.length > 0) {
        await db.designServices.bulkPut(payload.designServices);
      }
      if (Array.isArray(payload.papers) && payload.papers.length > 0) {
        await db.papers.bulkPut(payload.papers);
      }
      if (Array.isArray(payload.laserFinishings) && payload.laserFinishings.length > 0) {
        await db.laserFinishings.bulkPut(payload.laserFinishings);
      }
      if (Array.isArray(payload.vinylRolls) && payload.vinylRolls.length > 0) {
        await db.vinylRolls.bulkPut(payload.vinylRolls);
      }
      if (Array.isArray(payload.clients)) {
        await db.clients.bulkPut(payload.clients);
      }
      if (Array.isArray(payload.quotes)) {
        await db.quotes.bulkPut(payload.quotes);
      }
    }
  );
}

export function getGeminiApiKey(): string {
  try {
    return window.localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setGeminiApiKey(apiKey: string): void {
  try {
    const trimmed = apiKey.trim();
    if (trimmed) {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    } else {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // Ignorar error de almacenamiento restringido
  }
}
