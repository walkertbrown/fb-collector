import Link from "next/link";

const features = [
  {
    title: "Community board",
    description:
      "Discussion, wants lists, showcases, and posts that advertise your active listings.",
    href: "/board",
  },
  {
    title: "Waffles",
    description:
      "Donation-based giveaways with verifiable draws, spot tracking, and shareable results.",
    href: "/waffles",
  },
  {
    title: "Auctions",
    description:
      "Multi-lot auction events with configurable close rules and off-platform payment.",
    href: "/auctions",
  },
  {
    title: "Direct sales",
    description:
      "Fixed-price listings with social-linked profiles and community reputation.",
    href: "/sales",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="rounded-3xl border border-stone-200 bg-white px-8 py-12 shadow-sm">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-700">
          Collector community platform
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
          Waffles, auctions, sales, and the board — built for how groups already work.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-stone-600">
          Off-platform payments. Social-linked profiles. A community feed that
          doubles as your marketplace advertising channel.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
          >
            Create account
          </Link>
          <Link
            href="/explore"
            className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
          >
            Browse explore
          </Link>
        </div>
      </section>

      <section className="mt-12 grid gap-4 md:grid-cols-2">
        {features.map((feature) => (
          <Link
            key={feature.href}
            href={feature.href}
            className="rounded-2xl border border-stone-200 bg-white p-6 transition-colors hover:border-stone-300"
          >
            <h2 className="text-xl font-semibold text-stone-900">
              {feature.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              {feature.description}
            </p>
          </Link>
        ))}
      </section>
    </div>
  );
}
