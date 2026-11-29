import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="font-display text-6xl text-blood">404</p>
      <h1 className="mt-4 text-2xl text-bone">这一页没有分镜</h1>
      <p className="mt-2 text-sm text-bone/60">链接可能拼错了，或者页面已经搬走。</p>
      <Link
        href="/"
        className="mt-6 rounded border border-gold/60 px-6 py-3 text-gold transition hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        回到工坊
      </Link>
    </main>
  );
}