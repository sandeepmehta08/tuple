import type { Author } from "./types";

export const authors = {
  "sandeep-mehta": {
    name: "Sandeep Mehta",
    url: "/",
    sameAs: [],
    jobTitle: "Maintainer of this version",
  },
} satisfies Record<string, Author>;

export type AuthorId = keyof typeof authors;

export function getAuthor(id: string | undefined): Author {
  return (authors as Record<string, Author>)[id ?? ""] ?? authors["sandeep-mehta"];
}
