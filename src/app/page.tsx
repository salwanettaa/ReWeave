export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-8 text-center">
      <div className="max-w-xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-flex items-center rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">
          ReWeave · Project Initialized
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Weaving Industrial Surplus Back Into Value
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Kerangka dasar Next.js App Router, Tailwind CSS, shadcn/ui, dan Prisma
          sudah siap. Lanjutkan ke setup skema database, kontrak API, dan
          komponen 4 halaman utama.
        </p>
      </div>
    </main>
  );
}
