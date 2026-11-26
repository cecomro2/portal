export const revalidate = 21600;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { getCategories, getPostBySlug, getPostFiles, getPostImages, getPostVideos } from "@/lib/data";
import { formatDate, youtubeId, stripHtml } from "@/lib/utils";
import { DocumentList } from "@/components/site/document-list";
import { ImageGallery } from "@/components/site/image-gallery";
import { SharePost } from "@/components/site/share-post";
import { SITE } from "@/lib/site-config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || !post.is_published) return { title: "Noticia" };
  const url = new URL(`/${post.slug}`, SITE.url).href;
  const description = stripHtml(post.excerpt || post.content).slice(0, 160);
  const images = post.cover_image_url ? [new URL(post.cover_image_url, SITE.url).href] : undefined;
  return {
    title: post.title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title: post.title, description, url, images, publishedTime: post.published_at ?? undefined },
    twitter: { card: images ? "summary_large_image" : "summary", title: post.title, description, images },
  };
}

export default async function NoticiaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || !post.is_published) notFound();

  const [categories, images, files, videos] = await Promise.all([
    getCategories(),
    getPostImages(post.id),
    getPostFiles(post.id),
    getPostVideos(post.id),
  ]);
  const category = categories.find((c) => c.id === post.category_id);

  return (
    <article className="bg-white">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-muted">
          {category && (
            <Link
              href={`/noticias/categoria/${category.slug}`}
              className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700"
            >
              {category.name}
            </Link>
          )}
          <span className="flex items-center gap-1.5">
            <CalendarDays size={15} />
            {formatDate(post.published_at)}
          </span>
          <SharePost url={new URL(`/${post.slug}`, SITE.url).href} title={post.title} />
        </div>

        <h1 className="mt-4 text-3xl font-bold leading-tight text-primary-800 sm:text-4xl">
          {post.title}
        </h1>

        {post.cover_image_url && (
          <div className="mt-8 overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.cover_image_url}
              alt={post.title}
              className="max-h-[420px] w-full object-cover"
            />
          </div>
        )}

        <div
          className="rich-text mt-8"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {images.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 text-lg font-semibold text-primary-800">
              Galería
            </h2>
            <ImageGallery
              images={images.map((img) => ({
                id: img.id,
                url: img.image_url,
                alt: post.title,
              }))}
            />
          </div>
        )}

        {files.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 text-lg font-semibold text-primary-800">
              Documentos
            </h2>
            <DocumentList
              documents={files.map((f) => ({
                id: f.id,
                label: f.file_name,
                file_url: f.file_url,
              }))}
            />
          </div>
        )}

        {videos.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 text-lg font-semibold text-primary-800">
              Videos
            </h2>
            <div className="space-y-6">
              {videos.map((v) => {
                const id = youtubeId(v.video_url);
                if (!id) return null;
                return (
                  <div key={v.id}>
                    {v.title && (
                      <p className="mb-2 text-sm font-semibold text-primary-800">
                        {v.title}
                      </p>
                    )}
                    <div className="aspect-video overflow-hidden rounded-2xl border border-line bg-black">
                      <iframe
                        src={`https://www.youtube.com/embed/${id}`}
                        title={v.title ?? "Video"}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {post.author && (
          <p className="mt-10 border-t border-line pt-6 text-sm text-muted">
            Publicado por {post.author}
          </p>
        )}
      </div>
    </article>
  );
}
