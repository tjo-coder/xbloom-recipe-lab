import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <p className="kicker">404</p>
      <h1 className="display">这张卡片不在实验台上。</h1>
      <Link className="btn" href="/">
        返回配方库
      </Link>
    </main>
  );
}
