import { useEffect, useRef, useState } from "react";
import { PhoneCall, Tag } from "lucide-react";
import { useBusinessOptions } from "./use-business-options";
import { BusinessProfile } from "./business-profile";
import { QuestionsPreview } from "./business-discovery-fields";
import { searchSnippet } from "./business-discovery";
import { draftTabs, DraftSections } from "./business-form-sections";
import { ProfileCardButton } from "./profile-card-button";
import { businessPhoneNumber } from "./business-contact";
import { networks, scheduleFor, type Picture } from "./business-form";
import { blankTrialFields } from "./package-trial-form";
import type { Trial } from "./package-trial-data";
import type { PackageQuote } from "./package-match";
import type { TrialMembership } from "./trial-membership";
import type { Ownership } from "./api";
import { activeListings, type ContactChannel } from "./trial-page";
import { Catalog, Inbox, NewRequest, Reviews, type Run, type RequestKind } from "./trial-interactions";
import { BusinessDialog } from "./business-dialog";
import { profileForPlan } from "./package-profile";
import s from "./trial-page.module.css";

export function usePictures(value: Trial) {
  const [images, setImages] = useState<{ logo?: string; cover?: string; gallery: Picture[] }>({ gallery: [] });
  useEffect(() => {
    const urls: string[] = [];
    function src(file: File) {
      const url = URL.createObjectURL(file);
      urls.push(url);
      return url;
    }
    setImages({
      logo: value.logo && src(value.logo),
      cover: value.cover && src(value.cover),
      gallery: (value.gallery ?? []).map((file, i) => ({ id: String(i), file, url: src(file), name: file.name })),
    });
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [value]);
  return images;
}

export function pageBusiness(value: Trial, plan: PackageQuote, images: ReturnType<typeof usePictures>): Ownership {
  const fields = value.fields ?? blankTrialFields();
  const { data, menuLinks, selectedDays, schedule } = fields;
  return {
    id: 0,
    status: "active",
    recommended: false,
    level: plan.slug,
    title: value.name.trim(),
    slogan: value.slogan,
    description: value.about,
    main_image_full: images.logo,
    cover_image_full: images.cover,
    images_full: images.gallery.map((item) => item.url),
    active_menu_links: menuLinks.filter((key) => key !== "gallery" || plan.ids.has(21)),
    activity_areas: fields.setup.areas,
    address: data.address,
    ...fields.coordinates,
    mobile_number: businessPhoneNumber(data.phone),
    subdomain: plan.ids.has(69) ? data.subdomain : undefined,
    website: data.website,
    email: data.email,
    whatsapp: data.whatsapp,
    socials: Object.fromEntries(networks.map((key) => [key, data[key].trim()])),
    work_days: selectedDays.map(String),
    work_schedule: scheduleFor(selectedDays, schedule),
  };
}

type Props = { business: TrialMembership; value: Trial; plan: PackageQuote; run: Run; now: number };
export function PersonalCard({ value, plan, id }: { value: Trial; plan: PackageQuote; id: string }) {
  const images = usePictures(value);
  return <ProfileCardButton trialId={id} business={pageBusiness(value, plan, images)} editor />;
}

export function TrialVisitor({ business, value, plan, run, now }: Props) {
  const id = business.profile!.id;
  const [request, setRequest] = useState<{ kind: RequestKind; ad?: string }>();
  const [history, setHistory] = useState(false);
  const viewed = useRef(new Set<string>());
  const contacted = useRef(false);
  function contact(channel?: ContactChannel) {
    if (run({ type: "click", channel, first: !contacted.current })) contacted.current = true;
  }
  function view(key: string) {
    if (viewed.current.has(key)) return;
    viewed.current.add(key);
    if (!run({ type: "view", id: key })) viewed.current.delete(key);
  }
  useEffect(() => {
    view("profile");
  }, [id]);
  const images = usePictures(value);
  const fields = value.fields ?? blankTrialFields();
  const cities = useBusinessOptions("cities");
  const { home, menuLinks, data } = fields;
  const normalize = (keys: string[]) => keys.map((key) => (key === "catalog" ? "inventory" : key));
  const setup = { ...fields.setup, order: normalize(fields.setup.order), hidden: normalize(fields.setup.hidden) };
  const has = (key: number) => plan.ids.has(key);
  const snippet = searchSnippet({
    ...data,
    name: value.name,
    slogan: value.slogan,
    about: value.about,
    searchTitle: has(65) ? data.searchTitle : "",
    searchDescription: has(65) ? data.searchDescription : "",
  });
  useEffect(() => {
    const title = document.title;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previous = meta?.content;
    const tag = meta ?? document.createElement("meta");
    tag.name = "description";
    tag.content = snippet.description;
    if (!meta) document.head.appendChild(tag);
    document.title = snippet.title;
    return () => {
      document.title = title;
      if (meta) meta.content = previous ?? "";
      else tag.remove();
    };
  }, [snippet.title, snippet.description]);
  const blocks = {
    ...fields.blocks,
    branches: fields.blocks.branches.slice(0, plan.branches),
    partners: fields.blocks.partners.filter((r) => r.consent === true),
  };
  const tabs: { id: string; label: string }[] = draftTabs(blocks, plan.ids);
  const activity = business.activity ?? {};
  const articles = activity.articles ?? [];
  const posts = articles.filter((p) => p.type === "post" && has(39) && menuLinks.includes("blog"));
  const campaigns = articles.filter((p) => p.type === "campaign" && has(28) && Number(p.until) > now);
  const ads = menuLinks.includes("products") ? activeListings(business, now) : [];
  const catalog = ads.filter((a) => a.kind !== "job");
  const jobs = ads.filter((a) => a.kind === "job" && has(41));
  if (catalog.length) tabs.unshift({ id: "inventory", label: "Elanlar" });
  if (jobs.length) tabs.push({ id: "jobs", label: "Vakansiyalar" });
  if (posts.length) tabs.push({ id: "posts", label: "Bloqlar" });
  if (campaigns.length) tabs.push({ id: "discounts", label: "Kampaniyalar" });
  if (has(22)) tabs.push({ id: "ratings", label: "Rəylər" });
  const ask = has(32) ? (ad?: string) => { contact("price"); setRequest({ kind: "price", ad }); } : undefined;
  const list = (jobsOnly: boolean) => <Catalog ads={jobsOnly ? jobs : catalog} view={view} ask={ask} />;
  const profile = pageBusiness(value, plan, images);
  if (data.city)
    profile.city = { id: Number(data.city), title: cities.options.find((item) => item.value === data.city)?.label };
  const slots = {
    featured: catalog.length > 0 && <Catalog compact ads={catalog.slice(0, 4)} view={view} ask={ask} />,
    posts: posts.length > 0 && <strong>{posts[0].title}</strong>,
    discounts: campaigns.length > 0 && <strong>{campaigns[0].title}</strong>,
    ratings:
      has(22) && activity.reviews?.length ? (
        <p>
          ★ {activity.reviews[0].stars} · {activity.reviews[0].text}
        </p>
      ) : null,
  };
  const actions = (
    <div className={s.actions}>
      {ask && (
        <button onClick={() => ask()}>
          <Tag size={16} />
          Qiymət soruş
        </button>
      )}
      {has(33) && (
        <button onClick={() => { contact("callback"); setRequest({ kind: "callback" }); }}>
          <PhoneCall size={16} />
          Geri zəng sifariş et
        </button>
      )}
      <button onClick={() => setRequest({ kind: "support" })}>Problemi bildir</button>
      {!!activity.tickets?.length && (
        <button onClick={() => setHistory(true)}>Müraciətlərim · {activity.tickets.length}</button>
      )}
    </div>
  );
  return (
    <>
      <BusinessProfile
        draft
        draftFeatures={plan.ids}
        profileColor={has(77) ? data.profileColor : undefined}
        {...profileForPlan(profile, plan.ids, setup)}
        draftHome={home}
        draftTabs={tabs}
        draftGallery={images.gallery}
        offers={null}
        posts={[]}
        categories={[]}
        query=""
        page={1}
        preview={false}
        draftQuestions={has(26) && <QuestionsPreview rows={blocks.faq} />}
        trialPage={{
          id,
          actions,
          views: Object.values(activity.views ?? {}).reduce((a, b) => a + b, 0),
          following: !!activity.following,
          record: (type) => type === "click" ? contact() : run({ type }),
          contact,
          slots,
          message: () => { contact("message"); setRequest({ kind: "message" }); },
        }}
        renderDraftTab={(tab) => {
          if (tab === "ratings") return <Reviews business={business} run={run} />;
          if (tab === "inventory" || tab === "jobs") return list(tab === "jobs");
          if (tab === "posts" || tab === "discounts")
            return (
              <div className={s.form}>
                {(tab === "posts" ? posts : campaigns).map((a) => (
                  <details key={a.id}>
                    <summary>{a.title}</summary>
                    <p>{a.body}</p>
                    {a.until && (
                      <small>
                        Son gün · {new Date(a.until).toLocaleDateString("az-AZ", { timeZone: "Asia/Baku" })}
                      </small>
                    )}
                  </details>
                ))}
              </div>
            );
          return <DraftSections blocks={blocks} gallery={images.gallery} active={tab} />;
        }}
      />
      {request && (
        <NewRequest
          kind={request.kind}
          initial={request.ad}
          ads={catalog}
          business={business.name}
          run={run}
          close={() => setRequest(undefined)}
        />
      )}
      {history && (
        <BusinessDialog title="Müraciətlərim" subtitle={business.name} onClose={() => setHistory(false)}>
          <Inbox business={business} run={run} />
        </BusinessDialog>
      )}
    </>
  );
}
