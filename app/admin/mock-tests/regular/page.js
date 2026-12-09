
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function RegularMockTestsPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [role, setRole] = useState("");
  const [grade, setGrade] = useState("grade-iii");
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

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
      marginTop: "30px",
    },
    heading: {
      fontSize: "clamp(29px, 4vw, 42px)",
      fontWeight: "800",
      margin: "10px 0",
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
    button: {
      background: "#14263a",
      color: "#dce7f1",
      border: "1px solid #40536b",
      borderRadius: "9px",
      padding: "11px 18px",
      fontWeight: "700",
      fontSize: "13px",
      cursor: "pointer",
    },
    card: {
      background: "linear-gradient(145deg, #132338, #0f1c2c)",
      border: "1px solid #293b50",
      borderRadius: "14px",
      padding: "22px",
      marginTop: "15px",
    },
    gold: {
      color: "#ffd18a",
    },
  };

  // ADMIN AUTHENTICATION
  useEffect(() => {
    let mounted = true;

    async function checkAdmin() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!mounted) return;

      if (authError || !user) {
        router.replace("/login?next=/admin/mock-tests/regular");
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

      setRole(membership.role);
      setAuthorized(true);
      setChecking(false);
    }

    checkAdmin();

    return () => {
      mounted = false;
    };
  }, [router, supabase]);

  // LOAD REGULAR MOCK TESTS
  useEffect(() => {
    if (authorized) {
      loadTests();
    }
  }, [authorized, grade, refreshKey]);

  async function loadTests() {
    setLoading(true);
    setError("");
    setTests([]);

    const { data, error: queryError } = await supabase
      .from("mock_tests")
      .select(
        "id, title, description, duration_minutes, total_marks, status, grade, test_type, test_category"
      )
      .eq("grade", grade)
      .eq("test_category", "regular")
      .in("test_type", ["full_length", "subject_wise"])
      .order("id", { ascending: false });

    if (queryError) {
      console.error("Mock test loading error:", queryError);
      setError(
        "Unable to load mock tests: " + queryError.message
      );
      setLoading(false);
      return;
    }

    const rows = data || [];

    // LOAD ACTUAL QUESTION COUNTS
    const testsWithCounts = await Promise.all(
      rows.map(async (test) => {
        const { count, error: countError } = await supabase
          .from("mock_test_questions")
          .select("question_id", {
            count: "exact",
            head: true,
          })
          .eq("mock_test_id", test.id);

        if (countError) {
          console.error(
            "Question count error for test",
            test.id,
            countError
          );
        }

        return {
          ...test,
          questionCount: countError ? null : count,
          countError: countError?.message || "",
        };
      })
    );

    setTests(testsWithCounts);
    setLoading(false);

    // DIAGNOSTIC
    const importedTest = rows.find((test) => Number(test.id) === 2);

    if (!importedTest) {
      console.warn(
        "Test ID 2 is not visible to this browser session. Check mock_tests SELECT RLS policy."
      );
    }
  }

  function refreshTests() {
    setRefreshKey((value) => value + 1);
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

        <Link href="/admin/mock-tests" style={styles.back}>
          ← Back to Mock Test Management
        </Link>

        <div style={{ marginBottom: "35px" }}>
          <p style={styles.eyebrow}>
            ASSAM ASTRA · TEST MANAGEMENT
          </p>

          <h1 style={styles.heading}>
            Regular Mock Tests
          </h1>

          <p style={styles.muted}>
            Manage full-length and subject-wise examination
            practice tests for Grade III and Grade IV.
          </p>

          <p style={styles.muted}>
            Signed in with admin role: <strong>{role}</strong>
          </p>
        </div>

        {/* GRADE SELECTION */}
        <section style={{ marginBottom: "30px" }}>
          <h2 style={{ fontSize: "19px", marginBottom: "15px" }}>
            Select Grade
          </h2>

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {[
              { value: "grade-iii", label: "Grade III" },
              { value: "grade-iv", label: "Grade IV" },
            ].map((item) => {
              const active = grade === item.value;

              return (
                <button
                  key={item.value}
                  onClick={() => setGrade(item.value)}
                  style={{
                    ...styles.button,
                    ...(active
                      ? {
                          background: "#f3ad45",
                          color: "#172235",
                          borderColor: "#f3ad45",
                        }
                      : {}),
                  }}
                >
                  {item.label} {active ? "✓" : ""}
                </button>
              );
            })}
          </div>
        </section>

        {/* TEST LIBRARY */}
        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "20px", margin: "0 0 5px" }}>
                {grade === "grade-iii" ? "Grade III" : "Grade IV"}
                {" "}Test Library
              </h2>

              <p style={styles.muted}>
                {tests.length} test(s) found
              </p>
            </div>

            <button
              onClick={refreshTests}
              style={styles.button}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {error && (
            <div
              style={{
                marginTop: "18px",
                padding: "14px",
                borderRadius: "9px",
                background: "#3a2028",
                color: "#ffb9b9",
              }}
            >
              {error}
            </div>
          )}

          {loading && (
            <p style={{ ...styles.muted, marginTop: "20px" }}>
              Loading mock tests...
            </p>
          )}

          {!loading && !error && tests.length === 0 && (
            <div style={{ marginTop: "22px" }}>
              <h3>No regular mock tests found.</h3>
              <p style={styles.muted}>
                No full-length or subject-wise tests are
                currently visible to this admin account.
              </p>
            </div>
          )}

          {!loading &&
            tests.map((test) => (
              <article key={test.id} style={styles.card}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div style={{ flex: "1 1 250px" }}>
                    <p
                      style={{
                        color: "#f3ad45",
                        fontSize: "10px",
                        fontWeight: "800",
                        letterSpacing: "1.5px",
                      }}
                    >
                      {test.test_type === "full_length"
                        ? "FULL-LENGTH MOCK TEST"
                        : "SUBJECT-WISE MOCK TEST"}
                    </p>

                    <h3
                      style={{
                        fontSize: "19px",
                        lineHeight: "1.4",
                        margin: "8px 0",
                      }}
                    >
                      {test.title}
                    </h3>

                    <p style={styles.muted}>
                      {test.description || "No description available."}
                    </p>
                  </div>

                  <span
                    style={{
                      background:
                        test.status === "published"
                          ? "#174b38"
                          : "#49391d",
                      color:
                        test.status === "published"
                          ? "#a8f0c7"
                          : "#ffd18a",
                      padding: "7px 12px",
                      borderRadius: "20px",
                      fontSize: "11px",
                      fontWeight: "800",
                      textTransform: "uppercase",
                    }}
                  >
                    {test.status || "unknown"}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "25px",
                    marginTop: "22px",
                    paddingTop: "17px",
                    borderTop: "1px solid #293b50",
                  }}
                >
                  <div>
                    <p style={styles.muted}>Questions</p>
                    <strong style={styles.gold}>
                      {test.questionCount === null
                        ? "Permission issue"
                        : test.questionCount}
                    </strong>
                  </div>

                  <div>
                    <p style={styles.muted}>Duration</p>
                    <strong>
                      {test.duration_minutes} minutes
                    </strong>
                  </div>

                  <div>
                    <p style={styles.muted}>Total marks</p>
                    <strong>{test.total_marks}</strong>
                  </div>

                  <div>
                    <p style={styles.muted}>Test ID</p>
                    <strong>#{test.id}</strong>
                  </div>
                </div>

                {test.countError && (
                  <p
                    style={{
                      ...styles.muted,
                      color: "#ffb9b9",
                      marginTop: "12px",
                    }}
                  >
                    Question count error: {test.countError}
                  </p>
                )}

                <div
                  style={{
                    marginTop: "18px",
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <Link
                    href={`/cbt/${test.id}`}
                    style={{
                      ...styles.button,
                      display: "inline-block",
                      textDecoration: "none",
                    }}
                  >
                    Preview CBT →
                  </Link>
                </div>
              </article>
            ))}
        </section>

        <p style={{ ...styles.muted, marginTop: "20px" }}>
          Draft tests are not available to ordinary students
          until they are published.
        </p>
      </div>
    </main>
  );
}
