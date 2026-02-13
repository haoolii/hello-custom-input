import { Component, AfterViewInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FieldType, FieldTypeConfig } from '@ngx-formly/core';
import { TemplateInputComponent } from '../template-input/template-input.component';

@Component({
  selector: 'app-formly-template-input',
  standalone: true,
  imports: [CommonModule, TemplateInputComponent],
  template: `
    <app-template-input
      #templateInput
      [fields]="props['fields'] || []"
      [startSymbol]="props['startSymbol'] || '['"
      [endSymbol]="props['endSymbol'] || ']'"
      (templateChange)="onTemplateChange($event)"
      (invalidFieldsChange)="onInvalidFieldsChange($event)"
    />
    <div class="formly-error" *ngIf="invalidFields.length">
      欄位不存在：<span *ngFor="let f of invalidFields; let last = last">{{ startSym }}{{ f }}{{ endSym }}<span *ngIf="!last">、</span></span>
    </div>
  `,
  styles: [`
    .formly-error {
      margin-top: 4px;
      font-size: 13px;
      color: #ff4d4f;
    }
  `],
})
export class FormlyTemplateInputComponent extends FieldType<FieldTypeConfig> implements AfterViewInit {
  @ViewChild('templateInput') templateInput!: TemplateInputComponent;

  invalidFields: string[] = [];

  get startSym(): string { return this.props['startSymbol'] || '['; }
  get endSym(): string { return this.props['endSymbol'] || ']'; }

  ngAfterViewInit(): void {
    const currentValue = this.formControl.value;
    if (currentValue) {
      setTimeout(() => this.templateInput.setValue(currentValue));
    }

    this.formControl.valueChanges.subscribe((val) => {
      if (val !== this.templateInput.serialize()) {
        this.templateInput.setValue(val || '');
      }
    });
  }

  onTemplateChange(value: string): void {
    this.formControl.setValue(value);
    this.formControl.markAsTouched();
  }

  onInvalidFieldsChange(fields: string[]): void {
    this.invalidFields = fields;
    if (fields.length) {
      this.formControl.setErrors({ invalidFields: fields });
    } else {
      this.formControl.setErrors(null);
    }
  }
}
