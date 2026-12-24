// Infer only well-defined product families. A series name alone can also
// describe a toy, a film or merchandise, so require the right catalogue scope.
export const fictionPattern = /\b(?:bedii edebiyyat|roman(?:lar|i)?|hekayeler|poeziya|harry potter|harri potter|uzuklerin hokmdari|sherlock holmes|serlok holms)\b/;
const referenceBook = /\b(?:derslik\w*|dersliyi|test|luget\w*|ensiklopediya\w*|boyama|tehlil\w*)\b/;
const sportsShoe = /\b(?:kros{1,2}ovka\w*|sneakers?|(?:qacis|basketbol|tennis) ayaqqabi\w*|nike (?:air (?:max|force|jordan)|pegasus)|adidas (?:ultraboost|samba|superstar)|asics gel)\b/;
const shoeAccessories = /\b(?:bagciq\w*|ipleri|altliq\w*|krem\w*|qutu\w*|temizle\w*|temir\w*|corab\w*)\b/;

const families = [
  {
    query: /\bbedii edebiyyat\b/,
    categories: [133],
    includes: fictionPattern,
    excludes: referenceBook,
  },
  {
    query: /\b(?:idman ayaqqabi(?:si|lar|lari)?|krossovka|sneakers?)\b/,
    categories: [111, 43, 47, 138],
    includes: sportsShoe,
    excludes: shoeAccessories,
  },
];

export function productConcept(query: string) {
  const family = families.find(entry => entry.query.test(query));
  if (!family) return;
  const qualifiers = query.replace(family.query, "").split(" ").filter(Boolean);
  return (category: number, title: string[]) => {
    if (!family.categories.includes(category) || !qualifiers.every(word => title.includes(word))) return false;
    const text = title.join(" ");
    return family.includes.test(text) && !family.excludes.test(text);
  };
}
