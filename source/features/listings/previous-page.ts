/** Navigation API hides cross-origin entries. Never treat unrelated tabs or external referrers as an internal visit. */
export function previousPage() {
  const navigation = (window as Window & {
    navigation?: { currentEntry?: { index: number }; entries(): Array<{ url?: string }> };
  }).navigation;
  const index = navigation?.currentEntry?.index;
  const source = navigation && index !== undefined ? navigation.entries()[index - 1]?.url : document.referrer;
  if (!source || window.history.length < 2) return;
  try {
    const url = new URL(source);
    if (url.origin === window.location.origin && url.pathname !== window.location.pathname) return url;
  } catch { /* Missing history is normal for a direct link. */ }
}
