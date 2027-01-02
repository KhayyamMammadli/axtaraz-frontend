import { normalizeCatalogTitle } from "./catalog-title";
import { attributeOptions, attributeProblem } from "./attribute-options";
import { attributeId } from "./form-attributes";
import { attributeValue } from "./description-attributes";
import { savedVideoPosition, videoIndex } from "../uploads/media-order";
import { splitAttributes, withAttributes } from "./listing-description";
import { deliveryLine } from "./delivery-options";
import { electronicsTopic } from "./electronics-posting";
import { handoverChoice, relevantFields } from "./posting-fields";
import { isPromotion, isPromotionDays, selectedServices } from "./promotion-tariffs";
import { postingTopic, readPostingTopic, topicLine } from "./catalog-additions";
import { binaryAttribute, binaryValue, numericAttribute } from "./editor-attributes";
import { editorDefaults, editorKey, editorSelectedIndex, previewPrice, salaryPreview, scheduleValue, supportedEditorFields } from "./listing-editor-fields";
import { salaryLabel } from "./listing-facts";
import { isJobCategory } from "@/features/search/price-range";
import { getPropertyFilterFields, RENT_PERIOD_FIELD } from "@/features/search/property-filter-fields";
import { emptyPlate, parsePastedPlate, plateFromListing, plateNumberText, REGISTRATION_PLATES_CATEGORY } from "./registration-plates";
import { emptyMobileNumber, mobileNumberFromListing, mobileNumberText, MOBILE_NUMBER_FIELD, MOBILE_NUMBERS_CATEGORY, MOBILE_OPERATOR_FIELD, validMobileNumber } from "./mobile-numbers";
import type { EditableListing, ListingFieldOption } from "./edit-api";
import { AD_TYPES, AD_TYPE_CONFIG, type AdType } from "./ad-types";
import type { VideoValue } from "@/features/uploads/video-field";
import { lostRewardLabel, type ListingDraft } from "./listing-submission";
import type { Listing } from "./data";
import type { Place } from "./use-places";

export type EditorDraft = Omit<ListingDraft, "requestId" | "offline">;

// Keep transport and recovery metadata out of the live form, including when retrying a submission.
export function editorDraft({ data, attributeLines, deliveryNote, promotion, promotionDays, postingTopic: topic, fieldValues, subway, coordinates, rewardEnabled,
  plateDraft, plateLayout, mobileNumberDraft }: ListingDraft): EditorDraft {
  return { data, fieldValues, subway, coordinates, rewardEnabled, plateDraft, plateLayout, mobileNumberDraft,
    ...(attributeLines?.length ? { attributeLines } : {}),
    ...(deliveryLine(deliveryNote) ? { deliveryNote: deliveryLine(deliveryNote) } : {}),
    ...(isPromotion(promotion) ? { promotion } : selectedServices(promotion).length ? { promotion: selectedServices(promotion) } : {}),
    ...(isPromotionDays(promotionDays) ? { promotionDays } : {}),
    ...(postingTopic(data.category, topic) ? { postingTopic: topic } : {}) };
}

export function initialEditorDraft(initialFieldOptions: ListingFieldOption[], initialListing?: EditableListing,
  initialCategory?: string,
): EditorDraft {
  const category = initialListing ? String(initialListing.categoryId) : initialCategory ?? "";
  const { topic: writtenTopic, description } = readPostingTopic(category, initialListing?.description ?? "");
  const topicOption = initialFieldOptions.find(option => attributeId(option.code) === "topic");
  const savedTopic = initialListing?.fields.find(field => field.field_id === topicOption?.id)?.value;
  const topicKey = topicOption?.options.find(item => item.value === savedTopic || item.index === savedTopic)?.index;
  const topic = postingTopic(category, topicKey) ? topicKey : writtenTopic;
  const deliveryNote = deliveryLine(description);
  const split = splitAttributes(description.slice(0, description.length - deliveryNote.length));
  const data = {
    category,
    title: initialListing?.title ?? "",
    price: initialListing?.price != null ? String(initialListing.price) : "",
    city: initialListing ? String(initialListing.cityId) : "",
    description: split.description,
    address: initialListing?.address ?? "",
    store: initialListing ? (initialListing.ownershipId ? String(initialListing.ownershipId) : "personal") : "",
    lostAt: initialListing?.lostAt ?? "", approximateAt: initialListing?.estimatedAt ?? "", reward: initialListing?.rewardAmount ?? "",
  };
  const fieldValues = {
    ...editorDefaults(data.category, initialFieldOptions, initialListing?.property, initialListing?.salaryPeriod,
      initialListing?.productInputs, initialListing?.callSchedule),
    ...Object.fromEntries((initialListing?.fields ?? []).map((item) => [item.field_id, item.value])),
  };
  return {
    data, fieldValues, ...(split.attributeLines ? { attributeLines: split.attributeLines } : {}), ...(deliveryNote ? { deliveryNote } : {}), ...(topic ? { postingTopic: topic } : {}),
    rewardEnabled: initialListing?.rewardEnabled ?? false,
    coordinates: initialListing?.coordinates ?? null,
    subway: initialListing?.subwayId ? String(initialListing.subwayId) : "",
    plateLayout: "long",
    plateDraft: initialListing && data.category === REGISTRATION_PLATES_CATEGORY
      ? plateFromListing(initialListing) ?? emptyPlate : emptyPlate,
    mobileNumberDraft: initialListing && data.category === MOBILE_NUMBERS_CATEGORY
      ? mobileNumberFromListing(initialListing.title, initialListing.fields.find(field => field.field_id === MOBILE_NUMBER_FIELD)?.value) ?? emptyMobileNumber
      : emptyMobileNumber,
  };
}

