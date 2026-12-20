"use client";

import React from "react";
import Image from "next/image";
import type {
  LandingSectionStyles,
  LandingFieldStyle,
  FieldPosition,
} from "../../lib/landing-types";

export type BannerSectionProps = {
  title?: string;
  subtitle?: string;
  subtitle2?: string;
  subtitle3?: string;
  backgroundImage?: string | null;
  image?: string | null; // compat legacy
  styles?: LandingSectionStyles;
  fieldStyles?: Record<string, LandingFieldStyle>;
  fieldPositions?: Record<string, { desktop?: FieldPosition; mobile?: FieldPosition }>;
};

export default function BannerSection({
  title,
  subtitle,
  subtitle2,
  subtitle3,
  backgroundImage,
  image,
  styles,
  fieldStyles,
  fieldPositions,
}: BannerSectionProps) {
  const bg = styles?.backgroundColor;
  const color = styles?.textColor;
  const paddingTop = styles?.paddingTop || "1rem";
  const paddingBottom = styles?.paddingBottom || "1rem";
  const borderRadius = styles?.borderRadius || "1rem";

  const finalBackgroundImage = backgroundImage || image || null;

  // ── Helper para obtener posicionamiento según device ────────────────────
  const getPositioningStyle = (fieldName: string, isDesktop: boolean): React.CSSProperties => {
    if (!fieldPositions?.[fieldName]) return {};

    const position = isDesktop
      ? fieldPositions[fieldName].desktop
      : fieldPositions[fieldName].mobile;

    if (!position) return {};

    return {
      ...(position.left !== undefined && { left: `${position.left}px` }),
      ...(position.top !== undefined && { top: `${position.top}px` }),
      ...(position.width !== undefined && { width: `${position.width}px` }),
      ...(position.height !== undefined && { height: `${position.height}px` }),
      ...(position.zIndex !== undefined && { zIndex: position.zIndex }),
    };
  };

  return (
    <section
      style={{
        ...(bg ? { backgroundColor: bg } : {}),
        ...(color ? { color } : {}),
        paddingTop,
        paddingBottom,
      }}
      className="py-20 overflow-hidden m-0"
    >
      <div
        className="overflow-hidden bg-slate-900/40 flex flex-col justify-center items-center relative"
        style={{ borderRadius, minHeight: "240px" }}
      >
        {finalBackgroundImage && (
          <div className="w-full aspect-[7/3] min-h-[220px] relative">
            <Image
              src={finalBackgroundImage}
              alt={title || "Banner"}
              fill
              sizes="100vw"
              className="object-cover"
              style={{ borderRadius }}
            />
          </div>
        )}
        <div className="absolute left-0 right-0 top-0 bottom-0 flex flex-col justify-center items-center px-6 py-6 md:px-10 md:py-8 max-w-3xl w-full h-full pointer-events-none">
          {title && (
            <h2
              className="font-bold mb-1 drop-shadow-lg"
              style={{
                ...(fieldStyles?.title || {}),
                ...getPositioningStyle("title", true),
                ...(fieldPositions?.title ? { position: "absolute" } : {}),
              }}
            >
              {title}
            </h2>
          )}
          {subtitle && (
            <p
              className="opacity-90 drop-shadow"
              style={{
                ...(fieldStyles?.subtitle || {}),
                ...getPositioningStyle("subtitle", true),
                ...(fieldPositions?.subtitle ? { position: "absolute" } : {}),
              }}
            >
              {subtitle}
            </p>
          )}
          {subtitle2 && (
            <p
              className="opacity-90 drop-shadow"
              style={{
                ...(fieldStyles?.subtitle2 || {}),
                ...getPositioningStyle("subtitle2", true),
                ...(fieldPositions?.subtitle2 ? { position: "absolute" } : {}),
              }}
            >
              {subtitle2}
            </p>
          )}
          {subtitle3 && (
            <p
              className="opacity-90 drop-shadow"
              style={{
                ...(fieldStyles?.subtitle3 || {}),
                ...getPositioningStyle("subtitle3", true),
                ...(fieldPositions?.subtitle3 ? { position: "absolute" } : {}),
              }}
            >
              {subtitle3}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
