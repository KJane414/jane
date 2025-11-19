/**
 * 大調音階盤 - 核心應用邏輯
 * 
 * 模塊化設計：
 * - ChordParser: 解析和弦名稱
 * - MusicTheory: 音樂理論計算
 * - ScaleWheel: 盤面狀態管理
 * - ScaleWheelCanvas: Canvas 繪圖
 * - GUNSync: GUN.js 整合（可選）
 * - MusicApp: 主應用控制器
 */

// ============================================
// 全局常數
// ============================================

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const MAJOR_SCALE_INTERVALS = [0, 2, 4, 5, 7, 9, 11];

const MAJOR_SCALE_DEGREES = [
  { degree: 'I', interval: 0, chord: 'maj7' },
  { degree: 'ii', interval: 2, chord: 'm7' },
  { degree: 'iii', interval: 4, chord: 'm7' },
  { degree: 'IV', interval: 5, chord: 'maj7' },
  { degree: 'V', interval: 7, chord: '7' },
  { degree: 'vi', interval: 9, chord: 'm7' },
  { degree: 'vii°', interval: 11, chord: 'm7b5' }
];

// ============================================
// ChordParser - 解析和弦
// ============================================

class ChordParser {
  static CHORD_INTERVALS = {
    'major': [0, 4, 7],
    'maj': [0, 4, 7],
    'maj7': [0, 4, 7, 11],
    'M7': [0, 4, 7, 11],
    'm': [0, 3, 7],
    'min': [0, 3, 7],
    'm7': [0, 3, 7, 10],
    'min7': [0, 3, 7, 10],
    '7': [0, 4, 7, 10],
    'dom7': [0, 4, 7, 10],
    'aug': [0, 4, 8],
    'dim': [0, 3, 6],
    'dim7': [0, 3, 6, 9],
    'sus2': [0, 2, 7],
    'sus4': [0, 5, 7],
  };

