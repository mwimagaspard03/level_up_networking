import type { MetadataRoute } from 'next';
import { createSupabaseAdminClient } from '@/src/lib/supabase/admin';

const base = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://level-up-networking.vercel.app'
).replace(/\/$/, '');

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/courses`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/faq`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/mentions-legales`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/confidentialite`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/signup`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
  ];

  try {
    const db = createSupabaseAdminClient();
    const [courses, lessons] = await Promise.all([
      db
        .from('courses')
        .select('id,slug')
        .eq('status', 'published')
        .order('created_at'),
      db
        .from('lessons')
        .select('slug,course_id')
        .eq('status', 'published')
        .order('sort_order'),
    ]);

    const courseSlugs = new Map<string, string>();
    for (const course of (courses.data ?? []) as Array<{ id: string; slug: string }>) {
      courseSlugs.set(course.id, course.slug);
      entries.push({
        url: `${base}/courses/${course.slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }

    for (const lesson of (lessons.data ?? []) as Array<{
      slug: string;
      course_id: string;
    }>) {
      const courseSlug = courseSlugs.get(lesson.course_id);
      if (!courseSlug) continue;
      entries.push({
        url: `${base}/courses/${courseSlug}/${lesson.slug}`,
        lastModified: now,
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  } catch {
    // Sans base de données, le sitemap garde les pages publiques statiques.
  }

  return entries;
}
