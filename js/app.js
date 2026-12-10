/**
 * Nabra Audio Studio - Main UI & Studio Controller
 * All styling & theme colors controlled exclusively via CSS classes and CSS variables.
 */

document.addEventListener('DOMContentLoaded', () => {
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // --- Theme Management (Light / Dark Mode) ---
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const htmlRoot = document.documentElement;
  const savedTheme = localStorage.getItem('nabra-theme') ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  function applyTheme(theme) {
    htmlRoot.setAttribute('data-theme', theme);
    localStorage.setItem('nabra-theme', theme);
    themeToggleBtn.innerHTML = theme === 'dark'
      ? '<i data-lucide="sun" style="width:18px;height:18px;"></i>'
      : '<i data-lucide="moon" style="width:18px;height:18px;"></i>';
    if (typeof lucide !== 'undefined') lucide.createIcons();
    if (cachedPeaks.length > 0) drawWaveform();
  }

  // --- Navigation Tabs ---
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabBtns.forEach(b => b.classList.toggle('active', b === btn));
      tabPanels.forEach(p => p.classList.toggle('active', p.id === 'tab-' + target));
    });
  });

  // --- Shortcuts Modal ---
  const shortcutsModal = document.getElementById('shortcutsModal');
  document.getElementById('openShortcutsBtn').addEventListener('click', () => {
    shortcutsModal.classList.remove('hidden');
  });
  document.getElementById('closeShortcutsBtn').addEventListener('click', () => {
    shortcutsModal.classList.add('hidden');
  });
  shortcutsModal.addEventListener('click', (e) => {
    if (e.target === shortcutsModal) shortcutsModal.classList.add('hidden');
  });

  // --- PWA Installation ---
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  let deferredPrompt = null;
  const installPwaBtn = document.getElementById('installPwaBtn');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installPwaBtn.classList.remove('hidden');
  });

  installPwaBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installPwaBtn.classList.add('hidden');
  });

  // --- Studio Elements ---
  const fileInput = document.getElementById('fileInput');
  const dropzone = document.getElementById('dropzone');
  const mediaDeck = document.getElementById('mediaDeck');
  const sourceVideoPlayer = document.getElementById('sourceVideoPlayer');
  const videoDurationLabel = document.getElementById('videoDurationLabel');
  const selectedFileName = document.getElementById('selectedFileName');
  const metaSize = document.getElementById('metaSize');
  const metaFormat = document.getElementById('metaFormat');
  const metaResolution = document.getElementById('metaResolution');
  const metaStatus = document.getElementById('metaStatus');
  const changeFileBtn = document.getElementById('changeFileBtn');

  // Waveform & Trim Elements
  const waveformStudio = document.getElementById('waveformStudio');
  const waveformCanvas = document.getElementById('waveformCanvas');
  const trimStartRange = document.getElementById('trimStartRange');
  const trimEndRange = document.getElementById('trimEndRange');
  const trimStartVal = document.getElementById('trimStartVal');
  const trimEndVal = document.getElementById('trimEndVal');
  const trimDurationVal = document.getElementById('trimDurationVal');
  const resetTrimBtn = document.getElementById('resetTrimBtn');

  // Format & Enhancement Elements
  const configPanel = document.getElementById('configPanel');
  const formatCards = document.querySelectorAll('.format-card');
  const controlsBar = document.getElementById('controlsBar');
  const bitrateSelect = document.getElementById('bitrateSelect');
  const bitrateGroup = document.getElementById('bitrateGroup');
  const channelSelect = document.getElementById('channelSelect');
  const dspSelect = document.getElementById('dspSelect');
  const extractBtn = document.getElementById('extractBtn');

  // Progress & Alerts
  const progressBox = document.getElementById('progressBox');
  const progressTitle = document.getElementById('progressTitle');
  const progressPct = document.getElementById('progressPct');
  const progressFill = document.getElementById('progressFill');
  const alertBanner = document.getElementById('alertBanner');
  const alertText = document.getElementById('alertText');

  // Outputs Comparison Deck
  const outputsDeck = document.getElementById('outputsDeck');
  const outputsList = document.getElementById('outputsList');
  const outputsCountBadge = document.getElementById('outputsCountBadge');
  const clearOutputsBtn = document.getElementById('clearOutputsBtn');

  // --- Studio State ---
  let currentFile = null;
  let currentVideoUrl = null;
  let cachedAudioBuffer = null;
  let cachedPeaks = [];
  let mediaDuration = 0;
  let selectedFormat = 'aac';
  let extractedTracks = [];

  applyTheme(savedTheme);
  themeToggleBtn.addEventListener('click', () => {
    const next = htmlRoot.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  // --- Helpers ---
  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  function formatDuration(sec) {
    if (!sec || isNaN(sec)) return '00:00';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function showAlert(msg, type = 'normal') {
    alertBanner.className = 'alert-banner' + (type !== 'normal' ? ' ' + type : '');
    alertText.textContent = msg;
    alertBanner.classList.remove('hidden');
  }

  function hideAlert() {
    alertBanner.classList.add('hidden');
  }

  function updateProgress(title, pct) {
    progressBox.classList.remove('hidden');
    progressTitle.textContent = title;
    const clamped = Math.min(100, Math.max(0, Math.round(pct)));
    progressPct.textContent = clamped + '%';
    progressFill.style.width = clamped + '%';
  }

  // --- Waveform Canvas Renderer (Reads colors dynamically from CSS variables) ---
  function drawWaveform() {
    if (!waveformCanvas || cachedPeaks.length === 0) return;
    const ctx = waveformCanvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = waveformCanvas.getBoundingClientRect();
    waveformCanvas.width = rect.width * dpr;
    waveformCanvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const styles = getComputedStyle(document.documentElement);
    const barInactive = styles.getPropertyValue('--wave-bar').trim();
    const barActive = styles.getPropertyValue('--wave-active').trim();
    const trimOverlay = styles.getPropertyValue('--wave-trim-overlay').trim();

    ctx.clearRect(0, 0, rect.width, rect.height);

    const startPct = parseFloat(trimStartRange.value) / 100;
    const endPct = parseFloat(trimEndRange.value) / 100;

    // Highlight selected trim zone
    ctx.fillStyle = trimOverlay;
    ctx.fillRect(startPct * rect.width, 0, (endPct - startPct) * rect.width, rect.height);

    const barWidth = rect.width / cachedPeaks.length;
    const gap = Math.max(1.5, barWidth * 0.28);

    cachedPeaks.forEach((peak, idx) => {
      const posPct = idx / cachedPeaks.length;
      const inRange = posPct >= startPct && posPct <= endPct;
      ctx.fillStyle = inRange ? barActive : barInactive;

      const barHeight = Math.max(4, peak * (rect.height * 0.84));
      const x = idx * barWidth;
      const y = (rect.height - barHeight) / 2;
      ctx.fillRect(x, y, Math.max(1.5, barWidth - gap), barHeight);
    });
  }

  function updateTrimUI() {
    let sVal = parseFloat(trimStartRange.value);
    let eVal = parseFloat(trimEndRange.value);
    if (sVal >= eVal - 1) {
      sVal = Math.max(0, eVal - 1);
      trimStartRange.value = sVal;
    }
    const startSec = (sVal / 100) * mediaDuration;
    const endSec = (eVal / 100) * mediaDuration;
    trimStartVal.textContent = formatDuration(startSec);
    trimEndVal.textContent = formatDuration(endSec);
    trimDurationVal.textContent = formatDuration(Math.max(0, endSec - startSec));
    drawWaveform();
  }

  trimStartRange.addEventListener('input', updateTrimUI);
  trimEndRange.addEventListener('input', updateTrimUI);
  resetTrimBtn.addEventListener('click', () => {
    trimStartRange.value = 0;
    trimEndRange.value = 100;
    updateTrimUI();
  });
  window.addEventListener('resize', () => {
    if (cachedPeaks.length > 0) drawWaveform();
  });

  // --- Drag & Drop ---
  ['dragenter', 'dragover'].forEach(evt => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      loadVideoFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
      loadVideoFile(e.target.files[0]);
    }
  });

  changeFileBtn.addEventListener('click', () => {
    fileInput.value = '';
    fileInput.click();
  });

  // --- Format Card Selection ---
  function setFormat(fmt) {
    const card = document.getElementById('card-' + fmt);
    if (card && card.classList.contains('disabled')) return;

    selectedFormat = fmt;
    formatCards.forEach(c => c.classList.toggle('active', c.dataset.format === fmt));

    if (fmt === 'aac') {
      controlsBar.classList.add('hidden');
    } else {
      controlsBar.classList.remove('hidden');
      bitrateGroup.classList.toggle('hidden', fmt === 'wav');
    }
  }

  formatCards.forEach(card => {
    card.addEventListener('click', () => setFormat(card.dataset.format));
  });

  // --- Load Video Into Studio ---
  async function loadVideoFile(file) {
    currentFile = file;
    cachedAudioBuffer = null;
    cachedPeaks = [];
    hideAlert();
    progressBox.classList.add('hidden');
    waveformStudio.classList.add('hidden');

    if (currentVideoUrl) URL.revokeObjectURL(currentVideoUrl);
    currentVideoUrl = URL.createObjectURL(file);

    sourceVideoPlayer.src = currentVideoUrl;
    sourceVideoPlayer.onloadedmetadata = () => {
      mediaDuration = sourceVideoPlayer.duration || 0;
      videoDurationLabel.textContent = 'المدة: ' + formatDuration(mediaDuration);
      if (sourceVideoPlayer.videoWidth && sourceVideoPlayer.videoHeight) {
        metaResolution.textContent = `${sourceVideoPlayer.videoWidth}×${sourceVideoPlayer.videoHeight}`;
      } else {
        metaResolution.textContent = 'ملف وسائط';
      }
      trimStartRange.value = 0;
      trimEndRange.value = 100;
      updateTrimUI();
    };

    selectedFileName.textContent = file.name;
    metaSize.textContent = formatBytes(file.size);
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    metaFormat.textContent = ext ? ext.toUpperCase() : (file.type || 'VIDEO');
    metaStatus.textContent = 'جاهز للفصل';

    dropzone.classList.add('hidden');
    mediaDeck.classList.remove('hidden');
    configPanel.classList.remove('hidden');

    const isMp4Family = ['mp4', 'm4v', 'mov', '3gp'].includes(ext) || file.type === 'video/mp4' || file.type === 'video/quicktime';
    const aacCard = document.getElementById('card-aac');

    if (isMp4Family) {
      aacCard.classList.remove('disabled');
      setFormat('aac');
    } else {
      aacCard.classList.add('disabled');
      setFormat('mp3');
      showAlert('الفيديو بصيغة (' + ext.toUpperCase() + ')؛ تم تفعيل التحويل الذكي إلى MP3 و WAV و M4A و OGG تلقائياً.', 'warning');
    }

    // Generate visual waveform for files under 350 MB automatically
    if (file.size < 350 * 1024 * 1024) {
      try {
        cachedAudioBuffer = await NabraEngines.decodeToAudioBuffer(file);
        cachedPeaks = NabraEngines.computeWaveformPeaks(cachedAudioBuffer, 130);
        waveformStudio.classList.remove('hidden');
        updateTrimUI();
      } catch (e) {
        // Large or streaming-only container; skip pre-decode waveform
      }
    }
  }

  // --- Extract Audio Action ---
  extractBtn.addEventListener('click', async () => {
    if (!currentFile) return;

    hideAlert();
    extractBtn.disabled = true;

    try {
      let output = null;
      const kbps = parseInt(bitrateSelect.value, 10);
      const targetCh = channelSelect.value;
      const dspMode = dspSelect.value;

      const sPct = parseFloat(trimStartRange.value);
      const ePct = parseFloat(trimEndRange.value);
      const isTrimmed = sPct > 0 || ePct < 100;
      const trimStartSec = isTrimmed ? (sPct / 100) * mediaDuration : 0;
      const trimEndSec = isTrimmed ? (ePct / 100) * mediaDuration : null;

      if (selectedFormat === 'aac') {
        output = await NabraEngines.extractDirectAAC(currentFile, { trimStartSec, trimEndSec }, updateProgress);
      } else {
        if (!cachedAudioBuffer) {
          cachedAudioBuffer = await NabraEngines.decodeToAudioBuffer(currentFile, updateProgress);
        }
        const processed = NabraEngines.processAudioBuffer(cachedAudioBuffer, {
          targetChannels: targetCh,
          trimStartSec,
          trimEndSec: trimEndSec || cachedAudioBuffer.duration,
          dspMode
        });

        if (selectedFormat === 'wav') {
          const wavBlob = NabraEngines.encodeWAV(processed, updateProgress);
          output = { blob: wavBlob, ext: 'wav', label: 'WAV خام (PCM)' };
        } else if (selectedFormat === 'mp3') {
          const mp3Blob = await NabraEngines.encodeMP3(processed, kbps, updateProgress);
          output = { blob: mp3Blob, ext: 'mp3', label: `MP3 • ${kbps} kbps` };
        } else if (selectedFormat === 'mp4' || selectedFormat === 'ogg') {
          output = await NabraEngines.encodeStreamContainer(processed, selectedFormat, kbps, updateProgress);
        }
      }

      if (output && output.blob) {
        addExtractedTrack(output);
        metaStatus.textContent = 'تم الاستخراج';
        showAlert('تم استخراج الصوت بنجاح! يمكنك الاستماع له ومقارنته في القائمة بالأسفل أو تجربة صيغة أخرى.', 'success');
      }
    } catch (err) {
      progressBox.classList.add('hidden');
      showAlert(err.message || 'حدث خطأ أثناء معالجة الملف.', 'error');
    } finally {
      extractBtn.disabled = false;
    }
  });

  // --- Multi-Track Comparison List ---
  function addExtractedTrack({ blob, ext, label }) {
    const baseName = currentFile.name.replace(/\.[^/.]+$/, '') || 'audio_track';
    const fileName = `${baseName}_${ext}.${ext}`;
    const url = URL.createObjectURL(blob);
    const savedPct = currentFile.size > blob.size
      ? Math.round(((currentFile.size - blob.size) / currentFile.size) * 100) + '% توفير'
      : 'جودة خام';

    extractedTracks.unshift({
      id: Date.now(),
      fileName,
      label,
      sizeStr: formatBytes(blob.size),
      savedPct,
      url
    });
    renderTracks();
  }

  function renderTracks() {
    outputsCountBadge.textContent = extractedTracks.length;
    if (extractedTracks.length === 0) {
      outputsDeck.classList.add('hidden');
      return;
    }

    outputsDeck.classList.remove('hidden');
    outputsList.innerHTML = extractedTracks.map((t, index) => `
      <div class="track-card ${index === 0 ? 'latest' : ''}">
        <div class="track-top">
          <div class="track-title-group">
            <span class="track-badge">${t.label}</span>
            <span class="track-filename">${t.fileName}</span>
          </div>
          <div class="track-stats">
            <span>الحجم: <strong>${t.sizeStr}</strong></span>
            <span>•</span>
            <span class="text-success"><strong>${t.savedPct}</strong></span>
          </div>
        </div>
        <div class="track-player-row">
          <audio controls src="${t.url}"></audio>
          <a href="${t.url}" download="${t.fileName}" class="track-download-btn">
            <i data-lucide="download" style="width:16px;height:16px;"></i>
            <span>تحميل</span>
          </a>
        </div>
      </div>
    `).join('');

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  clearOutputsBtn.addEventListener('click', () => {
    extractedTracks.forEach(t => URL.revokeObjectURL(t.url));
    extractedTracks = [];
    renderTracks();
  });

  // --- Batch Multi-Video Queue Tab ---
  const batchFileInput = document.getElementById('batchFileInput');
  const batchFormatSelect = document.getElementById('batchFormatSelect');
  const startBatchBtn = document.getElementById('startBatchBtn');
  const batchList = document.getElementById('batchList');
  let batchFiles = [];

  batchFileInput.addEventListener('change', (e) => {
    batchFiles = Array.from(e.target.files || []);
    renderBatchQueue();
  });

  function renderBatchQueue() {
    if (batchFiles.length === 0) {
      batchList.innerHTML = '';
      startBatchBtn.classList.add('hidden');
      return;
    }
    startBatchBtn.classList.remove('hidden');
    batchList.innerHTML = batchFiles.map((f, idx) => `
      <div class="batch-item" id="batch-row-${idx}">
        <div>
          <div style="font-weight:700;font-size:0.9rem;">${f.name}</div>
          <div class="dropzone-sub">${formatBytes(f.size)}</div>
        </div>
        <div id="batch-action-${idx}" class="chip-tag">في الانتظار</div>
      </div>
    `).join('');
  }

  startBatchBtn.addEventListener('click', async () => {
    if (batchFiles.length === 0) return;
    startBatchBtn.disabled = true;
    const fmt = batchFormatSelect.value;

    for (let i = 0; i < batchFiles.length; i++) {
      const f = batchFiles[i];
      const statusEl = document.getElementById(`batch-action-${i}`);
      statusEl.textContent = 'جاري المعالجة...';
      try {
        let out = null;
        if (fmt === 'aac') {
          out = await NabraEngines.extractDirectAAC(f);
        } else {
          const buf = await NabraEngines.decodeToAudioBuffer(f);
          const proc = NabraEngines.processAudioBuffer(buf);
          if (fmt === 'wav') {
            out = { blob: NabraEngines.encodeWAV(proc), ext: 'wav' };
          } else {
            out = { blob: await NabraEngines.encodeMP3(proc, 192), ext: 'mp3' };
          }
        }
        const outName = f.name.replace(/\.[^/.]+$/, '') + `_nabra.${out.ext}`;
        const url = URL.createObjectURL(out.blob);
        statusEl.outerHTML = `<a href="${url}" download="${outName}" class="track-download-btn">تحميل (${formatBytes(out.blob.size)})</a>`;
      } catch (err) {
        statusEl.textContent = 'فشل: ' + err.message;
      }
    }
    startBatchBtn.disabled = false;
  });

  // --- Standalone Media Player Tab ---
  const labFileInput = document.getElementById('labFileInput');
  const labStage = document.getElementById('labStage');
  const labFileName = document.getElementById('labFileName');
  const labFileInfo = document.getElementById('labFileInfo');
  const labVideoContainer = document.getElementById('labVideoContainer');
  const labVideoPlayer = document.getElementById('labVideoPlayer');
  const labAudioWrapper = document.getElementById('labAudioWrapper');
  const labAudioPlayer = document.getElementById('labAudioPlayer');
  const speedBtns = document.querySelectorAll('.speed-btn');
  let labMediaUrl = null;

  labFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (labMediaUrl) URL.revokeObjectURL(labMediaUrl);
    labMediaUrl = URL.createObjectURL(file);

    labFileName.textContent = file.name;
    labFileInfo.textContent = `${formatBytes(file.size)} • ${file.type || 'ملف وسائط محلي'}`;
    labStage.classList.remove('hidden');

    const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|aac|m4a|ogg|opus|flac)$/i.test(file.name);
    if (isAudio) {
      labVideoPlayer.pause();
      labVideoPlayer.removeAttribute('src');
      labVideoContainer.classList.add('hidden');
      labAudioWrapper.classList.remove('hidden');
      labAudioPlayer.src = labMediaUrl;
    } else {
      labAudioPlayer.pause();
      labAudioPlayer.removeAttribute('src');
      labAudioWrapper.classList.add('hidden');
      labVideoContainer.classList.remove('hidden');
      labVideoPlayer.src = labMediaUrl;
    }
  });

  speedBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const rate = parseFloat(btn.dataset.speed);
      speedBtns.forEach(b => b.classList.toggle('active', b === btn));
      labAudioPlayer.playbackRate = rate;
      labVideoPlayer.playbackRate = rate;
    });
  });

  // --- Keyboard Shortcuts ---
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.code === 'Space' && !mediaDeck.classList.contains('hidden')) {
      e.preventDefault();
      if (sourceVideoPlayer.paused) sourceVideoPlayer.play();
      else sourceVideoPlayer.pause();
    } else if (e.key === '?' || e.key === '؟') {
      shortcutsModal.classList.toggle('hidden');
    }
  });
});
