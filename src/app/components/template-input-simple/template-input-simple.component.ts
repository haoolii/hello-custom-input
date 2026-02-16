import {
  Component,
  ElementRef,
  ViewChild,
  Input,
  Output,
  EventEmitter,
  HostBinding,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { buildFieldRegex } from '../template-input/template-parser.utils';

@Component({
  selector: 'app-template-input-simple',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="simple-input-wrapper" [class.has-error]="invalidFields.length > 0">
      <div
        #editor
        class="simple-editor"
        contenteditable="true"
        (input)="onInput()"
        (paste)="onPaste($event)"
        [attr.data-placeholder]="placeholder"
      ></div>
      <div class="error-list" *ngIf="invalidFields.length > 0">
        不存在的欄位：
        <span class="error-field" *ngFor="let f of invalidFields; let last = last">
          {{ startSymbol }}{{ f }}{{ endSymbol }}<span *ngIf="!last">、</span>
        </span>
      </div>
    </div>
  `,
  styles: [`
    .simple-input-wrapper {
      border: 1px solid #d9d9d9;
      border-radius: 8px;
      padding: 12px 16px;
      background: #fff;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      transition: border-color 0.2s;
    }
    .simple-input-wrapper.has-error {
      border-color: #ff4d4f;
      box-shadow: 0 0 0 2px rgba(255, 77, 79, 0.1);
    }
    .simple-editor {
      min-height: 36px;
      max-height: 200px;
      overflow-y: auto;
      outline: none;
      line-height: 1.6;
      padding: 4px 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-size: 24px;
    }
    .simple-editor:empty::before {
      content: attr(data-placeholder);
      color: #bfbfbf;
      pointer-events: none;
      font-size: 24px;
    }
    .error-list {
      margin-top: 8px;
      font-size: 13px;
      color: #ff4d4f;
    }
    .error-field {
      font-weight: 500;
    }
  `],
})
export class TemplateInputSimpleComponent {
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
    return `輸入模板，例如：你好 ${this.startSymbol}name${this.endSymbol}`;
  }

  invalidFields: string[] = [];

  private get editorEl(): HTMLDivElement {
    return this.editorRef.nativeElement;
  }

  // --------------- Public API (與完整版一致) ---------------

  serialize(): string {
    return this.editorEl.textContent || '';
  }

  resolve(data: Record<string, string>): string {
    const text = this.serialize();
    const regex = buildFieldRegex(this.startSymbol, this.endSymbol);
    return text.replace(regex, (match, fieldName) => data[fieldName] ?? match);
  }

  setValue(template: string): void {
    this.editorEl.textContent = template;
    this.emitChange();
  }

  // --------------- Event Handlers ---------------

  onInput(): void {
    this.emitChange();
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') || '';
    document.execCommand('insertText', false, text);
  }

  // --------------- Internal ---------------

  private emitChange(): void {
    const text = this.serialize();
    this.templateChange.emit(text);
    this.invalidFields = this.findInvalidFields(text);
    this.invalidFieldsChange.emit(this.invalidFields);
  }

  private findInvalidFields(text: string): string[] {
    const regex = buildFieldRegex(this.startSymbol, this.endSymbol);
    const invalid: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (!this.fields.includes(match[1]) && !invalid.includes(match[1])) {
        invalid.push(match[1]);
      }
    }
    return invalid;
  }
}
