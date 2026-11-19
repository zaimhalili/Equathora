function getMarkerColor(accuracy) {
    if (accuracy >= 85) return 'var(--easy)';
    if (accuracy >= 60) return 'var(--medium)';
    return 'var(--accent-color)';
}

function AccuracyProgressBar({ accuracy, label }) {
    const numericAccuracy = Number(accuracy);
    const value = Number.isFinite(numericAccuracy)
        ? Math.min(100, Math.max(0, numericAccuracy))
        : 0;

    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={value}
            className="relative h-2.5"
        >
            <div className="flex h-full overflow-hidden rounded-full">
                <span className="h-full w-[60%] bg-(--accent-color)" />
                <span className="h-full w-[25%] bg-(--medium)" />
                <span className="h-full w-[15%] bg-(--easy)" />
            </div>
            <span
                aria-hidden="true"
                className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-(--white) shadow"
                style={{ backgroundColor: getMarkerColor(value), left: `${value}%` }}
            />
        </div>
    );
}

export default AccuracyProgressBar;
