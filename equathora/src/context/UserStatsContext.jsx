import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { getAllProblems } from '../lib/problemService';
import { getAchievementProgress, getUserSubmissions } from '../lib/databaseService';
import { computeAccuracyFromSources } from '../lib/accuracyService';
import { difficultyDisplayRank, formatDifficultyLabel, getDifficultyColor, normalizeDifficultyKey } from '../hooks/useStatisticsColors';
import { getSolvedTopics } from '../lib/profileExportData';

const CACHE_KEY = 'eq_user_stats_cache';
const STATS_REFRESH_INTERVAL = 5 * 60 * 1000;

const defaultStats = {
    problemsSolved: 0,
    accuracy: 0,
    accuracyBreakdown: {
        accuracy: 0,
        correct: 0,
        wrong: 0,
        total: 0
    },
    currentStreak: 0,
    longestStreak: 0,
    totalAttempts: 0,
    totalProblems: 0,
    totalTimeMinutes: 0,
    totalTimeSeconds: 0,
    perfectStreak: 0,
    longestSession: 0,
    favoriteTopics: [],
    solvedTopics: [],
    topicFrequency: [],
    difficultyBreakdown: [],
    weeklyDifficultyProgress: [],
    topicPerformance: [],
    difficultyPerformance: [],
    weeklyProgress: Array(7).fill(0),
    completedProblemIds: [],
    attemptedProblemIds: [],
    totalSubmissions: 0,
    latestSubmissionAt: null,
    firstSubmissionAt: null,
    reputation: 0,
    joinDate: null,
    userProgress: null,
    streakData: null,
    lastUpdated: null
};

const weekMilliseconds = 7 * 24 * 60 * 60 * 1000;

function getWeekStart(date) {
    const weekStart = new Date(date);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    return weekStart;
}

function getLocalDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function buildLearningTrends(submissions, problems, completedProblemIds) {
    const problemById = new Map((problems || []).map((problem) => [String(problem.id), problem]));
    const currentWeekStart = getWeekStart(new Date());
    const firstWeekStart = new Date(currentWeekStart);
    firstWeekStart.setDate(firstWeekStart.getDate() - (9 * 7));
    const weeklyDifficultyProgress = Array.from({ length: 10 }, (_, index) => {
        const weekStart = new Date(firstWeekStart);
        weekStart.setDate(weekStart.getDate() + (index * 7));
        const week = {
            weekStart: getLocalDateKey(weekStart),
            label: weekStart.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
            total: 0
        };
        Object.keys(difficultyDisplayRank).forEach((key) => {
            week[key] = 0;
        });
        return week;
    });
    const topicStats = new Map();
    const difficultyStats = new Map(Object.keys(difficultyDisplayRank).map((key) => [
        key,
        {
            key,
            label: formatDifficultyLabel(key),
            attempts: 0,
            correct: 0,
            solved: 0,
            timeSeconds: 0
        }
    ]));
    const completedIds = new Set((completedProblemIds || []).map(String));
    const countedSolvedIds = new Set();

    (problems || []).forEach((problem) => {
        const problemId = String(problem.id);
        if (!completedIds.has(problemId) || countedSolvedIds.has(problemId)) return;

        const normalizedKey = normalizeDifficultyKey(problem?.difficulty);
        const difficultyKey = difficultyStats.has(normalizedKey) ? normalizedKey : 'medium';
        difficultyStats.get(difficultyKey).solved += 1;
        countedSolvedIds.add(problemId);
    });

    (submissions || []).forEach((submission) => {
        const submittedAt = new Date(submission?.submitted_at);
        if (Number.isNaN(submittedAt.getTime())) return;

        const problem = problemById.get(String(submission.problem_id));
        if (!problem) return;

        const normalizedKey = normalizeDifficultyKey(problem?.difficulty);
        const difficulty = difficultyStats.has(normalizedKey) ? normalizedKey : 'medium';
        const isCorrect = submission.is_correct === true;
        const timeSeconds = Number(submission.time_spent_seconds);
        const safeTimeSeconds = Number.isFinite(timeSeconds) ? Math.max(timeSeconds, 0) : 0;

        const weekIndex = Math.round((getWeekStart(submittedAt) - firstWeekStart) / weekMilliseconds);
        if (weekIndex >= 0 && weekIndex < weeklyDifficultyProgress.length) {
            weeklyDifficultyProgress[weekIndex][difficulty] += 1;
            weeklyDifficultyProgress[weekIndex].total += 1;
        }

        const difficultyStat = difficultyStats.get(difficulty);
        difficultyStat.attempts += 1;
        if (isCorrect) difficultyStat.correct += 1;
        difficultyStat.timeSeconds += safeTimeSeconds;

        const topic = String(problem?.topic || problem?.subject || 'Other').trim() || 'Other';
        const topicStat = topicStats.get(topic) || { topic, attempts: 0, correct: 0 };
        topicStat.attempts += 1;
        if (isCorrect) topicStat.correct += 1;
        topicStats.set(topic, topicStat);
    });

    const topicPerformance = Array.from(topicStats.values())
        .map((topic) => ({
            ...topic,
            accuracy: Math.round((topic.correct / topic.attempts) * 100)
        }))
        .sort((a, b) => b.attempts - a.attempts || b.accuracy - a.accuracy)
        .slice(0, 6);

    return {
        weeklyDifficultyProgress,
        topicPerformance,
        difficultyPerformance: Array.from(difficultyStats.values())
    };
}

