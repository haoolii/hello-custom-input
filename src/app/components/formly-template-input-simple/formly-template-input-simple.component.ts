import { Component, AfterViewInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FieldType, FieldTypeConfig } from '@ngx-formly/core';
import { TemplateInputSimpleComponent } from '../template-input-simple/template-input-simple.component';

@Component({
  selector: 'app-formly-template-input-simple',
  standalone: true,
  imports: [CommonModule, TemplateInputSimpleComponent],
  template: `
    <app-template-input-simple
      #templateInput
      [fields]="props['fields'] || []"
      [startSymbol]="props['startSymbol'] || '['"
      [endSymbol]="props['endSymbol'] || ']'"
      (templateChange)="onTemplateChange($event)"
      (invalidFieldsChange)="onInvalidFieldsChange($event)"
    />
  `,
})
export class FormlyTemplateInputSimpleComponent extends FieldType<FieldTypeConfig> implements AfterViewInit {
  @ViewChild('templateInput') templateInput!: TemplateInputSimpleComponent;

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
    if (fields.length) {
      this.formControl.setErrors({ invalidFields: fields });
    } else {
      this.formControl.setErrors(null);
    }
  }
}
