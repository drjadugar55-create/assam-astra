
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function TopicWiseMockTestsPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [grade, setGrade] = useState("grade-iii");
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [tests, setTests] = useState([]);

  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);

  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [loadingTests, setLoadingTests] = useState(false);
  const [error, setError] = useState("");

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#081321",
      color: "#f4f7fb",
      padding: "35px 20px 75px",
    },
    container: {
      maxWidth: "1120px",
      margin: "0 auto",
    },
    backLink: {
      color: "#a9bfd3",
      fontSize: "13px",
      textDecoration: "none",
    },
    eyebrow: {
      color: "#f3ad45",
      fontSize: "11px",
      fontWeight: "800",
      letterSpacing: "2px",
      marginTop: "30px",
    },
    heading: {
      fontSize: "clamp(29px, 4vw, 42px)",
      fontWeight: "800",
      margin: "10px 0",
    },
    subtitle: {
      color: "#9aabc0",
      fontSize: "14px",
      lineHeight: "1.7",
    },
    section: {
      marginTop: "35px",
    },
    sectionTitle: {
      fontSize: "20px",
      fontWeight: "800",
      marginBottom: "16px",
    },
    card: {
      background: "linear-gradient(145deg, #132338, #0f1c2c)",
      border: "1px solid #293b50",
      borderRadius: "14px",
      padding: "20px",
      textAlign: "left",
      color: "#f4f7fb",
      width: "100%",
      cursor: "pointer",
      transition: "border-color .2s, transform .2s",
    },
    selectedCard: {
      background: "#142d47",
      border: "1px solid #f3ad45",
      boxShadow: "0 0 0 1px #f3ad4520",
    },
    goldButton: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      background: "linear-gradient(135deg, #ffd18a, #f3ad45)",
      color: "#172235",
      padding: "13px 21px",
      borderRadius: "10px",
      fontSize: "13px",
      fontWeight: "800",
      textDecoration: "none",
      border: "1px solid #f3ad45",
      transition: "transform .2s, box-shadow .2s",
    },
    secondaryButton: {
      background: "#14263a",
      color: "#dce7f1",
      border: "1px solid #40536b",
      borderRadius: "9px",
      padding: "10px 17px",
      fontWeight: "700",
      fontSize: "13px",
      cursor: "pointer",
    },
    muted: {
      color: "#9aabc0",
      fontSize: "13px",
      lineHeight: "1.7",
    },
    panel: {
      background: "#112237",
      border: "1px solid #293b50",
      borderRadius: "14px",
      padding: "22px",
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
        router.replace("/login?next=/admin/mock-tests/topic-wise");
        return;
      }

      const { data: membership, error: memberError } =
        await supabase
          .from("admin_memberships")
          .select("role, is_active")
          .eq("user_id", user.id)
          .maybeSingle();

      if (!mounted) return;

      if (
        memberError ||
        !membership ||
        !membership.is_active ||
        !["owner", "content_admin", "reviewer"].includes(
          membership.role
        )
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
      loadSubjects();
    }
  }, [authorized, grade]);

  async function loadSubjects() {
    setLoadingSubjects(true);
    setError("");
    setSelectedSubject(null);
    setSelectedTopic(null);
    setTopics([]);
    setTests([]);

    const { data, error } = await supabase
      .from("subjects")
      .select("id, name, name_assamese, grade")
      .eq("grade", grade)
      .order("id");

    if (error) {
      setError("Unable to load subjects: " + error.message);
      setSubjects([]);
    } else {
      setSubjects(
        (data || []).filter(
          (subject) => subject.name !== "CBT Integration Test"
        )
      );
    }

    setLoadingSubjects(false);
  }

  async function selectSubject(subject) {
    setSelectedSubject(subject);
    setSelectedTopic(null);
    setTopics([]);
    setTests([]);
    setLoadingTopics(true);
    setError("");

    const { data, error } = await supabase
      .from("topics")
      .select(
        "id, name, name_assamese, description, sort_order, is_active"
      )
      .eq("subject_id", subject.id)
      .eq("is_active", true)
      .order("sort_order");

    if (error) {
      setError("Unable to load topics: " + error.message);
    } else {
      setTopics(data || []);
    }

    setLoadingTopics(false);
  }

  async function selectTopic(topic) {
    setSelectedTopic(topic);
    setTests([]);
    setLoadingTests(true);
    setError("");

    const { data, error } = await supabase
      .from("mock_tests")
      .select(
        "id, title, description, duration_minutes, total_marks, status, grade, test_type"
      )
      .eq("topic_id", topic.id)
      .eq("grade", grade)
      .eq("test_category", "regular")
      .eq("test_type", "topic_wise")
      .order("id", { ascending: false });

    if (error) {
      setError("Unable to load tests: " + error.message);
    } else {
      setTests(data || []);
    }

    setLoadingTests(false);
  }

  function changeGrade(newGrade) {
    setGrade(newGrade);
  }

  if (checking) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <div style={styles.panel}>
            Checking administrator access...
          </div>
        </div>
      </main>
    );
  }

  if (!authorized) return null;

  return (
    <main style={styles.page}>
      <div style={styles.container}>

        {/* Back navigation */}
        <Link
          href="/admin/mock-tests"
          style={styles.backLink}
        >
          ← Back to Mock Test Management
        </Link>

        {/* Page heading */}
        <div style={{ marginBottom: "35px" }}>
          <p style={styles.eyebrow}>
            ASSAM ASTRA · TEST MANAGEMENT
          </p>

          <h1 style={styles.heading}>
            Topic-wise Mock Tests
          </h1>

          <p style={styles.subtitle}>
            Create focused practice examinations for individual
            subjects and topics.
          </p>
        </div>

        {/* Grade selection */}
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>
            01. Select Grade
          </h2>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
            {[
              { value: "grade-iii", label: "Grade III" },
              { value: "grade-iv", label: "Grade IV" },
            ].map((item) => {
              const active = grade === item.value;

              return (
                <button
                  key={item.value}
                  onClick={() => changeGrade(item.value)}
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
                  {item.label}
                  {active ? " ✓" : ""}
                </button>
              );
            })}
          </div>
        </section>

        {/* Subject selection */}
        <section style={styles.section}>
          <div style={styles.sectionTitle}>
            02. Select Subject
          </div>

          {loadingSubjects ? (
            <p style={styles.muted}>Loading subjects...</p>
          ) : subjects.length === 0 ? (
            <div style={styles.panel}>
              <h3>No subjects available yet.</h3>
              <p style={styles.muted}>
                Subjects for this grade have not been added to the database.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                gap: "14px",
              }}
            >
              {subjects.map((subject) => {
                const active = selectedSubject?.id === subject.id;

                return (
                  <button
                    key={subject.id}
                    onClick={() => selectSubject(subject)}
                    style={{
                      ...styles.card,
                      ...(active ? styles.selectedCard : {}),
                    }}
                  >
                    <div
                      style={{
                        color: "#f3ad45",
                        fontSize: "11px",
                        fontWeight: "800",
                        marginBottom: "12px",
                      }}
                    >
                      SUBJECT
                    </div>

                    <h3 style={{ fontSize: "16px", fontWeight: "800" }}>
                      {subject.name}
                    </h3>

                    {subject.name_assamese && (
                      <p style={{ ...styles.muted, marginTop: "7px" }}>
                        {subject.name_assamese}
                      </p>
                    )}

                    <p
                      style={{
                        color: active ? "#ffd18a" : "#9aabc0",
                        fontSize: "12px",
                        marginTop: "18px",
                        fontWeight: "700",
                      }}
                    >
                      {active ? "Selected ✓" : "Select Subject →"}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Topic selection */}
        {selectedSubject && (
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>
              03. Select Topic
            </h2>

            <div style={{ ...styles.panel, marginBottom: "16px" }}>
              <p style={{ color: "#f3ad45", fontSize: "11px", fontWeight: "800" }}>
                SELECTED SUBJECT
              </p>
              <h3 style={{ fontSize: "18px", fontWeight: "800", marginTop: "5px" }}>
                {selectedSubject.name}
              </h3>
            </div>

            {loadingTopics ? (
              <p style={styles.muted}>Loading topics...</p>
            ) : topics.length === 0 ? (
              <div style={styles.panel}>
                No active topics found for this subject.
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                  gap: "12px",
                }}
              >
                {topics.map((topic) => {
                  const active = selectedTopic?.id === topic.id;

                  return (
                    <button
                      key={topic.id}
                      onClick={() => selectTopic(topic)}
                      style={{
                        ...styles.card,
                        ...(active ? styles.selectedCard : {}),
                      }}
                    >
                      <div
                        style={{
                          color: "#f3ad45",
                          fontSize: "11px",
                          fontWeight: "800",
                          marginBottom: "10px",
                        }}
                      >
                        TOPIC
                      </div>

                      <h3 style={{ fontSize: "16px", fontWeight: "800" }}>
                        {topic.name}
                      </h3>

                      {topic.name_assamese && (
                        <p style={{ ...styles.muted, marginTop: "6px" }}>
                          {topic.name_assamese}
                        </p>
                      )}

                      {topic.description && (
                        <p style={{ ...styles.muted, marginTop: "10px" }}>
                          {topic.description}
                        </p>
                      )}

                      <p
                        style={{
                          color: active ? "#ffd18a" : "#9aabc0",
                          fontSize: "12px",
                          marginTop: "16px",
                          fontWeight: "700",
                        }}
                      >
                        {active ? "Selected ✓" : "View topic tests →"}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Tests */}
        {selectedTopic && (
          <section style={styles.section}>
            <div
              style={{
                ...styles.panel,
                marginBottom: "18px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "18px",
              }}
            >
              <div>
                <p style={{ color: "#f3ad45", fontSize: "11px", fontWeight: "800" }}>
                  TEST MANAGEMENT
                </p>

                <h2 style={{ fontSize: "23px", fontWeight: "800", marginTop: "7px" }}>
                  {selectedTopic.name}
                </h2>

                <p style={styles.muted}>
                  {selectedSubject.name} ·{" "}
                  {grade === "grade-iii" ? "Grade III" : "Grade IV"}
                </p>

                <p style={{ ...styles.muted, marginTop: "8px" }}>
                  {tests.length} {tests.length === 1 ? "test" : "tests"} created
                </p>
              </div>

              <Link
                href={`/admin/mock-tests/builder?grade=${grade}&subjectId=${selectedSubject.id}&topicId=${selectedTopic.id}`}
                style={styles.goldButton}
              >
                <span style={{ fontSize: "19px" }}>＋</span>
                Create New Test
              </Link>
            </div>

            {loadingTests ? (
              <p style={styles.muted}>Loading tests...</p>
            ) : tests.length === 0 ? (
              <div
                style={{
                  ...styles.panel,
                  textAlign: "center",
                  padding: "38px 20px",
                }}
              >
                <div style={{ fontSize: "36px", marginBottom: "12px" }}>
                  📝
                </div>

                <h3 style={{ fontSize: "19px", fontWeight: "800" }}>
                  No tests created yet
                </h3>

                <p style={{ ...styles.muted, margin: "10px auto 20px", maxWidth: "450px" }}>
                  Start building practice examinations for this topic.
                  You can select existing questions or create new ones
                  through the Central Question Bank.
                </p>

                <Link
                  href={`/admin/mock-tests/builder?grade=${grade}&subjectId=${selectedSubject.id}&topicId=${selectedTopic.id}`}
                  style={styles.goldButton}
                >
                  ＋ Create Your First Test
                </Link>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "13px" }}>
                {tests.map((test) => (
                  <div
                    key={test.id}
                    style={styles.panel}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        gap: "12px",
                      }}
                    >
                      <div>
                        <h3 style={{ fontSize: "17px", fontWeight: "800" }}>
                          {test.title}
                        </h3>

                        {test.description && (
                          <p style={{ ...styles.muted, marginTop: "6px" }}>
                            {test.description}
                          </p>
                        )}
                      </div>

                      <span
                        style={{
                          background: "#263a50",
                          color: "#ffd18a",
                          padding: "6px 12px",
                          borderRadius: "30px",
                          fontSize: "11px",
                          height: "fit-content",
                          textTransform: "capitalize",
                        }}
                      >
                        {test.status}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "22px",
                        marginTop: "18px",
                        color: "#9aabc0",
                        fontSize: "13px",
                      }}
                    >
                      <span>⏱ {test.duration_minutes} minutes</span>
                      <span>★ {test.total_marks} marks</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Error message */}
        {error && (
          <div
            style={{
              marginTop: "25px",
              padding: "15px",
              background: "#351b22",
              border: "1px solid #71323e",
              borderRadius: "10px",
              color: "#ffb7c0",
              fontSize: "13px",
            }}
          >
            {error}
          </div>
        )}

        {/* Footer navigation */}
        <div
          style={{
            borderTop: "1px solid #293b50",
            marginTop: "45px",
            paddingTop: "22px",
          }}
        >
          <Link href="/admin" style={styles.backLink}>
            ← Back to Admin Dashboard
          </Link>
        </div>

      </div>
    </main>
  );
}
