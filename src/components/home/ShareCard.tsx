import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "../Button.tsx";
import { copyText } from "../../utils/clipboard.ts";
import { STORE_LINK } from "../../utils/links.ts";
import {
  MORE_ICON,
  SHARE_MESSAGE,
  SHARE_TARGETS,
  SHARE_TEXT,
  SHARE_TITLE,
  type Icon,
  type ShareTarget,
} from "./shareTargets.ts";

// How long the "Message copied" line and the button's "Copied!" label stay, in milliseconds.
const STATUS_MESSAGE_MS = 4000;
const COPIED_LABEL_MS = 2000;

// Chrome on Windows, macOS, and ChromeOS has a system share menu (with apps like Messages and
// Mail). Chrome on Linux doesn't, so the More button is left out there.
const HAS_SHARE_MENU = "share" in navigator;

// Each share button takes a fifth of the row, so five show at a time. "group" lets the round icon
// inside (ShareIcon, with its "group-hover:" classes) react to the mouse being over the whole
// button.
const SHARE_BUTTON_STYLE =
  "group flex shrink-0 basis-1/5 snap-start flex-col items-center gap-1 text-xs text-zinc-300 outline-none";

export function ShareCard() {
  const [message, setMessage] = useState("");

  // The timer that will clear the message. A new message stops it, so that it gets its full time.
  const clearTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function showMessage(text: string) {
    setMessage(text);
    clearTimeout(clearTimer.current);
    clearTimer.current = setTimeout(() => setMessage(""), STATUS_MESSAGE_MS);
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-zinc-800 p-4">
      <div className="flex flex-col">
        <h2 className="font-semibold">Share RowdySearch</h2>
        <p className="text-sm text-zinc-400">Know someone picking classes? Send it their way.</p>
      </div>

      <ScrollingRow>
        {SHARE_TARGETS.map((target) => (
          <ShareLink key={target.name} target={target} onMessage={showMessage} />
        ))}
        {HAS_SHARE_MENU && (
          <button type="button" onClick={openShareMenu} className={SHARE_BUTTON_STYLE}>
            <ShareIcon icon={MORE_ICON}>More</ShareIcon>
          </button>
        )}
      </ScrollingRow>
      {message !== "" && (
        <p role="status" className="text-xs text-zinc-400">
          {message}
        </p>
      )}

      <CopyLink />
    </section>
  );
}

type ScrollingRowProps = {
  children: ReactNode;
};

// A row that scrolls sideways a page at a time. Hovering over it shows arrows to the other pages.
// In its classes, snap-x and snap-mandatory make it always stop lined up with a button (each one
// is a snap-start), and [scrollbar-width:none] is plain CSS that hides the scrollbar.
function ScrollingRow({ children }: ScrollingRowProps) {
  // Once the row has been drawn, rowRef.current is its real <div>, to measure and to scroll.
  const rowRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });

  function updateArrows() {
    const row = rowRef.current!;
    // scrollLeft is how far the row has scrolled, clientWidth is the part you can see, and
    // scrollWidth is the whole row. The 1s are there because scroll positions can land a fraction
    // of a pixel short of the end.
    const canScrollBack = row.scrollLeft > 1;
    const canScrollForward = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    setCanScroll({ back: canScrollBack, forward: canScrollForward });
  }

  // One page is the width you can see. direction is 1 for forward, -1 for back.
  function scrollPage(direction: 1 | -1) {
    const row = rowRef.current!;
    row.scrollBy({ left: direction * row.clientWidth, behavior: "smooth" });
  }

  // Once, right after the first draw, when the row has a width to measure. After that, scrolling
  // the row (onScroll below) keeps the arrows up to date.
  useEffect(updateArrows, []);

  return (
    <div className="group/row relative">
      <div
        ref={rowRef}
        onScroll={updateArrows}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
        {children}
      </div>
      {canScroll.back && (
        <RowArrow label="Fewer share options" side="left" onClick={() => scrollPage(-1)}>
          ‹
        </RowArrow>
      )}
      {canScroll.forward && (
        <RowArrow label="More share options" side="right" onClick={() => scrollPage(1)}>
          ›
        </RowArrow>
      )}
    </div>
  );
}

type RowArrowProps = {
  label: string;
  side: "left" | "right";
  onClick: () => void;
  children: ReactNode;
};

// Hangs over the edge of the row (-left-3 or -right-3), lined up with the round icons: top-[22px]
// is the middle of an icon, which is 44px tall (size-11). pb-0.5 nudges the arrow character up,
// so it looks centered in its circle. It is invisible until the mouse is over the row. The row's
// wrapper is marked "group/row", and "group-hover/row:" reacts to that wrapper.
function RowArrow({ label, side, onClick, children }: RowArrowProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`absolute top-[22px] flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-zinc-600 pb-0.5 text-xl leading-none text-zinc-100 opacity-0 shadow-lg transition hover:bg-zinc-500 active:bg-zinc-400 focus-visible:opacity-100 group-hover/row:opacity-100 ${side === "left" ? "-left-3" : "-right-3"}`}>
      {children}
    </button>
  );
}

type ShareLinkProps = {
  target: ShareTarget;
  onMessage: (message: string) => void;
};

function ShareLink({ target, onMessage }: ShareLinkProps) {
  // The copy starts as the click happens, before the browser follows the link and opens the app
  // to paste in.
  async function copyMessage() {
    const copied = await copyText(SHARE_TEXT);
    if (copied) {
      onMessage(`Message copied. Paste it in ${target.name}.`);
    } else {
      onMessage(`Copy the link below and paste it in ${target.name}.`);
    }
  }

  return (
    <a
      href={target.link}
      target="_blank"
      rel="noreferrer"
      onClick={target.copiesMessage ? copyMessage : undefined}
      className={SHARE_BUTTON_STYLE}>
      <ShareIcon icon={target.icon}>{target.name}</ShareIcon>
    </a>
  );
}

type ShareIconProps = {
  icon: Icon;
  children: ReactNode;
};

function ShareIcon({ icon, children }: ShareIconProps) {
  return (
    <>
      <span className="flex size-11 items-center justify-center rounded-full bg-zinc-900 transition-colors group-hover:bg-zinc-700 group-active:bg-zinc-600 group-focus-visible:ring-2 group-focus-visible:ring-orange-500">
        <svg viewBox="0 0 24 24" className="size-5" fill={icon.color} aria-hidden="true">
          <path d={icon.path} />
        </svg>
      </span>
      {children}
    </>
  );
}

async function openShareMenu() {
  try {
    await navigator.share({ title: SHARE_TITLE, text: SHARE_MESSAGE, url: STORE_LINK });
  } catch {
    // Closing the menu without picking an app counts as an error. There's nothing to do about it.
  }
}

function CopyLink() {
  const [isCopied, setIsCopied] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);

  async function copyLink() {
    if (await copyText(STORE_LINK)) {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), COPIED_LABEL_MS);
    } else {
      // The website the sidebar sits on blocks both ways of copying (see clipboard.ts), so leave
      // the link selected for Ctrl+C.
      linkRef.current!.select();
    }
  }

  return (
    <div className="flex gap-2">
      <input
        ref={linkRef}
        readOnly
        value={STORE_LINK}
        aria-label="RowdySearch's link"
        onFocus={(event) => event.target.select()}
        className="min-w-0 flex-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-sm text-zinc-400 outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      />
      <Button className="min-w-24 shrink-0 text-sm" onClick={copyLink}>
        {isCopied ? "Copied!" : "Copy link"}
      </Button>
    </div>
  );
}
