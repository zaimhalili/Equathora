import React, { useMemo, useState } from 'react';
import { buildAchievements, RARITY_ORDER } from '../../data/achievements';
import { FaBookOpen, FaCheckCircle, FaFire, FaLock, FaStar, FaTrophy } from 'react-icons/fa';
import { useUserStats } from '../../context/UserStatsContext';

const toAchievementStats = (stats = {}) => {
    const difficultyByBucket = Array.isArray(stats.difficultyBreakdown)
        ? stats.difficultyBreakdown.reduce((acc, item) => {
            const key = (item.key || '').toLowerCase();
            if (['easy', 'medium', 'hard'].includes(key)) {
                acc[key] = Number(item.solved || 0);
            }
            return acc;
        }, { easy: 0, medium: 0, hard: 0 })
        : (stats.difficultyBreakdown || { easy: 0, medium: 0, hard: 0 });

    return {
        problemsSolved: Number(stats.problemsSolved || 0),
        currentStreak: Number(stats.currentStreak || 0),
        longestStreak: Number(stats.longestStreak || 0),
        bestStreak: Number(stats.longestStreak || stats.currentStreak || 0),
        totalTime: Number(stats.totalTimeSeconds || 0),
        difficultyBreakdown: difficultyByBucket,
        perfectStreak: Number(stats.perfectStreak || 0),
        favoriteTopics: Array.isArray(stats.favoriteTopics) ? stats.favoriteTopics : [],
        topicsExplored: Array.isArray(stats.topicFrequency) && stats.topicFrequency.length
            ? stats.topicFrequency.length
            : Array.isArray(stats.solvedTopics)
                ? stats.solvedTopics.length
                : 0,
        longestSession: Number(stats.longestSession || 0),
        joinDate: stats.joinDate || null
    };
};

const achievementCategories = {
    'early-bird': 'Special',
    'first-step': 'Practice',
    'problem-solver': 'Practice',
    'math-wizard': 'Practice',
    'on-fire': 'Special',
    unstoppable: 'Special',
    'speed-demon': 'Practice',
    'hard-mode': 'Practice',
    dedicated: 'Learning',
    perfectionist: 'Practice',
    century: 'Practice',
    marathon: 'Special',
    balanced: 'Learning',
    explorer: 'Learning',
    scholar: 'Learning',
    'night-owl': 'Special',
    'early-riser': 'Special',
    'warm-up': 'Practice',
    'middle-ground': 'Practice',
    'hard-core': 'Practice',
    'time-master': 'Learning',
    infinity: 'Practice',
    'quick-starter': 'Special',
    comeback: 'Special',
    bookworm: 'Learning',
    'rising-star': 'Practice',
    lightbulb: 'Learning',
    atomic: 'Practice',
    grandmaster: 'Special',
    snowflake: 'Practice'
};

const getProgress = (achievement, stats) => {
    const solved = stats.problemsSolved;
    const streak = stats.currentStreak;
    const difficulty = stats.difficultyBreakdown;
    const timeMinutes = Math.floor(stats.totalTime / 60);
    const progressById = {
        'early-bird': [achievement.unlocked ? 1 : 0, 1],
        'first-step': [solved, 1],
        'problem-solver': [solved, 10],
        'math-wizard': [solved, 50],
        'on-fire': [streak, 7],
        unstoppable: [streak, 30],
        'speed-demon': [solved, 5],
        'hard-mode': [difficulty.hard, 5],
        dedicated: [timeMinutes, 600],
        perfectionist: [stats.perfectStreak, 10],
        century: [solved, 100],
        marathon: [streak, 60],
        balanced: [Math.min(difficulty.easy, difficulty.medium, difficulty.hard), 5],
        explorer: [stats.topicsExplored, 5],
        scholar: [stats.topicsExplored, 10],
        'night-owl': [achievement.unlocked ? 1 : 0, 1],
        'early-riser': [achievement.unlocked ? 1 : 0, 1],
        'warm-up': [difficulty.easy, 20],
        'middle-ground': [difficulty.medium, 20],
        'hard-core': [difficulty.hard, 20],
        'time-master': [timeMinutes, 1440],
        infinity: [solved, 200],
        'quick-starter': [solved, 3],
        comeback: [streak, 14],
        bookworm: [timeMinutes, 3000],
        'rising-star': [solved, 25],
        lightbulb: [stats.longestSession, 5],
        atomic: [stats.perfectStreak, 20],
        grandmaster: [stats.bestStreak, 90],
        snowflake: [difficulty.hard, 10]
    };
    const [current, target] = progressById[achievement.id] || [0, 1];
    return Math.min(100, Math.round((current / target) * 100));
};