/** Resolve the same visible fields and option indices for validation, preview and submission. */
export function listingEditorValues(draft: EditorDraft, variant: AdType, categoryFields: ListingFieldOption[]) {
  const { data, plateDraft, mobileNumberDraft } = draft;
  const deviceTopic = categoryFields.find(option => attributeId(option.code) === "topic"
    && option.options.some(item => !item.disabled && item.index === draft.postingTopic))
    ?? electronicsTopic(data.category, draft.postingTopic, categoryFields);
  const fieldValues = deviceTopic && draft.postingTopic
    ? { ...draft.fieldValues, [deviceTopic.id]: draft.postingTopic } : draft.fieldValues;
  const typeConfig = AD_TYPE_CONFIG[variant];
  const isLost = typeConfig.lostFields;
  const priceLabel = isJobCategory(data.category) && !isLost ? "Maaş" : typeConfig.priceLabel;
  const plateCategory = data.category === REGISTRATION_PLATES_CATEGORY;
  const mobileNumberCategory = data.category === MOBILE_NUMBERS_CATEGORY;
  const shortMobileForm = mobileNumberCategory && variant === AD_TYPES.OFFER;
  const generatedCover = plateCategory || mobileNumberCategory;
  const validPlate = plateCategory ? parsePastedPlate(plateNumberText(plateDraft)) : null;
  const mobileNumber = mobileNumberCategory && validMobileNumber(mobileNumberDraft) ? mobileNumberDraft : undefined;
  const generatedNumberText = validPlate ? plateNumberText(validPlate) : mobileNumber ? mobileNumberText(mobileNumber) : "";
  const delivery = categoryFields.some(option => option.id === 9 && option.type === "checkbox")
    ? binaryValue({ id: 9 }, fieldValues[9]) : "";
  /** Select: the stored value may be the option text (an existing ad), the form works with the option index */
  const selectedIndex = (option: ListingFieldOption) => {
    const value = fieldValues[option.id] ?? "";
    const selected = editorSelectedIndex(data.category, option, value);
    const handover = handoverChoice(option, delivery);
    return handover && selected !== handover.key ? "" : selected;
  };
  // Follow the same transaction dependency as search, including saved option labels on edits.
  const rentalRule = getPropertyFilterFields(data.category).find(field => field.kind === "rentPeriod")?.requires;
  const transaction = rentalRule && categoryFields.find(option => option.id === rentalRule.id);
  const propertyRental = !!transaction && selectedIndex(transaction) === rentalRule.value;
  // Attributes depend on the other answers, by the option index in both a new and an edited ad
  const answers = Object.fromEntries(categoryFields.map(option => [option.id,
    option === deviceTopic && draft.postingTopic ? draft.postingTopic
      : option.options.length ? selectedIndex(option) : fieldValues[option.id] ?? ""]));
  const { options: eligibleOptions, fields: attributes } = attributeOptions(data.category, categoryFields, answers, variant);
  const fields = relevantFields(data.category, supportedEditorFields(data.category, eligibleOptions), fieldValues);
  const fieldOptions = rentalRule && transaction && !propertyRental
    ? fields.filter(option => option.id !== RENT_PERIOD_FIELD) : fields;
  // A topic chosen together with the category is not asked again
  const topicField = deviceTopic && fieldOptions.find(option => option.id === deviceTopic.id);
  const topicText = topicField ? "" : topicLine(data.category, draft.postingTopic);
  const callField = fieldOptions.find(option => editorKey(data.category, option) === "call_schedule");
  const periodField = !isLost ? fieldOptions.find(option => editorKey(data.category, option) === "salary_period") : undefined;
  const checked = (option: ListingFieldOption) => ["1", "true", "on", "yes"].includes((fieldValues[option.id] ?? "").trim().toLowerCase());
  const operatorField = mobileNumberCategory ? fieldOptions.find(option => option.id === MOBILE_OPERATOR_FIELD) : undefined;
  const operatorName = operatorField?.options.find(option => option.index === selectedIndex(operatorField))?.value;
  const listingTitle = generatedCover ? [generatedNumberText, generatedNumberText && operatorName].filter(Boolean).join(" · ") : data.title;
  const editorFieldOptions = fieldOptions.filter(option => option !== periodField && option !== topicField && !(mobileNumberCategory && option.id === MOBILE_NUMBER_FIELD));
  const requiredMobileOptions = shortMobileForm ? editorFieldOptions.filter(option => option.required || option.id === MOBILE_OPERATOR_FIELD) : [];
  const optionalMobileOptions = shortMobileForm ? editorFieldOptions.filter(option => !requiredMobileOptions.includes(option)) : [];

  function valueForField(option: ListingFieldOption) {
    if (mobileNumberCategory && option.id === MOBILE_NUMBER_FIELD) return generatedNumberText;
    if (binaryAttribute(option)) return binaryValue(option, fieldValues[option.id]);
    if (option.type === "checkbox" && (editorKey(data.category, option) === "deed" || option.code === "condition")) return fieldValues[option.id] || "";
    if (option.type === "checkbox") return checked(option) ? "1" : "";
    if (option === topicField) return draft.postingTopic ?? "";
    if (option.options.length) return selectedIndex(option);
    const value = (fieldValues[option.id] ?? "").trim();
    const attribute = attributes.get(option.id);
    if (attribute && value) return attributeValue(attribute, value).value ?? value;
    return numericAttribute(option) || editorKey(data.category, option) === "delivery_fee" ? value.replace(",", ".") : value;
  }
  const periodValue = periodField && valueForField(periodField);
  const periodLabel = salaryLabel(periodField?.options.find(item => item.index === periodValue)?.value ?? periodValue);
  return {
    draft, variant, typeConfig, isLost, priceLabel, plateCategory, mobileNumberCategory, shortMobileForm,
    generatedCover, validPlate, mobileNumber, generatedNumberText, fieldOptions, callField, periodField,
    delivery, selectedIndex, propertyRental, checked, operatorField, listingTitle, editorFieldOptions,
    requiredMobileOptions, optionalMobileOptions, valueForField, periodLabel, topicText, attributes,
    attributeError: attributeProblem(fieldOptions, attributes, fieldValues),
  };
}

