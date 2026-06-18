import { SectionHeading } from "@/components/section-heading";

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <SectionHeading
        eyebrow="Explore"
        title="Active listings and community activity"
        description="This page will combine recent waffles, auctions, sales, and board promos once Supabase is connected."
      />
    </div>
  );
}
