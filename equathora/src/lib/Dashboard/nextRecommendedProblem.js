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
 * Returns the same "next up" problem the Journey page's Daily Mission
 * would recommend right now (same subjects, level, and challenge
 * preference logic as Journey.jsx / DailyTrack.jsx), or null if there
 * isn't an eligible uncompleted recommendation.
 *
 * @param {boolean} isPremiumUser - Whether the current user has an active
 * premium subscription. When false (or omitted), premium-only problems
 * are excluded from consideration entirely, so the site-wide "Daily
 * Problem" link (Navbar, Sidebar) never sends a free user into a
 * paywalled problem.
 *
 * IMPORTANT: callers must treat null as unavailable and must not build a
 * /problems/:slug link from it or navigate to an unrelated fallback.
 */
export async function getNextRecommendedProblem(isPremiumUser = false) {
    try {
        const [problems, completedProblems, submissions, profile, topics] = await Promise.all([
            getProblemsAll(),
            getCompletedProblems(),
            getUserSubmissions(),
            getStudentProfile(),
            getStudentTopics()
        ]);

        if (!topics?.length || !problems || problems.length === 0) return null;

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
        const next = candidates[0];
        if (!next) return null;

        const slug = next.slug || generateProblemSlug(next.title, next.id);
        if (!slug) return null;

        return { ...next, slug };
    } catch (err) {
        console.error("[nextRecommendedProblem] getNextRecommendedProblem failed:", err);
        return null;
    }
}