export type ListingEditorValues = ReturnType<typeof listingEditorValues>;

function listingDescription({ draft, shortMobileForm, topicText }: ListingEditorValues) {
  const text = draft.data.description;
  const body = shortMobileForm && !text.trim() ? "Mobil nömrə satılır." : text;
  return withAttributes(body, draft.attributeLines) + deliveryLine(draft.deliveryNote) + topicText;
}

export function listingPayload(editor: ListingEditorValues, {
  initialListing, images, traceId, normalizedPrice, reward, videoValue,
}: {
  initialListing?: Pick<EditableListing, "video">;
  images: string[];
  traceId: string;
  normalizedPrice: string;
  reward?: string;
  videoValue: VideoValue;
}) {
  const { draft, variant, listingTitle, fieldOptions, valueForField, isLost } = editor;
  const position = editor.generatedCover ? 1 : videoIndex(images.length, videoValue.position);
  const videoChanged = !initialListing?.video || initialListing.video.id !== videoValue.video?.id ||
    savedVideoPosition(initialListing.video) !== position;
  const { data, subway, coordinates, rewardEnabled } = draft;
  // Every input of the category: a select sends its option index, a ticked checkbox "1", empty inputs are left out
  const fields = fieldOptions.flatMap(option => {
    const value = valueForField(option);
    return value ? [{ field_id: option.id, value }] : [];
  });
  return {
    category_id: Number(data.category),
    city_id: Number(data.city),
    subway_id: data.city === "1" && subway ? Number(subway) : null,
    ownership_id: data.store && data.store !== "personal" ? Number(data.store) : null,
    description: listingDescription(editor),
    price: Number(normalizedPrice),
    // Address and map are optional
    address: data.address.trim() || null,
    ...(coordinates ? { latitude: Number(coordinates.latitude.toFixed(7)), longitude: Number(coordinates.longitude.toFixed(7)) } : {}),
    title_product: listingTitle,
    trace_id: traceId,
    images,
    fields,
    ...(videoValue.video && videoChanged ? {
      video_id: videoValue.video.id, video_position: position, video_autoplay: position === 0,
    } : {}),
    ...(initialListing && videoValue.removed && !videoValue.video ? { video_remove: true } : {}),
    ...(!initialListing ? { apply_type: "none", apply_value: null, ad_type: variant } : {}),
    ...(isLost ? {
      lost_at: data.lostAt,
      estimated_at: data.approximateAt || null,
      reward_enabled: rewardEnabled,
      ...(rewardEnabled ? { reward_amount: Number(reward) } : {}),
    } : {}),
  };
}

