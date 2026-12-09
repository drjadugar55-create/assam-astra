
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function QuestionBankPage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);

  const [grade, setGrade] = useState("grade-iii");

  const [form, setForm] = useState({
    question_category: "regular",
    subject_id: "",
    topic_id: "",
    question_text: "",
    question_assamese: "",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_option: "A",
    explanation: "",
    explanation_assamese: "",
    difficulty: "medium",
    pyq_exam_name: "",
    pyq_year: "",
    pyq_source: "",
    event_date: "",
    current_affairs_source: "",
    current_affairs_category: "",
  });

  const canCreate = role === "owner" || role === "content_admin";

  useEffect(() => {
    checkAccess();
  }, []);

  async function checkAccess() {
    setLoading(true);

    const { data: { user }, error: userError } =
      await supabase.auth.getUser();

    if (userError || !user) {
      setMessage("Please log in to access the Question Bank.");
      setLoading(false);
      return;
    }

    const { data: membership, error } = await supabase
      .from("admin_memberships")
      .select("role, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !membership) {
      setMessage("You do not have permission to access this page.");
      setLoading(false);
      return;
    }

    setRole(membership.role);
    await loadSubjects("grade-iii");
    setLoading(false);
  }

  async function loadSubjects(selectedGrade) {
    const { data, error } = await supabase
      .from("subjects")
      .select("id, name, name_assamese, grade")
      .eq("grade", selectedGrade)
      .neq("name", "CBT Integration Test")
      .order("name");

    if (error) {
      setMessage("Could not load subjects: " + error.message);
      setSubjects([]);
      return;
    }

    setSubjects(data || []);
  }

  async function loadTopics(subjectId) {
    setTopics([]);
    setForm((prev) => ({ ...prev, topic_id: "" }));

    if (!subjectId) return;

    const { data, error } = await supabase
      .from("topics")
      .select("id, name, name_assamese")
      .eq("subject_id", subjectId)
      .eq("is_active", true)
      .order("sort_order");

    if (error) {
      setMessage("Could not load topics: " + error.message);
      return;
    }

    setTopics(data || []);
  }

  function updateField(name, value) {
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleGradeChange(value) {
    setGrade(value);
    setSubjects([]);
    setTopics([]);

    setForm((prev) => ({
      ...prev,
      subject_id: "",
      topic_id: "",
    }));

    setMessage("");
    await loadSubjects(value);
  }

  async function saveQuestion(status) {
    setMessage("");

    if (!canCreate) {
      setMessage("You do not have permission to create questions.");
      return;
    }

    if (
      !form.question_text.trim() ||
      !form.option_a.trim() ||
      !form.option_b.trim() ||
      !form.option_c.trim() ||
      !form.option_d.trim()
    ) {
      setMessage("Please enter the question and all four options.");
      return;
    }

    if (!form.subject_id) {
      setMessage("Please select a subject.");
      return;
    }

    if (!["draft", "pending_review"].includes(status)) {
      setMessage("Invalid submission status.");
      return;
    }

    if (
      form.question_category === "pyq" &&
      form.pyq_year &&
      !/^\d{4}$/.test(form.pyq_year)
    ) {
      setMessage("Please enter a valid four-digit PYQ year.");
      return;
    }

    setSaving(true);

    const questionData = {
      grade,
      question_category: form.question_category,
      subject_id: Number(form.subject_id),
      topic_id: form.topic_id ? Number(form.topic_id) : null,
      question_text: form.question_text.trim(),
      question_assamese: form.question_assamese.trim() || null,
      option_a: form.option_a.trim(),
      option_b: form.option_b.trim(),
      option_c: form.option_c.trim(),
      option_d: form.option_d.trim(),
      correct_option: form.correct_option,
      explanation: form.explanation.trim() || null,
      explanation_assamese: form.explanation_assamese.trim() || null,
      difficulty: form.difficulty,
      pyq_exam_name:
        form.question_category === "pyq"
          ? form.pyq_exam_name.trim() || null
          : null,
      pyq_year:
        form.question_category === "pyq" && form.pyq_year
          ? Number(form.pyq_year)
          : null,
      pyq_source:
        form.question_category === "pyq"
          ? form.pyq_source.trim() || null
          : null,
      event_date:
        form.question_category === "current_affairs"
          ? form.event_date || null
          : null,
      current_affairs_source:
        form.question_category === "current_affairs"
          ? form.current_affairs_source.trim() || null
          : null,
      current_affairs_category:
        form.question_category === "current_affairs"
          ? form.current_affairs_category.trim() || null
          : null,
      review_status: status,
    };

    const { data, error } = await supabase
      .from("questions")
      .insert(questionData)
      .select("id")
      .single();

    setSaving(false);

    if (error) {
      setMessage("Error saving question: " + error.message);
      return;
    }

    setMessage(
      `Question #${data.id} ${
        status === "draft" ? "saved as draft" : "submitted for review"
      } successfully!`
    );

    setForm({
      question_category: "regular",
      subject_id: "",
      topic_id: "",
      question_text: "",
      question_assamese: "",
      option_a: "",
      option_b: "",
      option_c: "",
      option_d: "",
      correct_option: "A",
      explanation: "",
      explanation_assamese: "",
      difficulty: "medium",
      pyq_exam_name: "",
      pyq_year: "",
      pyq_source: "",
      event_date: "",
      current_affairs_source: "",
      current_affairs_category: "",
    });

    setTopics([]);
  }

  const inputClass =
    "w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500";

  const labelClass = "block text-sm font-medium mb-2 text-slate-300";

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6 text-white">
        Loading Question Bank...
      </div>
    );
  }

  if (message && !role) {
    return (
      <div className="max-w-5xl mx-auto p-6 text-white">
        <h1 className="text-2xl font-bold mb-3">Question Bank</h1>
        <p className="text-red-400">{message}</p>
      </div>
    );
  }

  return (
    <main className="question-bank-page max-w-5xl mx-auto p-4 md:p-8 text-white">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Central Question Bank</h1>
        <p className="text-slate-400 mt-2">
          Create and manage reusable questions for all Assam Astra mock tests.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <span className="bg-blue-900/50 text-blue-300 px-3 py-1 rounded-full text-sm">
            {grade === "grade-iii" ? "Grade III" : "Grade IV"}
          </span>
          <span className="bg-slate-800 text-slate-300 px-3 py-1 rounded-full text-sm">
            Role: {role.replace("_", " ")}
          </span>
        </div>
      </div>

      {!canCreate ? (
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-semibold mb-2">
            Reviewer Access
          </h2>
          <p className="text-slate-400">
            You can access question review workflows, but question creation
            is restricted to Owners and Content Admins. The review interface
            will be added separately.
          </p>
        </div>
      ) : (
        <div className="space-y-6">

          {/* Grade and category */}
          <section className="bg-slate-900 border border-slate-700 rounded-xl p-5">
            <h2 className="text-xl font-semibold mb-5">
              1. Question Classification
            </h2>

            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Select Grade</label>
                <select
                  className={inputClass}
                  value={grade}
                  onChange={(e) => handleGradeChange(e.target.value)}
                >
                  <option value="grade-iii">Grade III</option>
                  <option value="grade-iv">Grade IV</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Question Category</label>
                <select
                  className={inputClass}
                  value={form.question_category}
                  onChange={(e) =>
                    updateField("question_category", e.target.value)
                  }
                >
                  <option value="regular">Regular</option>
                  <option value="pyq">Previous Year Question (PYQ)</option>
                  <option value="current_affairs">Current Affairs</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Subject</label>
                <select
                  className={inputClass}
                  value={form.subject_id}
                  onChange={(e) => {
                    updateField("subject_id", e.target.value);
                    loadTopics(e.target.value);
                  }}
                >
                  <option value="">Select Subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                      {subject.name_assamese
                        ? ` / ${subject.name_assamese}`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Topic</label>
                <select
                  className={inputClass}
                  value={form.topic_id}
                  onChange={(e) =>
                    updateField("topic_id", e.target.value)
                  }
                  disabled={!form.subject_id}
                >
                  <option value="">Select Topic (Optional)</option>
                  {topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.name}
                      {topic.name_assamese
                        ? ` / ${topic.name_assamese}`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Difficulty</label>
                <select
                  className={inputClass}
                  value={form.difficulty}
                  onChange={(e) =>
                    updateField("difficulty", e.target.value)
                  }
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>
          </section>

          {/* Question text */}
          <section className="bg-slate-900 border border-slate-700 rounded-xl p-5">
            <h2 className="text-xl font-semibold mb-5">
              2. Question
            </h2>

            <div className="space-y-5">
              <div>
                <label className={labelClass}>
                  Question in English *
                </label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={form.question_text}
                  onChange={(e) =>
                    updateField("question_text", e.target.value)
                  }
                  placeholder="Enter question in English..."
                />
              </div>

              <div>
                <label className={labelClass}>
                  Question in Assamese
                </label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={form.question_assamese}
                  onChange={(e) =>
                    updateField("question_assamese", e.target.value)
                  }
                  placeholder="অসমীয়াত প্ৰশ্ন লিখক..."
                />
              </div>
            </div>
          </section>

          {/* Options */}
          <section className="bg-slate-900 border border-slate-700 rounded-xl p-5">
            <h2 className="text-xl font-semibold mb-2">
              3. Answer Options
            </h2>

            <p className="text-sm text-slate-400 mb-5">
              Enter all four options and select the correct answer.
            </p>

            <div className="grid md:grid-cols-2 gap-5">
              {["a", "b", "c", "d"].map((option) => (
                <div key={option}>
                  <label className={labelClass}>
                    Option {option.toUpperCase()} *
                  </label>
                  <textarea
                    rows={2}
                    className={inputClass}
                    value={form[`option_${option}`]}
                    onChange={(e) =>
                      updateField(`option_${option}`, e.target.value)
                    }
                    placeholder={`Enter option ${option.toUpperCase()}...`}
                  />
                </div>
              ))}
            </div>

            <div className="mt-6">
              <label className={labelClass}>Correct Answer *</label>
              <div className="grid grid-cols-4 gap-3">
                {["A", "B", "C", "D"].map((option) => (
                  <button
                    type="button"
                    key={option}
                    onClick={() => updateField("correct_option", option)}
                    className={`rounded-lg p-3 border font-semibold ${
                      form.correct_option === option
                        ? "bg-green-700 border-green-500 text-white"
                        : "bg-slate-800 border-slate-700 text-slate-300"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Explanation */}
          <section className="bg-slate-900 border border-slate-700 rounded-xl p-5">
            <h2 className="text-xl font-semibold mb-5">
              4. Explanation
            </h2>

            <div className="space-y-5">
              <div>
                <label className={labelClass}>
                  Explanation in English
                </label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={form.explanation}
                  onChange={(e) =>
                    updateField("explanation", e.target.value)
                  }
                  placeholder="Explain why this answer is correct..."
                />
              </div>

              <div>
                <label className={labelClass}>
                  Explanation in Assamese
                </label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={form.explanation_assamese}
                  onChange={(e) =>
                    updateField("explanation_assamese", e.target.value)
                  }
                  placeholder="উত্তৰটোৰ ব্যাখ্যা অসমীয়াত লিখক..."
                />
              </div>
            </div>
          </section>

          {/* PYQ fields */}
          {form.question_category === "pyq" && (
            <section className="bg-slate-900 border border-slate-700 rounded-xl p-5">
              <h2 className="text-xl font-semibold mb-5">
                5. Previous Year Question Details
              </h2>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Exam Name</label>
                  <input
                    className={inputClass}
                    value={form.pyq_exam_name}
                    onChange={(e) =>
                      updateField("pyq_exam_name", e.target.value)
                    }
                    placeholder="e.g. Assam Direct Recruitment"
                  />
                </div>

                <div>
                  <label className={labelClass}>Exam Year</label>
                  <input
                    type="number"
                    min="1900"
                    max="2100"
                    className={inputClass}
                    value={form.pyq_year}
                    onChange={(e) =>
                      updateField("pyq_year", e.target.value)
                    }
                    placeholder="e.g. 2024"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>Source / Reference</label>
                  <input
                    className={inputClass}
                    value={form.pyq_source}
                    onChange={(e) =>
                      updateField("pyq_source", e.target.value)
                    }
                    placeholder="Enter paper or source reference..."
                  />
                </div>
              </div>
            </section>
          )}

          {/* Current affairs fields */}
          {form.question_category === "current_affairs" && (
            <section className="bg-slate-900 border border-slate-700 rounded-xl p-5">
              <h2 className="text-xl font-semibold mb-5">
                5. Current Affairs Details
              </h2>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Event Date</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={form.event_date}
                    onChange={(e) =>
                      updateField("event_date", e.target.value)
                    }
                  />
                </div>

                <div>
                  <label className={labelClass}>Source</label>
                  <input
                    className={inputClass}
                    value={form.current_affairs_source}
                    onChange={(e) =>
                      updateField("current_affairs_source", e.target.value)
                    }
                    placeholder="e.g. PIB, RBI, ISRO..."
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>Category</label>
                  <input
                    className={inputClass}
                    value={form.current_affairs_category}
                    onChange={(e) =>
                      updateField("current_affairs_category", e.target.value)
                    }
                    placeholder="e.g. Defence, Economy, Polity..."
                  />
                </div>
              </div>
            </section>
          )}

          {/* Save buttons */}
          <section className="bg-slate-900 border border-slate-700 rounded-xl p-5">
            <h2 className="text-xl font-semibold mb-3">
              6. Save Question
            </h2>

            <p className="text-sm text-slate-400 mb-5">
              Save as a draft to continue editing later, or submit for
              review when the question is ready.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveQuestion("draft")}
                className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 px-5 py-3 rounded-lg font-semibold"
              >
                {saving ? "Saving..." : "Save Draft"}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => saveQuestion("pending_review")}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-5 py-3 rounded-lg font-semibold"
              >
                {saving ? "Submitting..." : "Submit for Review"}
              </button>
            </div>

            {message && (
              <p className="mt-5 text-sm text-blue-300 break-words">
                {message}
              </p>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
