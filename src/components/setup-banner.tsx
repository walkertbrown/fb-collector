export function SetupBanner() {
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <p className="mx-auto max-w-6xl">
        <span className="font-medium">Supabase not connected.</span> Copy{" "}
        <code className="rounded bg-amber-100 px-1.5 py-0.5">.env.example</code>{" "}
        to{" "}
        <code className="rounded bg-amber-100 px-1.5 py-0.5">.env.local</code>,
        paste your Project URL and anon key from{" "}
        <a
          href="https://supabase.com/dashboard/project/_/settings/api"
          className="font-medium underline"
          target="_blank"
          rel="noreferrer"
        >
          Supabase API settings
        </a>
        , then restart{" "}
        <code className="rounded bg-amber-100 px-1.5 py-0.5">npm run dev</code>.
      </p>
    </div>
  );
}
