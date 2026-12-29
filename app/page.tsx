import { Suspense } from "react";
import dynamic from "next/dynamic";
import HeroSection from "@/components/sections/hero-section";
import { getGithubUserProfile, getGithubRepos, pickFeaturedRepo } from "@/lib/github";
import { ProjectsSectionSkeleton } from "@/components/project-card-skeleton";

// Lazy load below-the-fold sections for performance optimization
const IsometricDesk = dynamic(() => import("@/components/sections/isometric-desk"));
const AboutSection = dynamic(() => import("@/components/sections/about-section"));
const ExperienceSection = dynamic(() => import("@/components/sections/experience-section"));
const IDEPlayground = dynamic(() => import("@/components/sections/ide-playground"));
const SkillsSection = dynamic(() => import("@/components/sections/skills-section"));
const ProjectsSection = dynamic(() => import("@/components/sections/projects-section"));
const WritingSection = dynamic(() => import("@/components/sections/writing-section"));
const ContactSection = dynamic(() => import("@/components/sections/contact-section"));
const ScrollingBanner = dynamic(() => import("@/components/sections/scrolling-banner"));
const TestimonialsSection = dynamic(() => import("@/components/sections/testimonials-section"));
const CertificationsSection = dynamic(() => import("@/components/sections/certifications-section"));
const WakaTimeSection = dynamic(() => import("@/components/sections/wakatime-section"));
const HireMeCalculator = dynamic(() => import("@/components/sections/hire-me-calculator"));

export default async function Home() {
  const [profile, repos] = await Promise.all([
    getGithubUserProfile("khadka27"),
    getGithubRepos("khadka27", 6),
  ]);
  const featuredRepo = pickFeaturedRepo(repos);

  return (
    <main id="main-content">
      <HeroSection
        githubProfileImage={profile?.avatar_url}
        isAvailable={profile?.hireable !== false}
        locationLabel={profile?.location}
        featuredRepo={featuredRepo}
      />
      <IsometricDesk />
      <AboutSection
        githubAvatarUrl={profile?.avatar_url}
        location={profile?.location}
      />
      <CertificationsSection />
      <ExperienceSection />
      <TestimonialsSection />
      <IDEPlayground />
      <SkillsSection />
      <WakaTimeSection />
      <Suspense fallback={<ProjectsSectionSkeleton />}>
        <ProjectsSection repos={repos} />
      </Suspense>
      <WritingSection />
      <HireMeCalculator />
      <ContactSection />
      <ScrollingBanner />
    </main>
  );
}
