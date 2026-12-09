
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function MockTestManagementPage() {
  const supabase = createClient();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [userRole, setUserRole] = useState("");

  useEffect(() => {
    async function checkAdmin() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login?next=/admin/mock-tests");
        return;
      }

      const { data: membership, error } = await supabase
        .from("admin_memberships")
        .select("role, is_active")
        .eq("user_id", user.id)
        .maybeSingle();

      if (
        error ||
        !membership ||
        !membership.is_active ||
        !["owner", "content_admin", "reviewer"].includes(membership.role)
      ) {
        router.replace("/admin");
        return;
      }

      setUserRole(membership.role);
      setAuthorized(true);
      setChecking(false);
    }

    checkAdmin();
  }, [router]);

  if (checking) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <p>Checking admin access...</p>
      </main>
    );
  }

  if (!authorized) return null;

  const sections = [
    {
      title: "Topic-wise Mock Tests",
      description:
        "Create and manage multiple practice tests under each subject and topic.",
      icon: "📚",
      href: "/admin/mock-tests/topic-wise",
      details: [
        "Grade III and Grade IV",
        "Subject-wise topic organisation",
        "Multiple tests for each topic",
        "Mixed difficulty questions",
      ],
    },
    {
      title: "Regular Mock Tests",
      description:
        "Manage full-length and subject-wise examination practice tests.",
      icon: "📝",
      href: "/admin/mock-tests/regular",
      details: [
        "Grade III and Grade IV",
        "Full-length mock tests",
        "Subject-wise mock tests",
        "Mixed difficulty questions",
      ],
    },
  ];

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <Link
            href="/admin"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Back to Admin Dashboard
          </Link>

          <div className="mt-5">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wide">
              ASSAM ASTRA ADMIN
            </p>

            <h1 className="text-3xl font-bold mt-2">
              Mock Test Management
            </h1>

            <p className="text-gray-600 mt-2">
              Manage practice tests for Grade III and Grade IV examinations.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sections.map((section) => (
            <Link
              key={section.title}
              href={section.href}
              className="block bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-blue-300 transition"
            >
              <div className="text-4xl mb-4">{section.icon}</div>

              <h2 className="text-xl font-bold">{section.title}</h2>

              <p className="text-gray-600 text-sm mt-2">
                {section.description}
              </p>

              <ul className="mt-5 space-y-2">
                {section.details.map((detail) => (
                  <li
                    key={detail}
                    className="text-sm text-gray-700 flex gap-2"
                  >
                    <span className="text-green-600">✓</span>
                    {detail}
                  </li>
                ))}
              </ul>

              <div className="mt-6 text-blue-600 font-semibold text-sm">
                Open Management →
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8 bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-sm text-gray-600">
            Signed in with admin role:{" "}
            <span className="font-semibold text-gray-900">
              {userRole}
            </span>
          </p>
        </div>
      </div>
    </main>
  );
}
