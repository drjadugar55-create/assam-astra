"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLang } from "@/components/Site";
import { createClient } from "@/lib/supabase/client";

const qs = [
  {
    q: "Which is the constitutional head of an Indian state?",
    o: ["Chief Minister", "Governor", "Chief Secretary", "Speaker"],
    a: 1,
    x: "The Governor is the constitutional head of a state."
  },
  {
    q: "What is the capital of Assam?",
    o: ["Guwahati", "Jorhat", "Dispur", "Tezpur"],
    a: 2,
    x: "Dispur is the capital of Assam."
  },
  {
    q: "Which river flows through Assam?",
    o: ["Godavari", "Brahmaputra", "Narmada", "Krishna"],
    a: 1,
    x: "The Brahmaputra flows through Assam."
  },
  {
    q: "How many Houses does the Indian Parliament have?",
    o: ["One", "Two", "Three", "Four"],
    a: 1,
    x: "The Parliament has two Houses."
  },
  {
    q: "Which instrument measures temperature?",
    o: ["Barometer", "Thermometer", "Hygrometer", "Ammeter"],
    a: 1,
    x: "A thermometer measures temperature."
  }
];

export default function Section() {
  const { section } = useParams();
  const { lang } = useLang();
  const router = useRouter();

  const [supabase] = useState(() => createClient());
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const e = lang === "en";

  const [filter, F] = useState("All");
  const [show, S] = useState({});
  const [started, T] = useState(false);
  const [idx, I] = useState(0);
  const [answers, A] = useState({});
  const [done, D] = useState(false);

  const [mockTests, setMockTests] = useState([]);
  const [loadingTests, setLoadingTests] = useState(false);
  const [testError, setTestError] = useState("");

  const [dashboardAttempts, setDashboardAttempts] = useState([]);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState("");

  const [adreSubjects, setAdreSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [subjectError, setSubjectError] = useState("");

  // DASHBOARD AUTHENTICATION
  useEffect(() => {
    if (section !== "dashboard") {
      setCheckingAuth(false);
      return;
    }

    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getUser();

      if (!mounted) return;

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setUser(data.user);
      setCheckingAuth(false);
    }

    checkSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (!session?.user) {
        setUser(null);
        router.replace("/login");
      } else {
        setUser(session.user);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [section, supabase, router]);

  // LOAD PUBLISHED MOCK TESTS
  useEffect(() => {
    if (section !== "mock-tests") return;

    let mounted = true;

    async function loadMockTests() {
      setLoadingTests(true);
      setTestError("");

      const { data, error } = await supabase
        .from("mock_tests")
        .select("id, title, description, duration_minutes, total_marks")
        .eq("status", "published")
        .order("id", { ascending: false });

      if (!mounted) return;

      if (error) {
        console.error("Mock tests loading error:", error);
        setTestError(
          "Unable to load mock tests. Please try again later."
        );
      } else {
        setMockTests(data || []);
      }

      setLoadingTests(false);
    }

    loadMockTests();

    return () => {
      mounted = false;
    };
  }, [section, supabase]);

  // LOAD DASHBOARD HISTORY
  useEffect(() => {
    if (section !== "dashboard" || !user) return;

    let mounted = true;

    async function loadDashboard() {
      setLoadingDashboard(true);
      setDashboardError("");

      const { data: attempts, error: attemptsError } = await supabase
        .from("test_attempts")
        .select("id, mock_test_id, score, started_at, completed_at, status")
        .eq("student_id", user.id)
        .order("started_at", { ascending: false });

      if (!mounted) return;

      if (attemptsError) {
        console.error("Dashboard attempts error:", attemptsError);
        setDashboardError(
          "Unable to load your examination history."
        );
        setLoadingDashboard(false);
        return;
      }

      const testIds = [
        ...new Set(
          (attempts || []).map((attempt) => attempt.mock_test_id)
        )
      ];

      let tests = [];

      if (testIds.length > 0) {
        const { data, error: testsError } = await supabase
          .from("mock_tests")
          .select("id, title, total_marks")
          .in("id", testIds);

        if (testsError) {
          console.error("Dashboard test details error:", testsError);
        } else {
          tests = data || [];
        }
      }

      if (!mounted) return;

      const testMap = Object.fromEntries(
        tests.map((test) => [test.id, test])
      );

      const history = (attempts || []).map((attempt) => ({
        ...attempt,
        test: testMap[attempt.mock_test_id] || null
      }));

      setDashboardAttempts(history);
      setLoadingDashboard(false);
    }

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, [section, user, supabase]);

  // LOAD ADRE SUBJECTS
  useEffect(() => {
    if (section !== "adre-grade-iii") return;

    let mounted = true;

    async function loadSubjects() {
      setLoadingSubjects(true);
      setSubjectError("");

      const { data, error } = await supabase
        .from("subjects")
        .select("id, name, name_assamese")
        .neq("name", "CBT Integration Test")
        .order("id", { ascending: true });

      if (!mounted) return;

      if (error) {
        console.error("Subject loading error:", error);
        setSubjectError("Unable to load subjects.");
      } else {
        setAdreSubjects(data || []);
      }

      setLoadingSubjects(false);
    }

    loadSubjects();

    return () => {
      mounted = false;
    };
  }, [section, supabase]);

  // PAGE CONTENT
  const pages = {
    "adre-grade-iii": [
      e ? "ADRE Grade III" : "ADRE তৃতীয় শ্ৰেণী",
      e
        ? "Assam Direct Recruitment — Grade III. Organise your preparation and access practice resources."
        : "অসম প্ৰত্যক্ষ নিযুক্তি — তৃতীয় শ্ৰেণী। প্ৰস্তুতি আৰু অনুশীলনৰ সমল ইয়াত চাওক।",
      "exam"
    ],

    "mock-tests": [
      e ? "Mock Tests" : "মক টেষ্ট",
      e
        ? "Try a five-question sample quiz. This is a demonstration, not an official paper."
        : "পাঁচটা নমুনা প্ৰশ্নৰ কুইজ চেষ্টা কৰক। এইটো চৰকাৰী প্ৰশ্নকাকত নহয়।",
      "quiz"
    ],

    "pyqs": [
      e ? "Previous Year Questions" : "পূৰ্বৰ বছৰৰ প্ৰশ্ন",
      e
        ? "Browse previous-year question papers or practise through online examinations."
        : "পূৰ্বৰ বছৰৰ প্ৰশ্নকাকত চাওক অথবা অনলাইন পৰীক্ষাৰ মাধ্যমেৰে অনুশীলন কৰক।",
      "pyq"
    ],

    "current-affairs": [
      e ? "Current Affairs" : "সাম্প্ৰতিক পৰিঘটনা",
      e
        ? "Daily, weekly and monthly current-affairs learning hub."
        : "দৈনিক, সাপ্তাহিক আৰু মাহেকীয়া সাম্প্ৰতিক পৰিঘটনাৰ শিক্ষণ কেন্দ্ৰ।",
      "news"
    ],

    "dashboard": [
      e ? "My Dashboard" : "মোৰ ডেশ্বব'ৰ্ড",
      e
        ? "Your personal student learning space."
        : "আপোনাৰ ব্যক্তিগত শিক্ষণ স্থান।",
      "dash"
    ]
  };

  const data = pages[section] || [
    e ? "Page not found" : "পৃষ্ঠা পোৱা নগ'ল",
    "",
    "404"
  ];

  const subjects = [
    "All",
    "Indian Polity",
    "Assam GK",
    "General Science"
  ];

  const demo = [
    [
      "Indian Polity",
      "Who appoints the Governor of an Indian state?",
      "The President appoints the Governor under Article 155."
    ],
    [
      "Assam GK",
      "Which major river flows through Assam?",
      "The Brahmaputra is the principal river system flowing through Assam."
    ],
    [
      "General Science",
      "Which unit measures electric current?",
      "Electric current is measured in amperes."
    ]
  ];

  const score = qs.reduce(
    (n, q, i) => n + (answers[i] === q.a ? 1 : 0),
    0
  );

  if (section === "dashboard" && checkingAuth) {
    return (
      <div className="card">
        Checking your student account...
      </div>
    );
  }

  const studentName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Student";

  // COMMON CLICKABLE GRADE CARD STYLE
  const gradeCardStyle = {
    display: "block",
    color: "inherit",
    textDecoration: "none",
    cursor: "pointer",
    minWidth: "130px",
    transition: "transform 0.2s ease"
  };

  return (
    <>
      <div className="pagetitle">
        <small>
          {e
            ? "ASSAM ASTRA · STUDY CENTRE"
            : "ASSAM ASTRA · অধ্যয়ন কেন্দ্ৰ"}
        </small>

        <h1>{data[0]}</h1>
        <p>{data[1]}</p>
      </div>

      {/* ADRE GRADE III */}
      {section === "adre-grade-iii" && (
        <>
          <div className="notice warn">
            {e
              ? "Important: exam pattern, eligibility, syllabus and marking scheme can change by official recruitment notification. Verify the latest advertisement."
              : "গুৰুত্বপূৰ্ণ: পৰীক্ষাৰ আৰ্হি, যোগ্যতা আৰু পাঠ্যক্ৰম চৰকাৰী জাননী অনুসৰি সলনি হ'ব পাৰে। শেহতীয়া বিজ্ঞাপন পৰীক্ষা কৰক।"}
          </div>

          <h2>
            {e ? "Preparation areas" : "প্ৰস্তুতিৰ বিষয়সমূহ"}
          </h2>

          {loadingSubjects ? (
            <div className="card">
              {e
                ? "Loading subjects..."
                : "বিষয়সমূহ লোড হৈ আছে..."}
            </div>
          ) : subjectError ? (
            <div className="notice warn">
              {subjectError}
            </div>
          ) : adreSubjects.length === 0 ? (
            <div className="card">
              {e
                ? "No subjects are available yet."
                : "এতিয়াও কোনো বিষয় উপলব্ধ নাই।"}
            </div>
          ) : (
            <div className="grid">
              {adreSubjects.map((subject, index) => (
                <Link
                  href={`/subjects/${subject.id}`}
                  className="card"
                  key={subject.id}
                  style={gradeCardStyle}
                >
                  <small>
                    SUBJECT {String(index + 1).padStart(2, "0")}
                  </small>

                  <h3>
                    {e
                      ? subject.name
                      : subject.name_assamese}
                  </h3>

                  <p>
                    {e
                      ? subject.name_assamese
                      : subject.name}
                  </p>

                  <span className="muted">
                    {e
                      ? "Explore topics →"
                      : "অধ্যায়সমূহ চাওক →"}
                  </span>
                </Link>
              ))}
            </div>
          )}

          <div className="links">
            <Link href="/mock-tests">
              ◷ {e ? "Mock test practice" : "মক টেষ্ট অনুশীলন"} →
            </Link>

            <Link href="/pyqs">
              ▤ {e ? "Question library" : "প্ৰশ্নৰ সংগ্ৰহ"} →
            </Link>

            <Link href="/current-affairs">
              ◉ {e ? "Current affairs" : "সাম্প্ৰতিক পৰিঘটনা"} →
            </Link>
          </div>
        </>
      )}

      {/* MOCK TESTS */}
      {section === "mock-tests" && (
        <>
          <div className="notice">
            {e
              ? "Choose a published examination and start your practice."
              : "এখন প্ৰকাশিত পৰীক্ষা বাছনি কৰি অনুশীলন আৰম্ভ কৰক।"}
          </div>

          {loadingTests ? (
            <div className="card">
              {e
                ? "Loading available tests..."
                : "পৰীক্ষাসমূহ লোড হৈ আছে..."}
            </div>
          ) : testError ? (
            <div className="notice warn">
              {testError}
            </div>
          ) : mockTests.length === 0 ? (
            <div className="card">
              <h2>
                {e
                  ? "No tests available yet"
                  : "এতিয়াও কোনো পৰীক্ষা উপলব্ধ নাই"}
              </h2>

              <p>
                {e
                  ? "Published mock tests will appear here when they become available."
                  : "প্ৰকাশিত মক টেষ্ট ইয়াত দেখা যাব।"}
              </p>
            </div>
          ) : (
            <div className="grid">
              {mockTests.map((test) => (
                <article className="card" key={test.id}>
                  <small>ADRE · MOCK TEST</small>

                  <h2>{test.title}</h2>

                  <p>
                    {test.description ||
                      (e
                        ? "Practice examination"
                        : "অনুশীলন পৰীক্ষা")}
                  </p>

                  <div className="stats">
                    <div>
                      {test.duration_minutes}
                      <small>
                        {e ? "Minutes" : "মিনিট"}
                      </small>
                    </div>

                    <div>
                      {test.total_marks}
                      <small>
                        {e ? "Total marks" : "মুঠ নম্বৰ"}
                      </small>
                    </div>
                  </div>

                  <Link
                    className="btn"
                    href={`/cbt/${test.id}`}
                  >
                    {e
                      ? "Start Test →"
                      : "পৰীক্ষা আৰম্ভ কৰক →"}
                  </Link>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* PREVIOUS YEAR QUESTIONS */}
      {section === "pyqs" && (
        <>
          <div className="notice">
            {e
              ? "Prepare with previous-year question papers or attempt online PYQ examinations."
              : "পূৰ্বৰ বছৰৰ প্ৰশ্নকাকতৰ সহায়ত প্ৰস্তুতি চলাওক অথবা অনলাইন PYQ পৰীক্ষাত অংশগ্ৰহণ কৰক।"}
          </div>

          <div className="grid">

            {/* PYQ PDF LIBRARY */}
            <article className="card">
              <small>SECTION 01 · PYQ LIBRARY</small>

              <h2>
                {e ? "PYQ PDF Library" : "PYQ PDF সংগ্ৰহ"}
              </h2>

              <p>
                {e
                  ? "Access previous-year question papers for Assam government examinations. Read and download available PDFs."
                  : "অসম চৰকাৰৰ পৰীক্ষাসমূহৰ পূৰ্বৰ বছৰৰ প্ৰশ্নকাকত চাওক আৰু PDF ডাউনলোড কৰক।"}
              </p>

              <div className="stats">

                <Link
                  href="/pyqs/pdf/grade-iii"
                  className="card"
                  style={gradeCardStyle}
                >
                  <h2>III</h2>
                  <small>
                    {e ? "Grade III" : "তৃতীয় শ্ৰেণী"}
                  </small>
                  <span className="muted">
                    {e ? "Explore →" : "চাওক →"}
                  </span>
                </Link>

                <Link
                  href="/pyqs/pdf/grade-iv"
                  className="card"
                  style={gradeCardStyle}
                >
                  <h2>IV</h2>
                  <small>
                    {e ? "Grade IV" : "চতুৰ্থ শ্ৰেণী"}
                  </small>
                  <span className="muted">
                    {e ? "Explore →" : "চাওক →"}
                  </span>
                </Link>

              </div>

              <span className="muted">
                {e
                  ? "PDF papers · Free access"
                  : "PDF প্ৰশ্নকাকত · বিনামূলীয়া"}
              </span>

            </article>

            {/* PYQ MOCK TESTS */}
            <article className="card">
              <small>SECTION 02 · ONLINE EXAMINATION</small>

              <h2>
                {e ? "PYQ Mock Tests" : "PYQ মক টেষ্ট"}
              </h2>

              <p>
                {e
                  ? "Attempt previous-year questions in an online examination environment with a timer and performance results."
                  : "সময়সীমা আৰু ফলাফলৰ সুবিধাসহ অনলাইন পৰীক্ষাৰ মাধ্যমেৰে পূৰ্বৰ বছৰৰ প্ৰশ্নৰ অনুশীলন কৰক।"}
              </p>

              <div className="stats">

                <Link
                  href="/pyqs/mock-tests/grade-iii"
                  className="card"
                  style={gradeCardStyle}
                >
                  <h2>III</h2>
                  <small>
                    {e ? "Grade III" : "তৃতীয় শ্ৰেণী"}
                  </small>
                  <span className="muted">
                    {e ? "Explore →" : "চাওক →"}
                  </span>
                </Link>

                <Link
                  href="/pyqs/mock-tests/grade-iv"
                  className="card"
                  style={gradeCardStyle}
                >
                  <h2>IV</h2>
                  <small>
                    {e ? "Grade IV" : "চতুৰ্থ শ্ৰেণী"}
                  </small>
                  <span className="muted">
                    {e ? "Explore →" : "চাওক →"}
                  </span>
                </Link>

              </div>

              <span className="muted">
                {e
                  ? "Online CBT · Premium planned"
                  : "অনলাইন CBT · ভৱিষ্যতে প্ৰিমিয়াম"}
              </span>

            </article>

          </div>
        </>
      )}

      {/* CURRENT AFFAIRS */}
      {section === "current-affairs" && (
        <div className="grid">
          {(e
            ? [
                [
                  "Daily updates",
                  "Date-labelled news summaries and source links."
                ],
                [
                  "Weekly revision",
                  "Weekly exam-relevant digest."
                ],
                [
                  "Monthly compilation",
                  "Month-wise revision and practice."
                ],
                [
                  "Current affairs MCQs",
                  "Original questions with explanations."
                ]
              ]
            : [
                [
                  "দৈনিক খবৰ",
                  "তাৰিখ আৰু উৎসৰ লিংকসহ বাতৰিৰ সাৰাংশ।"
                ],
                [
                  "সাপ্তাহিক পুনৰালোচনা",
                  "সাপ্তাহিক পৰীক্ষাভিত্তিক সাৰাংশ।"
                ],
                [
                  "মাহেকীয়া সংকলন",
                  "মাহেকীয়া পুনৰালোচনা আৰু অনুশীলন।"
                ],
                [
                  "সাম্প্ৰতিক MCQ",
                  "ব্যাখ্যাসহ মূল প্ৰশ্ন।"
                ]
              ]
          ).map((x, i) => (
            <article className="card" key={i}>
              <small>SECTION 0{i + 1}</small>

              <h3>{x[0]}</h3>
              <p>{x[1]}</p>

              <span className="muted">
                {e
                  ? "Content will be published after verification."
                  : "যাচাইৰ পিছত সমল প্ৰকাশ কৰা হ'ব।"}
              </span>
            </article>
          ))}
        </div>
      )}

      {/* STUDENT DASHBOARD */}
      {section === "dashboard" && user && (
        <>
          <div className="card">
            <small>
              {e ? "STUDENT ACCOUNT" : "ছাত্ৰ একাউণ্ট"}
            </small>

            <h2>{studentName}</h2>
            <p>{user.email}</p>

            <p>
              {e
                ? "Welcome back to your ASSAM ASTRA learning space."
                : "ASSAM ASTRA-লৈ পুনৰ স্বাগতম।"}
            </p>
          </div>

          {loadingDashboard ? (
            <div className="card">
              Loading your performance...
            </div>
          ) : dashboardError ? (
            <div className="notice warn">
              {dashboardError}
            </div>
          ) : (
            <>
              {(() => {
                const completed = dashboardAttempts.filter(
                  (attempt) => attempt.completed_at
                );

                const percentages = completed
                  .filter(
                    (attempt) => attempt.test?.total_marks > 0
                  )
                  .map(
                    (attempt) =>
                      (Number(attempt.score || 0) /
                        Number(attempt.test.total_marks)) *
                      100
                  );

                const average = percentages.length
                  ? percentages.reduce(
                      (sum, value) => sum + value,
                      0
                    ) / percentages.length
                  : 0;

                const best = percentages.length
                  ? Math.max(...percentages)
                  : 0;

                return (
                  <>
                    <h2>Your Performance</h2>

                    <div className="stats">
                      <div>
                        {completed.length}
                        <small>Tests completed</small>
                      </div>

                      <div>
                        {percentages.length
                          ? `${average.toFixed(1)}%`
                          : "—"}
                        <small>Average score</small>
                      </div>

                      <div>
                        {percentages.length
                          ? `${best.toFixed(1)}%`
                          : "—"}
                        <small>Best score</small>
                      </div>
                    </div>
                  </>
                );
              })()}

              <h2>Recent Examination History</h2>

              {dashboardAttempts.length === 0 ? (
                <div className="card">
                  <p>
                    You haven't attempted any examinations yet.
                  </p>

                  <Link
                    className="btn"
                    href="/mock-tests"
                  >
                    Explore Mock Tests →
                  </Link>
                </div>
              ) : (
                <div className="grid">
                  {dashboardAttempts
                    .slice(0, 10)
                    .map((attempt) => (
                      <article
                        className="card"
                        key={attempt.id}
                      >
                        <small>
                          {attempt.completed_at
                            ? "COMPLETED"
                            : (
                                attempt.status ||
                                "IN PROGRESS"
                              ).toUpperCase()}
                        </small>

                        <h3>
                          {attempt.test?.title || "Examination"}
                        </h3>

                        <p>
                          Score:{" "}
                          {attempt.completed_at
                            ? `${attempt.score ?? 0} / ${
                                attempt.test?.total_marks ?? "—"
                              }`
                            : "—"}
                        </p>

                        <small>
                          {attempt.started_at
                            ? new Date(
                                attempt.started_at
                              ).toLocaleDateString("en-IN")
                            : "—"}
                        </small>
                      </article>
                    ))}
                </div>
              )}
            </>
          )}

          <div className="links">
            <Link href="/profile">Edit Profile →</Link>

            <Link href="/change-password">
              Change Password →
            </Link>

            <Link href="/mock-tests">
              Explore Mock Tests →
            </Link>

            <Link href="/pyqs">
              Question Library →
            </Link>
          </div>
        </>
      )}

      {section === "404" && (
        <Link href="/">← Home</Link>
      )}
    </>
  );
}