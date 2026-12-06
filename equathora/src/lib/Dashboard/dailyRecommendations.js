import { annotateProblemStates } from '../problemProgress.js';

export const SUBJECT_ORDER = [
    "Algebra",
    "Geometry",
    "Functions",
    "Probability & Combinatorics",
    "Applied Mathematics"
];

const DIFFICULTY_ORDER = {
    Beginner: 0,
    Easy: 1,
    Standard: 2,
    Intermediate: 3,
    Medium: 4,
    Challenging: 5,
    Hard: 6,
    Advanced: 7
};

const LEVEL_TO_DIFFICULTIES = {
    beginner: ["Beginner", "Easy", "Standard"],
    intermediate: ["Easy", "Standard", "Intermediate", "Medium"],
    advanced: ["Intermediate", "Medium", "Challenging", "Hard"],
    competitive: ["Medium", "Challenging", "Hard", "Advanced"]
};

export function getSelectedSubjects(studentTopics) {
    const selectedSubjects = new Set(["Applied Mathematics"]);

    (studentTopics || []).forEach(({ topic }) => {
        switch (topic) {
            case "algebra":
                selectedSubjects.add("Algebra");
                break;
            case "geometry":
                selectedSubjects.add("Geometry");
                break;
            case "calculus":
                selectedSubjects.add("Functions");
                break;
            case "number_theory":
            case "combinatorics":
                selectedSubjects.add("Probability & Combinatorics");
                break;
            default:
                break;
        }
    });

    return selectedSubjects;
}

export function getAllowedDifficulties(level) {
    return LEVEL_TO_DIFFICULTIES[(level ?? "").toLowerCase()] ?? [];
}

export function buildJourney(problems) {
    const journey = {};

    for (const problem of problems || []) {
        const { subject, topic } = problem;
        if (!journey[subject]) journey[subject] = {};
        if (!journey[subject][topic]) journey[subject][topic] = [];
        journey[subject][topic].push(problem);
    }

    for (const subject of Object.keys(journey)) {
        for (const topic of Object.keys(journey[subject])) {
            journey[subject][topic].sort(
                (a, b) =>
                    (DIFFICULTY_ORDER[a.difficulty] ?? 999) -
                    (DIFFICULTY_ORDER[b.difficulty] ?? 999)
            );
        }
    }

    return journey;
}

export function getDailyRecommendedCandidates(personalizedJourney, {
    studentProfile,
    allowedDifficulties = getAllowedDifficulties(studentProfile?.level),
    completedSet,
    attemptedSet,
    premium = false
}) {
    if (!personalizedJourney || Object.keys(personalizedJourney).length === 0) {
        return [];
    }

    const candidates = [];
    const seen = new Set();

    for (const subject of SUBJECT_ORDER) {
        const topics = personalizedJourney[subject];
        if (!topics) continue;

        for (const topicProblems of Object.values(topics)) {
            const annotated = annotateProblemStates(
                topicProblems || [],
                completedSet,
                attemptedSet
            );

            for (const problem of annotated) {
                const isUncompleted = problem.state === "current" || problem.state === "unlocked";
                const isRecommendedLevel =
                    !allowedDifficulties.length || allowedDifficulties.includes(problem.difficulty);
                const isAccessible = !problem.is_premium || premium;

                if (isUncompleted && isRecommendedLevel && isAccessible && !seen.has(problem.id)) {
                    seen.add(problem.id);
                    candidates.push(problem);
                }
            }
        }
    }

    switch (studentProfile?.preferred_challenge) {
        case "easy":
            candidates.sort(
                (a, b) => (DIFFICULTY_ORDER[a.difficulty] ?? 999) - (DIFFICULTY_ORDER[b.difficulty] ?? 999)
            );
            break;
        case "challenging":
        case "extreme":
            candidates.sort(
                (a, b) => (DIFFICULTY_ORDER[b.difficulty] ?? 999) - (DIFFICULTY_ORDER[a.difficulty] ?? 999)
            );
            break;
        default:
            break;
    }

    return candidates;
}
