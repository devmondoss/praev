/**
 * Red bloqueada a testnet. Horizon de mainnet (`horizon.stellar.org`) no es
 * aceptable ni como override: un pago contra esa URL movería valor real.
 */
export const HORIZON_TESTNET_URL = "https://horizon-testnet.stellar.org";

/** Solo el origen oficial, sin usuario, puerto, ruta ni query. */
export function isOfficialTestnetHorizon(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "horizon-testnet.stellar.org" &&
      url.port === "" &&
      url.username === "" &&
      url.password === "" &&
      url.pathname === "/" &&
      url.search === "" &&
      url.hash === ""
    );
  } catch {
    return false;
  }
}
