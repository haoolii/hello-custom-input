import {
  ComponentRef,
  Injector,
  ApplicationRef,
  createComponent,
} from '@angular/core';
import { FieldTagComponent } from '../field-tag/field-tag.component';

/**
 * Manages the lifecycle of dynamically created FieldTagComponent instances.
 * Handles creation, tracking, and cleanup of Angular ComponentRefs.
 */
export class FieldRefManager {
  private refs: ComponentRef<FieldTagComponent>[] = [];

  constructor(
    private injector: Injector,
    private appRef: ApplicationRef,
  ) {}

  /** Create a field tag host element with an attached Angular component. */
  createFieldElement(fieldName: string, startSymbol: string, endSymbol: string): HTMLElement {
    const host = document.createElement('app-field-tag');
    host.setAttribute('data-field', fieldName);
    host.setAttribute('contenteditable', 'false');

    const compRef = createComponent(FieldTagComponent, {
      hostElement: host,
      environmentInjector: this.appRef.injector,
      elementInjector: this.injector,
    });
    compRef.instance.fieldName = fieldName;
    compRef.instance.startSymbol = startSymbol;
    compRef.instance.endSymbol = endSymbol;
    this.appRef.attachView(compRef.hostView);
    compRef.changeDetectorRef.detectChanges();
    this.refs.push(compRef);

    return host;
  }

  /** Destroy all tracked component refs. */
  destroyAll(): void {
    this.refs.forEach((ref) => ref.destroy());
    this.refs = [];
  }

  /** Clean up refs whose host elements were removed from the DOM. */
  cleanupRemovedNode(node: Node): void {
    if (!(node instanceof HTMLElement)) return;

    if (node.tagName === 'APP-FIELD-TAG') {
      this.destroyByElement(node);
    }

    node.querySelectorAll?.('app-field-tag')?.forEach((child) => {
      this.destroyByElement(child as HTMLElement);
    });
  }

  private destroyByElement(el: HTMLElement): void {
    const index = this.refs.findIndex((ref) => ref.location.nativeElement === el);
    if (index !== -1) {
      this.refs[index].destroy();
      this.refs.splice(index, 1);
    }
  }
}
