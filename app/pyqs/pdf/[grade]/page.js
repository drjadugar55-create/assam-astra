
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLang } from "@/components/Site";
import { createClient } from "@/lib/supabase/client";

export default function PYQPDFLibrary() {
  const params = useParams();
  const { lang } = useLang();
  const e = lang === "en";

  const grade = params.grade;
  const validGrade = ["grade-iii", "grade-iv"].includes(grade);

  const [supabase] = useState(() => createClient());
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const gradeName =
    grade === "grade-iii" ? "Grade III" : "Grade IV";

  useEffect(() => {
    if (!validGrade) {
      setLoading(false);
      return;
    }

    let mounted = true;

    async function loadPapers() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("pyq_papers")
        .select(
          "id, grade, title, exam_year, description, file_path, file_name, created_at"
        )
        .eq("grade", grade)
        .eq("is_published", true)
        .order("exam_year", {
          ascending: false,
          nullsFirst: false
        });

      if (!mounted) return;

      if (error) {
       console.error("PYQ PDF loading error:", {
  message: error.message,
  code: error.code,
  details: error.details,
  hint: error.hint
});
        setError(
          e
            ? "Unable to load question papers. Please try again."
            : "প্ৰশ্নকাকতসমূহ লোড কৰিব পৰা নগ'ল। পুনৰ চেষ্টা কৰক।"
        );
      } else {
        setPapers(data || []);
      }

      setLoading(false);
    }

    loadPapers();

    return () => {
      mounted = false;
    };
  }, [grade, validGrade, supabase, e]);

  if (!validGrade) {
    return (
      <main className="page">
        <div className="card">
          <h1>{e ? "Page not found" : "পৃষ্ঠা পোৱা নগ'ল"}</h1>
          <Link href="/pyqs" className="btn">
            {e ? "Back to PYQs" : "PYQ লৈ উভতি যাওক"}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main>
      <div className="pagetitle">
        <small>ASSAM ASTRA · PYQ LIBRARY</small>

        <h1>
          {gradeName} {e ? "Question Papers" : "প্ৰশ্নকাকত"}
        </h1>

        <p>
          {e
            ? "Browse, read and download previous-year question papers."
            : "পূৰ্বৰ বছৰৰ প্ৰশ্নকাকতসমূহ চাওক আৰু ডাউনলোড কৰক।"}
        </p>
      </div>

      <div className="links">
        <Link href="/pyqs">
          ← {e ? "Back to PYQ Library" : "PYQ লৈ উভতি যাওক"}
        </Link>

        <Link href="/pyqs/pdf/grade-iii">
          Grade III
        </Link>

        <Link href="/pyqs/pdf/grade-iv">
          Grade IV
        </Link>
      </div>

      <div className="notice">
        {e
          ? `Available question papers for ${gradeName}.`
          : `${gradeName} ৰ উপলব্ধ প্ৰশ্নকাকতসমূহ।`}
      </div>

      {loading ? (
        <div className="card">
          {e ? "Loading papers..." : "প্ৰশ্নকাকত লোড হৈ আছে..."}
        </div>
      ) : error ? (
        <div className="notice warn">{error}</div>
      ) : papers.length === 0 ? (
        <div className="card">
          <h2>
            {e
              ? "No papers uploaded yet"
              : "এতিয়ালৈকে কোনো প্ৰশ্নকাকত আপলোড কৰা হোৱা নাই"}
          </h2>

          <p>
            {e
              ? "Question papers will appear here after the administrator uploads and publishes them."
              : "এডমিনে প্ৰশ্নকাকত আপলোড আৰু প্ৰকাশ কৰাৰ পিছত ইয়াত দেখা যাব।"}
          </p>
        </div>
      ) : (
        <div className="grid">
          {papers.map((paper) => {
            const { data } = supabase.storage
              .from("pyq-pdfs")
              .getPublicUrl(paper.file_path);

            const pdfUrl = data.publicUrl;

            const downloadUrl =
              `${pdfUrl}?download=${encodeURIComponent(
                paper.file_name || "question-paper.pdf"
              )}`;

            return (
              <article className="card" key={paper.id}>
                <small>
                  {paper.exam_year || "YEAR NOT SPECIFIED"} · {gradeName.toUpperCase()}
                </small>

                <h2>{paper.title}</h2>

                {paper.description && (
                  <p>{paper.description}</p>
                )}

                <p className="muted">
                  {paper.file_name || "PDF question paper"}
                </p>

                <div className="links">
                  <a
                    className="btn"
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {e ? "View PDF →" : "PDF চাওক →"}
                  </a>

                  <a
                    className="btn"
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {e ? "Download ↓" : "ডাউনলোড ↓"}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
