'use client';

export function PrintResume({ label }: { label: string }) {
  return (
    <button type="button" data-js-only onClick={() => window.print()}>
      {label}
    </button>
  );
}
