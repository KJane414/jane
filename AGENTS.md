# AGENTS.md - 專案開發指南與進度紀錄

此檔案用於記錄專案目標、技術架構、開發規範與進度，使後續開發者或 AI 能快速上手並無縫接續開發。

---

## 1. 專案概述

**專案名稱**：大調音階盤（Major Scale Wheel）

**目標**：建立一個純前端的交互式工具，幫助音樂創作人快速理解和弦結構、轉調關係與大調級數。

**核心用戶故事**：
> 「作為一名音樂創作人，我想快速查詢某和弦的構成音與在各調中的級數標記，這樣我能更快地進行編曲與轉調。」

**技術限制**：
- ✅ 純前端（無後端伺服器）
- ✅ 僅使用 CDN 版本的 JS 套件（不允許 npm/yarn）
- ✅ GUN.js 作為分佈式資料庫（CDN 版本）
- ✅ TDD 流程（先寫測試，再實作）

---

## 2. 專案進度

### 完成項目
- [x] **PRD.md** - 完整產品需求文件
  - 目標客群、痛點、功能規格、驗收準則
  - 技術棧與架構設計

### 進行中
- [ ] **AGENTS.md** - 本檔案（開發指南）
- [ ] **test.html** - TDD 測試框架與單元測試
- [ ] **index.html** - 主頁面與 UI 結構
- [ ] **styles.css** - 樣式、動畫、響應式設計
- [ ] **app.js** - 核心邏輯實作

### 待開始
- [ ] GUN.js 整合與資料同步
- [ ] 效能優化與視覺調整
- [ ] 跨瀏覽器相容性測試
- [ ] 部署與文件完善

---

## 3. 架構設計

### 文件結構
```
jane/
├── README.md           # 用戶導讀
├── PRD.md             # 產品需求文件
├── AGENTS.md          # 本檔案（開發指南）
├── index.html         # 主頁面
├── styles.css         # 樣式表
├── app.js             # 核心邏輯
└── test.html          # TDD 測試頁面
```

### 模組說明

#### 3.1 `app.js` - 核心邏輯模組
負責音階盤的資料與邏輯，使用模塊化設計。

**核心模組**：
- `ChordParser` - 解析和弦名稱並返回構成音
- `ScaleWheel` - 管理圓盤狀態、旋轉、調性選擇
- `MusicTheory` - 音樂理論工具（大調級數、音程計算）
- `GuitarFingering` - 吉他指法計算（計算式推導）
- `GuitarFingerboardCanvas` - Canvas 繪製吉他指板
- `GUNSync` - GUN.js 整合層（資料同步）

#### 3.2 `index.html` - UI 結構
```html
<div id="app">
  <div id="scale-wheel-container">
    <!-- 圓形音階盤（Canvas 或 SVG） -->
  </div>
  <div id="controls">
    <select id="key-selector"><!-- 調性選擇 --></select>
    <input id="chord-input" placeholder="輸入和弦，如 C、Cm、Cmaj7">
    <button id="search-btn">查詢</button>
  </div>
  <div id="results">
    <!-- 顯示和弦信息、級數標記等 -->
  </div>
</div>
```

#### 3.3 `styles.css` - 樣式與動畫
- 圓盤旋轉動畫（CSS `transform: rotate()`）
- 響應式佈局（Mobile First）
- 高亮效果（音符、和弦視覺反饋）

#### 3.4 `test.html` - TDD 測試
使用 Mocha + Chai 框架，驗證核心邏輯。

**測試分類**：
- `ChordParser` 單元測試
- `MusicTheory` 計算測試
- `ScaleWheel` 狀態管理測試
- `GuitarFingering` 指法計算測試
- 整合測試（和弦查詢 → 高亮更新）

---

## 4. 開發規範

### 命名規範
- **函數**：camelCase（如 `parseChord()`、`rotateWheel()`）
- **類/構造函數**：PascalCase（如 `ChordParser`、`ScaleWheel`）
- **常數**：UPPER_SNAKE_CASE（如 `NOTE_NAMES`、`SCALE_INTERVALS`）
- **CSS class**：kebab-case（如 `.scale-wheel`、`.chord-input`）

