import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaChevronDown } from 'react-icons/fa';
import './FilterDropdown.css';

function FilterDropdown({
    label,
    value,
    options,
    onChange,
    placeholder = 'All',
    multiSelect = false,
    className = ''
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0, width: 0 });
    const triggerRef = useRef(null);
    const menuRef = useRef(null);
    const id = useId();
    const selectedValues = String(value ?? '').split(',').filter(Boolean);

    let displayText = placeholder;
    if (selectedValues.length === 1) {
        const selectedOption = options.find((option) => String(option.value) === selectedValues[0]);
        displayText = selectedOption?.label ?? placeholder;
    } else if (selectedValues.length > 1) {
        displayText = `${selectedValues.length} selected`;
    }

    const updatePosition = () => {
        if (!triggerRef.current) return;

        const rect = triggerRef.current.getBoundingClientRect();
        const viewportWidth = document.documentElement.clientWidth;
        const width = Math.min(rect.width, viewportWidth - 16);
        const left = Math.min(
            Math.max(rect.left + window.scrollX, window.scrollX + 8),
            window.scrollX + viewportWidth - width - 8
        );

        setMenuPosition({
            top: rect.bottom + window.scrollY + 4,
            left,
            width
        });
    };

    useEffect(() => {
        if (!isOpen) return undefined;

        const closeOnOutsidePointer = (event) => {
            if (triggerRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
            setIsOpen(false);
        };

        updatePosition();
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition, true);
        document.addEventListener('pointerdown', closeOnOutsidePointer);

        return () => {
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition, true);
            document.removeEventListener('pointerdown', closeOnOutsidePointer);
        };
    }, [isOpen]);

    const handleOptionClick = (optionValue) => {
        if (multiSelect) {
            const nextValues = selectedValues.includes(optionValue)
                ? selectedValues.filter((selectedValue) => selectedValue !== optionValue)
                : [...selectedValues, optionValue];
            onChange(nextValues.join(','));
            return;
        }

        onChange(optionValue);
        setIsOpen(false);
    };

    const menu = isOpen && createPortal(
        <div
            ref={menuRef}
            id={`${id}-menu`}
            className="filter-dropdown-menu filter-dropdown-portal"
            role="menu"
            style={{
                position: 'absolute',
                top: `${menuPosition.top}px`,
                left: `${menuPosition.left}px`,
                width: `${menuPosition.width}px`
            }}
        >
            <button
                type="button"
                role={multiSelect ? 'menuitemcheckbox' : 'menuitemradio'}
                aria-checked={selectedValues.length === 0}
                className={`filter-dropdown-option ${selectedValues.length === 0 ? 'selected' : ''}`}
                onClick={() => {
                    onChange('');
                    if (!multiSelect) setIsOpen(false);
                }}
            >
                <span className="filter-dropdown-option-label">
                    {multiSelect && <span className="filter-dropdown-check">{selectedValues.length === 0 ? '✓' : ''}</span>}
                    {placeholder}
                </span>
            </button>
            {options.map((option) => {
                const optionValue = String(option.value);
                const isSelected = selectedValues.includes(optionValue);

                return (
                    <button
                        key={optionValue}
                        type="button"
                        role={multiSelect ? 'menuitemcheckbox' : 'menuitemradio'}
                        aria-checked={isSelected}
                        className={`filter-dropdown-option ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleOptionClick(optionValue)}
                    >
                        <span className="filter-dropdown-option-label">
                            {multiSelect && <span className="filter-dropdown-check">{isSelected ? '✓' : ''}</span>}
                            {option.label}
                        </span>
                        {option.count !== undefined && (
                            <span className="option-count" style={isSelected ? { color: 'rgba(255,255,255,0.8)' } : {}}>
                                ({option.count})
                            </span>
                        )}
                    </button>
                );
            })}
        </div>,
        document.body
    );

    return (
        <div className={`filter-dropdown ${className}`}>
            <label id={`${id}-label`} className="filter-dropdown-label" htmlFor={`${id}-trigger`}>{label}</label>
            <button
                id={`${id}-trigger`}
                ref={triggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-controls={`${id}-menu`}
                className={`filter-dropdown-trigger hover:brightness-90 ${isOpen ? 'open brightness-90 hover:!brightness-85' : ''} ${selectedValues.length ? 'has-value' : ''}`}
                onClick={() => setIsOpen((open) => !open)}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') setIsOpen(false);
                }}
            >
                <span className="filter-dropdown-text">{displayText}</span>
                <FaChevronDown aria-hidden="true" className={`filter-dropdown-icon ${isOpen ? 'rotated' : ''}`} />
            </button>
            {menu}
        </div>
    );
}

export default FilterDropdown;
