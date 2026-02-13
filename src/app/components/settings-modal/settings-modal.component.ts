import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormGroup } from '@angular/forms';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { FormlyModule, FormlyFieldConfig } from '@ngx-formly/core';
import { FormlyNgZorroAntdModule } from '@ngx-formly/ng-zorro-antd';

export interface SettingsFormValue {
  title: string;
  template: string;
}

@Component({
  selector: 'app-settings-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NzModalModule, NzButtonModule, FormlyModule, FormlyNgZorroAntdModule],
  template: `
    <nz-modal
      [nzVisible]="visible"
      nzTitle="設定"
      [nzWidth]="640"
      (nzOnCancel)="onCancel()"
      [nzFooter]="footerTpl"
    >
      <ng-container *nzModalContent>
        <form [formGroup]="form">
          <formly-form [model]="model" [fields]="formFields" [form]="form"></formly-form>
        </form>
      </ng-container>

      <ng-template #footerTpl>
        <button nz-button nzType="default" (click)="onCancel()">取消</button>
        <button nz-button nzType="primary" [disabled]="!form.valid" (click)="onSubmit()">儲存</button>
      </ng-template>
    </nz-modal>
  `,
})
export class SettingsModalComponent implements OnInit {
  @Input() visible = false;
  @Input() fields: string[] = [];
  @Input() startSymbol = '[';
  @Input() endSymbol = ']';
  @Input() initialValue: SettingsFormValue = { title: '', template: '' };
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() save = new EventEmitter<SettingsFormValue>();

  form = new FormGroup({});
  model: SettingsFormValue = { title: '', template: '' };
  formFields: FormlyFieldConfig[] = [];

  ngOnInit(): void {
    this.model = { ...this.initialValue };
    this.formFields = [
      {
        key: 'title',
        type: 'input',
        props: {
          label: '標題',
          placeholder: '請輸入標題',
          required: true,
        },
      },
      {
        key: 'template',
        type: 'template-input',
        props: {
          label: '模板',
          fields: this.fields,
          startSymbol: this.startSymbol,
          endSymbol: this.endSymbol,
        },
      },
    ];
  }

  onCancel(): void {
    this.visibleChange.emit(false);
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.save.emit({ ...this.model });
      this.visibleChange.emit(false);
    }
  }
}
