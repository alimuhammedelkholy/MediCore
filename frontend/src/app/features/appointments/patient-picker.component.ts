import { ChangeDetectionStrategy, Component, inject, input, model, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { valueOf } from '../../core/utils/dom';
import { PatientLookup } from '../patients/patient.models';
import { PatientsApi } from '../patients/patients.api';

/** Type-ahead patient search. The chosen patient is exposed through the two-way `selected` model. */
@Component({
  selector: 'app-patient-picker',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="label" for="patient-search">{{ 'appointments.patient' | transloco }}</label>
    @if (selected(); as patient) {
      <div class="picked">
        <span>
          <strong>{{ patient.name }}</strong>
          <span class="code">{{ patient.fileNumber }}</span>
        </span>
        @if (!locked()) {
          <button type="button" class="btn btn-ghost btn-sm" (click)="clear()">{{ 'appointments.changePatient' | transloco }}</button>
        }
      </div>
    } @else {
      <input id="patient-search" class="input" type="search" autocomplete="off" role="combobox"
             aria-controls="patient-results" [attr.aria-expanded]="results().length > 0"
             [attr.aria-invalid]="invalid() ? 'true' : null"
             [placeholder]="'appointments.patientSearch' | transloco" (input)="onInput($event)" />
      @if (results().length > 0) {
        <ul id="patient-results" class="picker-list" role="listbox">
          @for (patient of results(); track patient.id) {
            <li role="presentation">
              <button type="button" class="picker-option" role="option" [attr.aria-selected]="false" (click)="choose(patient)">
                <span>{{ patient.name }}</span>
                <span class="code">{{ patient.fileNumber }}</span>
              </button>
            </li>
          }
        </ul>
      } @else if (searched() && !loading()) {
        <p class="hint">{{ 'appointments.noPatientFound' | transloco }}</p>
      }
    }
    @if (invalid() && !selected()) {
      <p class="error-text" role="alert">{{ 'validation.required' | transloco }}</p>
    }
  `,
})
export class PatientPickerComponent {
  private readonly api = inject(PatientsApi);
  private readonly term$ = new Subject<string>();

  readonly selected = model<PatientLookup | null>(null);
  /** Locked when editing an existing appointment: the patient cannot be swapped. */
  readonly locked = input(false);
  readonly invalid = input(false);

  protected readonly results = signal<PatientLookup[]>([]);
  protected readonly loading = signal(false);
  protected readonly searched = signal(false);

  constructor() {
    this.term$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        tap(() => this.loading.set(true)),
        switchMap((term) =>
          term.trim().length === 0
            ? of<PatientLookup[]>([])
            : this.api.lookup(term).pipe(catchError(() => of<PatientLookup[]>([]))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((patients) => {
        this.results.set(patients);
        this.searched.set(true);
        this.loading.set(false);
      });
  }

  protected onInput(event: Event): void {
    const term = valueOf(event);
    if (term.trim().length === 0) {
      this.searched.set(false);
    }
    this.term$.next(term);
  }

  protected choose(patient: PatientLookup): void {
    this.selected.set(patient);
    this.results.set([]);
    this.searched.set(false);
  }

  protected clear(): void {
    this.selected.set(null);
  }
}
