const baseUrl = process.env.BASE_URL?.trim() || "https://api.axtar.az/";
export const AXTAR_API_BASE_URL = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
