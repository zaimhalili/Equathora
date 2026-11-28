import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "../lib/supabaseClient";
import LoadingSpinner from "./LoadingSpinner";

const TeacherRoute = ({ children }) => {
    const { loading: authLoading, isAuth, user } = useAuth();
    const [access, setAccess] = useState("checking");

    useEffect(() => {
        if (authLoading || !isAuth) return undefined;

        let isCurrent = true;
        const verifyTeacherAccess = async () => {
            setAccess("checking");

            try {
                const { data: { user: verifiedUser }, error: userError } = await supabase.auth.getUser();
                if (userError) throw userError;
                if (!verifiedUser || verifiedUser.id !== user?.id) {
                    if (isCurrent) setAccess("denied");
                    return;
                }

                const { data: profile, error: profileError } = await supabase
                    .from("profiles")
                    .select("role")
                    .eq("id", verifiedUser.id)
                    .maybeSingle();

                if (profileError) throw profileError;
                const role = String(profile?.role || "").toLowerCase();
                if (isCurrent) setAccess(role === "teacher" || role === "admin" ? "allowed" : "denied");
            } catch (error) {
                console.error("Unable to verify teacher access:", error);
                if (isCurrent) setAccess("error");
            }
        };

        void verifyTeacherAccess();
        return () => {
            isCurrent = false;
        };
    }, [authLoading, isAuth, user?.id]);

    if (authLoading) return <LoadingSpinner />;
    if (!isAuth) return <Navigate to="/login" replace />;
    if (access === "checking") return <LoadingSpinner />;
    if (access === "denied") return <Navigate to="/dashboard" replace />;
    if (access === "error") {
        return (
            <main className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center gap-3 px-5 text-center text-(--secondary-color)">
                <h1 className="text-xl font-bold">Teacher access could not be verified</h1>
                <p className="text-sm">The teacher area is unavailable until your account permissions can be checked.</p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="rounded-xl border px-4 py-2 text-sm font-semibold"
                    style={{ borderColor: "var(--mid-main-secondary)" }}
                >
                    Try again
                </button>
            </main>
        );
    }

    return children;
};

export default TeacherRoute;
