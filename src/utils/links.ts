// Every link from RowdySearch to another website.

// The id the Chrome Web Store gave RowdySearch.
const EXTENSION_ID = "geiimkdngembhenfhcnbmlfgbclheoek";

// RowdySearch's Chrome Web Store page, as the store's own Share button gives it out.
export const STORE_LINK = `https://chromewebstore.google.com/detail/${EXTENSION_ID}?utm_source=item-share-cb`;

export const STORE_REVIEWS_LINK = `https://chromewebstore.google.com/detail/rowdysearch/${EXTENSION_ID}/reviews`;

export function syllabusLink(syllabusCode: string): string {
  return `https://utsa.simplesyllabus.com/en-US/doc/${syllabusCode}`;
}

export function rmpLink(rmpId: number): string {
  return `https://www.ratemyprofessors.com/professor/${rmpId}`;
}
