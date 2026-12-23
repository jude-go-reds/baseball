"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  DEFAULT_STYLE,
  STYLE_LABELS,
  type Style,
  canUseStyle,
  isSideways,
  isSignedByDefault,
  styleGroups,
} from "@/lib/cards/templates/styles";
import { cardSignatures, cardStyles } from "@/lib/cardStyles";
import {
  getFavoriteStyle,
  setFavoriteStyle,
  subscribeFavoriteStyles,
} from "@/lib/favorites";
import { useIsMounted } from "@/lib/hooks/useIsMounted";
import { AddToCollection } from "./AddToCollection";
import { FavoriteButton } from "./FavoriteButton";
import { FlipCard, cardFrame } from "./FlipCard";

type Props = {
  playerId: string;
  playerName: string;
  isAllStar: boolean;
  /** The design named in the link, which wins over the remembered one. */
  linkStyle: Style | null;
  /** Same, for whether the card is signed. */
  linkSignature: boolean | null;
};

const BUTTON =
  "rounded-md border border-gray-300 px-4 py-2 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900";

export function CardViewer({ playerId, playerName, isAllStar, linkStyle, linkSignature }: Props) {
  const remembered = useSyncExternalStore(
    cardStyles.subscribe,
    () => cardStyles.get(playerId),
    () => undefined,
  );
  const favorite = useSyncExternalStore(
    subscribeFavoriteStyles,
    () => getFavoriteStyle(playerId),
    () => undefined,
  );
  const rememberedSignature = useSyncExternalStore(
    cardSignatures.subscribe,
    () => cardSignatures.get(playerId),
    () => undefined,
  );
  // The remembered design is only known in the browser. Until then, leave the
  // card's place empty instead of showing a design that's about to change.
  const mounted = useIsMounted();
  const saved = [remembered, favorite].find((s) => s && canUseStyle(s, isAllStar));
  const style = linkStyle ?? (mounted ? (saved ?? DEFAULT_STYLE) : null);

  // Undefined until someone chooses, so each design keeps its usual look.
  const chosenSignature = linkSignature ?? rememberedSignature;
  const signed = chosenSignature ?? isSignedByDefault(style ?? DEFAULT_STYLE);

  function link(next: Style, signature: boolean | undefined): string {
    const query = `style=${next}`;
    return signature === undefined
      ? query
      : `${query}&signature=${signature ? "on" : "off"}`;
  }

  function pick(next: Style) {
    cardStyles.set(playerId, next);
    setFavoriteStyle(playerId, next);
  }

  return (
    <>
      {style ? (
        // Keyed so a new design starts on its front.
        <FlipCard
          key={style}
          playerId={playerId}
          playerName={playerName}
          style={style}
          signature={chosenSignature}
          sideways={isSideways(style)}
        />
      ) : (
        <div
          aria-hidden
          style={cardFrame(false)}
          className="rounded-2xl bg-gray-100 dark:bg-gray-900"
        />
      )}

      <p className="text-xs text-gray-500 dark:text-gray-400">
        Click the card to flip
      </p>

      <Link
        href={`/card/${playerId}?${link(style ?? DEFAULT_STYLE, !signed)}`}
        scroll={false}
        prefetch={false}
        replace
        role="switch"
        aria-checked={signed}
        onClick={() => cardSignatures.set(playerId, !signed)}
        className="flex items-center gap-3 text-sm"
      >
        <span className="font-medium">Signature</span>
        <span
          aria-hidden
          className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${
            signed ? "justify-end bg-black dark:bg-white" : "bg-gray-300 dark:bg-gray-700"
          }`}
        >
          <span className="h-5 w-5 rounded-full bg-white dark:bg-black" />
        </span>
      </Link>

      <div className="flex w-full max-w-2xl flex-col gap-4 text-sm">
        {styleGroups(isAllStar).map((group) => (
          <section key={group.label} className="flex flex-col items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {group.allStar ? `★ ${group.label} ★` : group.label}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {group.styles.map((s) => (
                <Link
                  key={s}
                  href={`/card/${playerId}?${link(s, chosenSignature)}`}
                  scroll={false}
                  prefetch={false}
                  onClick={() => pick(s)}
                  aria-current={s === style ? "true" : undefined}
                  className={`rounded-md border px-3 py-1.5 transition ${
                    s === style
                      ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                      : group.allStar
                        ? "border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
                        : "border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900"
                  }`}
                >
                  {STYLE_LABELS[s]}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
        <FavoriteButton id={playerId} style={style ?? DEFAULT_STYLE} />
        <AddToCollection playerId={playerId} />
        <Link href={`/compare?a=${playerId}`} className={BUTTON}>
          Compare with&hellip;
        </Link>
        {(["front", "back"] as const).map((side) => (
          <a
            key={side}
            href={`/api/card/${playerId}?${link(style ?? DEFAULT_STYLE, chosenSignature)}&side=${side}`}
            download={`${playerId}-${style ?? DEFAULT_STYLE}-${side}.png`}
            className={BUTTON}
          >
            Download {side}
          </a>
        ))}
      </div>
    </>
  );
}
