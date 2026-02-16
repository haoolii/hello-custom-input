# Template Input Component

一個基於 `contenteditable` 的模板編輯器元件，讓使用者在輸入框中混合「純文字」與「欄位標籤」，產出像 `你好 {name}，你的狀態是 {status}` 這樣的模板字串。

## 功能特色

- 輸入 `[` (或自訂符號) 時自動彈出欄位下拉選單，支援模糊搜尋
- 輸入完整的 `[欄位名]` 後自動轉換為視覺化標籤
- 從下拉選單點選或按 Enter/Tab 插入欄位標籤
- 方向鍵導航下拉選單、Escape 關閉
- 貼上時自動過濾 HTML，只保留純文字
- 偵測不存在的欄位名並向外發出錯誤
- 支援 `serialize()` / `resolve()` / `setValue()` 等 Public API

## 使用方式

```html
<app-template-input
  [fields]="['name', 'status', 'date']"
  [startSymbol]="'{'"
  [endSymbol]="'}'"
  (templateChange)="onTemplateChange($event)"
  (invalidFieldsChange)="onInvalidFieldsChange($event)"
/>
```

| Input / Output         | 型別                    | 說明                                       |
|------------------------|------------------------|--------------------------------------------|
| `[fields]`             | `string[]`             | 可用的欄位名稱清單                           |
| `[startSymbol]`        | `string` (預設 `[`)    | 欄位起始符號                                 |
| `[endSymbol]`          | `string` (預設 `]`)    | 欄位結束符號                                 |
| `(templateChange)`     | `EventEmitter<string>` | 模板字串變化時觸發，例如 `你好 {name}`        |
| `(invalidFieldsChange)`| `EventEmitter<string[]>`| 偵測到不存在的欄位名稱時觸發                  |

### Public API

```typescript
// 取得序列化的模板字串，例如 "你好 {name}"
const template = templateInput.serialize();

// 用實際資料替換欄位，例如 "你好 小明"
const result = templateInput.resolve({ name: '小明', status: '啟用' });

// 從模板字串還原編輯器內容
templateInput.setValue('你好 {name}，狀態：{status}');
```

## 架構總覽

```
template-input/
├── template-input.component.ts       ← 主元件：事件處理、狀態管理、組裝各模組
├── template-input.component.html     ← 模板：contenteditable 編輯區 + 下拉選單
├── template-input.component.css      ← 樣式
├── selection.utils.ts                ← 游標 / Selection API 工具函式
├── template-parser.utils.ts          ← 模板解析、序列化、驗證
├── editor-dom.utils.ts               ← 編輯器 DOM 操作（包裹文字節點等）
├── field-detector.utils.ts           ← 括號語法偵測（解析游標前後的文字）
└── field-ref-manager.ts              ← Angular ComponentRef 生命週期管理
```

### 各模組職責

| 模組                      | 職責                                                                 |
|---------------------------|----------------------------------------------------------------------|
| `selection.utils`         | 封裝瀏覽器 Selection API：取得游標位置、設定游標、移動游標到欄位後方       |
| `template-parser.utils`   | 純邏輯：遍歷 DOM 提取 `TemplatePart[]`、序列化、解析、偵測無效欄位        |
| `editor-dom.utils`        | DOM 操作：將裸文字節點包進 `<span>`、新增文字 span                       |
| `field-detector.utils`    | 解析游標附近的括號語法，判斷使用者是否正在輸入欄位或剛完成一個欄位          |
| `field-ref-manager`       | 管理動態建立的 `FieldTagComponent` 的 Angular ComponentRef 生命週期     |

## 運作流程

### 流程 1：使用者輸入文字 → 自動轉換欄位

```
使用者輸入 "{name}"
       │
       ▼
  (input) 事件觸發
       │
       ▼
  tryAutoMapField()
       │ 呼叫 parseCompletedField() 分析游標前的文字
       │ 發現 "{name}" 且 "name" 存在於 fields 清單中
       │
       ▼
  insertFieldAtNode()
       │ 1. FieldRefManager 建立 <app-field-tag> 元素 + Angular 元件
       │ 2. spliceFieldIntoEditor() 將文字節點拆成 before/after，中間插入標籤
       │ 3. placeCursorAfterField() 將游標移到標籤後方
       │
       ▼
  emitTemplate()
       │ 遍歷 DOM → 產生 TemplatePart[] → 序列化 → 發出 templateChange
```

