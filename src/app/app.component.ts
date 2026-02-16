import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { SettingsModalComponent, SettingsFormValue } from './components/settings-modal/settings-modal.component';
import { TemplateInputComponent } from './components/template-input/template-input.component';
import { TemplateInputSimpleComponent } from './components/template-input-simple/template-input-simple.component';
import { CaseItem } from './models/template.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, NzTableModule, NzButtonModule, NzInputModule, SettingsModalComponent, TemplateInputComponent, TemplateInputSimpleComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  fields = ['title', 'description', 'author', 'status', 'priority', 'category', 'dueDate', 'assignee'];
  startSymbol = '{';
  endSymbol = '}';

  cases: CaseItem[] = [
    { title: 'Hello World', description: '第一支程式', author: 'Alice', status: '已完成', priority: '低', category: '教學', dueDate: '2026-01-15', assignee: 'Bob' },
    { title: 'Angular 入門', description: '好用的框架', author: 'Bob', status: '進行中', priority: '高', category: '前端', dueDate: '2026-03-01', assignee: 'Charlie' },
    { title: 'ng-zorro 元件庫', description: 'Ant Design for Angular', author: 'Charlie', status: '待審核', priority: '中', category: 'UI', dueDate: '2026-02-20', assignee: 'Alice' },
    { title: 'RxJS 響應式', description: '處理非同步資料流', author: 'David', status: '進行中', priority: '高', category: '核心', dueDate: '2026-04-10', assignee: 'Eva' },
    { title: 'E2E 測試', description: '端到端自動化測試', author: 'Eva', status: '未開始', priority: '中', category: '測試', dueDate: '2026-05-01', assignee: 'David' },
  ];

  settingsVisible = false;
  settings: SettingsFormValue = { title: '', template: '' };

  // --- Simulator ---
  @ViewChild('simulatorInput') simulatorInput!: TemplateInputComponent;
  @ViewChild('simulatorSimpleInput') simulatorSimpleInput!: TemplateInputSimpleComponent;
  simulatorRawValue = '你好 {title}，作者是 {author}，狀態：{status}';
  simulatorOutput = '';
  simpleSimulatorRawValue = '你好 {title}，作者是 {author}，狀態：{status}';
  simpleSimulatorOutput = '';

  simulateSetValue(): void {
    this.simulatorInput.setValue(this.simulatorRawValue);
  }

  onSimulatorTemplateChange(value: string): void {
    this.simulatorOutput = value;
  }

  simpleSimulateSetValue(): void {
    this.simulatorSimpleInput.setValue(this.simpleSimulatorRawValue);
  }

  onSimpleSimulatorTemplateChange(value: string): void {
    this.simpleSimulatorOutput = value;
  }

  get displayedColumns(): string[] {
    return this.fields;
  }

  openSettings(): void {
    this.settingsVisible = true;
  }

  onSettingsSave(value: SettingsFormValue): void {
    this.settings = value;
  }

  apply(item: CaseItem): void {
    if (!this.settings.template) {
      alert('請先設定模板');
      return;
    }
    const start = this.startSymbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const end = this.endSymbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(start + '(.+?)' + end, 'g');
    const result = this.settings.template.replace(regex, (match, fieldName) => {
      return item[fieldName] ?? match;
    });
    alert(`【${this.settings.title}】\n${result}`);
  }
}
