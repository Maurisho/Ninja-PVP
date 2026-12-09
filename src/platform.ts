const memoryStore = new Map<string, string>();

export interface SavedProfile {
  wins: number;
  matches: number;
  playerName?: string;
}

const STORAGE_KEY = 'sombra_sellos_profile_v1';

export function sanitizePlayerName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 18);
}

export function generateDefaultPlayerName(): string {
  const num = Math.floor(10 + Math.random() * 89);
  return `Guerrero ${num}`;
}

export async function loadProfile(): Promise<SavedProfile> {
  try {
    let raw: string | null = null;
    if (window.pillowfort?.storage?.getItem) {
      raw = await Promise.race([
        window.pillowfort.storage.getItem(STORAGE_KEY),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
      ]);
    } else {
      try {
        raw = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        raw = memoryStore.get(STORAGE_KEY) ?? null;
      }
    }
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProfile>;
      const cleanName = typeof parsed.playerName === 'string' ? sanitizePlayerName(parsed.playerName) : '';
      return {
        wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
        matches: typeof parsed.matches === 'number' ? parsed.matches : 0,
        playerName: cleanName || undefined,
      };
    }
  } catch {
    // Ignore storage parse errors
  }
  return { wins: 0, matches: 0 };
}

export async function saveProfile(profile: SavedProfile): Promise<void> {
  const serialized = JSON.stringify(profile);
  memoryStore.set(STORAGE_KEY, serialized);
  if (window.pillowfort?.storage?.setItem) {
    try {
      await window.pillowfort.storage.setItem(STORAGE_KEY, serialized);
      return;
    } catch {
      // Fall through
    }
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Sandboxed iframe without localStorage; memoryStore already updated
  }
}
