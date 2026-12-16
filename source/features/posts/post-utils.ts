import { getPostAuthor, getPostCategory, postTags, type BlogPost } from "./api";
import { postDirectoryHref } from "./post-filter-url";

export function authorHref(post: BlogPost) {
  if (post.ownership?.title?.trim() && Number.isSafeInteger(post.ownership_id) && Number(post.ownership_id) > 0) {
    return "/ownerships/" + post.ownership_id;
  }
  const author = getPostAuthor(post);
  return author ? postDirectoryHref("", { author: [author] }) : undefined;
}

export function topicScore(post: BlogPost, other: BlogPost) {
  const category = getPostCategory(post).toLocaleLowerCase("az");
  const tags = new Set(postTags(post).map(tag => tag.toLocaleLowerCase("az")));
  const shared = postTags(other).filter(tag => tags.has(tag.toLocaleLowerCase("az")));
  return (category && category === getPostCategory(other).toLocaleLowerCase("az") ? 2 : 0) + shared.length;
}

export function relatedPosts(post: BlogPost, posts: BlogPost[]) {
  const seen = new Set([post.id]);
  return posts.flatMap(item => {
    if (seen.has(item.id) || (item.status && item.status !== "active")) return [];
    seen.add(item.id);
    return [{ item, score: topicScore(post, item), time: Date.parse(item.created_at ?? "") || 0 }];
  }).sort((a, b) => b.score - a.score || b.time - a.time)
    .slice(0, 2).map(({ item }) => item);
}