function getCachedStats() {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        const cached = window.sessionStorage.getItem(CACHE_KEY);
        return cached ? JSON.parse(cached) : null;
    } catch (error) {
        console.warn('Failed to parse cached user stats:', error);
        return null;
    }
}

function setCachedStats(stats) {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(stats));
    } catch (error) {
        console.warn('Failed to cache user stats:', error);
    }
}

async function aggregateStats() {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            return { ...defaultStats, lastUpdated: new Date().toISOString() };
        }

        const [achievementProgress, allProblems, userSubmissions] = await Promise.all([
            getAchievementProgress(),
            getAllProblems(),
            getUserSubmissions()
        ]);

        const validProblemIds = new Set((allProblems || []).map((problem) => String(problem.id)));
        const completedProblemIds = Array.isArray(achievementProgress?.solved_problems)
            ? achievementProgress.solved_problems.map((id) => String(id))
            : [];
        const filteredCompletedIds = completedProblemIds.filter((id) => validProblemIds.has(String(id)));
        const uniqueAttemptedProblemIds = Array.from(new Set((userSubmissions || []).map((submission) => String(submission.problem_id))));

        const solvedCount = filteredCompletedIds.length;
        const accuracyStats = computeAccuracyFromSources({
            submissions: userSubmissions || [],
            validProblemIds,
            solvedCount,
            totalAttempts: achievementProgress?.total_attempts,
            wrongSubmissions: achievementProgress?.wrong_submissions
        });

        const favoriteTopics = Array.isArray(achievementProgress?.topicFrequency)
            ? achievementProgress.topicFrequency
                .slice()
                .sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0))
                .slice(0, 5)
                .map((item) => item.topic)
                .filter(Boolean)
            : [];

        const difficultyMap = new Map();
        (allProblems || []).forEach((problem) => {
            const key = normalizeDifficultyKey(problem?.difficulty);
            const label = formatDifficultyLabel(problem?.difficulty);
            const existing = difficultyMap.get(key) || { key, label, solved: 0, total: 0 };
            existing.total += 1;
            if (existing.label === 'Unspecified' && label !== 'Unspecified') {
                existing.label = label;
            }
            difficultyMap.set(key, existing);
        });

        (allProblems || []).forEach((problem) => {
            if (filteredCompletedIds.includes(String(problem.id))) {
                const key = normalizeDifficultyKey(problem?.difficulty);
                const existing = difficultyMap.get(key);
                if (existing) {
                    existing.solved += 1;
                }
            }
        });

        const difficultyBreakdown = Array.from(difficultyMap.values())
            .sort((a, b) => {
                const rankDiff = (difficultyDisplayRank[a.key] ?? 99) - (difficultyDisplayRank[b.key] ?? 99);
                if (rankDiff !== 0) return rankDiff;
                return a.label.localeCompare(b.label);
            })
            .map((difficulty, index) => ({
                ...difficulty,
                color: getDifficultyColor(difficulty.key, index)
            }));

        const weeklyProgress = Array.isArray(achievementProgress?.weeklyProgress)
            ? achievementProgress.weeklyProgress
            : Array(7).fill(0);
        const learningTrends = buildLearningTrends(userSubmissions, allProblems, filteredCompletedIds);

        const latestSubmissionAt = (userSubmissions || [])
            .map((submission) => submission?.submitted_at)
            .filter(Boolean)
            .sort((a, b) => new Date(b) - new Date(a))[0] || null;

        const firstSubmissionAt = (userSubmissions || [])
            .map((submission) => submission?.submitted_at)
            .filter(Boolean)
            .sort((a, b) => new Date(a) - new Date(b))[0] || null;

        const totalTimeMinutes = Number(achievementProgress?.total_time_minutes || 0);
        const totalTimeSeconds = totalTimeMinutes * 60;
        const solvedTopics = getSolvedTopics(allProblems, filteredCompletedIds);

        const username = session?.user?.user_metadata?.username
            || session?.user?.user_metadata?.preferred_username
            || session?.user?.user_metadata?.full_name
            || session?.user?.user_metadata?.name
            || session?.user?.email?.split('@')[0]
            || null;

        return {
            username,
            problemsSolved: solvedCount,
            accuracy: accuracyStats.accuracy,
            accuracyBreakdown: accuracyStats,
            currentStreak: achievementProgress?.currentStreak || 0,
            longestStreak: achievementProgress?.longestStreak || 0,
            totalAttempts: accuracyStats.total,
            totalProblems: allProblems?.length || 0,
            totalSubmissions: (userSubmissions || []).length,
            totalTimeMinutes,
            totalTimeSeconds,
            perfectStreak: Number(achievementProgress?.perfect_streak || 0),
            longestSession: Number(achievementProgress?.longest_session || 0),
            completedProblemIds: filteredCompletedIds,
            attemptedProblemIds: uniqueAttemptedProblemIds,
            favoriteTopics,
            solvedTopics,
            topicFrequency: Array.isArray(achievementProgress?.topicFrequency) ? achievementProgress.topicFrequency : [],
            difficultyBreakdown,
            ...learningTrends,
            weeklyProgress,
            latestSubmissionAt,
            firstSubmissionAt,
            reputation: Number(achievementProgress?.reputation || 0),
            joinDate: session?.user?.created_at || null,
            userProgress: achievementProgress,
            streakData: {
                current_streak: achievementProgress?.currentStreak || 0,
                longest_streak: achievementProgress?.longestStreak || 0
            },
            lastUpdated: new Date().toISOString()
        };
    } catch (error) {
        console.error('Failed to aggregate user stats:', error);
        throw error;
    }
}

