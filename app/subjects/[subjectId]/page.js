
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLang } from "@/components/Site";
import { createClient } from "@/lib/supabase/client";

export default function SubjectPage() {
  const { subjectId } = useParams();
  const { lang } = useLang();

  const [supabase] = useState(() => createClient());

  const [subject, setSubject] = useState(null);
  const [topics, setTopics] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const e = lang === "en";

  useEffect(() => {
    if (!subjectId) return;

    let mounted = true;

    async function loadSubject() {
      setLoading(true);
      setError("");
      setSubject(null);
      setTopics([]);

      const id = Number(subjectId);

      if (!Number.isInteger(id) || id <= 0) {
        setError("Invalid subject.");
        setLoading(false);
        return;
      }

      // FETCH SUBJECT
      const {
        data: subjectData,
        error: subjectError
      } = await supabase
        .from("subjects")
        .select("id, name, name_assamese")
        .eq("id", id)
        .maybeSingle();

      if (!mounted) return;

      if (subjectError || !subjectData) {
        console.error(
          "SUBJECT ERROR MESSAGE:",
          subjectError?.message
        );
        console.error(
          "SUBJECT ERROR CODE:",
          subjectError?.code
        );
        console.error(
          "SUBJECT ERROR DETAILS:",
          subjectError?.details
        );
        console.error(
          "SUBJECT ERROR HINT:",
          subjectError?.hint
        );

        setError(
          subjectError?.message ||
          "Unable to find this subject."
        );

        setLoading(false);
        return;
      }

      setSubject(subjectData);

      // FETCH SUBJECT TOPICS
      const {
        data: topicData,
        error: topicError
      } = await supabase
        .from("topics")
        .select(
          "id, name, name_assamese, description, sort_order"
        )
        .eq("subject_id", id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (!mounted) return;

      if (topicError) {
        console.error(
          "TOPIC ERROR MESSAGE:",
          topicError.message
        );
        console.error(
          "TOPIC ERROR CODE:",
          topicError.code
        );
        console.error(
          "TOPIC ERROR DETAILS:",
          topicError.details
        );
        console.error(
          "TOPIC ERROR HINT:",
          topicError.hint
        );
        console.error(
          "FULL TOPIC ERROR:",
          JSON.stringify(topicError, null, 2)
        );

        setError(
          `Topic loading failed: ${
            topicError.message || "Unknown error"
          }`
        );
      } else {
        setTopics(topicData || []);
      }

      setLoading(false);
    }

    loadSubject();

    return () => {
      mounted = false;
    };
  }, [subjectId, supabase]);

  return (
    <>
      <div className="pagetitle">
        <small>
          ASSAM ASTRA · ADRE GRADE III
        </small>

        {loading ? (
          <h1>
            {e
              ? "Loading subject..."
              : "বিষয় লোড হৈ আছে..."}
          </h1>
        ) : subject ? (
          <>
            <h1>
              {e
                ? subject.name
                : subject.name_assamese || subject.name}
            </h1>

            <p>
              {e
                ? subject.name_assamese || subject.name
                : subject.name}
            </p>
          </>
        ) : (
          <h1>
            {e ? "Subject" : "বিষয়"}
          </h1>
        )}
      </div>

      <div className="links">
        <Link href="/adre-grade-iii">
          ←{" "}
          {e
            ? "Back to ADRE Grade III"
            : "ADRE তৃতীয় শ্ৰেণীলৈ উভতি যাওক"}
        </Link>
      </div>

      {loading ? (
        <div className="card">
          {e
            ? "Loading topics..."
            : "অধ্যায়সমূহ লোড হৈ আছে..."}
        </div>
      ) : error ? (
        <div className="notice warn">
          {error}
        </div>
      ) : (
        <>
          <div className="notice">
            {e
              ? `Explore the topics below. There are ${topics.length} available topics in this subject.`
              : `তলত থকা অধ্যায়সমূহ চাওক। এই বিষয়ত ${topics.length}টা অধ্যায় উপলব্ধ।`}
          </div>

          <h2>
            {e ? "Topics / Chapters" : "অধ্যায়সমূহ"}
          </h2>

          {topics.length === 0 ? (
            <div className="card">
              {e
                ? "No topics have been added to this subject yet."
                : "এই বিষয়ত এতিয়াও কোনো অধ্যায় যোগ কৰা হোৱা নাই।"}
            </div>
          ) : (
            <div className="grid">
              {topics.map((topic, index) => (
                <article
                  className="card"
                  key={topic.id}
                >
                  <small>
                    {e ? "TOPIC" : "অধ্যায়"}{" "}
                    {String(index + 1).padStart(2, "0")}
                  </small>

                  <h3>
                    {e
                      ? topic.name
                      : topic.name_assamese || topic.name}
                  </h3>

                  <p>
                    {e
                      ? topic.name_assamese || topic.name
                      : topic.name}
                  </p>

                  {topic.description && (
                    <p>{topic.description}</p>
                  )}

                  <span className="muted">
                    {e
                      ? "Practice questions coming next."
                      : "অনুশীলনৰ প্ৰশ্ন শীঘ্ৰেই আহিব।"}
                  </span>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