export function listingPreview(editor: ListingEditorValues, {
  photos, categoryLabel, cityLabel, stations, videoValue, contactPhone, ownerLogo, accountName, selectedStore, salaryNegotiable,
}: {
  photos: { url: string }[];
  categoryLabel: string;
  cityLabel: string;
  stations: Place[];
  videoValue: VideoValue;
  contactPhone: string;
  ownerLogo?: string | null;
  accountName: string;
  selectedStore?: { id: number; title: string };
  salaryNegotiable?: boolean;
}): Listing {
  const previewCategoryPath = normalizeCatalogTitle(categoryLabel).split(/\s+\/\s+/).map(part => part.trim()).filter(Boolean);
  const { draft, variant, listingTitle, validPlate, mobileNumber, editorFieldOptions, valueForField,
    periodLabel, isLost, callField } = editor;
  const { data, rewardEnabled, subway, fieldValues, coordinates } = draft;
  const image = photos[0]?.url;
  const frame = editor.generatedCover ? undefined : videoValue.frame;
  const videoUrl = videoValue.pending?.url ?? videoValue.video?.url;
  return {
    id: "0", slug: "draft", title: listingTitle || "Elanın adı", adType: variant,
    price: isLost ? lostRewardLabel(rewardEnabled, data.reward)
      : isJobCategory(data.category) ? salaryPreview(data.price, periodLabel, salaryNegotiable === true)
      : previewPrice(data.price),
    rewardEnabled: isLost && rewardEnabled, category: previewCategoryPath.at(-1) ?? "", previewCategoryPath, age: "",
    location: cityLabel,
    subway: data.city === "1" ? stations.find(item => String(item.id) === subway)?.title : undefined,
    callSchedule: callField ? scheduleValue(fieldValues[callField.id] ?? "") : undefined,
    video: videoUrl ? {
      ...(!editor.generatedCover && videoValue.position !== undefined ? { position: videoIndex(photos.length, videoValue.position) } : {}),
      url: videoUrl,
      ...(frame ? { posterUrl: frame.url, posterTime: frame.time }
        : { posterUrl: videoValue.video?.poster_url || (videoValue.pending ? "" : image || "") }),
      previewUrl: videoValue.video?.preview_url || videoUrl,
      autoplay: !editor.generatedCover && videoValue.position === 0 && Boolean(videoValue.pending || videoValue.video?.preview_url),
    } : undefined,
    image: image || "", images: photos.map(photo => photo.url),
    registrationPlate: validPlate ?? undefined, mobileNumber, description: listingDescription(editor),
    address: data.address, ...coordinates, phone: contactPhone,
    seller: accountName ? { id: 0, name: accountName, image: ownerLogo || undefined, href: "#" } : undefined,
    business: selectedStore ? { id: selectedStore.id, name: selectedStore.title } : undefined,
    specs: editorFieldOptions.flatMap(option => {
      const value = valueForField(option);
      if (!value || option.code === "contact_number" || editorKey(data.category, option) === "call_schedule") return [];
      if ([74, 79, 143].includes(option.id) && value === data.address) return [];
      const flag = binaryAttribute(option);
      if (flag) return [{ label: flag.label, value: value === "1" ? flag.yes : flag.no }];
      const text = option.options.find(item => item.index === value)?.value ??
        (option.type === "checkbox" ? value === "1" ? "Bəli" : "Xeyr" : value);
      return [{ label: option.title, value: option.id === 154 && value === "free" ? "Ödənişsiz" : String(text) }];
    }),
  };
}
