export default function NotFound() {
  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <p className="text-xs font-semibold tracking-[0.28em] uppercase text-white/50">
          404
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-2 text-sm text-white/60">
          The page you’re looking for doesn’t exist or has moved.
        </p>
      </div>
    </main>
  );
}

