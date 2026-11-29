export function loginDestination(next: string | null) {
  return next && (
    /^\/messages(?:\?(?:meta_id=[1-9]\d*|product_id=[1-9]\d*(?:&product_slug=[^&#]+)?))?$/.test(next) ||
    /^\/product\/create\?type=(?:offer|wanted|lost)&edit=[1-9]\d*$/.test(next)
  ) ? next : "/account/listings";
}
