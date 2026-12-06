import {
    getCompletedProblems,
    getUserSubmissions,
    getStudentProfile,
    getStudentTopics
} from '../databaseService';
import { getProblemsAll } from '../problemService';
import { generateProblemSlug } from '../slugify';
import {
    buildJourney,
    getAllowedDifficulties,
    getDailyRecommendedCandidates,
    getSelectedSubjects
} from './dailyRecommendations';

/**
 * Returns all of the problems currently recommended by the Journey page's
 * Daily Mission, in the same order and with the same eligibility rules.
 *
 * @param {boolean} isPremiumUser - Whether the current user has an active
 * premium subscription. When false (or omitted), premium-only problems
 * are excluded from consideration entirely, so the site-wide "Daily
 * Problem" link (Navbar, Sidebar) never sends a free user into a
 * paywalled problem.
 *
 * The returned list is empty when there are no eligible recommendations.
 * Callers should not build a problem link or navigate to an unrelated fallback
 * when no recommendation is available.
 */
export async function getRecommendedPlanProblems(isPremiumUser = false) {
    try {
        const [problems, completedProblems, submissions, profile, topics] = await Promise.all([
            getProblemsAll(),
            getCompletedProblems(),
            getUserSubmissions(),
            getStudentProfile(),
            getStudentTopics()
        ]);

        if (!topics?.length || !problems || problems.length === 0) return [];

        const completedSet = new Set((completedProblems || []).map(id => String(id)));
        const attemptedSet = new Set((submissions || []).map(sub => String(sub.problem_id)));

        const selectedSubjects = getSelectedSubjects(topics);
        const selectedProblems = problems.filter(problem => selectedSubjects.has(problem.subject));
        const personalizedJourney = buildJourney(selectedProblems);
        const candidates = getDailyRecommendedCandidates(personalizedJourney, {
            studentProfile: profile,
            allowedDifficulties: getAllowedDifficulties(profile?.level),
            completedSet,
            attemptedSet,
            premium: isPremiumUser
        });
        return candidates
            .map(problem => {
                const slug = problem.slug || generateProblemSlug(problem.title, problem.id);
                return slug ? { ...problem, slug } : null;
            })
            .filter(Boolean);
    } catch (err) {
        console.error("[nextRecommendedProblem] getRecommendedPlanProblems failed:", err);
        return [];
    }
}

export async function getNextRecommendedProblem(isPremiumUser = false) {
    const [nextProblem] = await getRecommendedPlanProblems(isPremiumUser);
    return nextProblem || null;
}