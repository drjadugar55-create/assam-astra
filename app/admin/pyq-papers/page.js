
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function PYQAdminPanel() {
  const router = useRouter();

  const [supabase] = useState(() => createClient());

  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [checking, setChecking] = useState(true);

  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [grade, setGrade] = useState("grade-iii");
  const [year, setYear] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isOwner = role === "owner";
  const canUpload = ["owner", "content_admin"].includes(role);

  // CHECK LOGIN AND ADMIN ROLE
  useEffect(() => {
    let mounted = true;

    async function checkAdmin() {
      setChecking(true);

      const { data, error: authError } =
        await supabase.auth.getUser();

      if (!mounted) return;

      if (authError || !data.user) {
        router.replace("/login?next=/admin/pyq-papers");
        return;
      }

      setUser(data.user);

      const { data: membership, error: membershipError } =
        await supabase
          .from("admin_memberships")
          .select("role, is_active")
          .eq("user_id", data.user.id)
          .maybeSingle();

      if (!mounted) return;

      if (
        membershipError ||
        !membership ||
        !membership.is_active
      ) {
        setError("You do not have permission to access this admin panel.");
        setChecking(false);
        return;
      }

      setRole(membership.role);
      setChecking(false);
    }

    checkAdmin();

    return () => {
      mounted = false;
    };
  }, [supabase, router]);

  // LOAD ALL PAPERS
  async function loadPapers() {
    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("pyq_papers")
      .select("*")
      .order("created_at", { ascending: false });

    if (fetchError) {
      console.error("Admin paper loading error:", fetchError);
      setError(
        fetchError.message || "Unable to load question papers."
      );
    } else {
      setPapers(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    if (role) {
      loadPapers();
    }
  }, [role]);

  // UPLOAD PDF
  async function handleUpload(event) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!canUpload) {
      setError("You do not have upload permission.");
      return;
    }

    if (!title.trim()) {
      setError("Please enter the paper title.");
      return;
    }

    if (!file) {
      setError("Please select a PDF file.");
      return;
    }

    if (file.type !== "application/pdf") {
      setError("Only PDF files are allowed.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("The PDF must be smaller than 20 MB.");
      return;
    }

    const parsedYear = year ? Number(year) : null;

    if (
      parsedYear !== null &&
      (!Number.isInteger(parsedYear) ||
        parsedYear < 1950 ||
        parsedYear > new Date().getFullYear() + 1)
    ) {
      setError("Please enter a valid examination year.");
      return;
    }

    setUploading(true);

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

      const filePath =
        `${grade}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;

      // UPLOAD FILE TO SUPABASE STORAGE
      const { error: storageError } = await supabase.storage
        .from("pyq-pdfs")
        .upload(filePath, file, {
          contentType: "application/pdf",
          upsert: false
        });

      if (storageError) {
        throw storageError;
      }

      // CREATE PAPER RECORD AS UNPUBLISHED DRAFT
      const { error: insertError } = await supabase
        .from("pyq_papers")
        .insert({
          grade,
          title: title.trim(),
          exam_year: parsedYear,
          description: description.trim() || null,
          file_path: filePath,
          file_name: file.name,
          is_published: false
        });

      if (insertError) {
        console.error("Paper record error:", insertError);
        setError(
          "The PDF uploaded, but its database record could not be created. An administrator may need to remove the unused file."
        );
        setUploading(false);
        return;
      }

      setMessage(
        "PDF uploaded successfully and saved as a draft."
      );

      setTitle("");
      setYear("");
      setDescription("");
      setFile(null);

      const input = document.getElementById("pyq-pdf-file");
      if (input) input.value = "";

      await loadPapers();
    } catch (uploadError) {
      console.error("PDF upload error:", uploadError);

      setError(
        uploadError.message || "Unable to upload PDF."
      );
    }

    setUploading(false);
  }

  // PUBLISH OR UNPUBLISH — OWNER ONLY
  async function togglePublish(paper) {
    if (!isOwner) {
      setError("Only the Owner can publish question papers.");
      return;
    }

    setMessage("");
    setError("");

    const nextStatus = !paper.is_published;

    const { error: updateError } = await supabase
      .from("pyq_papers")
      .update({ is_published: nextStatus })
      .eq("id", paper.id);

    if (updateError) {
      console.error("Publish error:", updateError);
      setError(updateError.message);
      return;
    }

    setMessage(
      nextStatus
        ? "Question paper published successfully."
        : "Question paper moved back to draft."
    );

    await loadPapers();
  }

  // DELETE — OWNER ONLY
  async function deletePaper(paper) {
    if (!isOwner) {
      setError("Only the Owner can delete question papers.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${paper.title}" permanently?`
    );

    if (!confirmed) return;

    setMessage("");
    setError("");

    // Remove the database record first
    const { error: deleteError } = await supabase
      .from("pyq_papers")
      .delete()
      .eq("id", paper.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    // Remove the corresponding PDF from Storage
    const { error: storageError } = await supabase.storage
      .from("pyq-pdfs")
      .remove([paper.file_path]);

    if (storageError) {
      console.error("Storage deletion error:", storageError);
      setError(
        "Paper record deleted, but the PDF file could not be removed from storage."
      );
    } else {
      setMessage("Question paper deleted successfully.");
    }

    await loadPapers();
  }

  // LOADING SCREEN
  if (checking) {
    return (
      <main className="container">
        <div className="card">
          Checking administrator permissions...
        </div>
      </main>
    );
  }

  // ACCESS DENIED
  if (!role) {
    return (
      <main className="container">
        <div className="pagetitle">
          <small>ASSAM ASTRA · ADMINISTRATION</small>
          <h1>Access denied</h1>
          <p>{error || "Your account is not an active administrator."}</p>
        </div>

        <Link href="/" className="btn">
          Back to Home
        </Link>
      </main>
    );
  }

  return (
    <main className="container">
      {/* HEADER */}
      <div className="pagetitle">
        <small>ASSAM ASTRA · ADMINISTRATION</small>

        <h1>PYQ Paper Management</h1>

        <p>
          Upload, organise, review and publish previous-year
          question papers.
        </p>
      </div>

      {/* ADMIN PROFILE */}
      <div className="card">
        <small>ADMINISTRATOR ACCOUNT</small>

        <h2>
          {user?.user_metadata?.full_name ||
            user?.email?.split("@")[0] ||
            "Administrator"}
        </h2>

        <p>{user?.email}</p>

        <span className="muted">
          Your role: {role.replace("_", " ").toUpperCase()}
        </span>
      </div>

      {/* NAVIGATION */}
      <div className="links">
        <Link href="/pyqs">← Student PYQ Page</Link>
        <Link href="/dashboard">Student Dashboard</Link>
      </div>

      {/* NOTIFICATIONS */}
      {message && (
        <div className="notice">
          {message}
        </div>
      )}

      {error && (
        <div className="notice warn">
          {error}
        </div>
      )}

      {/* UPLOAD FORM */}
      {canUpload && (
        <section>
          <h2>Upload a Question Paper</h2>

          <form
            className="card"
            onSubmit={handleUpload}
          >
            <label>
              Paper Title
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Example: ADRE Grade III 2024 Question Paper"
                required
              />
            </label>

            <label>
              Examination Grade
              <select
                value={grade}
                onChange={(event) => setGrade(event.target.value)}
              >
                <option value="grade-iii">Grade III</option>
                <option value="grade-iv">Grade IV</option>
              </select>
            </label>

            <label>
              Examination Year
              <input
                type="number"
                min="1950"
                max={new Date().getFullYear() + 1}
                value={year}
                onChange={(event) => setYear(event.target.value)}
                placeholder="Example: 2024"
              />
            </label>

            <label>
              Description
              <textarea
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="Optional details about this question paper"
                rows={3}
              />
            </label>

            <label>
              Select PDF File (Maximum 20 MB)
              <input
                id="pyq-pdf-file"
                type="file"
                accept=".pdf,application/pdf"
                onChange={(event) =>
                  setFile(event.target.files?.[0] || null)
                }
                required
              />
            </label>

            {file && (
              <div className="notice">
                Selected: {file.name}
                <br />
                Size: {(file.size / (1024 * 1024)).toFixed(2)} MB
              </div>
            )}

            <button
              className="btn"
              type="submit"
              disabled={uploading}
            >
              {uploading
                ? "Uploading..."
                : "Upload as Draft"}
            </button>

            <small className="muted">
              Uploaded papers remain unpublished until the Owner
              approves them.
            </small>
          </form>
        </section>
      )}

      {!canUpload && (
        <div className="notice">
          You have reviewer access. You can inspect uploaded papers
          but cannot upload or publish them.
        </div>
      )}

      {/* PAPER LIST */}
      <section>
        <div className="row">
          <h2>Uploaded Question Papers</h2>

          <button
            className="btn"
            type="button"
            onClick={loadPapers}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="card">
            Loading question papers...
          </div>
        ) : papers.length === 0 ? (
          <div className="card">
            <h3>No papers uploaded yet</h3>
            <p>
              Your uploaded question papers will appear here.
            </p>
          </div>
        ) : (
          <div className="grid">
            {papers.map((paper) => {
              const { data } = supabase.storage
                .from("pyq-pdfs")
                .getPublicUrl(paper.file_path);

              return (
                <article className="card" key={paper.id}>
                  <small>
                    {paper.grade.toUpperCase().replace("-", " ")}
                    {" · "}
                    {paper.exam_year || "YEAR NOT SPECIFIED"}
                  </small>

                  <h3>{paper.title}</h3>

                  {paper.description && (
                    <p>{paper.description}</p>
                  )}

                  <p className="muted">
                    {paper.file_name}
                  </p>

                  <span className="muted">
                    Status:{" "}
                    {paper.is_published
                      ? "PUBLISHED"
                      : "DRAFT"}
                  </span>

                  <div className="links">
                    <a
                      className="btn"
                      href={data.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Preview PDF ↗
                    </a>

                    {isOwner && (
                      <button
                        className="btn"
                        type="button"
                        onClick={() => togglePublish(paper)}
                      >
                        {paper.is_published
                          ? "Unpublish"
                          : "Publish"}
                      </button>
                    )}

                    {isOwner && (
                      <button
                        className="btn"
                        type="button"
                        onClick={() => deletePaper(paper)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
