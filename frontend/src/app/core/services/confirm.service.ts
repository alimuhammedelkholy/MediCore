import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  /** Styles the confirm button as destructive. */
  danger?: boolean;
}

/** Promise-based confirmation: `if (await confirm.confirm({...})) { ... }`. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly current = signal<ConfirmOptions | null>(null);
  private resolver: ((result: boolean) => void) | null = null;

  readonly options = this.current.asReadonly();

  confirm(options: ConfirmOptions): Promise<boolean> {
    this.resolver?.(false);
    this.current.set(options);
    return new Promise<boolean>((resolve) => (this.resolver = resolve));
  }

  resolve(result: boolean): void {
    this.resolver?.(result);
    this.resolver = null;
    this.current.set(null);
  }
}
