"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import { useUser } from "../context/UserContext";
import BottomBarPublic from "./BottomBarPublic";
import CartFloatingButton from "./CartFloatingButton";
import WhatsAppFloatingButton from "./WhatsAppFloatingButton";
import { SectionRenderer } from "../landing/sectionRegistry";
import type { LandingSection } from "../lib/landing-types";

// PlansSection solo se muestra al hacer click en el hero:
// se carga bajo demanda para no inflar el bundle inicial.
const PlansSection = dynamic(() => import("../landing/sections/PlansSection"), {
  ssr: false,
});

interface HomeClientProps {
  sections: LandingSection[];
  initialDestacados: any[];
}

export default function HomeClient({ sections, initialDestacados }: HomeClientProps) {
  const { isLogged } = useUser();
  const [showPlans, setShowPlans] = useState(false);
  const plansRef = useRef<HTMLDivElement>(null);
  const productosDestacados = initialDestacados;

  // Re-renderizar secciones con productos destacados actualizados
  const sectionsWithProducts = sections.map((section) => {
    if (section.type === "featuredProducts") {
      return {
        ...section,
        props: {
          ...(section.props || {}),
          products: productosDestacados,
        },
      };
    }
    return section;
  });

  const handleHero360Click = () => {
    setShowPlans(!showPlans);
    // Hacer scroll hacia PlansSection después de mostrar
    setTimeout(() => {
      if (plansRef.current) {
        const elementPosition = plansRef.current.getBoundingClientRect().top + window.scrollY;
        // Restar 120px para dejar espacio del navbar y un margen adicional
        const offsetPosition = elementPosition - 120;
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    }, 100);
  };

  // Actualizar el onPrimaryButtonClick en Hero360
  const hero360Section = sectionsWithProducts.find(s => s.id === "hero360-static");
  if (hero360Section) {
    hero360Section.props = {
      ...hero360Section.props,
      onPrimaryButtonClick: handleHero360Click,
    };
  }

  return (
    <>
      {/* Botón flotante de WhatsApp aún más arriba */}
      <WhatsAppFloatingButton />
      <CartFloatingButton />
      <div className="bg-white dark:bg-black text-slate-900 dark:text-white min-h-screen flex flex-col w-full">
        <main className="flex-1 w-full flex flex-col gap-0">
          {/* Todas las secciones incluyendo Hero360 renderizadas por orden */}
          {sectionsWithProducts
            .slice()
            .sort((a, b) => (a.order || 0) - (b.order || 0))
            .map((section) => (
              <div key={section.id}>
                <SectionRenderer section={section} />
                {/* Mostrar PlansSection después de Hero360 */}
                {section.id === "hero360-static" && showPlans && (
                  <div ref={plansRef}>
                    <PlansSection />
                  </div>
                )}
              </div>
            ))}
        </main>
      </div>
      {/* Mostrar BottomBarPublic solo si NO está autenticado */}
      {!isLogged && <BottomBarPublic />}
    </>
  );
}
