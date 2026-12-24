import { maxTempImageBytes } from "../uploads/image-file-name";
import type { BusinessSelection } from "./business-landing-selection";
import { trialOffer, readOffer } from "./package-draft";
import type { PackageQuote } from "./package-match";
import { maxBusinessTraceFiles } from "./create-fields";
import { restoreFields, type TrialFields } from "./package-trial-form";

export type Trial = { name: string; slogan: string; about: string; logo?: File; cover?: File; fields?: TrialFields; gallery?: File[] };
export type TrialDraft = { trial: Trial; choice?: BusinessSelection };
export const emptyTrial: Trial = { name: "", slogan: "", about: "" };

export function validTrialImage(value: unknown): value is File {
  return value instanceof File && ["image/jpeg", "image/png"].includes(value.type)
    && value.size >= 3072 && value.size <= maxTempImageBytes;
}

function hasContent(value: Trial) {
  return !!(value.name || value.slogan || value.about || value.logo || value.cover || value.fields || value.gallery?.length);
}

export function trialDraft(trial: Trial, plan: PackageQuote): TrialDraft | null {
  if (!hasContent(trial)) return null;
  return {
    trial: { logo: undefined, cover: undefined, ...trial },
    choice: { initialPlan: plan.slug, initialPeriod: plan.days, offer: trialOffer },
  };
}

// Restore the identity even when the package catalog has changed.
export function restoreTrial(value: unknown): TrialDraft | null {
  if (!value || typeof value !== "object" || !("trial" in value) || !value.trial || typeof value.trial !== "object") return null;
  const { name, slogan, about, logo, cover } = value.trial as Partial<Trial>;
  if (typeof name !== "string" || name.length > 100 || typeof slogan !== "string" || slogan.length > 80
    || typeof about !== "string" || about.length > 1000) return null;
  const trial: Trial = { name, slogan, about, logo: validTrialImage(logo) ? logo : undefined, cover: validTrialImage(cover) ? cover : undefined };
  const { fields, gallery } = value.trial as Partial<Trial>;
  const restored = restoreFields(fields);
  if (restored) trial.fields = restored;
  if (Array.isArray(gallery)) trial.gallery = gallery.slice(0, maxBusinessTraceFiles).filter(validTrialImage);
  if (!hasContent(trial)) return null;
  const choice = (value as TrialDraft).choice;
  const offer = choice && typeof choice.offer === "string" && readOffer(choice);
  return offer ? trialDraft(trial, offer.plan) : { trial };
}

export function sameTrial(a: TrialDraft | null, b: TrialDraft | null) {
  if (!a || !b) return a === b;
  return a.choice?.initialPlan === b.choice?.initialPlan && a.choice?.initialPeriod === b.choice?.initialPeriod
    && a.choice?.offer === b.choice?.offer && a.trial.name === b.trial.name && a.trial.slogan === b.trial.slogan
    && a.trial.about === b.trial.about && a.trial.logo === b.trial.logo && a.trial.cover === b.trial.cover
    && JSON.stringify(a.trial.fields) === JSON.stringify(b.trial.fields)
    && a.trial.gallery?.length === b.trial.gallery?.length
    && (a.trial.gallery ?? []).every((file, index) => file === b.trial.gallery?.[index]);
}
