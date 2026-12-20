import { notFound } from "next/navigation";
import { getBlogById } from "../../lib/blogs-db";
import type { Blog } from "../../lib/blog-types";
import type { Metadata } from "next";
import BlogPreview from "../BlogPreview";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tecnothings.com";

// ISR para blogs: revalidar cada 1 hora (contenido más estático)
export const revalidate = 3600;

interface Props {
  params: Promise<{ id: string }>;
}

function stripHtml(input: string) {
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const blog = (await getBlogById(id)) as Blog | null;

  if (!blog) {
    return {
      title: "Blog no encontrado | TecnoThings",
    };
  }

  const title = `${blog.title || "Blog"} | TecnoThings`;
  const description = stripHtml(blog.content || "").slice(0, 160);
  const url = `${SITE_URL}/blogs/${id}`;
  const image = blog.image || `${SITE_URL}/default-blog-image.jpg`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: blog.title }],
      publishedTime: blog.createdAt?.toString(),
      modifiedTime: blog.updatedAt?.toString(),
      authors: ["TecnoThings"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: { index: true, follow: true },
  };
}

export default async function BlogDetailPage({ params }: Props) {
  const { id } = await params;
  const blog = (await getBlogById(id)) as Blog | null;

  if (!blog) {
    notFound();
  }

  return (
    <div
      style={{
        background: "var(--bg)",
        color: "var(--text)",
      }}
      className="min-h-screen flex flex-col"
    >
      <main className="max-w-3xl mx-auto px-4 py-8 lg:px-6 flex-1 w-full">
        <BlogPreview blog={blog} device="desktop" />
      </main>
    </div>
  );
}