### 程式碼風格
- 使用 ES6+ 語法（模版字符串、箭頭函數、解構等）
- 函數簽名與參數說明（JSDoc 註解）
- 避免全局變量（使用模塊化設計）

### 測試規範（TDD）
1. **先寫測試**：定義函數行為與預期輸出
2. **再實作**：實作通過測試的最簡代碼
3. **重構**：優化代碼，確保測試仍通過
4. **測試覆蓋率**：核心模組 ≥ 80%

### Git 提交規範
```
[FEATURE] 新增 X 功能 - 簡短描述
[FIX] 修復 Y bug
[TEST] 新增 Z 的單元測試
[DOCS] 更新文檔說明
[REFACTOR] 重構 A 模塊
```

---

## 5. 核心功能規格（技術設計）

### 5.1 和弦解析（ChordParser）

**輸入**：和弦名稱字符串（如 "Cmaj7"）

**輸出**：包含音符數組與和弦類型的對象

```javascript
{
  root: "C",           // 根音
  notes: ["C", "E", "G", "B"],  // 構成音
  type: "maj7",        // 和弦類型
  intervals: [0, 4, 7, 11]  // 半音距離
}
```

**支援的和弦類型**（MVP）：
- Major（三和音）：C、Cmaj
- Minor：Cm、Cmin
- Dominant 7：C7
- Major 7：Cmaj7、CM7
- Minor 7：Cm7
- Augmented：Caug
- Diminished：Cdim
- Sus：Csus2、Csus4

### 5.2 音樂理論（MusicTheory）

**大調級數和弦**：
```javascript
const majorScaleDegrees = [
  { degree: "I", interval: 0, chord: "maj7" },      // 主和弦
  { degree: "ii", interval: 2, chord: "m7" },       // 次級屬七
  { degree: "iii", interval: 4, chord: "m7" },      // 中音屬七
  { degree: "IV", interval: 5, chord: "maj7" },     // 下屬七
  { degree: "V", interval: 7, chord: "7" },         // 屬七
  { degree: "vi", interval: 9, chord: "m7" },       // 相對小調主和弦
  { degree: "vii°", interval: 11, chord: "m7b5" }   // 減屬七
];
```

**調性計算**：
- 給定根音與調性（如 C、G），計算該調內的 7 個自然音
- 轉調計算：原調音 → 新調音的映射

### 5.3 圓形音階盤（ScaleWheel）

**狀態管理**：
```javascript
class ScaleWheel {
  constructor() {
    this.currentKey = "C";      // 當前調性
    this.selectedChord = null;  // 當前選中的和弦
    this.highlightedNotes = []; // 高亮的音符
  }
  
  setKey(keyName) { /* ... */ }
  setChord(chordName) { /* ... */ }
  rotate(degrees) { /* ... */ }  // 計算旋轉角度
}
```

**視覺更新邏輯**：
1. 用戶選擇調性 → 計算旋轉角度 → 觸發 CSS 動畫
2. 用戶輸入和弦 → 解析和弦 → 高亮對應音符 → 顯示級數標記

### 5.4 吉他指法計算（GuitarFingering）

**輸入**：和弦名稱字符串（如 "C"、"Cm7"）

**輸出**：包含 2-3 種指法選項的數組

```javascript
[
  {
    name: '開放弦',
    strings: ['E', 'A', 'D', 'G', 'B', 'E'],
    frets: [0, 3, 2, 0, 1, 0],           // 各弦的品位（-1 = 不按）
    fingers: [0, 1, 2, 0, 1, 0],         // 手指編號（1-4，0 = 開放）
    isOpen: true,
    requiresBarre: false,
    difficulty: '初級'
  },
  // ... 更多指法
]
```

**計算方式**：
- 標準調音：E-A-D-G-B-E（6 弦吉他）
- 搜尋 0-9 品範圍內包含所有和弦音符的位置
- 優先顯示開放弦和弦（初級難度）
- 支援閉位和弦（中級/高級難度）
- 自動分配手指編號（1-4）