  static parse(chordName) {
    if (!chordName || typeof chordName !== 'string') {
      throw new Error('Invalid chord name: must be a non-empty string');
    }

    const trimmed = chordName.trim();
    
    let rootMatch = trimmed.match(/^([A-G][#b]?)/);
    if (!rootMatch) {
      throw new Error(`Invalid chord name: ${chordName}`);
    }

    const root = rootMatch[1];
    const chordType = trimmed.substring(root.length) || 'major';

    if (!this.CHORD_INTERVALS[chordType]) {
      throw new Error(`Unknown chord type: ${chordType}`);
    }

    let rootIndex = NOTE_NAMES.indexOf(root);
    if (rootIndex === -1) {
      rootIndex = NOTE_NAMES_FLAT.indexOf(root);
    }
    if (rootIndex === -1) {
      throw new Error(`Invalid root note: ${root}`);
    }

    const intervals = this.CHORD_INTERVALS[chordType];

    const notes = intervals.map(interval => {
      const noteIndex = (rootIndex + interval) % 12;
      return NOTE_NAMES[noteIndex];
    });

    return {
      root,
      type: chordType,
      intervals,
      notes
    };
  }
}

// ============================================
// MusicTheory - 音樂理論工具
// ============================================

class MusicTheory {
  static getMajorScale(keyRoot) {
    let rootIndex = NOTE_NAMES.indexOf(keyRoot);
    if (rootIndex === -1) {
      rootIndex = NOTE_NAMES_FLAT.indexOf(keyRoot);
    }
    if (rootIndex === -1) {
      throw new Error(`Invalid key root: ${keyRoot}`);
    }

    const scale = MAJOR_SCALE_INTERVALS.map(interval => {
      const noteIndex = (rootIndex + interval) % 12;
      return NOTE_NAMES[noteIndex];
    });

    return scale;
  }

  static getRotationAngle(keyRoot) {
    let rootIndex = NOTE_NAMES.indexOf(keyRoot);
    if (rootIndex === -1) {
      rootIndex = NOTE_NAMES_FLAT.indexOf(keyRoot);
    }
    if (rootIndex === -1) {
      throw new Error(`Invalid key root: ${keyRoot}`);
    }

    return rootIndex * 30;
  }

  static getMajorScaleDegreeChords(keyRoot) {
    const scale = this.getMajorScale(keyRoot);
    
    return MAJOR_SCALE_DEGREES.map((degree, index) => ({
      ...degree,
      root: scale[index],
      name: scale[index] + (degree.chord === 'maj7' ? 'maj7' : 
                             degree.chord === 'm7' ? 'm7' : 
                             degree.chord === '7' ? '7' : 'm7b5')
    }));
  }

  static getChordDegreeInKey(chordName, keyRoot) {
    try {
      const parsed = ChordParser.parse(chordName);
      const degrees = this.getMajorScaleDegreeChords(keyRoot);
      
      const match = degrees.find(d => d.root === parsed.root);
      
      if (!match) {
        return null;
      }

      return {
        degree: match.degree,
        root: match.root,
        isDiatonic: true
      };
    } catch (e) {
      return null;
    }
  }
}

// ============================================
// ScaleWheel - 盤面狀態管理
// ============================================

class ScaleWheel {
  constructor() {
    this.currentKey = 'C';
    this.selectedChord = null;
    this.highlightedNotes = [];
  }

  setKey(keyRoot) {
    if (NOTE_NAMES.indexOf(keyRoot) === -1 && NOTE_NAMES_FLAT.indexOf(keyRoot) === -1) {
      throw new Error(`Invalid key: ${keyRoot}`);
    }
    this.currentKey = keyRoot;
  }

  setChord(chordName) {
    try {
      const parsed = ChordParser.parse(chordName);
      this.selectedChord = parsed;
      this.highlightedNotes = parsed.notes;
    } catch (e) {
      throw new Error(`Failed to set chord: ${e.message}`);
    }
  }

  getRotationAngle() {
    return MusicTheory.getRotationAngle(this.currentKey);
  }

  getScale() {
    return MusicTheory.getMajorScale(this.currentKey);
  }

  getDegreeChords() {
    return MusicTheory.getMajorScaleDegreeChords(this.currentKey);
  }

  getSelectedChordDegree() {
    if (!this.selectedChord) {
      return null;
    }
    return MusicTheory.getChordDegreeInKey(this.selectedChord.root + this.selectedChord.type, this.currentKey);
  }
}

// ============================================
// ScaleWheelCanvas - Canvas 繪圖
// ============================================

class ScaleWheelCanvas {
  constructor(canvas, wheel) {
    this.canvas = canvas;
    this.wheel = wheel;
    this.ctx = canvas.getContext('2d');
    this.radius = Math.min(canvas.width, canvas.height) / 2 - 20;
    this.centerX = canvas.width / 2;
    this.centerY = canvas.height / 2;
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.drawBackground();
    this.drawCircle();
    this.drawNoteLabels();
    this.drawScaleDegrees();
  }

  drawBackground() {
    // 繪製漸層背景
    const gradient = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
    gradient.addColorStop(0, '#f8f9fa');
    gradient.addColorStop(1, '#e8eef7');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawCircle() {
    // 繪製外圓
    this.ctx.strokeStyle = '#667eea';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.arc(this.centerX, this.centerY, this.radius, 0, 2 * Math.PI);
    this.ctx.stroke();

    // 繪製內圓
    this.ctx.strokeStyle = '#ddd';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.arc(this.centerX, this.centerY, this.radius * 0.7, 0, 2 * Math.PI);
    this.ctx.stroke();

    // 中心點
    this.ctx.fillStyle = '#667eea';
    this.ctx.beginPath();
    this.ctx.arc(this.centerX, this.centerY, 8, 0, 2 * Math.PI);
    this.ctx.fill();
  }

  drawNoteLabels() {
    const angle = (2 * Math.PI) / 12;
    const scale = this.wheel.getScale();

    for (let i = 0; i < 12; i++) {
      const currentAngle = angle * i - Math.PI / 2;
      const x = this.centerX + this.radius * Math.cos(currentAngle);
      const y = this.centerY + this.radius * Math.sin(currentAngle);

      const note = NOTE_NAMES[i];
      const isInScale = scale.includes(note);
      const isHighlighted = this.wheel.highlightedNotes.includes(note);

      // 繪製背景圓
      if (isHighlighted) {
        this.ctx.fillStyle = '#764ba2';
      } else if (isInScale) {
        this.ctx.fillStyle = '#667eea';
      } else {
        this.ctx.fillStyle = '#ddd';
      }

      this.ctx.beginPath();
      this.ctx.arc(x, y, 25, 0, 2 * Math.PI);
      this.ctx.fill();

      // 繪製邊框
      this.ctx.strokeStyle = isInScale ? '#667eea' : '#bbb';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();

      // 繪製文字
      this.ctx.fillStyle = '#fff';
      this.ctx.font = 'bold 16px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(note, x, y);
    }
  }

  drawScaleDegrees() {
    const degrees = this.wheel.getDegreeChords();
    const angle = (2 * Math.PI) / 7;
    const radiusOffset = this.radius * 0.5;

    degrees.forEach((degree, index) => {
      const currentAngle = angle * index - Math.PI / 2;
      const x = this.centerX + radiusOffset * Math.cos(currentAngle);
      const y = this.centerY + radiusOffset * Math.sin(currentAngle);

      // 繪製級數標籤背景
      this.ctx.fillStyle = 'rgba(102, 126, 234, 0.1)';
      this.ctx.fillRect(x - 20, y - 12, 40, 24);

      // 繪製級數標籤
      this.ctx.fillStyle = '#667eea';
      this.ctx.font = 'bold 12px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(degree.degree, x, y);
    });
  }
}

// ============================================
// MusicApp - 主應用控制器
// ============================================

class MusicApp {
  constructor() {
    this.wheel = new ScaleWheel();
    this.wheelCanvas = null;
    this.fingerboardCanvas = null;
    this.audioPlayer = new AudioPlayer();
  }

  init() {
    this.setupDOM();
    this.setupEventListeners();
    this.render();
  }

  setupDOM() {
    this.canvas = document.getElementById('scale-wheel-canvas');
    this.keySelect = document.getElementById('key-select');
    this.chordInput = document.getElementById('chord-input');
    this.searchBtn = document.getElementById('search-btn');
    this.chordResults = document.getElementById('chord-results');
    this.degreesList = document.getElementById('degrees-list');
    this.scaleNotesDiv = document.getElementById('scale-notes');
    this.currentScaleLabel = document.getElementById('current-scale-label');

    // 指板相關元素
    this.fingerboardCanvasEl = document.getElementById('fingerboard-canvas');
    this.fingeringControls = document.getElementById('fingering-controls');
    this.prevFingeringBtn = document.getElementById('prev-fingering-btn');
    this.nextFingeringBtn = document.getElementById('next-fingering-btn');

    this.wheelCanvas = new ScaleWheelCanvas(this.canvas, this.wheel);

    // 初始化音頻播放器
    this.audioPlayer.init();
  }

  setupEventListeners() {
    this.keySelect.addEventListener('change', (e) => {
      this.wheel.setKey(e.target.value);
      this.render();
    });

    this.searchBtn.addEventListener('click', () => this.searchChord());
    this.chordInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.searchChord();
      }
    });

    // 指法切換按鈕
    if (this.prevFingeringBtn) {
      this.prevFingeringBtn.addEventListener('click', () => {
        if (this.fingerboardCanvas) {
          this.fingerboardCanvas.prevFingering();
        }
      });
    }

    if (this.nextFingeringBtn) {
      this.nextFingeringBtn.addEventListener('click', () => {
        if (this.fingerboardCanvas) {
          this.fingerboardCanvas.nextFingering();
        }
      });
    }

    // 點擊和弦卡片播放音頻
    document.addEventListener('click', (e) => {
      if (e.target.closest('.degree-card')) {
        const root = e.target.closest('.degree-card').querySelector('.degree-name').textContent;
        this.playDegreeChord(root);
      }
    });
  }

  searchChord() {
    const chordName = this.chordInput.value.trim();
    if (!chordName) {
      this.chordResults.classList.add('hidden');
      return;
    }

    try {
      this.wheel.setChord(chordName);
      this.displayChordResults();
      this.displayFingerboard();
      this.addPlayButton();
      this.render();
    } catch (e) {
      alert(`錯誤：${e.message}`);
    }
  }

  displayChordResults() {
    const chord = this.wheel.selectedChord;
    const chordNameEl = document.getElementById('chord-name');
    const chordNotesEl = document.getElementById('chord-notes');
    const chordDegreesEl = document.getElementById('chord-degrees');

    // 顯示和弦名稱
    const displayName = chord.root + chord.type;
    chordNameEl.textContent = displayName;

    // 顯示構成音
    chordNotesEl.innerHTML = chord.notes
      .map(note => `<span class="note-tag">${note}</span>`)
      .join('');

    // 顯示級數標記
    const degreeInfo = this.wheel.getSelectedChordDegree();
    const degreeHtml = degreeInfo 
      ? `<span class="degree-tag">${this.wheel.currentKey} 大調的 ${degreeInfo.degree}</span>`
      : '<span class="degree-tag">非調內和弦</span>';
    chordDegreesEl.innerHTML = degreeHtml;

    this.chordResults.classList.remove('hidden');
  }

  displayFingerboard() {
    const chordName = this.wheel.selectedChord.root + this.wheel.selectedChord.type;
    const fingeringOptions = GuitarFingering.calculateFingeringOptions(chordName);

    if (fingeringOptions.length > 0) {
      this.fingerboardCanvas = new GuitarFingerboardCanvas(
        this.fingerboardCanvasEl,
        fingeringOptions
      );
      this.fingerboardCanvas.draw();

      // 顯示指法切換控制（如果有多於 1 種指法）
      if (fingeringOptions.length > 1) {
        this.fingeringControls.style.display = 'flex';
      } else {
        this.fingeringControls.style.display = 'none';
      }
    }
  }

  /**
   * 添加播放按鈕到結果卡片
   */
  addPlayButton() {
    const resultCard = document.querySelector('.result-card');
    let playBtn = resultCard.querySelector('.play-chord-btn');

    if (!playBtn) {
      playBtn = document.createElement('button');
      playBtn.className = 'play-chord-btn';
      playBtn.innerHTML = '🔊 播放和弦';
      playBtn.addEventListener('click', () => this.playSelectedChord());
      resultCard.appendChild(playBtn);
    }
  }

  /**
   * 播放當前選中的和弦
   */
  async playSelectedChord() {
    if (!this.wheel.selectedChord) return;

    const chord = this.wheel.selectedChord;
    // 將英文音符轉換為 Tone.js 格式（加上八度數）
    const notes = chord.notes.map(note => {
      // C4 是中央 C，這裡使用第 4 八度
      return note.replace('#', '#').toLowerCase() + '4';
    });

    await this.audioPlayer.playChord(notes, '2n');
  }

  /**
   * 播放級數和弦
   */
  async playDegreeChord(root) {
    const degrees = this.wheel.getDegreeChords();
    const degree = degrees.find(d => d.root === root);

    if (degree) {
      // 根據級數取得和弦類型
      const chordType = degree.chord === 'maj7' ? 'maj7' : 
                        degree.chord === 'm7' ? 'm7' : 
                        degree.chord === '7' ? '7' : 'm7b5';
      
      try {
        const parsed = ChordParser.parse(root + chordType);
        const notes = parsed.notes.map(note => note.toLowerCase() + '4');
        await this.audioPlayer.playChord(notes, '2n');
      } catch (e) {
        console.warn('Cannot play degree chord:', e);
      }
    }
  }

  renderDegrees() {
    const degrees = this.wheel.getDegreeChords();
    this.degreesList.innerHTML = degrees
      .map(d => `
        <div class="degree-card" role="button" tabindex="0">
          <div class="degree-label">${d.degree}</div>
          <div class="degree-name">${d.root}</div>
          <div class="degree-chord">${d.name}</div>
          <div class="play-icon">🔊</div>
        </div>
      `)
      .join('');
  }

  renderScaleNotes() {
    const scale = this.wheel.getScale();
    this.scaleNotesDiv.innerHTML = scale
      .map(note => `<span class="note-badge">${note}</span>`)
      .join('');

    const keyLabel = `${this.wheel.currentKey} 大調音階`;
    this.currentScaleLabel.textContent = keyLabel;
  }

  selectDegree(root) {
    // 查詢該級數的基本和弦
    const degree = this.wheel.getDegreeChords().find(d => d.root === root);
    if (degree) {
      this.chordInput.value = degree.name;
      this.searchChord();
    }
  }

  render() {
    this.wheelCanvas.draw();
    this.renderScaleNotes();
    this.renderDegrees();
  }
}

// ============================================
// AudioPlayer - 和弦音頻播放
// ============================================

class AudioPlayer {
  constructor() {
    this.synth = null;
    this.isInitialized = false;
    this.currentNotes = [];
  }

