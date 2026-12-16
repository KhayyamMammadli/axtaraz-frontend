/** Evaluate on the server before exposing sample content or any preview route. */
export function localSamplesEnabled() {
  return process.env.NODE_ENV === "development" && process.env.AXTAR_LOCAL_SAMPLES !== "0";
}
