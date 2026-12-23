"use client";

import { type CSSProperties, useState } from "react";

type Props = {
  playerId: string;
  playerName: string;
  style: string;
  /** Whether it's signed. Leave out for the design's usual look. */
  signature?: boolean;
  /** CSS width of the card; the height follows. */
  width?: string;
  /** The design is wider than it is tall. */
  sideways?: boolean;
};

/** The size a card takes up on its page. */
export function cardFrame(sideways: boolean, width?: string): CSSProperties {
  return {
    width: width ?? (sideways ? "min(92vw, 560px)" : "min(90vw, 400px)"),
    aspectRatio: sideways ? "1120 / 800" : "800 / 1120",
  };
}

export function FlipCard({
  playerId,
  playerName,
  style,
  signature,
  width,
  sideways = false,
}: Props) {
  const [flipped, setFlipped] = useState(false);
  const q = `?style=${style}`;
  const signed = signature === undefined ? "" : `&signature=${signature ? "on" : "off"}`;

  return (
    <div
      style={{
        perspective: "1500px",
        ...cardFrame(sideways, width),
      }}
    >
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? "Show card front" : "Show card back"}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
          transition: "transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)",
          transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          cursor: "pointer",
          background: "transparent",
          border: 0,
          padding: 0,
        }}
      >
        <Face
          src={`/api/card/${playerId}${q}&side=front${signed}`}
          alt={`${playerName} front`}
        />
        <Face
          src={`/api/card/${playerId}${q}&side=back`}
          alt={`${playerName} back`}
          back
        />
      </button>
    </div>
  );
}

function Face({ src, alt, back = false }: { src: string; alt: string; back?: boolean }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: back ? "rotateY(180deg)" : undefined,
        borderRadius: "16px",
        overflow: "hidden",
        boxShadow:
          "0 30px 60px -20px rgba(0,0,0,0.5), 0 18px 36px -18px rgba(0,0,0,0.4)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        style={{ width: "100%", height: "100%", display: "block" }}
        draggable={false}
      />
    </div>
  );
}
