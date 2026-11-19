import { useState } from 'react';
import { FaPlus, FaTimes, FaTrash, FaUsers } from 'react-icons/fa';
import PrimaryButton from '../ui/Buttons/PrimaryButton';
import SecondaryButton from '../ui/Buttons/SecondaryButton';
import AccentButton from '../ui/Buttons/AccentButton';

export function TeacherClassDialog({
    className,
    classPeriod,
    onClassNameChange,
    onClassPeriodChange,
    onClose,
    onCreateClass
}) {
    return (
        <div
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-(--raisin-black)/40 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section className="relative flex w-full max-w-md flex-col gap-4 rounded-2xl border border-(--french-gray)/50 bg-(--white) p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="teacher-modal-title">
                <SecondaryButton text={<FaTimes />} className="absolute right-4 top-4 h-8 w-8 rounded-lg p-0 text-(--mid-main-secondary)" onClick={onClose} ariaLabel="Close dialog" />
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-(--main-color) text-sm text-(--secondary-color)"><FaUsers /></span>
                <div className="flex flex-col gap-1">
                    <h2 id="teacher-modal-title" className="text-lg font-medium text-(--secondary-color)">Create a class</h2>
                    <p className="text-xs text-(--mid-main-secondary)">Set up a space for your students and their practice.</p>
                </div>
                <form className="flex flex-col gap-4" onSubmit={onCreateClass}>
                    <ModalField label="Class name" value={className} onChange={(event) => onClassNameChange(event.target.value)} placeholder="e.g. Geometry" required maxLength={50} />
                    <ModalField label="Period or group (optional)" value={classPeriod} onChange={(event) => onClassPeriodChange(event.target.value)} placeholder="e.g. Period 3" maxLength={40} />
                    <div className="flex justify-end gap-2 pt-2">
                        <SecondaryButton text="Cancel" onClick={onClose} className="rounded-xl px-4 py-2 text-xs" />
                        <PrimaryButton text={<><FaPlus /> Create class</>} type="submit" className="rounded-xl px-4 py-2 text-xs" />
                    </div>
                </form>
            </section>
        </div>
    );
}

export function DeleteClassDialog({ className, onClose, onConfirm }) {
    return (
        <div
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-(--raisin-black)/40 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section className="flex w-full max-w-md flex-col gap-5 rounded-2xl border-2 border-(--french-gray)/60 bg-(--white) p-6 shadow-2xl" role="alertdialog" aria-modal="true" aria-labelledby="delete-class-title" aria-describedby="delete-class-description">
                <div className="flex flex-col gap-2">
                    <h2 id="delete-class-title" className="text-lg font-semibold text-(--secondary-color)">Delete this class?</h2>
                    <p id="delete-class-description" className="text-sm leading-5 text-(--mid-main-secondary)">
                        <strong className="text-(--secondary-color)">{className}</strong> and its local student, exercise, and practice data will be removed from this browser. This can’t be undone.
                    </p>
                </div>
                <div className="flex justify-end gap-2">
                    <SecondaryButton type="button" text="Keep class" onClick={onClose} className="rounded-xl px-4 py-2 text-sm" />
                    <AccentButton type="button" text="Delete class" onClick={onConfirm} className="rounded-xl px-4 py-2 text-sm" />
                </div>
            </section>
        </div>
    );
}

export function DeleteStudentsDialog({ count, onClose, onConfirm }) {
    return (
        <div
            className="fixed inset-0 z-2000 flex items-center justify-center bg-(--raisin-black)/40 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section className="flex w-full max-w-md flex-col gap-5 rounded-2xl border-2 border-(--french-gray)/60 bg-(--white) p-6 shadow-2xl" role="alertdialog" aria-modal="true" aria-labelledby="delete-students-title" aria-describedby="delete-students-description">
                <div className="flex flex-col gap-2">
                    <h2 id="delete-students-title" className="text-lg font-semibold text-(--secondary-color)">Remove selected students?</h2>
                    <p id="delete-students-description" className="text-sm leading-5 text-(--mid-main-secondary)">
                        {count} {count === 1 ? 'student' : 'students'} will be removed from this class. Their class mistake entries and assignment counts will also be updated.
                    </p>
                </div>
                <div className="flex justify-end gap-2">
                    <SecondaryButton type="button" text="Cancel" onClick={onClose} className="rounded-xl px-4 py-2 text-sm" />
                    <AccentButton type="button" text="Remove students" onClick={onConfirm} className="rounded-xl px-4 py-2 text-sm" />
                </div>
            </section>
        </div>
    );
}

export function TeacherStudentDialog({ student, onClose, onSave, onRemove }) {
    const [name, setName] = useState(student.name);
    const [confirmRemoval, setConfirmRemoval] = useState(false);

    return (
        <div
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-(--raisin-black)/40 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section className="relative flex w-full max-w-md flex-col gap-5 rounded-2xl border border-(--french-gray)/50 bg-(--white) p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="edit-student-title">
                <SecondaryButton text={<FaTimes />} className="absolute right-4 top-4 h-8 w-8 rounded-lg p-0 text-(--mid-main-secondary)" onClick={onClose} ariaLabel="Close dialog" />
                <div className="flex flex-col gap-1">
                    <h2 id="edit-student-title" className="text-lg font-semibold text-(--secondary-color)">Edit student</h2>
                    <p className="text-xs text-(--mid-main-secondary)">Update this student’s name or remove them from this class.</p>
                </div>
                <form className="flex flex-col gap-4" onSubmit={(event) => {
                    event.preventDefault();
                    onSave(student.id, name);
                }}>
                    <ModalField label="Student name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={60} />
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--french-gray)/40 pt-4">
                        <AccentButton text={<><FaTrash aria-hidden="true" /> Remove from class</>} type="button" onClick={() => setConfirmRemoval(true)} className="rounded-xl px-3 py-2 text-xs" />
                        <div className="flex gap-2">
                            <SecondaryButton text="Cancel" onClick={onClose} className="rounded-xl px-4 py-2 text-xs" />
                            <PrimaryButton text="Save changes" type="submit" disabled={!name.trim()} className="rounded-xl px-4 py-2 text-xs" />
                        </div>
                    </div>
                </form>
                {confirmRemoval && (
                    <div className="flex flex-col gap-3 rounded-xl border border-(--accent-color)/30 bg-(--accent-color)/5 p-4">
                        <p className="text-xs leading-5 text-(--secondary-color)">Remove <strong>{student.name}</strong> from this class? Their class mistakes and assignment counts will also be updated.</p>
                        <div className="flex justify-end gap-2">
                            <SecondaryButton type="button" text="Cancel" onClick={() => setConfirmRemoval(false)} className="rounded-lg px-3 py-1.5 text-xs" />
                            <AccentButton type="button" text="Remove student" onClick={() => onRemove(student.id)} className="rounded-lg px-3 py-1.5 text-xs" />
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}

function ModalField({ label, value, onChange, ...inputProps }) {
    return (
        <label className="flex flex-col gap-2 text-xs font-medium text-(--secondary-color)">
            {label}
            <input {...inputProps} value={value} onChange={onChange} className="rounded-xl border border-(--french-gray)/60 bg-(--white) px-3 py-2.5 text-xs text-(--secondary-color) outline-none focus:ring-2 focus:ring-(--secondary-color)/20" />
        </label>
    );
}
