/**
 * Parser for the small Markdown subset policy pages use. Kept to plain data
 * (no HTML strings) so rendering can never inject markup.
 */

export type Inline = { type: "text"; text: string } | { type: "bold"; text: string } | { type: "link"; text: string; href: string };

export type Block =
  | { type: "h2"; text: Inline[] }
  | { type: "h3"; text: Inline[] }
  | { type: "p"; text: Inline[] }
  | { type: "ul"; items: Inline[][] }
  | { type: "ol"; items: Inline[][] };

/** Only same-site paths, https, mailto and tel links survive; anything else becomes text. */
export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^\/(?!\/)/.test(h)) return h;
  if (/^https:\/\/[^\s]+$/i.test(h)) return h;
  if (/^mailto:[^\s]+$/i.test(h) || /^tel:\+?[\d\s-]+$/i.test(h)) return h;
  return null;
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ type: "bold", text: m[1] });
    else {
      const href = safeHref(m[3]);
      out.push(href ? { type: "link", text: m[2], href } : { type: "text", text: m[2] });
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

export function parsePolicyText(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { type: "ul" | "ol"; items: Inline[][] } | null = null;

  const flush = () => {
    if (paragraph.length) blocks.push({ type: "p", text: parseInline(paragraph.join(" ")) });
    paragraph = [];
    if (list) blocks.push(list);
    list = null;
  };

  for (const raw of source.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const heading = /^(#{2,3})\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      blocks.push({ type: heading[1].length === 2 ? "h2" : "h3", text: parseInline(heading[2]) });
      continue;
    }
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || numbered) {
      const type = bullet ? "ul" : "ol";
      if (paragraph.length) {
        blocks.push({ type: "p", text: parseInline(paragraph.join(" ")) });
        paragraph = [];
      }
      if (!list || list.type !== type) {
        if (list) blocks.push(list);
        list = { type, items: [] };
      }
      list.items.push(parseInline((bullet ?? numbered)![1]));
      continue;
    }
    if (list) {
      blocks.push(list);
      list = null;
    }
    paragraph.push(line);
  }
  flush();
  return blocks;
}

/** Fills {{deliveryArea}} and {{contact}} from store settings. */
export function fillPolicyTokens(
  body: string,
  values: { deliveryArea: string; contactEmail: string | null; contactPhone: string | null },
): string {
  const contactParts = [
    values.contactPhone ? `[${values.contactPhone}](tel:${values.contactPhone.replace(/\s/g, "")})` : null,
    values.contactEmail ? `[${values.contactEmail}](mailto:${values.contactEmail})` : null,
  ].filter(Boolean);
  const contact = contactParts.length ? contactParts.join(" or ") : "[our contact page](/contact)";
  return body.replaceAll("{{deliveryArea}}", values.deliveryArea).replaceAll("{{contact}}", contact);
}