### 流程 2：使用者輸入 `{` → 顯示下拉選單

```
使用者輸入 "{na"
       │
       ▼
  (input) 事件觸發
       │
       ▼
  tryAutoMapField() → 沒有完整的 "{...}"，回傳 false
       │
       ▼
  updateDropdown()
       │ 呼叫 parseBracketContext() 分析游標前的文字
       │ 發現 "{" 後面跟著 "na"，這是一個正在輸入中的欄位
       │
       ▼
  過濾 fields 清單，找出包含 "na" 的欄位（如 "name"）
       │
       ▼
  positionDropdown() 計算下拉選單位置
       │
       ▼
  顯示下拉選單，使用者可以：
    ├── 方向鍵選擇 + Enter/Tab 確認 → insertFieldFromDropdown()
    ├── 滑鼠點選 → insertFieldFromDropdown()
    └── Escape → closeDropdown()
```

### 流程 3：MutationObserver 自動同步

```
使用者按 Backspace 刪除欄位標籤或文字
       │
       ▼
  瀏覽器修改 contenteditable 的 DOM
       │
       ▼
  MutationObserver 偵測到 DOM 變化
       │
       ├── removedNodes 中有 <app-field-tag>？
       │     → FieldRefManager.cleanupRemovedNode() 銷毀對應的 Angular ComponentRef
       │
       ├── childList 變化？
       │     → wrapBareTextNodes() 將瀏覽器產生的裸文字節點包進 <span>
       │
       └── emitTemplate() 重新序列化並通知外部
```

### 流程 4：程式碼主動操作 (setValue)

```
外部呼叫 setValue("你好 {name}")
       │
       ▼
  withoutObserver(() => { ... })
       │ 暫時關閉 MutationObserver，避免程式碼操作 DOM 時觸發無窮迴圈
       │
       ├── 清空編輯器
       ├── 用正則解析模板字串，逐段建立 <span> 或 <app-field-tag>
       │
       ▼
  恢復 MutationObserver
       │
       ▼
  emitTemplate() 手動觸發一次同步
```

## 關鍵設計決策

### 為什麼用 contenteditable 而不是 textarea？

`textarea` 只能顯示純文字。我們需要在輸入框中混合顯示「純文字」和「視覺化欄位標籤」（帶顏色的 tag），這只有 `contenteditable` 能做到。

### 為什麼需要 MutationObserver？

使用者在 contenteditable 中的操作（打字、刪除、選取刪除等）會由**瀏覽器直接修改 DOM**，Angular 無法感知這些變化。MutationObserver 讓我們能在任何 DOM 變化後自動：
1. 同步模板狀態到外部
2. 清理被刪除的 Angular ComponentRef（防止記憶體洩漏）
3. 修正瀏覽器產生的裸文字節點

### 為什麼需要 withoutObserver？

當程式碼主動操作 DOM（如 `setValue`、插入欄位標籤）時，這些操作也會被 MutationObserver 偵測到。如果不暫時停用，會導致：
- 重複觸發 `emitTemplate()`
- `wrapBareTextNodes()` 在操作進行中就介入，破壞 DOM 結構

### 為什麼 FieldTagComponent 要用 createComponent 動態建立？

因為欄位標籤是在 contenteditable 的 DOM 中動態插入的，不是透過 Angular 模板宣告的。我們需要手動建立 Angular 元件並附加到 DOM，同時追蹤它的 ComponentRef 以便後續銷毀。

## Formly 整合

本專案透過 `FormlyTemplateInputComponent` 將此元件整合進 [ngx-formly](https://formly.dev/) 表單框架：

```typescript
// app.config.ts 註冊自訂欄位類型
FormlyModule.forRoot({
  types: [
    { name: 'template-input', component: FormlyTemplateInputComponent },
  ],
})

// 在表單設定中使用
{
  key: 'template',
  type: 'template-input',
  props: {
    label: '模板',
    fields: ['name', 'status', 'date'],
    startSymbol: '{',
    endSymbol: '}',
  },
}
```

## 開發

```bash
npm install     # 安裝依賴
ng serve        # 啟動開發伺服器 → http://localhost:4200
ng build        # 建置專案
```
