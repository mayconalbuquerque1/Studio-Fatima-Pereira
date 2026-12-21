"use client";

/** Tela mostrada quando algo falha no servidor (ex.: banco fora do ar). */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card max-w-md">
        <p className="font-bold text-2xl font-semibold text-ink">Não foi possível carregar</p>
        <p className="mt-3 text-sm text-cinza-700">
          O sistema não conseguiu falar com o banco de dados ou houve um erro inesperado. Tente de novo em instantes.
        </p>
        <p className="mt-2 text-xs text-cinza-500">
          Se continuar, confira na Vercel as variáveis DATABASE_URL e AUTH_SECRET e veja os registros em Logs.
          {error.digest && <> Código: {error.digest}</>}
        </p>
        <button onClick={reset} className="btn-primary mt-5">Tentar novamente</button>
      </div>
    </main>
  );
}
