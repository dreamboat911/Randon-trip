export interface DialogRequest {
  title: string;
  message?: string;
  /** 없으면 확인 버튼 하나만 보여 준다. */
  confirm?: { label: string; cancelLabel: string; onConfirm: () => void };
}

let present: ((request: DialogRequest) => void) | null = null;

/** DialogHost가 화면에 붙을 때 자신을 등록한다. */
export function setDialogPresenter(presenter: ((request: DialogRequest) => void) | null) {
  present = presenter;
}

export function notify(title: string, message?: string) {
  present?.({ title, message });
}

export function confirmDestructive(options: {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}) {
  const { message, confirmLabel, cancelLabel, onConfirm } = options;
  present?.({ title: message, confirm: { label: confirmLabel, cancelLabel, onConfirm } });
}
