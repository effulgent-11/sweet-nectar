/** One problem found in a chapter. `error` blocks publication; `warning` lowers the score. */
export interface Finding {
  code: string;
  severity: 'error' | 'warning';
  /** Where in the chapter, as a readable path: `sections[1].blocks[3]`, `finalCheck[2]`. */
  at: string;
  message: string;
}

export const err = (code: string, at: string, message: string): Finding => ({ code, severity: 'error', at, message });
export const warn = (code: string, at: string, message: string): Finding => ({ code, severity: 'warning', at, message });
