/**
 * USDC de Circle en Stellar testnet. Verificado el 4 dic 2026 en
 * https://developers.circle.com/stablecoins/usdc-contract-addresses
 * («Stellar Testnet: USDC-GBBD47…»). No tiene valor real.
 *
 * El emisor de mainnet (GA5ZSE…) está aquí solo para rechazarlo: si alguien
 * lo usa y lo llama USDC, no es el activo de esta red.
 */
export const CIRCLE_TESTNET_USDC_CODE = "USDC";
export const CIRCLE_TESTNET_USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
export const CIRCLE_MAINNET_USDC_ISSUER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";

export const ASSET_CODES = ["XLM", "USDC"] as const;
export type AssetCode = (typeof ASSET_CODES)[number];

export function usdcIssuerFor(asset: AssetCode): string | null {
  return asset === "USDC" ? CIRCLE_TESTNET_USDC_ISSUER : null;
}
