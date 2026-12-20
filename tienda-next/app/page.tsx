import type { LandingSection } from "./lib/landing-types";
import { getLandingSectionsServer, getProductosDestacadosServer } from "./lib/landing-server";
import HomeClient from "./components/HomeClient";

// ISR: Revalidar cada 10 minutos para homepage (cambios frecuentes en landing/destacados)
export const revalidate = 600;

export default async function Home() {
  // Fetch data en el servidor (firebase-admin) para SSR con manejo de errores
  let sectionsRaw: any[] = [];
  let productosDestacados: any[] = [];

  try {
    const results = await Promise.allSettled([
      getLandingSectionsServer(),
      getProductosDestacadosServer(),
    ]);

    sectionsRaw = results[0].status === 'fulfilled' ? results[0].value : [];
    productosDestacados = results[1].status === 'fulfilled' ? results[1].value : [];

    if (results[0].status === 'rejected') {
      console.error('Error fetching landing sections:', results[0].reason);
    }
    if (results[1].status === 'rejected') {
      console.error('Error fetching featured products:', results[1].reason);
    }
  } catch (error) {
    console.error('Error in server-side data fetching:', error);
  }

  // Usar productos destacados obtenidos del servidor (o array vacío si falló)
  const destacados = productosDestacados || [];

  // Normalizar secciones a LandingSection (migrando legacy si hace falta)
  const rawSections: any[] = sectionsRaw || [];
  const sections: LandingSection[] = rawSections.map((s: any, index: number) => {
    let base: LandingSection;
    if (s && s.props) {
      base = s as LandingSection;
    } else {
      base = {
        id: s.id || `section-${index}`,
        type: s.type || "banner",
        props: {
          title: s.title,
          subtitle: s.subtitle,
          content: s.content,
          image: s.image || s.imageUrl || null,
        },
        styles: {},
        order: s.order ?? index + 1,
        hidden: false,
      };
    }

    // Si la sección es de tipo featuredProducts, inyectamos los
    // productos destacados dinámicos desde Firestore.
    if (base.type === "featuredProducts") {
      return {
        ...base,
        props: {
          ...(base.props || {}),
          products: destacados,
        },
      };
    }

    return base;
  });

  // Agregar Hero360 como sección estática ANTES de la última sección dinámica
  const maxOrder = Math.max(...sections.map((s) => s.order || 0), 0);
  const hero360Section: LandingSection = {
    id: "hero360-static",
    type: "hero360",
    order: maxOrder - 0.5, // Justo antes de la última sección dinámica
    props: {
      heading: "CONSTRUYE TU",
      subheading: "NUEVO EQUIPO",
      description: "Arma tu PC soñada. Nosotros te asesoramos para que juegues sin límites.",
      primaryButtonText: "ENSAMBLES",
      primaryButtonLink: "/computadoras-gamer-ensambles",
      secondaryButtonText: "ASESORAMIENTO",
      secondaryButtonLink: "https://wa.me/593962873167?text=Hola%20quiero%20asesoramiento%20para%20mi%20PC",
      backgroundImage: "/banner_img.jpeg",
      images: ["/img_1.png", "/img_2.png", "/img_3.png", "/img_4.png"],
      autoPlay: true,
      interval: 2000,
    },
    styles: {},
    hidden: false,
  };

  // Insertar Hero360 en el array
  const allSections = [...sections, hero360Section];

  return (
    <HomeClient
      sections={allSections}
      initialDestacados={destacados}
    />
  );
}
