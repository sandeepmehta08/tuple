import { ogForPath } from "@/lib/og";
export { OG_SIZE as size, OG_CONTENT_TYPE as contentType } from "@/lib/og";

export const alt = "Chat with your SQL database in plain English with Tuple";

export default function Image() {
  return ogForPath("/chat-with-sql");
}
