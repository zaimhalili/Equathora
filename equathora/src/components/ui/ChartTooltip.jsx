function ChartTooltip({ active, payload, label, formatValue }) {
    const visibleItems = (payload || []).filter((item) => Number(item.value) > 0);
    if (!active || visibleItems.length === 0) return null;

    return (
        <div className="pointer-events-none z-50 min-w-36 rounded-xl border border-(--french-gray)/60 bg-(--white) px-3 py-2.5 text-(--secondary-color) shadow-xl">
            {label && <p className="mb-2 text-xs font-medium text-(--mid-main-secondary)">{label}</p>}
            <div className="flex flex-col gap-1.5">
                {visibleItems.map((item) => (
                    <div className="flex items-center justify-between gap-5 text-xs" key={item.dataKey || item.name}>
                        <span className="flex items-center gap-2 font-medium">
                            <i
                                aria-hidden="true"
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: item.color || item.payload?.color || item.payload?.fill }}
                            />
                            {item.name}
                        </span>
                        <strong className="font-semibold">
                            {formatValue ? formatValue(item.value, item.name) : Number(item.value).toLocaleString()}
                        </strong>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default ChartTooltip;
