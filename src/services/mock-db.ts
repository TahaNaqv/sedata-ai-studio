import type {
  Agent,
  Integration,
  Run,
  Session,
  TestResult,
  TestScenario,
  Workflow,
} from "@/domain/types";
import { buildSeedState } from "@/services/seed";

/**
 * In-browser stand-in for the backend database (Phase 1 only).
 *
 * All services read and write through this module, so swapping it for real HTTP calls doesn't
 * touch any screen. Data is kept in localStorage so the demo survives a refresh.
 */

export const STORAGE_KEY = "sedata.demo.v4";
const SCHEMA_VERSION = 4;

export interface DbState {
  version: number;
  session: Session | null;
  accounts: Array<{ name: string; email: string }>;
  workflows: Workflow[];
  agents: Agent[];
  integrations: Integration[];
  runs: Run[];
  tests: TestScenario[];
  testResults: TestResult[];
}

let state: DbState | null = null;
const listeners = new Set<() => void>();

function isValid(value: unknown): value is DbState {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record["version"] === SCHEMA_VERSION &&
    ["workflows", "agents", "integrations", "runs", "tests", "testResults", "accounts"].every(
      (key) => Array.isArray(record[key]),
    )
  );
}

function readStorage(): DbState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : null;
  } catch {
    // Unreadable or blocked storage must never stop the app from opening.
    return null;
  }
}

function persist() {
  if (typeof window === "undefined" || !state) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or disabled (private mode); the session keeps working in memory.
  }
}

function current(): DbState {
  if (!state) {
    state = readStorage() ?? buildSeedState(Date.now());
    persist();
  }
  return state;
}

export const db = {
  read<T>(select: (data: DbState) => T): T {
    return structuredClone(select(current()));
  },
  write<T>(change: (data: DbState) => T): T {
    const data = current();
    const result = change(data);
    persist();
    listeners.forEach((listener) => listener());
    return structuredClone(result);
  },
  /** Restore the original sample data, keeping the signed-in session. */
  reset() {
    const session = current().session;
    const accounts = current().accounts;
    state = { ...buildSeedState(Date.now()), session, accounts };
    persist();
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** Simulated network latency, so loading states are real and visible. */
export function latency(min = 160, max = 380) {
  const ms = min + Math.round(Math.random() * (max - min));
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export class ServiceError extends Error {
  constructor(
    message: string,
    public readonly field?: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}
