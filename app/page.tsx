import CcnaCoverage from "@/src/components/home/CcnaCoverage";
import EntryPoints from "@/src/components/home/EntryPoints";
import Hero from "@/src/components/home/Hero";
import LessonPreview from "@/src/components/home/LessonPreview";
import Results from "@/src/components/home/Results";
import Footer from "@/src/components/layout/Footer";
import Navbar from "@/src/components/layout/Navbar";
import { readingMinutes } from "@/src/lib/reading";
import { pageMetadata } from "@/src/lib/seo";
import { createSupabaseAdminClient } from "@/src/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({
    title: "Apprendre les réseaux et préparer la CCNA 200-301",
    description:
      "Parcours guidés, leçons complètes, quiz corrigés et examens blancs pour apprendre les réseaux et préparer la CCNA 200-301. Tout le contenu est gratuit.",
    path: "/",
  }),
  title:
    "Apprendre les réseaux et préparer la CCNA 200-301 · NETWORKING LEVEL UP",
};

type ContentStats = {
  courses: number;
  lessons: number;
  questions: number;
  exams: number;
  examQuestions: number;
  examMinutes: number;
};

type LessonPreviewData = {
  lessonCount: number;
  totalMinutes: number;
  firstTitle: string;
  firstSlug: string;
  firstMinutes: number;
};

async function getContentStats(): Promise<ContentStats | null> {
  try {
    // Compteurs publics : lecture agrégée côté serveur, sans données d'élève.
    const supabase = createSupabaseAdminClient();
    const [courses, lessons, assessments] = await Promise.all([
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("lessons")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("assessments")
        .select("questions,time_limit_seconds")
        .eq("status", "published"),
    ]);
    if (courses.error || lessons.error || assessments.error) return null;

    const rows = (assessments.data ?? []) as Array<{
      questions: unknown;
      time_limit_seconds: number | null;
    }>;
    const questions = rows.reduce(
      (sum, row) => sum + (Array.isArray(row.questions) ? row.questions.length : 0),
      0,
    );
    const examRows = rows.filter((row) => row.time_limit_seconds !== null);
    const exams = examRows.length;
    const examQuestions = examRows.reduce(
      (max, row) =>
        Math.max(max, Array.isArray(row.questions) ? row.questions.length : 0),
      0,
    );
    const examMinutes = examRows.reduce(
      (max, row) => Math.max(max, Math.round((row.time_limit_seconds ?? 0) / 60)),
      0,
    );

    return {
      courses: courses.count ?? 0,
      lessons: lessons.count ?? 0,
      questions,
      exams,
      examQuestions,
      examMinutes,
    };
  } catch {
    return null;
  }
}

async function getLessonPreview(): Promise<LessonPreviewData | null> {
  try {
    const supabase = createSupabaseAdminClient();
    const { data: course } = await supabase
      .from("courses")
      .select("id")
      .eq("slug", "fondamentaux-reseaux")
      .eq("status", "published")
      .maybeSingle();
    if (!course) return null;

    const { data: lessons } = await supabase
      .from("lessons")
      .select("title,slug,content")
      .eq("course_id", course.id)
      .eq("status", "published")
      .order("sort_order");
    if (!lessons?.length) return null;

    const first = lessons[0];
    return {
      lessonCount: lessons.length,
      totalMinutes: lessons.reduce(
        (sum, lesson) => sum + readingMinutes(lesson.content),
        0,
      ),
      firstTitle: first.title,
      firstSlug: first.slug,
      firstMinutes: readingMinutes(first.content),
    };
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const [stats, preview] = await Promise.all([
    getContentStats(),
    getLessonPreview(),
  ]);

  return (
    <div className="nl-page">
      <Navbar />
      <main tabIndex={-1} id="main-content">
        <Hero stats={stats} />
        <EntryPoints stats={stats} />
        <LessonPreview preview={preview} />
        <CcnaCoverage />
        <Results stats={stats} />
      </main>
      <Footer />
    </div>
  );
}
