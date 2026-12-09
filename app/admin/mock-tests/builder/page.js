
"use client";
import { Suspense, useEffect, useMemo, useState } from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function TopicTestBuilderContent() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();
  const searchParams = useSearchParams();

  const grade = searchParams.get("grade") || "grade-iii";
  const subjectId = searchParams.get("subjectId");
  const topicId = searchParams.get("topicId");

  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [subject, setSubject] = useState(null);
  const [topic, setTopic] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState("20");
  const [difficultyFilter, setDifficultyFilter] = useState("all");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdTestId, setCreatedTestId] = useState(null);

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#081321",
      color: "#f4f7fb",
      padding: "30px 18px 70px",
    },
    container: {
      maxWidth: "1050px",
      margin: "0 auto",
    },
    back: {
      color: "#a9bfd3",
      fontSize: "13px",
      textDecoration: "none",
    },
    eyebrow: {
      color: "#f3ad45",
      fontSize: "11px",
      fontWeight: "800",
      letterSpacing: "2px",
      marginBottom: "10px",
    },
    heading: {
      fontSize: "clamp(28px, 4vw, 40px)",
      fontWeight: "800",
      margin: "8px 0",
      lineHeight: "1.2",
    },
    muted: {
      color: "#9aabc0",
      fontSize: "13px",
      lineHeight: "1.7",
    },
    section: {
      background: "linear-gradient(145deg, #132338, #0f1c2c)",
      border: "1px solid #293b50",
      borderRadius: "16px",
      padding: "24px",
      marginBottom: "22px",
    },
    sectionHeading: {
      fontSize: "19px",
      fontWeight: "800",
      marginBottom: "7px",
    },
    sectionNumber: {
      color: "#f3ad45",
      fontSize: "11px",
      fontWeight: "800",
      letterSpacing: "1.5px",
      marginBottom: "9px",
    },
    label: {
      display: "block",
      color: "#c5d2df",
      fontSize: "13px",
      fontWeight: "600",
      marginBottom: "8px",
    },
    input: {
      width: "100%",
      minWidth: 0,
      padding: "13px 14px",
      background: "#081321",
      border: "1px solid #40536b",
      borderRadius: "9px",
      color: "#f4f7fb",
      fontSize: "14px",
      outline: "none",
    },
    primaryButton: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "9px",
      padding: "13px 20px",
      background: "linear-gradient(135deg, #ffd18a, #f3ad45)",
      color: "#172235",
      border: "1px solid #f3ad45",
      borderRadius: "10px",
      fontSize: "13px",
      fontWeight: "800",
      textDecoration: "none",
      cursor: "pointer",
    },
    secondaryButton: {
      padding: "10px 15px",
      background: "#081321",
      border: "1px solid #40536b",
      borderRadius: "9px",
      color: "#c5d2df",
      fontSize: "12px",
      fontWeight: "700",
      cursor: "pointer",
    },
  };

  useEffect(() => {
    let mounted = true;

    async function checkAdmin() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!mounted) return;

      if (authError || !user) {
        router.replace("/login?next=/admin/mock-tests/builder");
        return;
      }

      const { data: membership, error: membershipError } =
        await supabase
          .from("admin_memberships")
          .select("role, is_active")
          .eq("user_id", user.id)
          .maybeSingle();

      if (!mounted) return;

      if (
        membershipError ||
        !membership ||
        !membership.is_active ||
        !["owner", "content_admin"].includes(membership.role)
      ) {
        router.replace("/admin");
        return;
      }

      setAuthorized(true);
      setChecking(false);
    }

    checkAdmin();

    return () => {
      mounted = false;
    };
  }, [router, supabase]);

  useEffect(() => {
    if (authorized) {
      loadBuilderData();
    }
  }, [authorized, subjectId, topicId, grade]);

  async function loadBuilderData() {
    setLoading(true);
    setError("");

    if (!subjectId || !topicId) {
      setError(
        "Subject or topic information is missing. Open the builder from a topic."
      );
      setLoading(false);
      return;
    }

    const [subjectResult, topicResult, questionResult] =
      await Promise.all([
        supabase
          .from("subjects")
          .select("id, name, grade")
          .eq("id", subjectId)
          .eq("grade", grade)
          .maybeSingle(),

        supabase
          .from("topics")
          .select("id, name, subject_id")
          .eq("id", topicId)
          .eq("subject_id", subjectId)
          .maybeSingle(),

        supabase
          .from("questions")
          .select(
            "id, question_text, question_assamese, option_a, option_b, option_c, option_d, difficulty"
          )
          .eq("subject_id", subjectId)
          .eq("topic_id", topicId)
          .order("id", { ascending: false }),
      ]);

    if (subjectResult.error || !subjectResult.data) {
      setError(
        "Unable to load subject: " +
          (subjectResult.error?.message || "Subject not found.")
      );
      setLoading(false);
      return;
    }

    if (topicResult.error || !topicResult.data) {
      setError(
        "Unable to load topic: " +
          (topicResult.error?.message || "Topic not found.")
      );
      setLoading(false);
      return;
    }

    if (questionResult.error) {
      setError(
        "Unable to load questions: " + questionResult.error.message
      );
      setLoading(false);
      return;
    }

    setSubject(subjectResult.data);
    setTopic(topicResult.data);
    setQuestions(questionResult.data || []);
    setLoading(false);
  }

  const visibleQuestions = useMemo(() => {
    if (difficultyFilter === "all") return questions;

    return questions.filter(
      (question) =>
        (question.difficulty || "").toLowerCase() === difficultyFilter
    );
  }, [questions, difficultyFilter]);

  function toggleQuestion(id) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function selectAllVisible() {
    setSelectedIds((current) => {
      const combined = new Set([
        ...current,
        ...visibleQuestions.map((question) => question.id),
      ]);
      return [...combined];
    });
  }

  function clearVisibleSelection() {
    const visibleIds = new Set(
      visibleQuestions.map((question) => question.id)
    );

    setSelectedIds((current) =>
      current.filter((id) => !visibleIds.has(id))
    );
  }

  async function createTest(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setCreatedTestId(null);

    if (!title.trim()) {
      setError("Please enter a test title.");
      return;
    }

    if (selectedIds.length === 0) {
      setError("Please select at least one question.");
      return;
    }

    const durationMinutes = Number(duration);

    if (!Number.isInteger(durationMinutes) || durationMinutes < 1) {
      setError("Enter a valid test duration.");
      return;
    }

    setSaving(true);

    const { data: test, error: testError } = await supabase
      .from("mock_tests")
      .insert({
        title: title.trim(),
        description: description.trim() || null,
        duration_minutes: durationMinutes,
        total_marks: selectedIds.length,
        status: "draft",
        grade,
        test_category: "regular",
        test_type: "topic_wise",
        subject_id: Number(subjectId),
        topic_id: Number(topicId),
      })
      .select("id")
      .single();

    if (testError) {
      setError("Could not create the test: " + testError.message);
      setSaving(false);
      return;
    }

    const mappingRows = selectedIds.map((questionId, index) => ({
      mock_test_id: test.id,
      question_id: questionId,
      question_order: index + 1,
    }));

    const { error: mappingError } = await supabase
      .from("mock_test_questions")
      .insert(mappingRows);

    if (mappingError) {
      setError(
        "The draft test was created, but adding its questions failed. " +
          "Test ID: " +
          test.id +
          ". Error: " +
          mappingError.message
      );
      setSaving(false);
      return;
    }

    setSuccess(
      `Draft created successfully! Test ID: ${test.id}. ` +
        `${selectedIds.length} questions added.`
    );

    setCreatedTestId(test.id);
    setSaving(false);
  }

  if (checking) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <div style={styles.section}>
            Checking administrator access...
          </div>
        </div>
      </main>
    );
  }

  if (!authorized) return null;

  if (loading) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <div style={styles.section}>
            Loading test builder...
          </div>
        </div>
      </main>
    );
  }

  const questionBankUrl =
    `/admin/question-bank?grade=${grade}` +
    `&subjectId=${subjectId}` +
    `&topicId=${topicId}` +
    `&returnTo=builder`;

  const totalSelected = selectedIds.length;

  return (
    <main style={styles.page}>
      <div style={styles.container}>

        {/* Header */}
        <Link
          href="/admin/mock-tests/topic-wise"
          style={styles.back}
        >
          ← Back to Topic-wise Mock Tests
        </Link>

        <header style={{ marginTop: "30px", marginBottom: "30px" }}>
          <p style={styles.eyebrow}>
            ASSAM ASTRA · TEST BUILDER
          </p>

          <h1 style={styles.heading}>
            Create Topic-wise Test
          </h1>

          {subject && topic && (
            <p style={styles.muted}>
              {grade === "grade-iii" ? "Grade III" : "Grade IV"}
              {" / "}
              {subject.name}
              {" / "}
              {topic.name}
            </p>
          )}
        </header>

        {/* Error message */}
        {error && (
          <div
            style={{
              marginBottom: "20px",
              padding: "15px",
              borderRadius: "10px",
              border: "1px solid #71323e",
              background: "#351b22",
              color: "#ffb7c0",
              fontSize: "13px",
            }}
          >
            {error}
          </div>
        )}

        {/* Success message */}
        {success && (
          <div
            style={{
              marginBottom: "20px",
              padding: "18px",
              borderRadius: "12px",
              border: "1px solid #28764a",
              background: "#102d22",
              color: "#a9f0c6",
              fontSize: "13px",
            }}
          >
            <strong>{success}</strong>
            <p style={{ marginTop: "7px" }}>
              The test is saved as a draft. It is not published to students.
            </p>
            {createdTestId && (
              <p style={{ marginTop: "12px" }}>
                <Link
                  href="/admin/mock-tests/topic-wise"
                  style={{ color: "#ffd18a", fontWeight: "700" }}
                >
                  Return to Topic-wise Mock Tests →
                </Link>
              </p>
            )}
          </div>
        )}

        <form onSubmit={createTest}>

          {/* Section 1: Test details */}
          <section style={styles.section}>
            <p style={styles.sectionNumber}>SECTION 01</p>

            <h2 style={styles.sectionHeading}>
              Test Details
            </h2>

            <p style={{ ...styles.muted, marginBottom: "22px" }}>
              Give your examination a title, description and time limit.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "20px",
              }}
            >
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={styles.label}>
                  Test Title *
                </label>

                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Example: Number System Practice Test 1"
                  style={styles.input}
                  required
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={styles.label}>
                  Test Description
                </label>

                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Write a short description of this test..."
                  rows={3}
                  style={{
                    ...styles.input,
                    resize: "vertical",
                    lineHeight: "1.6",
                  }}
                />
              </div>

              <div>
                <label style={styles.label}>
                  Duration (minutes) *
                </label>

                <input
                  type="number"
                  min="1"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  style={styles.input}
                  required
                />
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: "12px",
                marginTop: "23px",
              }}
            >
              {[
                ["Marks per question", "1 mark"],
                ["Total questions", totalSelected],
                ["Total marks", totalSelected],
              ].map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    background: "#081321",
                    border: "1px solid #293b50",
                    borderRadius: "10px",
                    padding: "14px",
                  }}
                >
                  <p style={styles.muted}>{label}</p>
                  <p
                    style={{
                      color: "#ffd18a",
                      fontSize: "20px",
                      fontWeight: "800",
                      marginTop: "5px",
                    }}
                  >
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Question bank shortcut */}
          <section
            style={{
              ...styles.section,
              borderColor: "#70532c",
              background: "linear-gradient(120deg, #1c2b3c, #172338)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "18px",
              }}
            >
              <div style={{ flex: "1 1 250px" }}>
                <p style={styles.sectionNumber}>
                  CENTRAL QUESTION BANK
                </p>

                <h2 style={styles.sectionHeading}>
                  Need more questions?
                </h2>

                <p style={styles.muted}>
                  Create a new question for {subject?.name || "this subject"}
                  {" / "}
                  {topic?.name || "this topic"}.
                  The selected grade, subject and topic will be passed to
                  the Question Bank.
                </p>
              </div>

              <Link
                href={questionBankUrl}
                style={styles.primaryButton}
              >
                <span style={{ fontSize: "18px" }}>＋</span>
                Create New Question
              </Link>
            </div>
          </section>

          {/* Section 3: Question selection */}
          <section style={styles.section}>
            <p style={styles.sectionNumber}>SECTION 02</p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                marginBottom: "10px",
              }}
            >
              <h2 style={styles.sectionHeading}>
                Select Questions
              </h2>

              <span
                style={{
                  background: "#263a50",
                  color: "#ffd18a",
                  padding: "8px 14px",
                  borderRadius: "30px",
                  fontSize: "12px",
                  fontWeight: "800",
                }}
              >
                {totalSelected} selected
              </span>
            </div>

            <p style={{ ...styles.muted, marginBottom: "20px" }}>
              Choose questions from this topic. You can mix Easy, Medium
              and Hard questions.
            </p>

            {/* Difficulty filters */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "9px",
                marginBottom: "18px",
              }}
            >
              {["all", "easy", "medium", "hard"].map((level) => {
                const active = difficultyFilter === level;

                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficultyFilter(level)}
                    style={{
                      ...styles.secondaryButton,
                      ...(active
                        ? {
                            background: "#f3ad45",
                            color: "#172235",
                            borderColor: "#f3ad45",
                          }
                        : {}),
                    }}
                  >
                    {level === "all"
                      ? "All difficulties"
                      : level.charAt(0).toUpperCase() + level.slice(1)}
                  </button>
                );
              })}
            </div>

            {/* Selection controls */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                marginBottom: "20px",
              }}
            >
              <button
                type="button"
                onClick={selectAllVisible}
                style={styles.secondaryButton}
              >
                Select All Visible
              </button>

              <button
                type="button"
                onClick={clearVisibleSelection}
                style={styles.secondaryButton}
              >
                Clear Visible Selection
              </button>
            </div>

            <p style={{ ...styles.muted, marginBottom: "15px" }}>
              Showing {visibleQuestions.length} of {questions.length} questions
            </p>

            {/* Question cards */}
            {visibleQuestions.length === 0 ? (
              <div
                style={{
                  border: "1px dashed #40536b",
                  background: "#081321",
                  borderRadius: "12px",
                  padding: "30px 20px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "32px", marginBottom: "10px" }}>
                  📚
                </div>

                <h3 style={{ fontWeight: "800", marginBottom: "8px" }}>
                  No questions found
                </h3>

                <p style={styles.muted}>
                  There are no questions available for this difficulty filter.
                  You can add questions through the Central Question Bank.
                </p>

                <Link
                  href={questionBankUrl}
                  style={{
                    ...styles.primaryButton,
                    marginTop: "18px",
                  }}
                >
                  ＋ Create New Question
                </Link>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "13px" }}>
                {visibleQuestions.map((question, index) => {
                  const checked = selectedIds.includes(question.id);

                  return (
                    <label
                      key={question.id}
                      style={{
                        display: "block",
                        cursor: "pointer",
                        borderRadius: "13px",
                        border: checked
                          ? "1px solid #f3ad45"
                          : "1px solid #293b50",
                        background: checked
                          ? "#1b2c3e"
                          : "#081321",
                        padding: "18px",
                        transition: "border .2s, background .2s",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "14px",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleQuestion(question.id)}
                          style={{
                            width: "19px",
                            height: "19px",
                            marginTop: "3px",
                            flexShrink: 0,
                            accentColor: "#f3ad45",
                            cursor: "pointer",
                          }}
                        />

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "10px",
                              marginBottom: "13px",
                            }}
                          >
                            <span
                              style={{
                                color: "#9aabc0",
                                fontSize: "11px",
                                fontWeight: "700",
                              }}
                            >
                              QUESTION {index + 1} · ID #{question.id}
                            </span>

                            <span
                              style={{
                                background: "#263a50",
                                color: "#ffd18a",
                                padding: "5px 10px",
                                borderRadius: "20px",
                                fontSize: "10px",
                                fontWeight: "800",
                                textTransform: "capitalize",
                              }}
                            >
                              {question.difficulty || "Unspecified"}
                            </span>
                          </div>

                          <p
                            style={{
                              fontSize: "15px",
                              lineHeight: "1.7",
                              fontWeight: "700",
                              color: "#f4f7fb",
                            }}
                          >
                            {question.question_text}
                          </p>

                          {question.question_assamese && (
                            <p
                              style={{
                                fontSize: "14px",
                                lineHeight: "1.7",
                                color: "#a9bfd3",
                                marginTop: "8px",
                              }}
                            >
                              {question.question_assamese}
                            </p>
                          )}

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(180px, 1fr))",
                              gap: "9px",
                              marginTop: "16px",
                            }}
                          >
                            {["a", "b", "c", "d"].map((option) => (
                              <div
                                key={option}
                                style={{
                                  padding: "10px 12px",
                                  background: "#132338",
                                  border: "1px solid #293b50",
                                  borderRadius: "8px",
                                  color: "#c5d2df",
                                  fontSize: "12px",
                                  lineHeight: "1.6",
                                }}
                              >
                                <strong style={{ color: "#ffd18a" }}>
                                  {option.toUpperCase()}.
                                </strong>{" "}
                                {question[`option_${option}`]}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 4: Save test */}
          <section
            style={{
              ...styles.section,
              borderColor: "#70532c",
            }}
          >
            <p style={styles.sectionNumber}>SECTION 03</p>

            <h2 style={styles.sectionHeading}>
              Save Test
            </h2>

            <p style={styles.muted}>
              Your test will be saved as a draft. Students will not see it
              until it is published.
            </p>

            <div
              style={{
                background: "#081321",
                border: "1px solid #293b50",
                borderRadius: "11px",
                padding: "16px",
                marginTop: "20px",
                marginBottom: "20px",
              }}
            >
              <p style={styles.muted}>TEST SUMMARY</p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "25px",
                  marginTop: "12px",
                }}
              >
                <div>
                  <p style={styles.muted}>Questions</p>
                  <strong style={{ fontSize: "22px", color: "#ffd18a" }}>
                    {totalSelected}
                  </strong>
                </div>

                <div>
                  <p style={styles.muted}>Total Marks</p>
                  <strong style={{ fontSize: "22px", color: "#ffd18a" }}>
                    {totalSelected}
                  </strong>
                </div>

                <div>
                  <p style={styles.muted}>Duration</p>
                  <strong style={{ fontSize: "22px", color: "#ffd18a" }}>
                    {duration || 0} min
                  </strong>
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "13px",
              }}
            >
              <button
                type="submit"
                disabled={saving || totalSelected === 0}
                style={{
                  ...styles.primaryButton,
                  opacity: saving || totalSelected === 0 ? 0.5 : 1,
                  cursor:
                    saving || totalSelected === 0
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                {saving ? "Saving Test..." : "Save Test as Draft"}
              </button>

              <Link
                href="/admin/mock-tests/topic-wise"
                style={{
                  color: "#a9bfd3",
                  fontSize: "13px",
                  textDecoration: "none",
                  padding: "12px",
                }}
              >
                Cancel
              </Link>
            </div>
          </section>
        </form>
      </div>
    </main>
  );
}
export default function TopicTestBuilderPage() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            minHeight: "100vh",
            background: "#081321",
            color: "#f4f7fb",
            padding: "40px 20px",
          }}
        >
          Loading test builder...
        </main>
      }
    >
      <TopicTestBuilderContent />
    </Suspense>
  );
}