import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

/** Shows the element only when the user holds the permission: <button *appHasPermission="'patients.create'"> */
@Directive({ selector: '[appHasPermission]', standalone: true })
export class HasPermissionDirective {
  private readonly auth = inject(AuthService);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);

  readonly permission = input.required<string | string[]>({ alias: 'appHasPermission' });

  constructor() {
    effect(() => {
      this.container.clear();
      if (this.auth.hasAnyPermission(this.permission())) {
        this.container.createEmbeddedView(this.template);
      }
    });
  }
}
