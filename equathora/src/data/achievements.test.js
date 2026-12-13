import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAchievements } from './achievements.js';

test('topic achievements use the full explored-topic count instead of the favorites limit', () => {
    const achievements = buildAchievements({
        favoriteTopics: ['Algebra', 'Geometry', 'Fractions', 'Functions', 'Statistics'],
        topicsExplored: 10
    });

    assert.equal(achievements.find(({ id }) => id === 'explorer').unlocked, true);
    assert.equal(achievements.find(({ id }) => id === 'scholar').unlocked, true);
});
