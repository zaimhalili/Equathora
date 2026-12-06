import assert from 'node:assert/strict';
import test from 'node:test';
import {
    buildJourney,
    getDailyRecommendedCandidates
} from './dailyRecommendations.js';

test('daily recommendations match Journey ordering and skip completed or in-progress problems', () => {
    const problems = [
        { id: 'algebra-attempted', subject: 'Algebra', topic: 'Linear equations', difficulty: 'Beginner' },
        { id: 'algebra-next', subject: 'Algebra', topic: 'Linear equations', difficulty: 'Easy' },
        { id: 'geometry-solved', subject: 'Geometry', topic: 'Angles', difficulty: 'Standard' },
        { id: 'geometry-next', subject: 'Geometry', topic: 'Angles', difficulty: 'Beginner' }
    ];

    const candidates = getDailyRecommendedCandidates(buildJourney(problems), {
        studentProfile: { level: 'beginner', preferred_challenge: 'easy' },
        completedSet: new Set(['geometry-solved']),
        attemptedSet: new Set(['algebra-attempted'])
    });

    assert.deepEqual(candidates.map(problem => problem.id), [
        'geometry-next',
        'algebra-next'
    ]);
});

test('daily recommendations exclude premium problems for free users and return none when no pick is available', () => {
    const journey = buildJourney([
        { id: 'premium-pick', subject: 'Algebra', topic: 'Equations', difficulty: 'Beginner', is_premium: true }
    ]);
    const options = {
        studentProfile: { level: 'beginner' },
        completedSet: new Set(),
        attemptedSet: new Set()
    };

    assert.deepEqual(getDailyRecommendedCandidates(journey, options), []);
    assert.deepEqual(
        getDailyRecommendedCandidates(journey, { ...options, premium: true }).map(problem => problem.id),
        ['premium-pick']
    );
    assert.deepEqual(
        getDailyRecommendedCandidates(journey, { ...options, completedSet: new Set(['premium-pick']), premium: true }),
        []
    );
    assert.deepEqual(getDailyRecommendedCandidates({}, options), []);
});
