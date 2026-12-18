// The server and browser may ship different Azerbaijani locale data.
export function formatCount(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}
