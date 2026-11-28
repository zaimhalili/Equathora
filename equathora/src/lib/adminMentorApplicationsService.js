import { supabase } from "./supabaseClient";

export async function getAdminMentorApplications() {
    const { data, error } = await supabase
        .from("mentor_applications")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Unable to load teacher applications:", error);
        throw new Error("Unable to load applications. Check the admin database policy and try again.");
    }

    return Array.isArray(data) ? data : [];
}

export async function reviewAdminMentorApplication(applicationId, decision) {
    if (!applicationId || !["accepted", "declined"].includes(decision)) {
        throw new Error("Choose a valid application and decision.");
    }

    const { error } = await supabase.rpc("admin_review_mentor_application", {
        p_application_id: applicationId,
        p_decision: decision
    });

    if (error) {
        console.error("Unable to review teacher application:", error);
        if (error.code === "PGRST202" || error.code === "42883") {
            throw new Error("Application review is not configured in Supabase yet. See src/MD/ADMIN-AND-TEACHER-SECURITY.md.");
        }
        throw new Error("Unable to save this decision. No access was granted; try again or contact an administrator.");
    }
}
