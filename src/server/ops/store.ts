import "server-only";

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { OpsStore } from "./scheduler";
import { parseOpsState } from "./state";

/** Estado local en `.praev-local/` (ignorado por git): solo existe en la máquina del operador. */
export function fileOpsStore(file = path.join(process.cwd(), ".praev-local", "ops-state.json")): OpsStore {
  return {
    read() {
      try {
        return parseOpsState(readFileSync(file, "utf8"));
      } catch {
        return parseOpsState(null);
      }
    },
    write(state) {
      mkdirSync(path.dirname(file), { recursive: true });
      const tmp = `${file}.tmp`;
      writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
      renameSync(tmp, file);
    },
  };
}
