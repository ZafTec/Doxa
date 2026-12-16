import Link from "next/link";
import { parsePolicyText, type Inline } from "@/lib/util/policy-text";
import { textLinkClassName } from "@/app/components/ui/text-link";

function InlineText({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, i) => {
        if (part.type === "bold") return <strong key={i} className="font-medium text-foreground">{part.text}</strong>;
        if (part.type === "link") {
          const className = "text-foreground " + textLinkClassName;
          return part.href.startsWith("/") ? (
            <Link key={i} href={part.href} className={className}>
              {part.text}
            </Link>
          ) : (
            <a key={i} href={part.href} className={className} rel="noopener noreferrer">
              {part.text}
            </a>
          );
        }
        return <span key={i}>{part.text}</span>;
      })}
    </>
  );
}

/** Renders policy Markdown (see lib/util/policy-text.ts) in the info page style. */
export function PolicyBody({ source }: { source: string }) {
  const blocks = parsePolicyText(source);
  return (
    <div className="space-y-4 text-sm leading-[1.65] text-muted-foreground">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "h2":
            return (
              <h2 key={i} className="pt-6 text-sm font-medium text-foreground first:pt-0">
                <InlineText parts={block.text} />
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} className="pt-2 text-sm font-medium text-foreground">
                <InlineText parts={block.text} />
              </h3>
            );
          case "ul":
          case "ol": {
            const List = block.type;
            return (
              <List key={i} className={(block.type === "ul" ? "list-disc" : "list-decimal") + " space-y-1.5 pl-5"}>
                {block.items.map((item, j) => (
                  <li key={j}>
                    <InlineText parts={item} />
                  </li>
                ))}
              </List>
            );
          }
          default:
            return (
              <p key={i}>
                <InlineText parts={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}
