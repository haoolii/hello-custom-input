import {
  Component,
  ElementRef,
  ViewChild,
  OnDestroy,
  Input,
  Output,
  EventEmitter,
  ComponentRef,
  Injector,
  ApplicationRef,
  HostBinding,
  ChangeDetectorRef,
  createComponent,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { FieldTagComponent } from '../field-tag/field-tag.component';
import { TemplatePart } from '../../models/template.model';

@Component({
  selector: 'app-template-input',
  standalone: true,
  imports: [CommonModule, NzIconModule],
  templateUrl: './template-input.component.html',
  styleUrl: './template-input.component.css',
})
export class TemplateInputComponent implements OnDestroy {
  @ViewChild('editor', { static: true }) editorRef!: ElementRef<HTMLDivElement>;

  @Input() fields: string[] = [];
  @Output() templateChange = new EventEmitter<string>();
  @Output() invalidFieldsChange = new EventEmitter<string[]>();

  @HostBinding('class.has-error')
  get hasError(): boolean {
    return this.invalidFields.length > 0;
  }

  invalidFields: string[] = [];
  filteredFields: string[] = [];
  showDropdown = false;
  dropdownTop = 0;
  dropdownLeft = 0;
  activeIndex = 0;

  private fieldQuery = '';
  private anchorNode: Node | null = null;
  private anchorOffset = 0;
  private fieldComponentRefs: ComponentRef<FieldTagComponent>[] = [];

  constructor(
    private injector: Injector,
    private appRef: ApplicationRef,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnDestroy(): void {
    this.fieldComponentRefs.forEach((ref) => ref.destroy());
  }

  // --------------- Public API ---------------

  serialize(): string {
    return this.extractTemplate()
      .map((p) => (p.type === 'field' ? `[${p.name}]` : p.value))
      .join('');
  }

  resolve(data: Record<string, string>): string {
    return this.extractTemplate()
      .map((p) => (p.type === 'field' ? (data[p.name] ?? `[${p.name}]`) : p.value))
      .join('');
  }

  setValue(template: string): void {
    const editor = this.editorEl;
    editor.innerHTML = '';
    this.destroyAllFieldRefs();

    const regex = /\[([^\]]+)\]/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(template)) !== null) {
      this.appendText(editor, template.substring(lastIndex, match.index));

      if (this.fields.includes(match[1])) {
        editor.appendChild(this.createFieldElement(match[1]));
      } else {
        this.appendText(editor, match[0]);
      }
      lastIndex = regex.lastIndex;
    }

    this.appendText(editor, template.substring(lastIndex));
    this.emitTemplate();
  }

  extractTemplate(): TemplatePart[] {
    const parts: TemplatePart[] = [];
    this.walkNodes(this.editorEl, parts);
    return parts;
  }

  // --------------- Template event handlers ---------------

  onInput(): void {
    if (this.autoMapField()) return;
    this.detectField();
    this.emitTemplate();
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.showDropdown) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.activeIndex = (this.activeIndex + 1) % this.filteredFields.length;
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.activeIndex = (this.activeIndex - 1 + this.filteredFields.length) % this.filteredFields.length;
        break;
      case 'Enter':
      case 'Tab':
        event.preventDefault();
        this.selectField(this.filteredFields[this.activeIndex]);
        break;
      case 'Escape':
        event.preventDefault();
        this.closeDropdown();
        break;
    }
  }

  onFocus(): void {
    if (!this.editorEl.firstChild) {
      const span = document.createElement('span');
      span.appendChild(document.createTextNode(''));
      this.editorEl.appendChild(span);
      this.setCursorAt(span.firstChild!, 0);
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') || '';
    document.execCommand('insertText', false, text);
  }

  selectField(fieldName: string): void {
    const sel = window.getSelection();
    if (!sel || !this.anchorNode) return;

    const textNode = this.anchorNode;
    if (textNode.nodeType !== Node.TEXT_NODE) return;

    const text = textNode.textContent || '';
    const before = text.substring(0, this.anchorOffset - 1);
    const after = text.substring(this.anchorOffset + this.fieldQuery.length);

    const fieldEl = this.createFieldElement(fieldName);
    this.spliceFieldIntoEditor(textNode, before, after, fieldEl);

    this.closeDropdown();
    this.emitTemplate();
  }

  // --------------- Private: field detection & auto-mapping ---------------

  private autoMapField(): boolean {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;

    const range = sel.getRangeAt(0);
    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) return false;

    const text = node.textContent || '';
    const cursorPos = range.startOffset;

    if (cursorPos === 0 || text[cursorPos - 1] !== ']') return false;

    let bracketStart = -1;
    for (let i = cursorPos - 2; i >= 0; i--) {
      if (text[i] === '[') { bracketStart = i; break; }
      if (text[i] === ']') return false;
    }
    if (bracketStart === -1) return false;

    const fieldName = text.substring(bracketStart + 1, cursorPos - 1);
    if (!this.fields.includes(fieldName)) return false;

    const before = text.substring(0, bracketStart);
    const after = text.substring(cursorPos);
    const fieldEl = this.createFieldElement(fieldName);

    this.spliceFieldIntoEditor(node, before, after, fieldEl);
    this.closeDropdown();
    this.emitTemplate();
    return true;
  }

  private detectField(): void {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) {
      this.closeDropdown();
      return;
    }

    const text = node.textContent || '';
    const cursorPos = range.startOffset;

    let bracketIndex = -1;
    for (let i = cursorPos - 1; i >= 0; i--) {
      if (text[i] === '[') { bracketIndex = i; break; }
      if (text[i] === ']' || text[i] === '\n') break;
    }

    if (bracketIndex === -1) {
      this.closeDropdown();
      return;
    }

    const query = text.substring(bracketIndex + 1, cursorPos).toLowerCase();
    this.fieldQuery = query;
    this.anchorNode = node;
    this.anchorOffset = bracketIndex + 1;

    this.filteredFields = this.fields.filter((f) => f.toLowerCase().includes(query));

    if (this.filteredFields.length === 0) {
      this.closeDropdown();
      return;
    }

    this.activeIndex = 0;
    this.positionDropdown();
    this.showDropdown = true;
    this.cdr.detectChanges();
  }

  // --------------- Private: dropdown ---------------

  private positionDropdown(): void {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0).cloneRange();
    range.collapse(true);
    const rect = range.getBoundingClientRect();
    const editorRect = this.editorEl.getBoundingClientRect();

    this.dropdownTop = rect.top - editorRect.top - 8;
    this.dropdownLeft = rect.left - editorRect.left;
  }

  private closeDropdown(): void {
    this.showDropdown = false;
    this.fieldQuery = '';
    this.anchorNode = null;
  }

  // --------------- Private: DOM helpers ---------------

  private get editorEl(): HTMLDivElement {
    return this.editorRef.nativeElement;
  }

  /**
   * Core DOM operation: replace a text node's bracket content with a field element.
   * Handles both cases where the text node is a direct child of the editor
   * or nested inside a <span>.
   */
  private spliceFieldIntoEditor(textNode: Node, before: string, after: string, fieldEl: HTMLElement): void {
    const editor = this.editorEl;
    const parent = textNode.parentNode!;

    textNode.textContent = before;

    if (parent === editor) {
      editor.insertBefore(fieldEl, textNode.nextSibling);
    } else {
      editor.insertBefore(fieldEl, parent.nextSibling);
      if (!before) editor.removeChild(parent);
    }

    const afterText = document.createTextNode('\u00A0' + after);
    editor.insertBefore(afterText, fieldEl.nextSibling);

    this.wrapBareTextNodes();
    this.placeCursorAfterField(fieldEl);
  }

  private createFieldElement(fieldName: string): HTMLElement {
    const host = document.createElement('app-field-tag');
    host.setAttribute('data-field', fieldName);
    host.setAttribute('contenteditable', 'false');

    const compRef = createComponent(FieldTagComponent, {
      hostElement: host,
      environmentInjector: this.appRef.injector,
      elementInjector: this.injector,
    });
    compRef.instance.fieldName = fieldName;
    this.appRef.attachView(compRef.hostView);
    compRef.changeDetectorRef.detectChanges();
    this.fieldComponentRefs.push(compRef);

    return host;
  }

  private placeCursorAfterField(fieldEl: HTMLElement): void {
    const sel = window.getSelection();
    if (!sel) return;
    const next = fieldEl.nextSibling;
    if (!next) return;
    const target = next.nodeType === Node.TEXT_NODE ? next : next.firstChild;
    if (!target) return;
    this.setCursorAt(target, 1);
  }

  private setCursorAt(node: Node, offset: number): void {
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    range.setStart(node, offset);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  private wrapBareTextNodes(): void {
    Array.from(this.editorEl.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE && node.textContent) {
        const span = document.createElement('span');
        span.textContent = node.textContent;
        this.editorEl.replaceChild(span, node);
      }
    });
  }

  private appendText(parent: HTMLElement, text: string): void {
    if (!text) return;
    const span = document.createElement('span');
    span.textContent = text;
    parent.appendChild(span);
  }

  // --------------- Private: template extraction & validation ---------------

  private walkNodes(container: Node, parts: TemplatePart[]): void {
    container.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || '';
        if (text) parts.push({ type: 'text', value: text });
      } else if (node instanceof HTMLElement) {
        if (node.tagName === 'APP-FIELD-TAG') {
          parts.push({ type: 'field', name: node.getAttribute('data-field') || '' });
        } else {
          this.walkNodes(node, parts);
        }
      }
    });
  }

  private emitTemplate(): void {
    this.templateChange.emit(this.serialize());
    this.invalidFields = this.detectInvalidFields();
    this.invalidFieldsChange.emit(this.invalidFields);
  }

  private detectInvalidFields(): string[] {
    const invalid: string[] = [];
    const regex = /\[([^\]]+)\]/g;
    for (const part of this.extractTemplate()) {
      if (part.type !== 'text') continue;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(part.value)) !== null) {
        if (!this.fields.includes(match[1])) invalid.push(match[1]);
      }
      regex.lastIndex = 0;
    }
    return invalid;
  }

  private destroyAllFieldRefs(): void {
    this.fieldComponentRefs.forEach((ref) => ref.destroy());
    this.fieldComponentRefs = [];
  }
}
