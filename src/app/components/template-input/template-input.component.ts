import {
  Component,
  ElementRef,
  ViewChild,
  OnDestroy,
  AfterViewInit,
  Input,
  Output,
  EventEmitter,
  Injector,
  ApplicationRef,
  HostBinding,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { TemplatePart } from '../../models/template.model';
import { getCaretContext, setCursorAt, placeCursorAfterField } from './selection.utils';
import { walkNodes, serializeParts, resolveParts, detectInvalidFields, buildFieldRegex } from './template-parser.utils';
import { wrapBareTextNodes, appendTextSpan } from './editor-dom.utils';
import { parseBracketContext, parseCompletedField } from './field-detector.utils';
import { FieldRefManager } from './field-ref-manager';

@Component({
  selector: 'app-template-input',
  standalone: true,
  imports: [CommonModule, NzIconModule],
  templateUrl: './template-input.component.html',
  styleUrl: './template-input.component.css',
})
export class TemplateInputComponent implements AfterViewInit, OnDestroy {
  @ViewChild('editor', { static: true }) editorRef!: ElementRef<HTMLDivElement>;

  @Input() fields: string[] = [];
  @Input() startSymbol = '[';
  @Input() endSymbol = ']';
  @Output() templateChange = new EventEmitter<string>();
  @Output() invalidFieldsChange = new EventEmitter<string[]>();

  @HostBinding('class.has-error')
  get hasError(): boolean {
    return this.invalidFields.length > 0;
  }

  get placeholder(): string {
    return `輸入模板，用 ${this.startSymbol} 插入欄位...`;
  }

  // --- Template state ---
  invalidFields: string[] = [];

  // --- Dropdown state ---
  filteredFields: string[] = [];
  showDropdown = false;
  dropdownTop = 0;
  dropdownLeft = 0;
  activeIndex = 0;

  private fieldQuery = '';
  private anchorNode: Node | null = null;
  private anchorOffset = 0;

  // --- Internal ---
  private fieldRefManager!: FieldRefManager;
  private observer!: MutationObserver;
  private suppressObserver = false;

  constructor(
    private injector: Injector,
    private appRef: ApplicationRef,
    private cdr: ChangeDetectorRef,
  ) {}

  private get editorEl(): HTMLDivElement {
    return this.editorRef.nativeElement;
  }

  // ===================== Lifecycle =====================

  ngAfterViewInit(): void {
    this.fieldRefManager = new FieldRefManager(this.injector, this.appRef);
    this.setupMutationObserver();
  }

  ngOnDestroy(): void {
    this.observer.disconnect();
    this.fieldRefManager.destroyAll();
  }

  // ===================== Public API =====================

  serialize(): string {
    return serializeParts(this.extractTemplate(), this.startSymbol, this.endSymbol);
  }

  resolve(data: Record<string, string>): string {
    return resolveParts(this.extractTemplate(), data, this.startSymbol, this.endSymbol);
  }

  extractTemplate(): TemplatePart[] {
    return walkNodes(this.editorEl);
  }

  setValue(template: string): void {
    this.withoutObserver(() => {
      const editor = this.editorEl;
      editor.innerHTML = '';
      this.fieldRefManager.destroyAll();

      const regex = buildFieldRegex(this.startSymbol, this.endSymbol);
      let lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = regex.exec(template)) !== null) {
        appendTextSpan(editor, template.substring(lastIndex, match.index));
        if (this.fields.includes(match[1])) {
          editor.appendChild(this.createFieldEl(match[1]));
        } else {
          appendTextSpan(editor, match[0]);
        }
        lastIndex = regex.lastIndex;
      }
      appendTextSpan(editor, template.substring(lastIndex));
    });
    this.emitTemplate();
  }

  // ===================== Event Handlers =====================

  onInput(): void {
    if (this.tryAutoMapField()) return;
    this.updateDropdown();
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.showDropdown) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.activeIndex = (this.activeIndex + 1) % this.filteredFields.length;
        this.scrollActiveIntoView();
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.activeIndex = (this.activeIndex - 1 + this.filteredFields.length) % this.filteredFields.length;
        this.scrollActiveIntoView();
        break;
      case 'Enter':
      case 'Tab':
        event.preventDefault();
        this.insertFieldFromDropdown(this.filteredFields[this.activeIndex]);
        break;
      case 'Escape':
        event.preventDefault();
        this.closeDropdown();
        break;
    }
  }

  onFocus(): void {
    if (!this.editorEl.firstChild) {
      this.withoutObserver(() => {
        const span = document.createElement('span');
        span.appendChild(document.createTextNode(''));
        this.editorEl.appendChild(span);
        setCursorAt(span.firstChild!, 0);
      });
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') || '';
    document.execCommand('insertText', false, text);
  }

  /** Called from dropdown click. */
  insertFieldFromDropdown(fieldName: string): void {
    if (!this.anchorNode || this.anchorNode.nodeType !== Node.TEXT_NODE) return;

    const text = this.anchorNode.textContent || '';
    const before = text.substring(0, this.anchorOffset - this.startSymbol.length);
    const after = text.substring(this.anchorOffset + this.fieldQuery.length);

    this.insertFieldAtNode(this.anchorNode, before, after, fieldName);
    this.closeDropdown();
  }

  // ===================== Field Detection =====================

  /**
   * When the user completes `[fieldName]`, auto-convert it to a field tag.
   * Returns true if a field was mapped.
   */
  private tryAutoMapField(): boolean {
    const caret = getCaretContext();
    if (!caret) return false;

    const ctx = parseCompletedField(caret, this.startSymbol, this.endSymbol, this.fields);
    if (!ctx) return false;

    this.insertFieldAtNode(ctx.node, ctx.before, ctx.after, ctx.query);
    this.closeDropdown();
    return true;
  }

  /** Detect if user is typing inside `[...` and show/hide dropdown accordingly. */
  private updateDropdown(): void {
    const caret = getCaretContext();
    if (!caret) { this.closeDropdown(); return; }

    const ctx = parseBracketContext(caret, this.startSymbol, this.endSymbol);
    if (!ctx) { this.closeDropdown(); return; }

    const filtered = this.fields.filter((f) => f.toLowerCase().includes(ctx.query.toLowerCase()));
    if (filtered.length === 0) { this.closeDropdown(); return; }

    this.fieldQuery = ctx.query;
    this.anchorNode = ctx.node;
    this.anchorOffset = ctx.bracketStart + this.startSymbol.length;
    this.filteredFields = filtered;
    this.activeIndex = 0;
    this.positionDropdown();
    this.showDropdown = true;
    this.cdr.detectChanges();
  }

  // ===================== Dropdown Helpers =====================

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

  private scrollActiveIntoView(): void {
    setTimeout(() => {
      const active = this.editorEl.parentElement
        ?.querySelector('.field-dropdown .field-item.active') as HTMLElement | null;
      active?.scrollIntoView({ block: 'nearest' });
    });
  }

  private closeDropdown(): void {
    this.showDropdown = false;
    this.fieldQuery = '';
    this.anchorNode = null;
  }

  // ===================== Field Insertion =====================

  /** Central method: insert a field tag by replacing text around a node. */
  private insertFieldAtNode(textNode: Node, before: string, after: string, fieldName: string): void {
    const fieldEl = this.createFieldEl(fieldName);
    this.withoutObserver(() => {
      this.spliceFieldIntoEditor(textNode, before, after, fieldEl);
    });
    this.emitTemplate();
  }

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

    wrapBareTextNodes(editor);
    placeCursorAfterField(fieldEl);
  }

  private createFieldEl(fieldName: string): HTMLElement {
    return this.fieldRefManager.createFieldElement(fieldName, this.startSymbol, this.endSymbol);
  }

  // ===================== MutationObserver =====================

  private setupMutationObserver(): void {
    this.observer = new MutationObserver((mutations) => {
      if (this.suppressObserver) return;

      let hasStructuralChange = false;
      for (const mutation of mutations) {
        for (const node of Array.from(mutation.removedNodes)) {
          this.fieldRefManager.cleanupRemovedNode(node);
        }
        if (mutation.type === 'childList') hasStructuralChange = true;
      }

      if (hasStructuralChange) wrapBareTextNodes(this.editorEl);
      this.emitTemplate();
    });

    this.observer.observe(this.editorEl, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  private withoutObserver(fn: () => void): void {
    this.suppressObserver = true;
    fn();
    this.suppressObserver = false;
  }

  // ===================== Template Emission =====================

  private emitTemplate(): void {
    const parts = this.extractTemplate();
    this.templateChange.emit(serializeParts(parts, this.startSymbol, this.endSymbol));
    this.invalidFields = detectInvalidFields(parts, this.fields, this.startSymbol, this.endSymbol);
    this.invalidFieldsChange.emit(this.invalidFields);
  }
}
