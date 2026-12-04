import AboutPlatform from "@/src/components/home/AboutPlatform";
import CallToAction from "@/src/components/home/CallToAction";
import Categories from "@/src/components/home/Categories";
import Faq from "@/src/components/home/Faq";
import FeaturedCourses from "@/src/components/home/FeaturedCourses";
import Gamification from "@/src/components/home/Gamification";
import Hero from "@/src/components/home/Hero";
import HowItWorks from "@/src/components/home/HowItWorks";
import TopicsStrip from "@/src/components/home/TopicsStrip";
import Footer from "@/src/components/layout/Footer";
import Navbar from "@/src/components/layout/Navbar";
import { createSupabaseServerClient } from "@/src/lib/supabase/server";

export const dynamic = "force-dynamic";

async function getContentStats(): Promise<{
  courses: number;
  lessons: number;
} | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const [courses, lessons] = await Promise.all([
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("lessons")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
    ]);
    if (courses.error || lessons.error) return null;
    return {
      courses: courses.count ?? 0,
      lessons: lessons.count ?? 0,
    };
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const stats = await getContentStats();

  return (
    <div className="nl-page">
      <a className="skip-link" href="#main-content">
        Passer au contenu principal
      </a>
      <Navbar />
      <main id="main-content">
        <Hero stats={stats} />
        <TopicsStrip />
        <HowItWorks />
        <Categories />
        <FeaturedCourses />
        <Gamification />
        <AboutPlatform />
        <Faq />
        <CallToAction />
      </main>
      <Footer />
    </div>
  );
}
