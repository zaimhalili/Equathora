import { useState, useEffect } from 'react';
import { getNextRecommendedProblem } from '@/lib/Dashboard/nextRecommendedProblem';

const inFlightRecommendations = new Map();

function loadRecommendedProblem(premium, refreshVersion) {
    const key = `${Boolean(premium)}:${refreshVersion}`;
    if (!inFlightRecommendations.has(key)) {
        const request = getNextRecommendedProblem(Boolean(premium)).finally(() => {
            if (inFlightRecommendations.get(key) === request) {
                inFlightRecommendations.delete(key);
            }
        });
        inFlightRecommendations.set(key, request);
    }
    return inFlightRecommendations.get(key);
}

export const useRecommendedProblem = (premium, isLoading) => {
    const [result, setResult] = useState(null);
    const [refreshVersion, setRefreshVersion] = useState(0);
    const requestKey = `${Boolean(premium)}:${Boolean(isLoading)}:${refreshVersion}`;

    useEffect(() => {
        const refreshAfterSolve = () => setRefreshVersion(version => version + 1);
        window.addEventListener('equathora:problem-solved', refreshAfterSolve);
        return () => window.removeEventListener('equathora:problem-solved', refreshAfterSolve);
    }, []);

    useEffect(() => {
        let isCancelled = false;
        if (isLoading) return () => {
            isCancelled = true;
        };

        async function loadProblem() {
            try {
                const problem = await loadRecommendedProblem(premium, refreshVersion);
                if (!isCancelled) {
                    setResult({ key: requestKey, problem: problem || null });
                }
            } catch (err) {
                if (!isCancelled) {
                    console.error("Failed to load recommended problem", err);
                    setResult({ key: requestKey, problem: null });
                }
            }
        }

        loadProblem();

        return () => {
            isCancelled = true;
        };
    }, [premium, isLoading, refreshVersion, requestKey]);

    const isFetching = isLoading || result?.key !== requestKey;
    const nextProblem = isFetching ? null : result.problem;
    const targetPath = nextProblem?.slug ? `/problems/${nextProblem.slug}` : null;

    return { nextProblem, targetPath, isFetching };
};