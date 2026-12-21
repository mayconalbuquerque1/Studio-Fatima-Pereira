export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col bg-vinho-600 lg:flex-row">
      <p className="px-6 pb-8 pt-10 text-5xl font-extrabold leading-[0.95] tracking-tight text-white lg:flex lg:w-1/2 lg:items-end lg:p-14 lg:text-8xl">
        Studio<br />Fatima<br />Pereira
      </p>
      <div className="flex flex-1 bg-white px-6 py-8 lg:items-center lg:p-14">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </main>
  );
}
