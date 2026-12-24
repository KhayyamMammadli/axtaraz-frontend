import { BusinessTools } from "./business-tools";
import { PanelsTopLeft } from "lucide-react";
import { activeListings } from "./trial-page";
import type { TrialMembership } from "./trial-membership";
import type { Trial } from "./package-trial-data";
import type { PackageQuote } from "./package-match";
import type { Entry } from "./business-requests";
import { pageBusiness } from "./trial-visitor";
import { money } from "./owner-workspace";

type Props = { business: TrialMembership; plan: PackageQuote; value: Trial; now: number };

function toolData({ business, plan, value, now }: Props) {
  const catalog = activeListings(business, now)
    .filter((ad) => !ad.kind || ad.kind === "product")
    .map((ad) => ({
      id: ad.id,
      slug: ad.id,
      title: ad.title,
      price: money(ad.price),
      priceAmount: ad.price / 100,
      image: "",
      location: value.fields?.data.address ?? "",
      age: "",
      views: business.activity?.views?.[ad.id],
    }));
  // Use chronological local references only. No customer details enter the export queue.
  const inquiries: Entry[] = [];
  for (const ticket of [...(business.activity?.tickets ?? [])].reverse()) {
    if (ticket.kind === "support") continue;
    inquiries.push({
      id: inquiries.length + 1,
      version: ticket.created,
      kind: ticket.kind === "callback" ? "call" : ticket.kind,
      answered: !!ticket.answer,
      person: "",
      text: "",
    });
  }
  return { business: pageBusiness(value, plan, { gallery: [] }), catalog, inquiries };
}

export function TrialTools(props: Props) {
  // Management already provides support, price edits and insights.
  const has = (id: number) => ![58, 70, 74].includes(id) && props.plan.ids.has(id);
  return (
    <BusinessTools has={has} data={() => toolData(props)}>
      <PanelsTopLeft size={18} />
      Biznes alətləri
    </BusinessTools>
  );
}
