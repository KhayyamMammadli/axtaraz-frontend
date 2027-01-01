export const minTempImageBytes = 3 * 1024;
export const maxTempImageBytes = 10 * 1024 * 1024;
// Leave space for multipart headers under the upload server's 1 MiB request limit.
export const maxTempUploadBytes = 1000 * 1024;

/** Uploads may return a basename or a dated storage path. Preserve it verbatim. */
export function isImageFileName(value: unknown): value is string {
  return typeof value === "string" && value.length <= 500 &&
    /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(jpg|jpeg|png)$/i.test(value);
}
