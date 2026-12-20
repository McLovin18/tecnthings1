/**
 * Componente para agregar estructuras de datos JSON-LD (Schema.org)
 * Esto ayuda a Google a entender mejor tu sitio
 */

export function StructuredData() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tecnothings.com";

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Tecnothings S.A.S",
    alternateName: "TecnoThings",
    url: siteUrl,
    logo: `${siteUrl}/logo.png`,
    description: "Tienda online especializada en laptops gamer, PC gaming, computadoras gaming y componentes de alta calidad. Envíos a Guayaquil, Quito y todo Ecuador.",
    sameAs: [
      "https://www.instagram.com/tecnothings_ec/",
      "https://www.facebook.com/TecnothingsEc/",
      "https://www.tiktok.com/@tecnothings_ec",
    ],
    address: {
      "@type": "PostalAddress",
      addressCountry: "EC",
      addressLocality: "Guayaquil",
      addressRegion: "Guayas",
      streetAddress: "Centro Comercial San Felipe",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Service",
      telephone: "+593962873167",
      email: "Tecnothings.sas@gmail.com",
      availableLanguage: ["Spanish"],
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "19:00",
    },
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "TecnoThings",
    url: siteUrl,
    description: "Tienda online de tecnología gaming en Ecuador",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/search-results?query={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
    inLanguage: "es-EC",
  };

  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "Tecnothings S.A.S",
    alternateName: "TecnoThings",
    image: `${siteUrl}/logo.png`,
    description:
      "Tienda online de laptops gamer, PC gaming y componentes con envíos a Guayaquil, Quito y todo Ecuador",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Centro Comercial San Felipe",
      addressLocality: "Guayaquil",
      addressRegion: "Guayas",
      addressCountry: "EC",
    },
    telephone: "+593962873167",
    email: "Tecnothings.sas@gmail.com",
    url: siteUrl,
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "19:00",
    },
    areaServed: {
      "@type": "Country",
      name: "Ecuador",
    },
    priceRange: "$$",
    geo: {
      "@type": "GeoCoordinates",
      latitude: "-2.1294173978516073",
      longitude: "-79.9309434253004",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(localBusinessSchema),
        }}
      />
    </>
  );
}
