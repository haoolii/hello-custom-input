import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { TemplateInputComponent } from './components/template-input/template-input.component';
import { CaseItem } from './models/template.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, NzTableModule, NzButtonModule, NzInputModule, TemplateInputComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  @ViewChild('templateInput') templateInput!: TemplateInputComponent;

  fields = ['title', 'description', 'author', 'status', 'priority', 'category', 'dueDate', 'assignee'];

  cases: CaseItem[] = [
    { title: 'Hello World', description: '第一支程式', author: 'Alice', status: '已完成', priority: '低', category: '教學', dueDate: '2026-01-15', assignee: 'Bob' },
    { title: 'Angular 入門', description: '好用的框架', author: 'Bob', status: '進行中', priority: '高', category: '前端', dueDate: '2026-03-01', assignee: 'Charlie' },
    { title: 'ng-zorro 元件庫', description: 'Ant Design for Angular', author: 'Charlie', status: '待審核', priority: '中', category: 'UI', dueDate: '2026-02-20', assignee: 'Alice' },
    { title: 'RxJS 響應式', description: '處理非同步資料流', author: 'David', status: '進行中', priority: '高', category: '核心', dueDate: '2026-04-10', assignee: 'Eva' },
    { title: 'E2E 測試', description: '端到端自動化測試', author: 'Eva', status: '未開始', priority: '中', category: '測試', dueDate: '2026-05-01', assignee: 'David' },
  ];

  templateValue = '';
  invalidFields: string[] = [];
  apiInput = '[assignee] 你好，任務 [title]（[priority]）預計 [dueDate] 完成，請確認';

  get displayedColumns(): string[] {
    return this.fields;
  }

  onTemplateChange(value: string): void {
    this.templateValue = value;
  }

  onInvalidFieldsChange(fields: string[]): void {
    this.invalidFields = fields;
  }

  loadFromApi(): void {
    this.templateInput.setValue(this.apiInput);
  }

  apply(item: CaseItem): void {
    alert(this.templateInput.resolve(item));
  }
}
