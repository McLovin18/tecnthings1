"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type {
  LandingSection,
  LandingSectionStyles,
  LandingFieldStyle,
} from "../lib/landing-types";

// Definición de props para cada sección
export type SectionComponentProps = {
  props?: any;
  styles?: LandingSectionStyles;
  fieldStyles?: Record<string, LandingFieldStyle>;
};

// Code-splitting: cada tipo de sección es un chunk separado.
// ssr sigue activo (default) para que el HTML llegue a GoogleBot;
// el JS de cada sección se descarga bajo demanda en el cliente.
export const sectionRegistry: Record<string, ComponentType<any>> = {
  hero: dynamic(() => import("./sections/HeroSection")),
  hero360: dynamic(() => import("./sections/Hero360Section")),
  plans: dynamic(() => import("./sections/PlansSection")),
  // heroGoogleReview: HeroGoogleReviewSection, // Eliminado de la landing
  googleComments: dynamic(() => import("./sections/GoogleCommentsSection")),
  banner: dynamic(() => import("./sections/BannerSection")),
  gallery: dynamic(() => import("./sections/GallerySection")),
  featuredProducts: dynamic(() => import("./sections/FeaturedProductsSection")),
  featuredCategories: dynamic(() => import("./sections/FeaturedCategoriesSection")),
};

export function SectionRenderer({ section }: { section: LandingSection }) {
  if (section.hidden) return null;

  const Component = sectionRegistry[section.type];
  if (!Component) {
    return (
      <section className="px-4 py-6 lg:px-6 m-0">
        <pre className="text-xs bg-slate-100 dark:bg-slate-800 p-4 rounded-xl overflow-auto">
          Sección desconocida: {section.type}
        </pre>
      </section>
    );
  }

  const { props = {}, styles, fieldStyles, fieldPositions } = section;
  let parsedProps = { ...props };

  if (section.type === "googleComments" && typeof props.comments === "string") {
    try {
      parsedProps.comments = JSON.parse(props.comments);
    } catch {
      parsedProps.comments = [];
    }
  }

  return (
    <>
      <Component {...parsedProps} styles={styles} fieldStyles={fieldStyles} fieldPositions={fieldPositions} />
    </>
  );
}
