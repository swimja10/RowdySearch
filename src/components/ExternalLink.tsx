import { type ReactNode } from "react";

type ExternalLinkProps = {
  href: string;
  children: ReactNode;
};

// rel="noreferrer" keeps the other site from being told which page the click came from.
export function ExternalLink({ href, children }: ExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-orange-400 hover:text-orange-300 active:text-orange-200 hover:underline">
      {children} ↗
    </a>
  );
}
