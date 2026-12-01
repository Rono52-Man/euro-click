import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "הדף לא נמצא | יורו קליק" },
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="missing-page">
      <p>Euro Click · יורו קליק</p>
      <h1>הדף לא נמצא</h1>
      <p>העמוד שחיפשתם אינו קיים באתר.</p>
      <a href="/">חזרה לעמוד הבית</a>
    </main>
  );
}
