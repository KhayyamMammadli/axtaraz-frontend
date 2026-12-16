import type { Ownership } from "./api";

type TeamSource = Pick<Ownership, "id"> & { public_team?: unknown };
type PublicMember = { id: number; name: string; role: string; bio?: string; photo?: string };

function plainText(value: unknown, limit: number) {
  if (typeof value !== "string") return;
  const text = value.trim().replace(/\s+/g, " ");
  if (!text || text.length > limit || /[<>@]|https?:\/\/|www\.|(?:\d[ ().+-]*){7}/i.test(text)) return;
  return text;
}

function portrait(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    // A missing portrait does not hide a published representative.
  }
}

/** The public API should omit non-consenting representatives before sending the profile. */
export function publicTeam({ id, public_team }: TeamSource): PublicMember[] {
  if (!Number.isSafeInteger(id) || id < 1 || !Array.isArray(public_team)) return [];
  const members = new Map<number, PublicMember>();
  for (const person of public_team) {
    if (person?.ownership_id !== id || person.status !== "published" || person.consent !== true
      || !Number.isSafeInteger(person.id) || person.id < 1 || members.has(person.id)) continue;
    const name = plainText(person.name, 100);
    const role = plainText(person.role, 100);
    if (!name || !role) continue;
    members.set(person.id, {
      id: person.id, name, role,
      bio: plainText(person.bio, 360),
      photo: portrait(person.photo_url),
    });
  }
  return Array.from(members.values());
}
