import { plainArticle } from "@/features/posts/article-images";
import type { FilterConfig, FilterField } from "@/features/filters/search-filters";
import type { FilterValues } from "@/features/filters/filter-selection";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { getPostAuthor, getPostCategory, postTags, type BlogPost } from "./api";

const sortLabels = {
  newest: "Ən yenilər",
  oldest: "Ən köhnələr",
  popular: "Ən çox oxunanlar",
  unpopular: "Ən az oxunanlar",
};

export type PostQuery = Record<string, string | string[] | undefined>;
export type PostFacets = { author: string; postCategory: string };

function postFacets(post: BlogPost): PostFacets {
  return { author: getPostAuthor(post).trim(), postCategory: getPostCategory(post).trim() };
}

function buildConfig(rows: PostFacets[], hasViews: boolean): FilterConfig {
  const fields: FilterField[] = [];
  for (const key of ["postCategory", "author"] as const) {
    const options = [...new Set(rows.map(row => row[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "az"));
    if (!options.length) continue;
    const isAuthor = key === "author";
    const allOption = isAuthor ? "Bütün müəlliflər" : "Bütün kateqoriyalar";
    fields.push({
      key, label: isAuthor ? "Müəllif" : "Kateqoriya", icon: isAuthor ? "author" : "category",
      allOption, options: [allOption, ...options], multiple: true, searchable: options.length > 7, expandable: true,
    });
  }
  fields.push({
    key: "sort", label: "Çeşidlə", icon: "sort", valueLabels: sortLabels,
    options: hasViews ? Object.keys(sortLabels) : ["newest", "oldest"],
  });
  return { fields };
}

function readSelections(params: PostQuery, config: FilterConfig) {
  const selected: FilterValues = {};
  for (const field of config.fields) {
    const raw = params[field.key];
    const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const supported = [...new Set(list.filter(value => value !== field.allOption && field.options.includes(value)))];
    if (supported.length) selected[field.key] = field.multiple ? supported : supported.slice(0, 1);
  }
  return selected;
}

export function matchesPostFilters(row: PostFacets, values: FilterValues) {
  return (!values.author?.length || values.author.includes(row.author))
    && (!values.postCategory?.length || values.postCategory.includes(row.postCategory));
}

function sortPosts(a: BlogPost, b: BlogPost, sort?: string) {
  if (sort === "popular" || sort === "unpopular") {
    const views = (a.view_count ?? 0) - (b.view_count ?? 0);
    if (views) return sort === "popular" ? -views : views;
  }
  const first = Date.parse(a.created_at ?? "");
  const second = Date.parse(b.created_at ?? "");
  if (Number.isFinite(first) !== Number.isFinite(second)) return Number.isFinite(first) ? -1 : 1;
  const delta = first - second || a.id - b.id;
  return sort === "oldest" ? delta : -delta;
}

export function postDirectory(posts: BlogPost[], params: PostQuery) {
  const rows = posts.map(post => ({ post, facets: postFacets(post) }));
  const config = buildConfig(rows.map(row => row.facets), posts.some(post => Number.isFinite(post.view_count)));
  const selected = readSelections(params, config);
  const title = (Array.isArray(params.title) ? params.title[0] : params.title)?.trim().slice(0, 255) ?? "";
  const terms = normalizeCatalogText(title).split(" ").filter(Boolean);
  const searched = terms.length ? rows.filter(({ post, facets }) => {
    const text = normalizeCatalogText([post.title, post.short_description, plainArticle(post.description), facets.author, facets.postCategory, ...postTags(post)].join(" "));
    return terms.every(term => text.includes(term));
  }) : rows;
  const results = searched.filter(row => matchesPostFilters(row.facets, selected))
    .map(row => row.post).sort((a, b) => sortPosts(a, b, selected.sort?.[0]));
  return { config, selected, title, results, facets: searched.map(row => row.facets) };
}