**支援範圍**：
- 開放弦和弦（Em、Am、E、A、D、G、C 等）
- 閉位和弦（所有根音的和弦都可計算）
- 變化和弦（m、maj7、7、sus、aug、dim 等）

### 5.5 吉他指板繪圖（GuitarFingerboardCanvas）

**視覺呈現**：
- 6 條豎直的弦線
- 5 個橫向的品位標記
- 品位裝飾點（第 3、5、7、9 品）
- 開放弦標記（O）、不按標記（X）、按下位置（彩色圓形 + 手指數字）

**交互功能**：
- 若有多於 1 種指法，顯示「上一種」「下一種」按鈕
- 點擊按鈕切換指法顯示
- 即時更新難度標籤與指法名稱

### 5.6 資料同步（GUNSync）
**初期設計**（MVP 可簡化）：
```javascript
class GUNSync {
  constructor(gunInstance) {
    this.gun = gunInstance;
  }
  
  saveChordLibrary(chords) { /* 儲存自定義和弦庫 */ }
  loadChordLibrary() { /* 讀取和弦庫 */ }
  syncPreferences() { /* 同步用戶偏好 */ }
}
```

**同步觸發點**：
- 用戶新增自定義和弦
- 用戶儲存練習紀錄
- 設定變更時

---

## 6. 如何接手開發

### 第一步：瞭解專案
1. 閱讀 `PRD.md` - 瞭解產品需求與功能規格
2. 閱讀 `AGENTS.md`（本檔案）- 瞭解架構與開發規範
3. 檢查 `test.html` - 瞭解已有的測試與待實作功能

### 第二步：設定開發環境
```bash
cd /workspaces/jane
# 無需安裝依賴（純 CDN 方案）
# 使用 VS Code Live Server 插件或本地伺服器
python -m http.server 8000
# 訪問 http://localhost:8000/
```

### 第三步：運行測試
在瀏覽器打開 `http://localhost:8000/test.html`，查看 Mocha 測試報告。

### 第四步：開始開發
1. 選擇一個待實作功能（見 todo list）
2. 在 `test.html` 中先寫該功能的測試
3. 在 `app.js` 中實作功能，直到測試通過
4. 更新 UI（`index.html` + `styles.css`）
5. 提交 & 更新本檔案的進度

### 常用指令

```bash
# 啟動本地伺服器（推薦用 Python）
python -m http.server 8000

# 使用 Node.js http-server（如有安裝）
npx http-server

# Git 提交（提交前更新 AGENTS.md 進度）
git add .
git commit -m "[FEATURE] 完成 ScaleWheel 旋轉功能"
git push origin main
```

---

## 7. 待實作功能（TODO List）

### P0 - 核心功能
- [x] **ChordParser 模塊**
  - 解析基本和弦名稱（C、Cm、Cmaj7）
  - 返回構成音數組
  - 單元測試 ≥ 90% 覆蓋率

- [x] **MusicTheory 模塊**
  - 計算大調音階內的 7 個自然音
  - 計算大調級數和弦（I-vii°）
  - 轉調計算（音符映射）
  - 單元測試 ≥ 85% 覆蓋率

- [x] **ScaleWheel UI**
  - 繪製 12 音符圓形（Canvas）
  - 實現盤面旋轉動畫（60 FPS）
  - 調性選擇與視覺反饋
  - 高亮選中和弦的音符

### P1 - 互動與優化
- [ ] **和弦輸入框**
  - 實時搜尋建議（下拉列表）
  - 輸入驗證（無效和弦提示）
  - 按 Enter 觸發查詢

- [x] **吉他指板與指法圖**
  - 6 弦標準調音吉他指板（Canvas）
  - 自動計算 2-3 種指法（計算式推導）
  - 困難度標籤（初級/中級/高級）
  - 指法切換控制（上下按鈕）

