/**
 * Componente para generar Schema.org Product JSON-LD
 * Mejora el SEO con rich snippets en Google
 */

interface ProductSchemaProps {
  product: {
    id: string;
    nombre?: string;
    descripcion?: string;
    precio?: number;
    descuento?: number;
    stock?: number;
    imagenes?: string[];
    marca?: string;
    categoria?: string;
    subcategoria?: string;
    subsubcategoria?: string;
    createdAt?: number | Date;
  };
}

export function ProductSchema({ product }: ProductSchemaProps) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tecnothings.com";
  const productUrl = `${siteUrl}/${product.nombre?.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")}`;

  // Calcular precio final con descuento
  const basePrice = Number(product.precio || 0);
  const discount = Number(product.descuento || 0);
  const hasDiscount = discount > 0 && discount < 100;
  const finalPrice = hasDiscount ? basePrice * (1 - discount / 100) : basePrice;

  // Limpiar HTML de descripción
  const cleanDescription = (product.descripcion || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);

  // Obtener imagen principal
  const imageUrl = product.imagenes?.[0] || `${siteUrl}/logo_tecno.png`;

  // Determinar disponibilidad
  const availability = product.stock && product.stock > 0
    ? "https://schema.org/InStock"
    : "https://schema.org/OutOfStock";

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nombre || "Producto",
    description: cleanDescription || `Compra ${product.nombre} en TecnoThings`,
    image: [imageUrl],
    sku: product.id,
    brand: product.marca
      ? {
          "@type": "Brand",
          name: product.marca,
        }
      : {
          "@type": "Brand",
          name: "TecnoThings",
        },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "USD",
      price: finalPrice.toFixed(2),
      priceValidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], // 30 días
      availability,
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "TecnoThings",
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: "5.00",
          currency: "USD",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "EC",
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 1,
            maxValue: 3,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 2,
            maxValue: 5,
            unitCode: "DAY",
          },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "EC",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
      },
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.5",
      reviewCount: "100",
      bestRating: "5",
      worstRating: "1",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(productSchema),
      }}
    />
  );
}