  /**
   * 初始化 Tone.js Synth
   */
  async init() {
    if (this.isInitialized || typeof Tone === 'undefined') return;

    try {
      // 設定合成器（軟而溫暖的音色）
      this.synth = new Tone.Synth({
        oscillator: { type: 'triangle' },
        envelope: {
          attack: 0.005,
          decay: 0.1,
          sustain: 0.3,
          release: 1
        }
      }).toDestination();

      this.isInitialized = true;
    } catch (e) {
      console.warn('Tone.js initialization failed:', e);
    }
  }

  /**
   * 播放和弦
   * @param {array} notes - 音符數組（如 ['C4', 'E4', 'G4']）
   * @param {number} duration - 持續時間（秒，默認 2）
   */
  async playChord(notes, duration = '2n') {
    if (!this.isInitialized) {
      await this.init();
    }

    if (!this.synth || !this.isInitialized) {
      console.warn('AudioPlayer not ready');
      return;
    }

    try {
      // 先開始播放，確保音頻上下文已激活
      const now = Tone.now();
      
      notes.forEach(note => {
        this.synth.triggerAttackRelease(note, duration, now);
      });
    } catch (e) {
      console.warn('Error playing chord:', e);
    }
  }

  /**
   * 播放單個音符
   * @param {string} note - 音符（如 'C4'）
   */
  async playNote(note) {
    await this.playChord([note], '8n');
  }
}

// ============================================
// AudioPlayer - 和弦音頻播放

class GuitarFingering {
  // 標準 6 弦吉他開放弦調音（從高音弦到低音弦）
  static OPEN_STRINGS = ['E', 'A', 'D', 'G', 'B', 'E'];