- [ ] **級數標記顯示**
  - 顯示和弦在各調中的級數（如「C 大調的 I」）
  - 與盤面高亮同步

- [ ] **響應式設計**
  - 移動設備適配（觸摸盤面旋轉）
  - 平板、桌面最佳化
  - Lighthouse 性能評分 ≥ 80

### P2 - 資料同步
- [ ] **GUN.js 初始化**
  - 連接 GUN 節點
  - 驗證同步功能

- [ ] **自定義和弦庫**（可選）
  - 儲存用戶自定義和弦
  - 跨分頁同步

---

## 8. 測試策略

### 單元測試結構（test.html）
```javascript
// ChordParser 測試
describe('ChordParser', () => {
  it('should parse "C" as major triad', () => {
    const result = ChordParser.parse('C');
    expect(result.notes).to.deep.equal(['C', 'E', 'G']);
    expect(result.type).to.equal('major');
  });
  
  it('should parse "Cmaj7" correctly', () => {
    const result = ChordParser.parse('Cmaj7');
    expect(result.notes).to.deep.equal(['C', 'E', 'G', 'B']);
  });
  // ... 更多測試
});

// MusicTheory 測試
describe('MusicTheory', () => {
  it('should calculate C major scale correctly', () => {
    const scale = MusicTheory.getMajorScale('C');
    expect(scale).to.deep.equal(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  });
  // ... 更多測試
});

// ScaleWheel 測試
describe('ScaleWheel', () => {
  it('should rotate wheel to G major position', () => {
    const wheel = new ScaleWheel();
    wheel.setKey('G');
    expect(wheel.getRotationAngle()).to.equal(210); // 7 個半音 × 30°
  });
  // ... 更多測試
});
```

### 集成測試
- 和弦輸入 → 解析 → 盤面高亮
- 調性變更 → 盤面旋轉 → 級數更新

### 手動測試檢查清單
- [ ] 盤面旋轉流暢（60 FPS，無卡頓）
- [ ] 和弦高亮正確
- [ ] 級數標記準確
- [ ] 移動設備觸摸響應靈敏
- [ ] 瀏覽器相容性（Chrome、Firefox、Safari、Edge）

---

## 9. 常見問題與解決方案

### Q1：如何調試和弦解析結果？
A：在 `test.html` 或瀏覽器控制臺執行：
```javascript
console.log(ChordParser.parse('Cmaj7'));
```

### Q2：盤面旋轉動畫不流暢怎麼辦？
A：檢查 CSS 動畫設定，確保使用 `transform: rotate()` 而非 `left/top`（會觸發重排）。

### Q3：GUN.js 無法連接怎麼辦？
A：檢查 GUN CDN 連結是否有效，GUN 依賴網路連線。本地開發可先跳過同步功能。

### Q4：如何新增新的和弦類型支援？
A：在 `ChordParser` 中新增對應的 interval 規則，並在 `test.html` 中先寫測試。

---

## 10. 資源與參考

### 樂理資源
- 大調音階：12 個根音 × 7 級數 = 84 個和弦組合
- 和弦類型命名法：參見 PRD 附錄 A

### 技術資源
- Mocha.js：[官方文檔](https://mochajs.org)
- Chai.js：[官方文檔](https://www.chaijs.com)
- GUN.js：[官方文檔](https://gun.eco)
- Canvas/SVG 繪圖：MDN Web Docs

### 音樂軟體參考
- iReal Pro - 和弦進行參考
- Hookpad - 音樂理論工具

---

## 11. 版本歷史

| 版本 | 日期 | 更新內容 |
|------|------|--------|
| 1.0 | 2025-11-19 | 初版建立，包含架構設計、開發規範、TODO list |

---

## 12. 聯絡與協作

如有問題或建議，請：
1. 檢查此檔案是否有相關答案
2. 查閱 PRD.md 的驗收準則與功能規格
3. 在 test.html 中撰寫失敗測試，重現 bug
4. 提交 issue 或更新本檔案

---

**最後更新**：2025-11-19  
**下一步**：建立 test.html 與撰寫 ChordParser 測試
