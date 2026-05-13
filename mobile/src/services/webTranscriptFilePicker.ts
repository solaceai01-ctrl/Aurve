/**
 * Web-only: open a file picker and return file contents as UTF-8 text.
 * Resolves `null` when the user cancels (or not in a browser).
 * Rejects when the selected file cannot be read.
 */
export function pickWebTextFile(accept: string): Promise<string | null> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      resolve(null);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';

    let settled = false;
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('focus', onFocus);
      if (input.parentNode) input.parentNode.removeChild(input);
      fn();
    };

    // If the user closes the picker without choosing a file, `change` never fires.
    // `focus` returns to the window after the dialog dismisses; give `change` a
    // moment to fire first, then treat it as a cancel.
    const onFocus = () => {
      window.setTimeout(() => {
        if (!input.files || input.files.length === 0) {
          settle(() => resolve(null));
        }
      }, 300);
    };

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        settle(() => resolve(null));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : null;
        if (text == null) {
          settle(() => reject(new Error('File contents were not text.')));
        } else {
          settle(() => resolve(text));
        }
      };
      reader.onerror = () => {
        settle(() => reject(reader.error ?? new Error('Could not read file.')));
      };
      reader.readAsText(file, 'UTF-8');
    };

    window.addEventListener('focus', onFocus, { once: false });
    document.body.appendChild(input);
    input.click();
  });
}