  /**
   * 獲取吉他指板上指定弦和品位的音符
   * @param {number} stringIndex - 弦號（0-5，0 = 高音 E 弦）
   * @param {number} fret - 品位（0 = 開放弦，1-24 = 第 1-24 品）
   * @returns {string} 音符名稱
   */
  static getNoteAtFret(stringIndex, fret) {
    if (stringIndex < 0 || stringIndex > 5 || fret < 0 || fret > 24) {
      return null;
    }

    const openNote = this.OPEN_STRINGS[stringIndex];
    let openIndex = NOTE_NAMES.indexOf(openNote);
    if (openIndex === -1) {
      openIndex = NOTE_NAMES_FLAT.indexOf(openNote);
    }

    const noteIndex = (openIndex + fret) % 12;
    return NOTE_NAMES[noteIndex];
  }

  /**
   * 計算和弦的多種指法選項
   * @param {string} chordName - 和弦名稱（如 'C', 'Cm', 'Cmaj7'）
   * @returns {array} 指法選項數組，包含 2-3 種指法
   */
  static calculateFingeringOptions(chordName) {
    try {
      const parsed = ChordParser.parse(chordName);
      const notes = parsed.notes;
      
      // 生成候選指法（在 0-9 品內搜尋）
      const fingerings = [];

      // 策略 1：優先使用開放弦（初級）
      const openFingering = this.findOpenStringFingering(parsed.root, notes);
      if (openFingering) {
        fingerings.push({
          name: '開放弦',
          strings: this.OPEN_STRINGS,
          frets: openFingering,
          fingers: this.assignFingers(openFingering),
          isOpen: true,
          requiresBarre: false,
          difficulty: '初級'
        });
      }

      // 策略 2：在中位置找閉位和弦（中級）
      for (let startFret = 1; startFret <= 5; startFret++) {
        const closedFingering = this.findClosedFingering(notes, startFret, startFret + 3);
        if (closedFingering) {
          const hasBar = closedFingering.some(f => f >= startFret && f <= startFret + 2 && f >= 0);
          fingerings.push({
            name: `第 ${startFret} 品位`,
            strings: this.OPEN_STRINGS,
            frets: closedFingering,
            fingers: this.assignFingers(closedFingering),
            isOpen: false,
            requiresBarre: hasBar,
            difficulty: hasBar ? '中級' : '初級'
          });

          if (fingerings.length >= 3) break;
        }
      }

      // 確保至少有 2-3 種指法
      return fingerings.length > 0 ? fingerings : [{
        name: '基本',
        strings: this.OPEN_STRINGS,
        frets: [-1, -1, -1, -1, -1, -1],
        fingers: [0, 0, 0, 0, 0, 0],
        isOpen: false,
        requiresBarre: false,
        difficulty: '初級'
      }];
    } catch (e) {
      return [];
    }
  }

