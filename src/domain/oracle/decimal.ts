/**
 * Lee un decimal como texto y lo devuelve como entero en la escala dada
 * (`scale` = 10^k). Nunca pasa por coma flotante; más decimales que la escala
 * es un error de parseo, no se redondea (05-data-sources).
 */
export function parseScaled(text: string, scale: number): number {
  const decimals = Math.round(Math.log10(scale));
  if (10 ** decimals !== scale) throw new Error(`escala inválida: ${scale} no es una potencia de 10`);
  const match = /^(\d{1,12})(?:\.(\d+))?$/.exec(text.trim());
  if (!match) throw new Error(`número inválido: ${JSON.stringify(text)}`);
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) throw new Error(`${text} tiene más de ${decimals} decimales para la escala ${scale}`);
  const scaled = Number(match[1] + fraction.padEnd(decimals, "0"));
  if (!Number.isSafeInteger(scaled)) throw new Error(`${text} excede el rango entero seguro con la escala ${scale}`);
  return scaled;
}

/**
 * Valor numérico de una fuente JSON (p. ej. SENAMHI) a la escala dada, quitando
 * el ruido de coma flotante (`0.6000000000000001` → 0,6): se redondea al
 * decimal de la escala, que es la precisión real de la fuente. Rechaza lo que
 * difiera del redondeo en más que ese ruido.
 */
export function normalizeFloat(value: number, scale: number): number {
  if (!Number.isFinite(value) || value < 0) throw new Error(`valor inválido: ${value}`);
  const scaled = Math.round(value * scale);
  if (Math.abs(value * scale - scaled) > 1e-6 * Math.max(1, scaled)) {
    throw new Error(`${value} tiene más precisión que la escala ${scale}: no es ruido de coma flotante`);
  }
  return scaled;
}