const RecentAchievements = () => {
    const { stats, loading, error, refreshStats } = useUserStats();
    const [selectedCategory, setSelectedCategory] = useState('All');
    const userStats = useMemo(() => toAchievementStats(stats), [stats]);
    const achievements = buildAchievements(userStats);
    const unlockedAchievements = achievements.filter(a => a.unlocked);
    const conceptsLearned = Array.isArray(stats.topicFrequency) && stats.topicFrequency.length
        ? stats.topicFrequency.length
        : Array.isArray(stats.solvedTopics) && stats.solvedTopics.length
            ? stats.solvedTopics.length
            : userStats.favoriteTopics.length;
    const sortedAchievements = [...achievements]
        .filter((achievement) => selectedCategory === 'All' || achievementCategories[achievement.id] === selectedCategory)
        .sort((a, b) => {
            if (a.unlocked !== b.unlocked) return Number(b.unlocked) - Number(a.unlocked);
            return RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity];
        });

    if (loading) {
        return (
            <section className="flex min-h-72 w-full items-center justify-center rounded-xl border border-[#eee5ed] bg-white/80 p-8 text-[#55596a] shadow-[0_8px_24px_rgba(47,32,55,0.08)]" role="status">
                Loading your achievements...
            </section>
        );
    }

    return (
        <section className="flex w-full flex-col gap-7 max-w-375! overflow-hidden px-[4vw] xl:px-[6vw]">
            <header className="relative flex min-h-40 w-full items-center overflow-hidden rounded-xl px-6 py-7 sm:px-8">
                <div className="relative z-10 flex max-w-[27rem] flex-col gap-2">
                    <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#11131b] sm:text-[2.75rem]">Achievements</h1>
                    <p className="text-base leading-6 text-[#55596a] sm:text-lg">
                        Track your progress, unlock new milestones and keep improving.
                    </p>
                </div>
                <div className="pointer-events-none absolute right-4 top-1/2 flex h-48 w-48 -translate-y-1/2 items-center justify-center rounded-full bg-[#f7e5ef]/70 sm:right-12 sm:h-64 sm:w-64">
                    <FaTrophy className="relative z-10 h-28 w-28 -rotate-6 text-[#c8103c] drop-shadow-[0_12px_12px_rgba(136,0,38,0.28)] sm:h-40 sm:w-40" aria-hidden="true" />
                    <FaStar className="absolute right-2 top-1/3 h-6 w-6 text-[#e81145]" aria-hidden="true" />
                </div>
            </header>

            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1c5d0] bg-[#fff1f4] px-4 py-3 text-sm text-[#8f1732]" role="alert">
                    <span>Couldn’t refresh your latest progress. {stats.lastUpdated ? 'Showing your last saved stats.' : 'Some values may be unavailable.'}</span>
                    <button
                        type="button"
                        onClick={() => refreshStats({ force: true })}
                        className="rounded-full bg-[#a90f36] px-4 py-2 font-semibold text-white transition-colors hover:bg-[#850b2b]"
                    >
                        Try again
                    </button>
                </div>
            )}

            <div className="flex w-full flex-wrap gap-3">
                {[
                    {
                        label: 'Achievements Earned',
                        value: unlockedAchievements.length,
                        detail: `of ${achievements.length} total`,
                        icon: <FaTrophy className="h-6 w-6" aria-hidden="true" />,
                        progress: (unlockedAchievements.length / achievements.length) * 100
                    },
                    {
                        label: 'Days Streak',
                        value: userStats.currentStreak,
                        detail: userStats.currentStreak ? 'Keep your streak going' : 'Start your streak today',
                        icon: <FaFire className="h-6 w-6" aria-hidden="true" />
                    },
                    {
                        label: 'Concepts Learned',
                        value: conceptsLearned,
                        detail: 'Topics explored',
                        icon: <FaBookOpen className="h-6 w-6" aria-hidden="true" />
                    }
                ].map((stat) => (
                    <article key={stat.label} className="flex min-h-[88px] flex-[1_1_15rem] items-center gap-4 rounded-xl border border-white/80 bg-white/80 px-4 py-3 shadow-[0_7px_20px_rgba(46,34,53,0.09)] backdrop-blur-sm sm:px-5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fce6ed] text-[#c8103c]">
                            {stat.icon}
                        </span>
                        <div className="flex min-w-0 flex-col gap-1">
                            <strong className="text-3xl font-bold leading-none text-[#171923]">{stat.value}</strong>
                            <span className="text-sm font-semibold text-[#242633]">{stat.label}</span>
                            <span className="text-xs text-[#73778a]">{stat.detail}</span>
                            {stat.progress !== undefined && (
                                <span className="h-1 w-full overflow-hidden rounded-full bg-[#eee8ee]" aria-label={`${Math.round(stat.progress)}% of achievements earned`}>
                                    <span className="block h-full rounded-full bg-[#c8103c]" style={{ width: `${stat.progress}%` }} />
                                </span>
                            )}
                        </div>
                    </article>
                ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <span className="h-6 w-1 rounded-full bg-[#c8103c]" aria-hidden="true" />
                    <h2 className="text-xl font-bold text-[#202231] sm:text-2xl">Your Achievements</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2" aria-label="Filter achievements">
                    {['All', 'Learning', 'Practice', 'Special'].map((category) => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => setSelectedCategory(category)}
                            aria-pressed={selectedCategory === category}
                            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                selectedCategory === category
                                    ? 'bg-[#b90e38] text-white shadow-[0_3px_8px_rgba(185,14,56,0.25)]'
                                    : 'bg-[#f0eaf0] text-[#454858] hover:bg-[#e8dfe8]'
                            }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            <article className="flex w-full flex-wrap gap-4">
                {sortedAchievements.map((achievement) => {
                    const progress = getProgress(achievement, userStats);

                    return (
                        <div
                            key={achievement.id}
                            className={`relative flex min-h-[100px] flex-[1_1_20rem] items-center gap-4 overflow-hidden rounded-xl border px-4 py-3 shadow-[0_5px_16px_rgba(44,34,53,0.08)] transition-transform ${
                                achievement.unlocked
                                    ? 'border-[#f4d5e0] bg-[linear-gradient(120deg,#fff1f5,#fce2eb)]'
                                    : 'border-[#e8e4ed] bg-[linear-gradient(120deg,#faf9fc,#efedf5)]'
                            }`}
                        >
                            <span className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${
                                achievement.unlocked ? 'bg-[#c8103c] text-white' : 'bg-[#e2e0eb] text-[#34384d]'
                            }`}>
                                <span className="text-2xl">{achievement.icon}</span>
                            </span>
                            <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-1">
                                <h3 className="text-sm font-bold text-[#191b25]">{achievement.title}</h3>
                                <p className="text-xs leading-4 text-[#5d6072]">{achievement.description}</p>
                                {achievement.unlocked ? (
                                    <span className="flex w-fit items-center gap-1 rounded-full bg-[#f8dce5] px-2 py-1 text-[10px] font-semibold text-[#a61035]">
                                        <FaCheckCircle aria-hidden="true" />
                                        Unlocked
                                    </span>
                                ) : (
                                    <span className="flex h-1 w-3/4 overflow-hidden rounded-full bg-[#d9d4e0]" aria-label={`${progress}% complete`}>
                                        <span className="block h-full rounded-full bg-[#a90f36]" style={{ width: `${progress}%` }} />
                                    </span>
                                )}
                            </div>
                            {!achievement.unlocked && (
                                <span className="absolute right-3 top-3 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-[#43465a]" title="Locked">
                                    <FaLock className="h-3 w-3" aria-label="Locked achievement" />
                                </span>
                            )}
                        </div>
                    );
                })}
            </article>
            {sortedAchievements.length === 0 && (
                <p className="w-full rounded-xl border border-[#eee5ed] bg-white/80 px-5 py-8 text-center text-sm text-[#666a7c]">
                    No achievements match this filter yet.
                </p>
            )}
        </section>
    );
};

export default RecentAchievements;
