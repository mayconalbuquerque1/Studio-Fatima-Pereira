export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-rose-100 via-nude-50 to-white p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="display text-4xl font-semibold text-ink">Studio Fatima Pereira</p>
          <div className="mx-auto mt-3 h-px w-24 bg-gradient-to-r from-transparent via-gold-500 to-transparent" />
        </div>
        <div className="card p-6">{children}</div>
      </div>
    </main>
  );
}
