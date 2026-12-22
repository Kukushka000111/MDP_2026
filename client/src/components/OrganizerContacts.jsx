import { buildContactLinks } from "../utils";
import { IconExternalLink } from "./Icons";

export default function OrganizerContacts({ event }) {
  const links = buildContactLinks(event);

  if (links.length === 0) {
    return <p className="text-sm text-muted">Контакты не указаны</p>;
  }

  return (
    <ul className="flex flex-wrap gap-2 text-sm">
      {links.map((link) => (
        <li key={`${link.kind}-${link.label}`}>
          {link.href ? (
            <a
              href={link.href}
              target={link.kind === "phone" ? undefined : "_blank"}
              rel={link.kind === "phone" ? undefined : "noopener noreferrer"}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-terracotta-border hover:bg-terracotta-soft hover:text-terracotta dark:border-[#2F2F2B] dark:bg-[#232320] dark:text-[#E7E5E0] dark:hover:border-orange-500/60 dark:hover:text-orange-300"
            >
              <span>{link.label}</span>
              {link.kind !== "phone" && <IconExternalLink className="h-3.5 w-3.5 text-zinc-400" />}
            </a>
          ) : (
            <span className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {link.label}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
