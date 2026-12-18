import { getCatalogCategoryIcon } from "@/components/catalog-category-icons";
import { CatalogPhotoIcon } from "@/components/catalog-photo-icon";
import art from "./product-type-art.json";

type Atlas = Record<string, number>;
const photos: Record<string, number | string> = art.photos;
const appliances: Atlas = art.appliances;
const special: Atlas = art.special;
const details: Atlas = art.details;
const labels: Atlas = art.labels;
const variants: Atlas = art.variants;

function Tile({ file, cell, columns, rows }: { file: string; cell: number; columns: number; rows: number }) {
  const x = cell % columns;
  const y = Math.floor(cell / columns);
  return <span aria-hidden="true" data-type-icon={file + cell} style={{
    width: 52, height: 52, backgroundImage: `url(/img/catalog-photos/types/${file}.webp)`,
    backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${100 * x / (columns - 1)}% ${100 * y / (rows - 1)}%`,
  }} />;
}

// Use the native ID or label, never the item's position in a filtered list.
export function ProductTypeIcon({ category, value, label }: { category: number; value: string; label: string }) {
  if ([9, 37, 117].includes(category) && Object.hasOwn(appliances, value)) {
    return <Tile file="appliances" cell={appliances[value]} columns={6} rows={6} />;
  }
  if (Object.hasOwn(details, label)) return <Tile file="details" cell={details[label]} columns={6} rows={6} />;
  if (Object.hasOwn(special, label)) return <Tile file="special" cell={special[label]} columns={7} rows={6} />;
  const Icon = getCatalogCategoryIcon(category);
  const fallback = <Icon size={31} strokeWidth={1.6} />;
  if (Object.hasOwn(photos, label)) return <CatalogPhotoIcon categoryId={photos[label]} size={52} fallback={fallback} />;
  const group = category === 47 ? 19 : category === 48 ? 20 : category;
  const cell = variants[group + "-" + label] ?? labels[label];
  return Number.isInteger(cell) ? <Tile file="objects" cell={cell} columns={art.columns} rows={art.rows} /> : fallback;
}