  /**
   * 尋找使用開放弦的和弦指法
   * @private
   */
  static findOpenStringFingering(root, notes) {
    const frets = [];
    let hasRoot = false;
    let hasThird = false;
    let hasFifth = false;

    for (let i = 0; i < 6; i++) {
      let found = false;
      
      // 優先檢查開放弦是否在和弦內
      if (notes.includes(this.OPEN_STRINGS[i])) {
        frets.push(0);
        found = true;
        
        if (this.OPEN_STRINGS[i] === root) hasRoot = true;
        if (notes.includes(this.OPEN_STRINGS[i])) {
          if (ChordParser.parse(root).notes[1] === this.OPEN_STRINGS[i]) hasThird = true;
          if (ChordParser.parse(root).notes[2] === this.OPEN_STRINGS[i]) hasFifth = true;
        }
      } else {
        // 在低於 5 品的位置尋找
        for (let fret = 1; fret <= 4; fret++) {
          const note = this.getNoteAtFret(i, fret);
          if (notes.includes(note)) {
            frets.push(fret);
            found = true;
            if (note === root) hasRoot = true;
            break;
          }
        }
      }

      if (!found) {
        frets.push(-1); // 不按該弦
      }
    }

    // 驗證是否包含至少 2 個必要音符
    const pressingCount = frets.filter(f => f >= 0).length;
    if (pressingCount >= 2) {
      return frets;
    }

    return null;
  }

