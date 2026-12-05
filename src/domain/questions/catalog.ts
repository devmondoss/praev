/**
 * Selección del cargador masivo (`npm run question:bulk`). Puro: no abre la
 * base ni la cadena.
 */
export type CatalogRow = { id: string };

export type CatalogSelection = {
  /** Primeras N después de `--only`. */
  limit?: number;
  /** Ids exactos. Vacío = todas. */
  only?: readonly string[];
};

export function selectSpecs<T extends CatalogRow>(specs: readonly T[], selection: CatalogSelection = {}): T[] {
  if (selection.limit !== undefined && (!Number.isInteger(selection.limit) || selection.limit < 1)) {
    throw new Error("--limit debe ser un entero ≥ 1");
  }
  const only = selection.only ?? [];
  const wanted = only.length === 0 ? null : new Set(only);
  const matched = wanted ? specs.filter((spec) => wanted.has(spec.id)) : [...specs];
  if (wanted) {
    const found = new Set(matched.map((spec) => spec.id));
    const missing = only.filter((id) => !found.has(id));
    if (missing.length > 0) throw new Error(`--only no está en el catálogo: ${missing.join(", ")}`);
  }
  return selection.limit === undefined ? matched : matched.slice(0, selection.limit);
}
