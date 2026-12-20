import type { Metadata } from "next";
import BlogsPageClient from "../components/BlogsPageClient";
import { getPublishedBlogsServer } from "../lib/blogs-server";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tecnothings.com";

// ISR: blogs cambian poco, revalidar cada hora
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Blog de TecnoThings - Tecnología, Gaming y Novedades",
  description:
    "Artículos, tutoriales y noticias sobre tecnología, gaming, laptops gamer y PC en Ecuador. Consejos de TecnoThings para sacar el máximo provecho de tus equipos.",
  alternates: { canonical: `${SITE_URL}/blogs` },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/blogs`,
    title: "Blog de TecnoThings - Tecnología, Gaming y Novedades",
    description:
      "Artículos, tutoriales y noticias sobre tecnología, gaming y PC en Ecuador.",
  },
  robots: { index: true, follow: true },
};

export default async function BlogsPage() {
  const blogs = await getPublishedBlogsServer();
  return <BlogsPageClient blogs={blogs} />;
}