  /**
   * 尋找閉位和弦指法
   * @private
   */
  static findClosedFingering(notes, startFret, endFret) {
    const frets = [];

    for (let i = 0; i < 6; i++) {
      let found = false;
      
      for (let fret = startFret; fret <= endFret && fret <= 24; fret++) {
        const note = this.getNoteAtFret(i, fret);
        if (notes.includes(note)) {
          frets.push(fret);
          found = true;
          break;
        }
      }

      if (!found) {
        frets.push(-1);
      }
    }

    const pressingCount = frets.filter(f => f >= 0).length;
    if (pressingCount >= 2) {
      return frets;
    }

    return null;
  }

  /**
   * 根據指法分配手指編號
   * @private
   */
  static assignFingers(frets) {
    const fingers = [0, 0, 0, 0, 0, 0];
    const usedFrets = [...new Set(frets.filter(f => f > 0))].sort((a, b) => a - b);

    frets.forEach((fret, idx) => {
      if (fret === 0) {
        fingers[idx] = 0; // 開放弦
      } else if (fret > 0) {
        // 根據品位分配手指（1-4）
        const fingerIndex = usedFrets.indexOf(fret) + 1;
        fingers[idx] = Math.min(fingerIndex, 4);
      } else {
        fingers[idx] = -1; // 不按
      }
    });

    return fingers;
  }
}

// ============================================
// GuitarFingerboardCanvas - 吉他指板繪圖
// ============================================

class GuitarFingerboardCanvas {
  constructor(canvas, fingeringOptions) {
    this.canvas = canvas;
    this.fingeringOptions = fingeringOptions;
    this.ctx = canvas.getContext('2d');
    this.currentFingeringIndex = 0;
    this.padding = 50;
    this.stringCount = 6;
    this.fretCount = 5;
    this.topPadding = 60; // 容納開放弦標記
  }

