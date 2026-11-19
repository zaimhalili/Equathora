import AccuracyProgressBar from '../ui/AccuracyProgressBar';

const accuracyBands = [
    { label: '≥ 85%', color: 'bg-(--easy)' },
    { label: '60–84%', color: 'bg-(--medium)' },
    { label: '< 60%', color: 'bg-(--accent-color)' }
];

function TopicAccuracyRow({ topic }) {
    const accuracy = Math.min(100, Math.max(0, Number(topic.accuracy) || 0));

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate font-medium text-(--secondary-color)">{topic.name}</span>
                <strong className="shrink-0 font-semibold text-(--secondary-color)">{accuracy}%</strong>
            </div>
            <AccuracyProgressBar accuracy={accuracy} label={`${topic.name} accuracy`} />
        </div>
    );
}

function AccuracyLegend() {
    return (
        <ul aria-label="Accuracy ranges" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-(--mid-main-secondary)">
            {accuracyBands.map((band) => (
                <li className="flex items-center gap-1" key={band.label}>
                    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${band.color}`} />
                    {band.label}
                </li>
            ))}
        </ul>
    );
}

export default function AccuracyByTopic({ topics }) {
    const orderedTopics = [...topics].sort((a, b) => b.accuracy - a.accuracy);

    return (
        <section className="flex min-h-72 min-w-0 flex-col gap-4 rounded-xl border border-(--french-gray)/50 bg-(--white) p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                    <h2 className="text-sm font-medium text-(--secondary-color)">Accuracy by topic</h2>
                    <p className="text-xs text-(--mid-main-secondary)">Class accuracy across practiced topics</p>
                </div>
                <AccuracyLegend />
            </div>
            {orderedTopics.length ? (
                <div className="flex flex-col gap-4 pt-1">
                    {orderedTopics.map((topic) => <TopicAccuracyRow topic={topic} key={topic.name} />)}
                </div>
            ) : <p className="py-2 text-center text-xs text-(--mid-main-secondary)">Topic insights will appear when students start practicing.</p>}
        </section>
    );
}
