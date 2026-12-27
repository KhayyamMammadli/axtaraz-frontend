import { binaryAttribute, binaryValue, numericAttribute } from "./editor-attributes";
import { ScheduleEditor } from "@/features/ownerships/schedule-editor";
import { editorKey, scheduleValue } from "./listing-editor-fields";
import { salaryLabel, salaryPeriods } from "./listing-facts";
import { propertyDocuments } from "@/features/search/property-record";
import { RENT_PERIOD_FIELD, RENT_PERIODS } from "@/features/search/property-filter-fields";
import { CustomSelect } from "@/components/custom-select";
import type { ListingFieldOption } from "./edit-api";
import { isNumericFilterDraft } from "@/features/search/filter-number";
import type { ListingEditorValues } from "./listing-editor-draft";
import styles from "./create-listing.module.css";

const rentalPeriodOptions = Object.values<string>(RENT_PERIODS).map(value => ({ value, label: value }));

export function ListingCategoryField({ option, values, onChange, onScheduleChange }: {
  option: ListingFieldOption;
  values: ListingEditorValues;
  onChange: (value: string) => void;
  onScheduleChange: () => void;
}) {
  const { draft: { data, fieldValues }, propertyRental, periodLabel, checked, selectedIndex } = values;
  const id = `listing-field-${option.id}`;
  const mark = option.required && <em>*</em>;
  const key = editorKey(data.category, option);
  if (key === "call_schedule") {
    const schedule = scheduleValue(fieldValues[option.id] ?? "");
    if (!schedule) return <p className={styles.error}>Zəng qrafiki oxunmadı. <button type="button"
      onClick={() => onChange("")}>Qrafiki sıfırla</button></p>;
    return <div className={styles.full}>
      <strong>{option.title} {mark}</strong>
      <ScheduleEditor days={[1,2,3,4,5,6,7]} value={schedule} onChange={next => {
        onScheduleChange();
        onChange(Object.keys(next.days ?? {}).length || Object.keys(next.exceptions ?? {}).length ? JSON.stringify(next) : "");
      }}/>
    </div>;
  }
  if (!option.options.length && (key === "delivery_fee" || key === "warranty_months")) {
    const delivery = key === "delivery_fee";
    return <label>{delivery ? "Çatdırılma haqqı (₼)" : "Zəmanət müddəti (ay)"} {mark}
      <input id={id} type="text" required={option.required} inputMode={delivery ? "decimal" : "numeric"}
        placeholder={delivery ? "Pulsuzdursa, 0 yazın" : "Zəmanət yoxdursa, 0 yazın"}
        value={fieldValues[option.id] ?? ""} onChange={event => {
          if (isNumericFilterDraft(event.target.value, delivery ? "decimal" : "integer")) onChange(event.target.value);
        }}/>
    </label>;
  }
  if (!option.options.length && (key === "floor" || key === "building_floors")) {
    return <label>{option.title} {mark}
      <input id={id} type="text" required={option.required} inputMode="numeric" maxLength={3} pattern="[1-9][0-9]{0,2}"
        value={fieldValues[option.id] ?? ""} onChange={event => {
          if (isNumericFilterDraft(event.target.value, "integer")) onChange(event.target.value);
        }}/>
    </label>;
  }
  if (!option.options.length && (key === "salary_period" || key === "document_type" || key === "deed")) {
    const options = key === "deed"
      ? [{value: option.type === "checkbox" ? "1" : "Var", label: "Var"}, {value: option.type === "checkbox" ? "0" : "Yoxdur", label: "Yoxdur"}]
      : Object.values(key === "salary_period" ? salaryPeriods : propertyDocuments).map(value => ({ value, label: value }));
    return <div><label htmlFor={id}>{option.title} {mark}</label>
      <CustomSelect id={id} name={`field_${option.id}`} label={option.title} required={option.required}
        options={options} value={key === "salary_period" ? periodLabel ?? "" : fieldValues[option.id] ?? ""} onChange={onChange}/>
    </div>;
  }
  if (propertyRental && option.id === RENT_PERIOD_FIELD && !option.options.length) {
    const current = fieldValues[option.id] ?? "";
    const options = current && !rentalPeriodOptions.some(option => option.value === current)
      ? [...rentalPeriodOptions, { value: current, label: current }] : rentalPeriodOptions;
    return <div><label htmlFor={id}>{option.title} {mark}</label>
      <CustomSelect id={id} name={`field_${option.id}`} label={option.title} required={option.required}
        value={current} onChange={onChange} options={options} />
    </div>;
  }
  const flag = binaryAttribute(option);
  if (flag) {
    const options = [{ value: "1", label: flag.yes }, { value: "0", label: flag.no }];
    if (!option.required) options.unshift({ value: "", label: "Seçilməyib" });
    return <div><label htmlFor={id}>{flag.label} {mark}</label>
      <CustomSelect id={id} name={`field_${option.id}`} label={flag.label} required={option.required}
        options={options} value={binaryValue(option, fieldValues[option.id])} onChange={onChange}/>
    </div>;
  }
  const attribute = values.attributes.get(option.id);
  const format = numericAttribute(option)
    ?? (attribute && !attribute.input && !option.options.length ? attribute.integer ? "integer" : "decimal" : undefined);
  if (format) return <label>{option.title} {mark}
    <input id={id} type="text" required={option.required} inputMode={format === "decimal" ? "decimal" : "numeric"}
      placeholder={option.placeholder || option.title} value={fieldValues[option.id] ?? ""}
      onChange={event => {
        if (isNumericFilterDraft(event.target.value, format)) onChange(event.target.value);
      }}/>
  </label>;
  if (option.type === "checkbox") return <label className={styles.check}>
    <input id={id} type="checkbox" checked={checked(option)} onChange={event => onChange(event.target.checked ? "1" : key === "condition" ? "0" : "")}/>{option.title} {mark}
  </label>;
  if (option.options.length) return <div><label htmlFor={id}>{option.title} {mark}</label>
    <CustomSelect id={id} name={`field_${option.id}`} label={option.title} required={option.required}
      value={selectedIndex(option)} onChange={onChange}
      options={[...(option.required ? [] : [{ value: "", label: "Seçilməyib" }]), ...option.options.filter(item => !item.disabled || item.index === selectedIndex(option)).map(item => ({ value: item.index, label: key === "salary_period" ? salaryLabel(item.value) ?? item.value : item.value }))]}/>
  </div>;
  return <label>{option.title} {mark}<input id={id} required={option.required} maxLength={option.max && option.max > 0 ? option.max : undefined}
    placeholder={option.placeholder || `${option.title} daxil edin`} value={fieldValues[option.id] ?? ""} onChange={event => onChange(event.target.value)}/></label>;
}