  /**
   * 繪製指板
   */
  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.drawBackground();
    this.drawStrings();
    this.drawFrets();
    this.drawFretMarkers();
    this.drawFretLabels();
    this.drawFingering();
    this.drawFingeringLabel();
  }

  drawBackground() {
    const gradient = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
    gradient.addColorStop(0, '#f8f9fa');
    gradient.addColorStop(1, '#e8eef7');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // 指板背景（模仿木質）
    this.ctx.fillStyle = 'rgba(102, 126, 234, 0.08)';
    this.ctx.fillRect(
      this.padding,
      this.topPadding,
      this.canvas.width - 2 * this.padding,
      this.canvas.height - this.topPadding - 60
    );
  }

  drawStrings() {
    const stringSpacing = (this.canvas.width - 2 * this.padding) / (this.stringCount - 1);
    const stringHeight = this.canvas.height - this.topPadding - 60;

    // 弦的粗細逐漸增加（低音弦更粗）
    for (let i = 0; i < this.stringCount; i++) {
      const x = this.padding + i * stringSpacing;
      
      // 較低的弦（i > 3）更粗
      this.ctx.lineWidth = i < 3 ? 1.5 : 2.5;
      this.ctx.strokeStyle = '#333';

      this.ctx.beginPath();
      this.ctx.moveTo(x, this.topPadding);
      this.ctx.lineTo(x, this.topPadding + stringHeight);
      this.ctx.stroke();
    }
  }

  drawFrets() {
    const fretSpacing = (this.canvas.height - this.topPadding - 60) / this.fretCount;
    const stringWidth = this.canvas.width - 2 * this.padding;

    // 品位線
    for (let i = 1; i <= this.fretCount; i++) {
      const y = this.topPadding + i * fretSpacing;
      
      this.ctx.strokeStyle = '#999';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(this.padding, y);
      this.ctx.lineTo(this.padding + stringWidth, y);
      this.ctx.stroke();
    }
  }

