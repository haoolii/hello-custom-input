import { Component, Input } from '@angular/core';
import { NzTagModule } from 'ng-zorro-antd/tag';

@Component({
  selector: 'app-field-tag',
  standalone: true,
  imports: [NzTagModule],
  template: `<nz-tag nzColor="green" contenteditable="false">{{ startSymbol }}{{ fieldName }}{{ endSymbol }}</nz-tag>`,
  styles: [`
    :host {
      display: inline;
      user-select: all;
    }
    nz-tag {
      cursor: default;
      vertical-align: baseline;
      font-size: 24px;
      line-height: inherit;
      margin: 0 2px;
    }
  `]
})
export class FieldTagComponent {
  @Input({ required: true }) fieldName!: string;
  @Input() startSymbol = '[';
  @Input() endSymbol = ']';
}
