
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminDashboard() {
  const router = useRouter();

  const [supabase] = useState(() => createClient());
  const [checking, setChecking] = useState(true);
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function verifyAdmin() {
      const { data, error: authError } =
        await supabase.auth.getUser();

      if (!mounted) return;

      if (authError || !data.user) {
        router.replace("/login?next=/admin");
        return;
      }

      const { data: membership, error: memberError } =
        await supabase
          .from("admin_memberships")
          .select("role, is_active")
          .eq("user_id", data.user.id)
          .maybeSingle();

      if (!mounted) return;

      if (
        memberError ||
        !membership ||
        !membership.is_active
      ) {
        setError("You do not have administrator access.");
        setChecking(false);
        return;
      }

      setAdmin({
        user: data.user,
        role: membership.role,
      });

      setChecking(false);
    }

    verifyAdmin();

    return () => {
      mounted = false;
    };
  }, [supabase, router]);

  if (checking) {
    return (
      <main className="container">
        <div className="card">
          Checking administrator access...
        </div>
      </main>
    );
  }

  if (!admin) {
    return (
      <main className="container">
        <div className="pagetitle">
          <small>ASSAM ASTRA · ADMINISTRATION</small>
          <h1>Access Denied</h1>
          <p>{error}</p>
        </div>

        <Link href="/" className="btn">
          Back to Home
        </Link>
      </main>
    );
  }

  const name =
    admin.user.user_metadata?.full_name ||
    admin.user.email?.split("@")[0] ||
    "Administrator";

  const sections = [
    {
      title: "PYQ Paper Management",
      description:
        "Upload, review, publish and manage previous-year question papers.",
      href: "/admin/pyq-papers",
      icon: "📚",
      access: "Owner and Content Admin",
      button: "Open Management",
      available: true,
    },
    {
      title: "Mock Test Management",
      description:
        "Create and manage topic-wise and regular mock examinations.",
      href: "/admin/mock-tests",
      icon: "📝",
      access: "Admin access",
      button: "Open Management",
      available: true,
    },
    {
      title: "Question Bank Management",
      description:
        "Search, filter, edit and manage reusable questions.",
      href: "/admin/question-bank/manage",
      icon: "📖",
      access: "Owner and Content Admin",
      button: "Open Question Bank",
      available: true,
    },
    {
      title: "Add New Question",
      description:
        "Create Regular, PYQ and Current Affairs questions in English and Assamese.",
      href: "/admin/question-bank",
      icon: "➕",
      access: "Owner and Content Admin",
      button: "Create Question",
      available: true,
    },
    {
      title: "Admin Team",
      description:
        "Team invitation and administrator management are planned. For now, use the existing Question Bank administration workspace.",
      href: "/admin/question-bank/manage",
      icon: "👥",
      access: "Team module planned",
      button: "Open Admin Workspace",
      available: false,
    },
    {
      title: "Current Affairs Management",
      description:
        "Create and organise Current Affairs questions using the existing bilingual Question Bank form.",
      href: "/admin/question-bank",
      icon: "📰",
      access: "Question Bank workflow available",
      button: "Open Current Affairs Entry",
      available: true,
    },
  ];

  return (
    <main className="container">

      {/* Dashboard heading */}
      <div className="pagetitle">
        <small>ASSAM ASTRA · CONTROL CENTRE</small>

        <h1>Admin Dashboard</h1>

        <p>
          Manage your examination platform, learning
          resources and content.
        </p>
      </div>

      {/* Administrator profile */}
      <div className="card">
        <small>ADMINISTRATOR PROFILE</small>

        <h2>Welcome, {name}</h2>

        <p>{admin.user.email}</p>

        <span className="muted">
          Role: {admin.role.replace("_", " ").toUpperCase()}
        </span>
      </div>

      {/* Management cards */}
      <h2>Management Centre</h2>

      <div className="grid">
        {sections.map((item) => (
          <article
            className="card admin-management-card"
            key={item.title}
          >
            <div className="admin-card-icon">
              {item.icon}
            </div>

            <h2>{item.title}</h2>

            <p>{item.description}</p>

            <small className="muted">
              {item.access}
            </small>

            <Link
              className={
                item.available
                  ? "btn admin-card-button"
                  : "btn admin-card-button admin-planned-button"
              }
              href={item.href}
            >
              {item.button} →
            </Link>
          </article>
        ))}
      </div>

      {/* Quick navigation */}
      <h2>Quick Navigation</h2>

      <div className="links">
        <Link href="/admin/mock-tests">
          Mock Test Management →
        </Link>

        <Link href="/admin/question-bank">
          Add New Question →
        </Link>

        <Link href="/admin/question-bank/manage">
          Manage Question Bank →
        </Link>

        <Link href="/admin/pyq-papers">
          PYQ Paper Library Management →
        </Link>

        <Link href="/">
          Visit Website →
        </Link>

        <Link href="/dashboard">
          Student Dashboard →
        </Link>

        <Link href="/pyqs">
          Student PYQ Library →
        </Link>
      </div>

    </main>
  );
}