  drawFretLabels() {
    const fretSpacing = (this.canvas.height - this.topPadding - 60) / this.fretCount;

    this.ctx.fillStyle = '#667eea';
    this.ctx.font = 'bold 13px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    for (let i = 1; i <= this.fretCount; i++) {
      const y = this.topPadding + i * fretSpacing;
      this.ctx.fillText(`${i}`, this.padding - 18, y);
    }
  }

  drawFretMarkers() {
    // 在品位標記位置繪製裝飾點（傳統吉他指板上的標記）
    const fretSpacing = (this.canvas.height - this.topPadding - 60) / this.fretCount;
    const stringSpacing = (this.canvas.width - 2 * this.padding) / (this.stringCount - 1);
    const centerX = this.padding + 2.5 * stringSpacing;

    this.ctx.fillStyle = '#bbb';
    
    // 第 3、5 品有標記點
    [3, 5].forEach(fret => {
      if (fret <= this.fretCount) {
        const y = this.topPadding + fret * fretSpacing;
        this.ctx.beginPath();
        this.ctx.arc(centerX, y, 4, 0, 2 * Math.PI);
        this.ctx.fill();
      }
    });
  }

  drawFingering() {
    if (this.fingeringOptions.length === 0) return;

    const fingering = this.fingeringOptions[this.currentFingeringIndex];
    const frets = fingering.frets;
    const fingers = fingering.fingers;

    const stringSpacing = (this.canvas.width - 2 * this.padding) / (this.stringCount - 1);
    const fretSpacing = (this.canvas.height - this.topPadding - 60) / this.fretCount;

    // 難度顏色編碼
    const difficultyColor = {
      '初級': '#667eea',
      '中級': '#f59e0b',
      '高級': '#ef4444'
    };
    const baseColor = difficultyColor[fingering.difficulty] || '#667eea';

    frets.forEach((fret, stringIdx) => {
      const x = this.padding + stringIdx * stringSpacing;

      if (fret === 0) {
        // 開放弦（O）
        this.ctx.strokeStyle = baseColor;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(x, this.topPadding - 22, 10, 0, 2 * Math.PI);
        this.ctx.stroke();

        this.ctx.fillStyle = baseColor;
        this.ctx.font = 'bold 14px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('O', x, this.topPadding - 22);
      } else if (fret > 0 && fret <= this.fretCount) {
        // 按下的位置
        const y = this.topPadding + fret * fretSpacing;

        // 繪製圓形標記（漸層）
        const gradient = this.ctx.createRadialGradient(x, y, 0, x, y, 12);
        gradient.addColorStop(0, baseColor);
        gradient.addColorStop(1, this.darkenColor(baseColor, 0.3));
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(x, y, 12, 0, 2 * Math.PI);
        this.ctx.fill();

        // 邊框
        this.ctx.strokeStyle = this.darkenColor(baseColor, 0.5);
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        // 手指編號
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 13px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        if (fingers[stringIdx] > 0) {
          this.ctx.fillText(fingers[stringIdx], x, y);
        }
      } else if (fret === -1) {
        // 不按（X）
        this.ctx.strokeStyle = '#ccc';
        this.ctx.lineWidth = 2;
        const size = 8;
        this.ctx.beginPath();
        this.ctx.moveTo(x - size, this.topPadding - 30);
        this.ctx.lineTo(x + size, this.topPadding - 14);
        this.ctx.moveTo(x + size, this.topPadding - 30);
        this.ctx.lineTo(x - size, this.topPadding - 14);
        this.ctx.stroke();
      }
    });
  }

  drawFingeringLabel() {
    if (this.fingeringOptions.length === 0) return;

    const fingering = this.fingeringOptions[this.currentFingeringIndex];
    const totalFingerings = this.fingeringOptions.length;

    // 困難度背景色
    const difficultyBg = {
      '初級': '#e0e7ff',
      '中級': '#fef3c7',
      '高級': '#fee2e2'
    };
    const bgColor = difficultyBg[fingering.difficulty] || '#e0e7ff';

    // 繪製背景
    this.ctx.fillStyle = bgColor;
    this.ctx.fillRect(0, this.canvas.height - 50, this.canvas.width, 50);

    // 指法名稱與難度
    this.ctx.fillStyle = '#333';
    this.ctx.font = 'bold 15px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(
      `${fingering.name}`,
      this.canvas.width / 2,
      this.canvas.height - 32
    );

    // 難度標籤
    const diffColor = {
      '初級': '#667eea',
      '中級': '#f59e0b',
      '高級': '#ef4444'
    }[fingering.difficulty] || '#667eea';
    
    this.ctx.fillStyle = diffColor;
    this.ctx.font = 'bold 12px Arial';
    this.ctx.fillText(
      `${fingering.difficulty}`,
      this.canvas.width - 60,
      this.canvas.height - 32
    );

    // 如果有多種指法，顯示指法切換提示
    if (totalFingerings > 1) {
      this.ctx.font = '11px Arial';
      this.ctx.fillStyle = '#999';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(
        `${this.currentFingeringIndex + 1}/${totalFingerings}`,
        60,
        this.canvas.height - 32
      );
    }
  }

  /**
   * 調暗顏色（用於陰影效果）
   * @private
   */
  darkenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) - amt < 0 ? 0 : (num >> 16) - amt;
    const G = (num >> 8 & 0x00FF) - amt < 0 ? 0 : (num >> 8 & 0x00FF) - amt;
    const B = (num & 0x0000FF) - amt < 0 ? 0 : (num & 0x0000FF) - amt;
    return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
  }

  /**
   * 切換到下一個指法
   */
  nextFingering() {
    if (this.fingeringOptions.length > 1) {
      this.currentFingeringIndex = (this.currentFingeringIndex + 1) % this.fingeringOptions.length;
      this.draw();
    }
  }

  /**
   * 切換到上一個指法
   */
  prevFingering() {
    if (this.fingeringOptions.length > 1) {
      this.currentFingeringIndex = 
        (this.currentFingeringIndex - 1 + this.fingeringOptions.length) % this.fingeringOptions.length;
      this.draw();
    }
  }
}

// 確保應用已就緒
window.app = null;
