
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ManageQuestionBankPage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [editingQuestion, setEditingQuestion] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    loadPage();
  }, []);

  async function loadPage() {
    setLoading(true);
    setMessage("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setMessage("Please log in to access the Question Bank.");
      setLoading(false);
      return;
    }

    const { data: membership, error: membershipError } =
      await supabase
        .from("admin_memberships")
        .select("role, is_active")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .maybeSingle();

    if (membershipError || !membership) {
      setMessage("You do not have permission to access this page.");
      setLoading(false);
      return;
    }

    setRole(membership.role);

    const [
      { data: questionData, error: questionError },
      { data: subjectData, error: subjectError },
      { data: topicData, error: topicError },
    ] = await Promise.all([
      supabase
        .from("questions")
        .select(`
          id,
          grade,
          question_category,
          subject_id,
          topic_id,
          question_text,
          question_assamese,
          option_a,
          option_b,
          option_c,
          option_d,
          correct_option,
          explanation,
          explanation_assamese,
          difficulty,
          review_status,
          created_at
        `)
        .order("created_at", { ascending: false }),

      supabase
        .from("subjects")
        .select("id, name"),

      supabase
        .from("topics")
        .select("id, name"),
    ]);

    if (questionError || subjectError || topicError) {
      setMessage(
        "Could not load Question Bank: " +
          (questionError?.message ||
            subjectError?.message ||
            topicError?.message)
      );
      setLoading(false);
      return;
    }

    const excludedSubjectIds = (subjectData || [])
      .filter((subject) => subject.name === "CBT Integration Test")
      .map((subject) => subject.id);

    setQuestions(
      (questionData || []).filter(
        (question) =>
          !excludedSubjectIds.includes(question.subject_id)
      )
    );

    setSubjects(subjectData || []);
    setTopics(topicData || []);
    setLoading(false);
  }

  const subjectName = (id) =>
    subjects.find((item) => item.id === id)?.name || "Unknown subject";

  const topicName = (id) =>
    topics.find((item) => item.id === id)?.name || "No topic";

  const filteredQuestions = useMemo(() => {
    return questions.filter((question) => {
      const text = search.toLowerCase();

      const matchesSearch =
        !text ||
        question.question_text?.toLowerCase().includes(text) ||
        question.question_assamese?.toLowerCase().includes(text) ||
        String(question.id).includes(text);

      const matchesGrade =
        gradeFilter === "all" || question.grade === gradeFilter;

      const matchesCategory =
        categoryFilter === "all" ||
        question.question_category === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ||
        question.review_status === statusFilter;

      return (
        matchesSearch &&
        matchesGrade &&
        matchesCategory &&
        matchesStatus
      );
    });
  }, [questions, search, gradeFilter, categoryFilter, statusFilter]);

  function startEdit(question) {
    if (question.review_status === "approved") {
      setMessage(
        "Approved questions are protected until question versioning is implemented."
      );
      return;
    }

    if (
      role !== "owner" &&
      !(
        role === "content_admin" &&
        ["draft", "pending_review"].includes(question.review_status)
      )
    ) {
      setMessage("You do not have permission to edit this question.");
      return;
    }

    setEditingQuestion(question.id);

    setEditForm({
      question_text: question.question_text || "",
      question_assamese: question.question_assamese || "",
      option_a: question.option_a || "",
      option_b: question.option_b || "",
      option_c: question.option_c || "",
      option_d: question.option_d || "",
      correct_option: question.correct_option || "A",
      explanation: question.explanation || "",
      explanation_assamese: question.explanation_assamese || "",
      difficulty: question.difficulty || "medium",
    });

    setMessage("");
  }

  function cancelEdit() {
    setEditingQuestion(null);
    setEditForm({});
    setMessage("");
  }

  function updateEditField(name, value) {
    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function saveEdit() {
    if (!editingQuestion) return;

    if (
      !editForm.question_text.trim() ||
      !editForm.option_a.trim() ||
      !editForm.option_b.trim() ||
      !editForm.option_c.trim() ||
      !editForm.option_d.trim()
    ) {
      setMessage("Question and all four options are required.");
      return;
    }

    setSavingEdit(true);
    setMessage("");

    const updatedData = {
      question_text: editForm.question_text.trim(),
      question_assamese:
        editForm.question_assamese.trim() || null,
      option_a: editForm.option_a.trim(),
      option_b: editForm.option_b.trim(),
      option_c: editForm.option_c.trim(),
      option_d: editForm.option_d.trim(),
      correct_option: editForm.correct_option,
      explanation: editForm.explanation.trim() || null,
      explanation_assamese:
        editForm.explanation_assamese.trim() || null,
      difficulty: editForm.difficulty,
    };

    const { error } = await supabase
      .from("questions")
      .update(updatedData)
      .eq("id", editingQuestion);

    setSavingEdit(false);

    if (error) {
      setMessage("Could not update question: " + error.message);
      return;
    }

    setQuestions((previous) =>
      previous.map((question) =>
        question.id === editingQuestion
          ? { ...question, ...updatedData }
          : question
      )
    );

    setEditingQuestion(null);
    setEditForm({});
    setMessage(`Question #${editingQuestion} updated successfully.`);
  }

  async function deleteQuestion(id) {
    if (role !== "owner") {
      setMessage("Only the Owner can delete questions.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete Question #${id}? This cannot be undone.`
    );

    if (!confirmed) return;

    setMessage("");

    const { error } = await supabase
      .from("questions")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("Could not delete question: " + error.message);
      return;
    }

    setQuestions((previous) =>
      previous.filter((question) => question.id !== id)
    );

    setMessage(`Question #${id} deleted successfully.`);
  }

  const statusStyle = (status) => {
    const styles = {
      draft: "bg-slate-700 text-slate-200",
      pending_review: "bg-amber-900 text-amber-200",
      approved: "bg-green-900 text-green-200",
      rejected: "bg-red-900 text-red-200",
    };

    return styles[status] || "bg-slate-700 text-white";
  };

  const editInputClass =
    "w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-white";

  const editLabelClass =
    "block text-sm text-slate-300 mb-2";

  if (loading) {
    return (
      <main className="question-bank-page text-white">
        Loading Question Bank...
      </main>
    );
  }

  if (message && !role) {
    return (
      <main className="question-bank-page text-white">
        <h1 className="text-2xl font-bold">
          Question Bank Management
        </h1>
        <p className="mt-4 text-red-400">{message}</p>
      </main>
    );
  }

  return (
    <main className="question-bank-page text-white">

      {/* Page heading */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-7">
        <div>
          <h1 className="text-3xl font-bold">
            Question Bank Management
          </h1>

          <p className="text-slate-400 mt-2">
            Search, filter and manage your reusable questions.
          </p>

          <p className="text-sm text-slate-400 mt-2">
            Logged in as: {role.replace("_", " ")}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/question-bank"
            className="bg-blue-600 hover:bg-blue-500 px-4 py-3 rounded-lg font-semibold"
          >
            + Add Question
          </Link>

          <button
            onClick={loadPage}
            className="bg-slate-700 hover:bg-slate-600 px-4 py-3 rounded-lg"
          >
            Refresh
          </button>
        </div>
      </div>

      {message && (
        <div className="bg-slate-800 border border-slate-600 p-4 rounded-lg mb-5">
          {message}
        </div>
      )}

      {/* Overview */}
      <section>
        <h2 className="text-xl font-bold mb-5">
          Question Overview
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            ["Total Questions", questions.length],
            [
              "Drafts",
              questions.filter((q) => q.review_status === "draft").length,
            ],
            [
              "Pending Review",
              questions.filter(
                (q) => q.review_status === "pending_review"
              ).length,
            ],
            [
              "Approved",
              questions.filter((q) => q.review_status === "approved").length,
            ],
          ].map(([label, value]) => (
            <div
              key={label}
              className="bg-slate-800 border border-slate-700 rounded-lg p-4"
            >
              <p className="text-sm text-slate-400">{label}</p>
              <p className="text-2xl font-bold mt-2">{value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Search and filters */}
      <section>
        <h2 className="text-xl font-bold mb-5">
          Search and Filters
        </h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label>Search questions</label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search English, Assamese or question ID..."
            />
          </div>

          <div>
            <label>Grade</label>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
            >
              <option value="all">All Grades</option>
              <option value="grade-iii">Grade III</option>
              <option value="grade-iv">Grade IV</option>
            </select>
          </div>

          <div>
            <label>Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="regular">Regular</option>
              <option value="pyq">PYQ</option>
              <option value="current_affairs">Current Affairs</option>
            </select>
          </div>

          <div>
            <label>Review Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="pending_review">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <p className="text-sm text-slate-400 mt-4">
          Showing {filteredQuestions.length} of {questions.length} questions.
        </p>
      </section>

      {/* Saved questions */}
      <section>
        <h2 className="text-xl font-bold mb-5">
          Saved Questions
        </h2>

        {filteredQuestions.length === 0 ? (
          <p className="text-slate-400">
            No questions found for these filters.
          </p>
        ) : (
          <div className="space-y-5">

            {filteredQuestions.map((question) => (
              <article
                key={question.id}
                className="bg-slate-800 border border-slate-700 rounded-xl p-5"
              >

                {/* Question metadata */}
                <div className="flex flex-wrap justify-between gap-3 mb-4">
                  <div className="flex flex-wrap gap-2">

                    <span className="bg-blue-900 text-blue-200 px-3 py-1 rounded-full text-xs">
                      #{question.id}
                    </span>

                    <span className="bg-slate-700 px-3 py-1 rounded-full text-xs">
                      {question.grade === "grade-iii"
                        ? "Grade III"
                        : "Grade IV"}
                    </span>

                    <span className="bg-slate-700 px-3 py-1 rounded-full text-xs">
                      {question.question_category.replace("_", " ")}
                    </span>

                    <span
                      className={`px-3 py-1 rounded-full text-xs ${statusStyle(
                        question.review_status
                      )}`}
                    >
                      {question.review_status.replace("_", " ")}
                    </span>

                  </div>

                  <span className="text-xs text-slate-400">
                    {question.difficulty || "Medium"}
                  </span>
                </div>

                {/* Question text */}
                <h3 className="text-lg font-semibold mb-3">
                  {question.question_text}
                </h3>

                {question.question_assamese && (
                  <p className="text-slate-300 mb-4">
                    {question.question_assamese}
                  </p>
                )}

                {/* Options */}
                <div className="grid md:grid-cols-2 gap-3 mb-5">
                  {["a", "b", "c", "d"].map((option) => {
                    const letter = option.toUpperCase();
                    const isCorrect = question.correct_option === letter;

                    return (
                      <div
                        key={option}
                        className={`p-3 rounded-lg border ${
                          isCorrect
                            ? "border-green-500 bg-green-900/30"
                            : "border-slate-700 bg-slate-900"
                        }`}
                      >
                        <strong>{letter}.</strong>{" "}
                        {question[`option_${option}`]}

                        {isCorrect && (
                          <span className="text-green-400 ml-2">
                            ✓ Correct
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Subject and topic */}
                <div className="border-t border-slate-700 pt-4 text-sm text-slate-400 space-y-2">
                  <p>
                    <strong>Subject:</strong>{" "}
                    {subjectName(question.subject_id)}
                  </p>

                  <p>
                    <strong>Topic:</strong>{" "}
                    {topicName(question.topic_id)}
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap gap-3 mt-5">

                  {question.review_status !== "approved" &&
                    (role === "owner" || role === "content_admin") && (
                      <button
                        onClick={() => startEdit(question)}
                        className="bg-blue-700 hover:bg-blue-600 px-4 py-2 rounded-lg text-sm text-white"
                      >
                        Edit Question
                      </button>
                    )}

                  {role === "owner" && (
                    <button
                      onClick={() => deleteQuestion(question.id)}
                      className="bg-red-800 hover:bg-red-700 px-4 py-2 rounded-lg text-sm text-white"
                    >
                      Delete Question
                    </button>
                  )}

                </div>

                {/* Inline edit form */}
                {editingQuestion === question.id && (
                  <div className="mt-6 border-t border-slate-600 pt-6">

                    <h3 className="text-xl font-bold mb-5">
                      Edit Question #{question.id}
                    </h3>

                    <div className="space-y-5">

                      <div>
                        <label className={editLabelClass}>
                          Question in English *
                        </label>

                        <textarea
                          rows={3}
                          className={editInputClass}
                          value={editForm.question_text}
                          onChange={(e) =>
                            updateEditField("question_text", e.target.value)
                          }
                        />
                      </div>

                      <div>
                        <label className={editLabelClass}>
                          Question in Assamese
                        </label>

                        <textarea
                          rows={3}
                          className={editInputClass}
                          value={editForm.question_assamese}
                          onChange={(e) =>
                            updateEditField("question_assamese", e.target.value)
                          }
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        {["a", "b", "c", "d"].map((option) => (
                          <div key={option}>
                            <label className={editLabelClass}>
                              Option {option.toUpperCase()} *
                            </label>

                            <textarea
                              rows={2}
                              className={editInputClass}
                              value={editForm[`option_${option}`]}
                              onChange={(e) =>
                                updateEditField(
                                  `option_${option}`,
                                  e.target.value
                                )
                              }
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className={editLabelClass}>
                          Correct Answer *
                        </label>

                        <div className="grid grid-cols-4 gap-3">
                          {["A", "B", "C", "D"].map((option) => (
                            <button
                              type="button"
                              key={option}
                              onClick={() =>
                                updateEditField("correct_option", option)
                              }
                              className={`p-3 rounded-lg border ${
                                editForm.correct_option === option
                                  ? "bg-green-700 border-green-500"
                                  : "bg-slate-900 border-slate-600"
                              }`}
                            >
                              {option}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className={editLabelClass}>
                          Explanation in English
                        </label>

                        <textarea
                          rows={3}
                          className={editInputClass}
                          value={editForm.explanation}
                          onChange={(e) =>
                            updateEditField("explanation", e.target.value)
                          }
                        />
                      </div>

                      <div>
                        <label className={editLabelClass}>
                          Explanation in Assamese
                        </label>

                        <textarea
                          rows={3}
                          className={editInputClass}
                          value={editForm.explanation_assamese}
                          onChange={(e) =>
                            updateEditField(
                              "explanation_assamese",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div>
                        <label className={editLabelClass}>
                          Difficulty
                        </label>

                        <select
                          className={editInputClass}
                          value={editForm.difficulty}
                          onChange={(e) =>
                            updateEditField("difficulty", e.target.value)
                          }
                        >
                          <option value="easy">Easy</option>
                          <option value="medium">Medium</option>
                          <option value="hard">Hard</option>
                        </select>
                      </div>

                      <div className="flex flex-wrap gap-3 pt-3">

                        <button
                          type="button"
                          onClick={saveEdit}
                          disabled={savingEdit}
                          className="bg-green-700 hover:bg-green-600 disabled:opacity-50 px-5 py-3 rounded-lg font-semibold"
                        >
                          {savingEdit ? "Saving..." : "Save Changes"}
                        </button>

                        <button
                          type="button"
                          onClick={cancelEdit}
                          disabled={savingEdit}
                          className="bg-slate-700 hover:bg-slate-600 px-5 py-3 rounded-lg"
                        >
                          Cancel
                        </button>

                      </div>
                    </div>
                  </div>
                )}

              </article>
            ))}

          </div>
        )}
      </section>
    </main>
  );
}
