/** Public number of the axtar.az counter; the panel reads the same one (YANDEX_METRICA_COUNTER_ID of panel-api) */
export const METRICA_COUNTER_ID = 115276948;

/** Only the real site and the business subdomains are counted, not localhost or test addresses */
export function isMetricaHost(host: string) {
  return host === "axtar.az" || host.endsWith(".axtar.az");
}
