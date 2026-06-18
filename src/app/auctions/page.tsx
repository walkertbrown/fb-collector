import { SectionHeading } from "@/components/section-heading";

export default function AuctionsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <SectionHeading
        eyebrow="Auctions"
        title="Multi-lot auction events"
        description="One auction can contain dozens of lots. Bidding is free in v1; token fees arrive in v2."
      />
    </div>
  );
}
