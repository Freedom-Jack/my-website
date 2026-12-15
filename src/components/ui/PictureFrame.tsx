export function showPicture(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.toggleAttribute('data-gutter', window.innerWidth > document.documentElement.clientWidth);
  dialog.showModal();
}

export function EnlargeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2 8V2h6m4 0h6v6m0 4v6h-6M8 18H2v-6" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M3 3l14 14M3 17L17 3" />
    </svg>
  );
}
