import { AsyncLocalStorage } from "node:async_hooks";

export type DataScope = "own" | "team" | "all";

export type EffectiveAccess = {
  staffId: string | null;
  staffName: string;
  orgUnitId: string | null;
  realRole: string;
  role: string;
  roleIds: string[];
  owner: boolean;
  adminPanel: boolean;
  dataScope: DataScope;
  permissions: Record<string, string[]>;
  menus: string[];
  method: string;
};

const store = new AsyncLocalStorage<EffectiveAccess>();

export function runWithAccess<T>(access: EffectiveAccess, fn: () => T): T {
  return store.run(access, fn);
}

export function currentAccess() {
  return store.getStore() ?? null;
}
