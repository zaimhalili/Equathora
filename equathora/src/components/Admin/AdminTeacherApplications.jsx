import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FiRefreshCw, FiSearch, FiUserCheck, FiUserX } from "react-icons/fi";
import {
    getAdminMentorApplications,
    reviewAdminMentorApplication
} from "@/lib/adminMentorApplicationsService";

const applicationStatus = (application) => {
    const status = String(application.status || "pending").toLowerCase();
    return ["pending", "accepted", "declined"].includes(status) ? status : "pending";
};

const statusClasses = {
    pending: "border-amber-500/40 bg-amber-500/10 text-amber-700",
    accepted: "border-emerald-600/40 bg-emerald-600/10 text-emerald-700",
    declined: "border-rose-600/40 bg-rose-600/10 text-rose-700"
};

const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

export default function AdminTeacherApplications() {
    const [applications, setApplications] = useState([]);
    const [filter, setFilter] = useState("pending");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const [activeApplicationId, setActiveApplicationId] = useState("");

    const loadApplications = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            setApplications(await getAdminMentorApplications());
        } catch (loadError) {
            setApplications([]);
            setError(loadError?.message || "Unable to load applications.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadApplications();
    }, [loadApplications]);

    const visibleApplications = useMemo(() => {
        const query = search.trim().toLowerCase();
        return applications.filter((application) => {
            const matchesStatus = filter === "all" || applicationStatus(application) === filter;
            const matchesSearch = !query || [
                application.full_name,
                application.email,
                application.role,
                application.user_id
            ].some((value) => String(value || "").toLowerCase().includes(query));
            return matchesStatus && matchesSearch;
        });
    }, [applications, filter, search]);

    const handleDecision = async (application, decision) => {
        const name = application.full_name || application.email || "this applicant";
        const decisionLabel = decision === "accepted" ? "accept" : "decline";
        if (!window.confirm(`Are you sure you want to ${decisionLabel} ${name}?`)) return;

        setActiveApplicationId(application.id);
        setActionError("");
        setActionMessage("");
        try {
            await reviewAdminMentorApplication(application.id, decision);
            setActionMessage(`Application ${decision}.`);
            await loadApplications();
        } catch (reviewError) {
            setActionError(reviewError?.message || "Unable to save this decision.");
        } finally {
            setActiveApplicationId("");
        }
    };

    const pendingCount = applications.filter((application) => applicationStatus(application) === "pending").length;

    return (
        <section className="flex flex-col gap-5 px-3 py-4 text-(--secondary-color) md:px-5">
            <header className="flex flex-wrap items-start justify-between gap-3 rounded-xl border p-5" style={{ borderColor: "var(--mid-main-secondary)", backgroundColor: "var(--main-color)" }}>
                <div>
                    <h1 className="text-2xl font-black md:text-3xl">Teacher Applications</h1>
                    <p className="pt-1 text-sm text-(--secondary-color)/75">
                        Review educator applications. Teacher access is granted only by the protected database review workflow.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => void loadApplications()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-60"
                    style={{ borderColor: "var(--mid-main-secondary)" }}
                >
                    <FiRefreshCw className={loading ? "animate-spin" : ""} aria-hidden="true" />
                    Refresh
                </button>
            </header>

            <div className="rounded-xl border p-4 text-sm" style={{ borderColor: "var(--mid-main-secondary)", backgroundColor: "var(--main-color)" }}>
                <strong>{pendingCount}</strong> pending application{pendingCount === 1 ? "" : "s"}
                <p className="mt-1 text-xs text-(--secondary-color)/70">
                    Decisions require the database RPC and RLS setup documented in ADMIN-AND-TEACHER-SECURITY.md. This page never grants a role directly from the browser.
                </p>
            </div>

            <div className="flex flex-wrap gap-3 rounded-xl border p-4" style={{ borderColor: "var(--mid-main-secondary)", backgroundColor: "var(--main-color)" }}>
                <label className="inline-flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: "var(--mid-main-secondary)" }}>
                    <FiSearch aria-hidden="true" />
                    <span className="sr-only">Search applications</span>
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search name, email, or account ID"
                        className="w-full bg-transparent text-sm outline-none"
                    />
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold">
                    Status
                    <select
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                        className="rounded-xl border bg-(--main-color) px-3 py-2"
                        style={{ borderColor: "var(--mid-main-secondary)" }}
                    >
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="declined">Declined</option>
                        <option value="all">All</option>
                    </select>
                </label>
            </div>

            {actionError && <p role="alert" className="rounded-xl border border-rose-600/30 bg-rose-600/5 p-3 text-sm text-rose-700">{actionError}</p>}
            {actionMessage && <p role="status" className="rounded-xl border border-emerald-600/30 bg-emerald-600/5 p-3 text-sm text-emerald-700">{actionMessage}</p>}

            <div className="overflow-hidden rounded-xl border" style={{ borderColor: "var(--mid-main-secondary)", backgroundColor: "var(--main-color)" }}>
                {loading ? (
                    <p role="status" className="p-5 text-sm">Loading applications…</p>
                ) : error ? (
                    <div className="p-5">
                        <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>
                        <button type="button" onClick={() => void loadApplications()} className="mt-3 rounded-xl border px-3 py-2 text-sm font-semibold" style={{ borderColor: "var(--mid-main-secondary)" }}>
                            Try again
                        </button>
                    </div>
                ) : visibleApplications.length === 0 ? (
                    <p className="p-5 text-sm">No applications match this filter.</p>
                ) : (
                    <ul className="divide-y" style={{ borderColor: "var(--french-gray)" }}>
                        {visibleApplications.map((application) => {
                            const status = applicationStatus(application);
                            const isWorking = activeApplicationId === application.id;
                            return (
                                <li key={application.id} className="p-4 md:p-5">
                                    <article className="flex flex-col gap-4">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <h2 className="text-lg font-bold">{application.full_name || "Applicant"}</h2>
                                                <p className="text-sm">{application.email || "No email provided"} · {application.phone || "No phone provided"}</p>
                                                <p className="mt-1 text-xs text-(--secondary-color)/65">Submitted {formatDate(application.created_at)}</p>
                                            </div>
                                            <span className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusClasses[status]}`}>
                                                {status}
                                            </span>
                                        </div>

                                        <dl className="grid gap-3 text-sm sm:grid-cols-2">
                                            <div><dt className="font-semibold">Applicant type</dt><dd>{application.role || "—"}</dd></div>
                                            <div><dt className="font-semibold">Teaching experience</dt><dd>{application.teaching_experience || "—"}</dd></div>
                                            <div><dt className="font-semibold">Subjects</dt><dd>{Array.isArray(application.subjects) ? application.subjects.join(", ") : "—"}</dd></div>
                                            <div><dt className="font-semibold">Platforms / LMS</dt><dd>{[...(application.platforms || []), ...(application.school_lms || [])].join(", ") || "—"}</dd></div>
                                            <div className="sm:col-span-2"><dt className="font-semibold">Interested features</dt><dd>{Array.isArray(application.interested_features) ? application.interested_features.join(", ") || "—" : "—"}</dd></div>
                                            <div className="sm:col-span-2"><dt className="font-semibold">Additional notes</dt><dd className="whitespace-pre-wrap">{application.additional_notes || "—"}</dd></div>
                                        </dl>

                                        {status === "pending" && (
                                            <div className="flex flex-wrap gap-2 border-t pt-3" style={{ borderColor: "var(--french-gray)" }}>
                                                <button
                                                    type="button"
                                                    disabled={isWorking}
                                                    onClick={() => void handleDecision(application, "accepted")}
                                                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
                                                    style={{ backgroundColor: "var(--secondary-color)" }}
                                                >
                                                    <FiUserCheck aria-hidden="true" />
                                                    {isWorking ? "Saving…" : "Accept"}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isWorking}
                                                    onClick={() => void handleDecision(application, "declined")}
                                                    className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold disabled:opacity-60"
                                                    style={{ borderColor: "var(--accent-color)", color: "var(--accent-color)" }}
                                                >
                                                    <FiUserX aria-hidden="true" />
                                                    {isWorking ? "Saving…" : "Decline"}
                                                </button>
                                            </div>
                                        )}
                                    </article>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </section>
    );
}
