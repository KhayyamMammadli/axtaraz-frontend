import { Eye, Pencil, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTrialMemberships } from "./use-trial-memberships";
import { attachProfile, profilePath, type PageRef } from "./trial-page";
import type { TrialMembership } from "./trial-membership";
import { loadPublished, publishSnapshot } from "./trial-publication";
import s from "./trial-profile-links.module.css";

export function TrialLogo({ profile, name, className }: { profile?: PageRef; name: string; className: string }) {
  const [image, setImage] = useState<{ version: string; url: string }>();
  const url = image && image.version === profile?.version ? image.url : undefined;
  useEffect(() => {
    if (!profile) return;
    let src = "",
      active = true;
    loadPublished(profile)
      .then((value) => {
        if (active && value.logo) {
          src = URL.createObjectURL(value.logo);
          setImage({ version: profile.version, url: src });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [profile?.version]);
  return url ? (
    <img alt="" src={url} className={className} style={{ objectFit: "contain", background: "white" }} />
  ) : (
    <span className={className} aria-hidden>
      {Array.from(name)[0].toLocaleUpperCase("az")}
    </span>
  );
}

export function TrialProfileLinks({ business }: { business: TrialMembership }) {
  const { save } = useTrialMemberships();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ref = business.profile;
  async function create() {
    setBusy(true);
    const issue = await publishSnapshot({ name: business.name, slogan: "", about: "" }, undefined, (profile) =>
      save(
        (rows) => attachProfile(rows, business, profile, business.name, Date.now()),
        "Paket dəyişdi. Yenidən yoxlayın.",
      ),
    );
    if (issue) setError(issue);
    setBusy(false);
  }
  if (!ref)
    return (
      <div className={s.links}>
        <button disabled={busy} onClick={create}>
          Sınaq profilini aç
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  const path = profilePath(ref.id);
  return (
    <>
      {ref.slogan && <p className={s.summary}>{ref.slogan}</p>}
      <div className={s.links}>
        <Link href={path}><Eye size={16}/>Səhifəyə bax</Link>
        <Link href={path + "?view=manage"}><SlidersHorizontal size={16}/>İdarə et</Link>
        <Link href={path + "?view=edit"}><Pencil size={16}/>Redaktə et</Link>
      </div>
    </>
  );
}
