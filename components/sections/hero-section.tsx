import HeroShowcase from "@/components/hero/hero-showcase";
import type { GitHubRepo } from "@/lib/github";

interface HeroProps {
  githubProfileImage?: string | null;
  isAvailable?: boolean;
  locationLabel?: string | null;
  featuredRepo?: GitHubRepo | null;
}

export default function HeroSection({
  isAvailable = true,
  locationLabel,
  featuredRepo = null,
}: HeroProps) {
  const cleanLocation = locationLabel
    ? locationLabel.replace(/,\s*/g, ", ").trim()
    : "Pokhara, Nepal";

  return (
    <HeroShowcase
      isAvailable={isAvailable}
      locationLabel={cleanLocation}
      featuredRepo={featuredRepo}
    />
  );
}
