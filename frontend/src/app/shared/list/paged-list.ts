import { DestroyRef, WritableSignal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, map, of, switchMap, tap } from 'rxjs';
import { PageRequest, PagedResult } from '../../core/models/api.models';

export interface PagedListOptions {
  pageSize?: number;
  sortBy?: string;
  sortDescending?: boolean;
}

/**
 * State behind every list screen: page, search, sort and filters, plus the request that
 * keeps them in sync. Create it in a field initializer (it needs an injection context).
 *
 *   readonly list = new PagedList((request, filters) => this.api.list(request, filters), { isActive: null });
 */
export class PagedList<T, F extends object = Record<string, never>> {
  readonly items = signal<T[]>([]);
  readonly totalCount = signal(0);
  readonly page = signal(1);
  readonly pageSize: number;
  readonly search = signal('');
  readonly sortBy = signal<string | null>(null);
  readonly sortDescending = signal(false);
  readonly filters: WritableSignal<F>;
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize)));
  /** True when the list is empty and nothing is narrowing it down, i.e. there is simply no data yet. */
  readonly isPristineEmpty = computed(
    () => !this.loading() && !this.failed() && this.totalCount() === 0 && this.search().trim() === '' && !this.hasActiveFilters(),
  );

  private readonly reload$ = new Subject<void>();

  constructor(
    fetch: (request: PageRequest, filters: F) => Observable<PagedResult<T>>,
    initialFilters: F,
    options: PagedListOptions = {},
  ) {
    this.pageSize = options.pageSize ?? 10;
    this.filters = signal(initialFilters);
    this.sortBy.set(options.sortBy ?? null);
    this.sortDescending.set(options.sortDescending ?? false);

    this.reload$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.failed.set(false);
        }),
        switchMap(() =>
          fetch(this.request(), this.filters()).pipe(
            map((result) => ({ ok: true as const, result })),
            catchError(() => of({ ok: false as const })),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((outcome) => {
        if (!outcome.ok) {
          this.failed.set(true);
          this.loading.set(false);
          return;
        }

        const { result } = outcome;
        // The last row of the last page was just removed: step back instead of showing an empty page.
        if (result.items.length === 0 && this.page() > 1) {
          this.page.update((page) => page - 1);
          this.load();
          return;
        }

        this.items.set(result.items);
        this.totalCount.set(result.totalCount);
        this.loading.set(false);
      });

    this.load();
  }

  load(): void {
    this.reload$.next();
  }

  setPage(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.totalPages()));
    this.load();
  }

  setSearch(term: string): void {
    if (term === this.search()) {
      return;
    }
    this.search.set(term);
    this.page.set(1);
    this.load();
  }

  setFilters(patch: Partial<F>): void {
    this.filters.update((current) => ({ ...current, ...patch }));
    this.page.set(1);
    this.load();
  }

  toggleSort(column: string): void {
    if (this.sortBy() === column) {
      this.sortDescending.update((descending) => !descending);
    } else {
      this.sortBy.set(column);
      this.sortDescending.set(false);
    }
    this.page.set(1);
    this.load();
  }

  ariaSort(column: string): 'ascending' | 'descending' | 'none' {
    if (this.sortBy() !== column) {
      return 'none';
    }
    return this.sortDescending() ? 'descending' : 'ascending';
  }

  private request(): PageRequest {
    return {
      page: this.page(),
      pageSize: this.pageSize,
      search: this.search(),
      sortBy: this.sortBy(),
      sortDescending: this.sortDescending(),
    };
  }

  private hasActiveFilters(): boolean {
    return Object.values(this.filters()).some((value) => value !== null && value !== undefined && value !== '');
  }
}