const UserStatsContext = createContext(null);

export function UserStatsProvider({ children }) {
    const location = useLocation();
    const statsRef = useRef(defaultStats);
    const lastRefreshAtRef = useRef(0);
    const refreshInFlightRef = useRef(null);
    const refreshAgainRef = useRef(false);
    const refreshStatsRef = useRef(null);
    const previousPathRef = useRef(location.pathname);
    const [stats, setStats] = useState(() => {
        const cachedStats = getCachedStats();
        if (cachedStats) {
            statsRef.current = cachedStats;
            const lastUpdated = Date.parse(cachedStats.lastUpdated);
            lastRefreshAtRef.current = Number.isFinite(lastUpdated) ? lastUpdated : 0;
        }
        return cachedStats || defaultStats;
    });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(() => !statsRef.current.lastUpdated);

    const refreshStats = useCallback(({ force = false } = {}) => {
        if (!force && Date.now() - lastRefreshAtRef.current < STATS_REFRESH_INTERVAL) {
            return Promise.resolve(statsRef.current);
        }
        if (refreshInFlightRef.current) {
            if (force) refreshAgainRef.current = true;
            return refreshInFlightRef.current;
        }

        const shouldShowLoading = !statsRef.current.lastUpdated;
        if (shouldShowLoading) setLoading(true);

        const refreshPromise = aggregateStats()
            .then((fetchedStats) => {
                statsRef.current = fetchedStats;
                lastRefreshAtRef.current = Date.now();
                setStats(fetchedStats);
                setCachedStats(fetchedStats);
                setError(null);
                return fetchedStats;
            })
            .catch((refreshError) => {
                console.error('Failed to refresh user stats:', refreshError);
                setError(refreshError);
                return statsRef.current;
            })
            .finally(() => {
                refreshInFlightRef.current = null;
                if (shouldShowLoading) setLoading(false);
                if (refreshAgainRef.current) {
                    refreshAgainRef.current = false;
                    window.setTimeout(() => {
                        void refreshStatsRef.current?.({ force: true });
                    }, 0);
                }
            });

        refreshInFlightRef.current = refreshPromise;
        return refreshPromise;
    }, []);

    useEffect(() => {
        refreshStatsRef.current = refreshStats;
    }, [refreshStats]);

    useEffect(() => {
        void refreshStats();
    }, [refreshStats]);

    useEffect(() => {
        const handleStatsUpdated = () => {
            void refreshStats({ force: true });
        };

        window.addEventListener('equathora:stats-updated', handleStatsUpdated);
        window.addEventListener('equathora:problem-solved', handleStatsUpdated);
        return () => {
            window.removeEventListener('equathora:stats-updated', handleStatsUpdated);
            window.removeEventListener('equathora:problem-solved', handleStatsUpdated);
        };
    }, [refreshStats]);

    useEffect(() => {
        if (previousPathRef.current === location.pathname) return;
        const wasOnAchievementsRoute = previousPathRef.current.startsWith('/achievements');
        const isOnAchievementsRoute = location.pathname.startsWith('/achievements');
        previousPathRef.current = location.pathname;

        void refreshStats({ force: isOnAchievementsRoute && !wasOnAchievementsRoute });
    }, [location.pathname, refreshStats]);

    useEffect(() => {
        const refreshIfStale = () => {
            if (document.visibilityState === 'visible') {
                void refreshStats();
            }
        };
        const intervalId = window.setInterval(refreshIfStale, STATS_REFRESH_INTERVAL);
        document.addEventListener('visibilitychange', refreshIfStale);

        return () => {
            window.clearInterval(intervalId);
            document.removeEventListener('visibilitychange', refreshIfStale);
        };
    }, [refreshStats]);

    return (
        <UserStatsContext.Provider value={{ stats, loading, error, refreshStats }}>
            {children}
        </UserStatsContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useUserStats() {
    const context = useContext(UserStatsContext);
    if (!context) {
        throw new Error('useUserStats must be used inside a UserStatsProvider');
    }
    return context;
}
