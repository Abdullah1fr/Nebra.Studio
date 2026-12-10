/**
 * Nabra Audio Studio - Core Extraction, DSP Enhancement & Encoding Engines
 * Pure processing module (Zero CSS/color dependencies)
 */

const NabraEngines = (() => {
  const SAMPLING_RATES = [
    96000, 88200, 64000, 48000, 44100, 32000,
    24000, 22050, 16000, 12000, 11025, 8000, 7350
  ];

  function getFreqIndex(sampleRate) {
    const idx = SAMPLING_RATES.indexOf(sampleRate);
    return idx !== -1 ? idx : 4;
  }

  function createAdtsHeader(sampleLength, profile, freqIdx, chanConfig) {
    const frameLength = sampleLength + 7;
    const header = new Uint8Array(7);
    header[0] = 0xFF;
    header[1] = 0xF1;
    header[2] = (((profile - 1) & 0x03) << 6) | ((freqIdx & 0x0F) << 2) | ((chanConfig >> 2) & 0x01);
    header[3] = ((chanConfig & 0x03) << 6) | ((frameLength >> 11) & 0x03);
    header[4] = (frameLength >> 3) & 0xFF;
    header[5] = ((frameLength & 0x07) << 5) | 0x1F;
    header[6] = 0xFC;
    return header;
  }

  // Engine 1: Instant Direct Demuxing (MP4/MOV/M4V -> AAC ADTS) with optional time trimming
  function extractDirectAAC(file, options = {}, onProgress) {
    const { trimStartSec = 0, trimEndSec = null } = options;
    return new Promise((resolve, reject) => {
      if (typeof MP4Box === 'undefined') {
        reject(new Error('مكتبة MP4Box غير محملة. تأكد من الاتصال بالإنترنت عند فتح التطبيق لأول مرة.'));
        return;
      }

      const mp4boxfile = MP4Box.createFile();
      const reader = new FileReader();
      const adtsChunks = [];
      let audioTrackInfo = null;
      let freqIdx = 4;
      let chanConfig = 2;
      let profile = 2;

      mp4boxfile.onError = () => {
        reject(new Error('تعذر قراءة حاوية الفيديو مباشرة. اختر صيغة MP3 أو WAV لاستخراج الصوت.'));
      };

      mp4boxfile.onReady = (info) => {
        const audioTrack = info.audioTracks && info.audioTracks[0];
        if (!audioTrack) {
          reject(new Error('ملف الفيديو المحدد لا يحتوي على أي مسار صوتي.'));
          return;
        }
        if (!audioTrack.codec || !audioTrack.codec.startsWith('mp4a')) {
          reject(new Error('ترميز الصوت داخل الفيديو (' + audioTrack.codec + ') ليس AAC؛ اختر صيغة MP3 أو WAV.'));
          return;
        }

        audioTrackInfo = audioTrack;
        freqIdx = getFreqIndex(audioTrack.audio.sample_rate);
        chanConfig = audioTrack.audio.channel_count || 2;
        const parsedProfile = parseInt(audioTrack.codec.split('.')[2], 10);
        if (!isNaN(parsedProfile)) profile = parsedProfile;

        mp4boxfile.setExtractionOptions(audioTrack.id, null, { nbSamples: 1000 });
        mp4boxfile.start();
      };

      mp4boxfile.onSamples = (id, user, samples) => {
        const timescale = audioTrackInfo.timescale || 44100;
        for (let i = 0; i < samples.length; i++) {
          const s = samples[i];
          const sampleTimeSec = s.cts / timescale;
          if (sampleTimeSec < trimStartSec) continue;
          if (trimEndSec !== null && sampleTimeSec > trimEndSec) continue;

          const rawData = new Uint8Array(s.data);
          const adtsHeader = createAdtsHeader(rawData.byteLength, profile, freqIdx, chanConfig);
          adtsChunks.push(adtsHeader, rawData);
        }
        mp4boxfile.releaseUsedSamples(id, samples[samples.length - 1].number);
      };

      const chunkSize = 1024 * 1024 * 8;
      let offset = 0;

      function readNext() {
        const slice = file.slice(offset, offset + chunkSize);
        reader.readAsArrayBuffer(slice);
      }

      reader.onload = (evt) => {
        const buffer = evt.target.result;
        buffer.fileStart = offset;
        mp4boxfile.appendBuffer(buffer);
        offset += buffer.byteLength;

        if (onProgress) {
          onProgress('جاري سحب مسار الصوت الأصلي بدون إعادة ضغط...', (offset / file.size) * 100);
        }

        if (offset < file.size) {
          setTimeout(readNext, 0);
        } else {
          mp4boxfile.flush();
          setTimeout(() => {
            if (!audioTrackInfo || adtsChunks.length === 0) {
              reject(new Error('لم يتم العثور على عينات صوتية في النطاق المحدد.'));
              return;
            }
            const blob = new Blob(adtsChunks, { type: 'audio/aac' });
            resolve({ blob, ext: 'aac', label: 'AAC الأصلي' });
          }, 60);
        }
      };

      reader.onerror = () => reject(new Error('فشلت قراءة الملف من ذاكرة الجهاز.'));
      readNext();
    });
  }

  // Engine 2: Universal Web Audio Decoder
  async function decodeToAudioBuffer(file, onProgress) {
    if (onProgress) onProgress('جاري قراءة ملف الفيديو في الذاكرة...', 15);
    const arrayBuffer = await file.arrayBuffer();

    if (onProgress) onProgress('جاري فك تشفير المسار الصوتي...', 40);
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    try {
      return await audioCtx.decodeAudioData(arrayBuffer);
    } finally {
      if (audioCtx.state !== 'closed') await audioCtx.close();
    }
  }

  // Compute waveform peaks for visual canvas preview
  function computeWaveformPeaks(audioBuffer, numBars = 140) {
    const raw = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(raw.length / numBars) || 1;
    const peaks = [];
    for (let i = 0; i < numBars; i++) {
      let max = 0;
      const start = i * blockSize;
      const end = Math.min(start + blockSize, raw.length);
      for (let j = start; j < end; j += 4) {
        const abs = Math.abs(raw[j]);
        if (abs > max) max = abs;
      }
      peaks.push(max);
    }
    return peaks;
  }

  // Slice, Mix Channels & Apply DSP Audio Enhancements (Normalize / Voice Boost)
  function processAudioBuffer(audioBuffer, options = {}) {
    const {
      targetChannels = 'original',
      trimStartSec = 0,
      trimEndSec = audioBuffer.duration,
      dspMode = 'none'
    } = options;

    const sampleRate = audioBuffer.sampleRate;
    const origChannels = audioBuffer.numberOfChannels;
    const startSample = Math.max(0, Math.floor(trimStartSec * sampleRate));
    const endSample = Math.min(audioBuffer.length, Math.floor((trimEndSec || audioBuffer.duration) * sampleRate));
    const slicedLen = Math.max(1, endSample - startSample);

    let rawChannels = [];
    for (let c = 0; c < origChannels; c++) {
      rawChannels.push(audioBuffer.getChannelData(c).slice(startSample, endSample));
    }

    // Channel mixing
    let finalChannels = [];
    let outChannelCount = origChannels;

    if (targetChannels === '1') {
      const mono = new Float32Array(slicedLen);
      for (let c = 0; c < origChannels; c++) {
        for (let i = 0; i < slicedLen; i++) {
          mono[i] += rawChannels[c][i] / origChannels;
        }
      }
      finalChannels = [mono];
      outChannelCount = 1;
    } else if (targetChannels === '2' && origChannels === 1) {
      finalChannels = [rawChannels[0], rawChannels[0].slice()];
      outChannelCount = 2;
    } else {
      finalChannels = rawChannels;
      outChannelCount = origChannels;
    }

    // DSP Enhancements
    if (dspMode === 'normalize' || dspMode === 'voice') {
      let peak = 0;
      for (let c = 0; c < outChannelCount; c++) {
        const arr = finalChannels[c];
        for (let i = 0; i < slicedLen; i++) {
          const abs = Math.abs(arr[i]);
          if (abs > peak) peak = abs;
        }
      }
      const targetPeak = dspMode === 'voice' ? 0.96 : 0.92;
      const gain = peak > 0.001 ? Math.min(4.0, targetPeak / peak) : 1.0;

      for (let c = 0; c < outChannelCount; c++) {
        const arr = finalChannels[c];
        for (let i = 0; i < slicedLen; i++) {
          let val = arr[i] * gain;
          if (dspMode === 'voice') {
            // Soft-knee dynamic compression for clearer speech
            val = Math.tanh(val * 1.25) / Math.tanh(1.25);
          }
          arr[i] = Math.max(-1, Math.min(1, val));
        }
      }
    }

    return { channels: finalChannels, sampleRate, numberOfChannels: outChannelCount };
  }

  // Encoder A: Uncompressed PCM WAV
  function encodeWAV(processedData, onProgress) {
    if (onProgress) onProgress('جاري بناء ملف WAV غير مضغوط...', 82);
    const { channels, sampleRate, numberOfChannels } = processedData;
    const numSamples = channels[0].length;
    const bytesPerSample = 2;
    const blockAlign = numberOfChannels * bytesPerSample;
    const dataSize = numSamples * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      for (let c = 0; c < numberOfChannels; c++) {
        let sample = Math.max(-1, Math.min(1, channels[c][i]));
        sample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
        view.setInt16(offset, sample, true);
        offset += 2;
      }
    }

    if (onProgress) onProgress('اكتمل التصدير', 100);
    return new Blob([buffer], { type: 'audio/wav' });
  }

  // Encoder B: MP3 via lamejs
  function encodeMP3(processedData, kbps, onProgress) {
    return new Promise((resolve, reject) => {
      if (typeof lamejs === 'undefined') {
        reject(new Error('مكتبة ترميز MP3 غير متوفرة. تأكد من الاتصال بالإنترنت عند فتح التطبيق لأول مرة.'));
        return;
      }

      const { channels, sampleRate, numberOfChannels } = processedData;
      const chCount = Math.min(2, numberOfChannels);
      const mp3encoder = new lamejs.Mp3Encoder(chCount, sampleRate, kbps);
      const mp3Data = [];
      const totalSamples = channels[0].length;
      const blockSize = 1152 * 40;

      function floatTo16Bit(floatArr, start, end) {
        const len = end - start;
        const int16 = new Int16Array(len);
        for (let i = 0; i < len; i++) {
          const s = Math.max(-1, Math.min(1, floatArr[start + i]));
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        return int16;
      }

      let pos = 0;
      function processChunk() {
        const end = Math.min(pos + blockSize, totalSamples);
        const leftChunk = floatTo16Bit(channels[0], pos, end);
        let mp3buf;

        if (chCount === 2) {
          const rightChunk = floatTo16Bit(channels[1], pos, end);
          mp3buf = mp3encoder.encodeBuffer(leftChunk, rightChunk);
        } else {
          mp3buf = mp3encoder.encodeBuffer(leftChunk);
        }

        if (mp3buf.length > 0) mp3Data.push(mp3buf);
        pos = end;

        if (onProgress) {
          const pct = 55 + ((pos / totalSamples) * 45);
          onProgress('جاري ترميز الصوت بصيغة MP3 (' + kbps + ' kbps)...', pct);
        }

        if (pos < totalSamples) {
          setTimeout(processChunk, 0);
        } else {
          const flushBuf = mp3encoder.flush();
          if (flushBuf.length > 0) mp3Data.push(flushBuf);
          resolve(new Blob(mp3Data, { type: 'audio/mp3' }));
        }
      }

      processChunk();
    });
  }

  // Encoder C: Container Formats (M4A / MP4 & OGG / Opus)
  async function encodeStreamContainer(processedData, formatType, kbps, onProgress) {
    const mimeCandidates = formatType === 'mp4'
      ? ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'video/mp4']
      : ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/webm'];

    let chosenMime = '';
    for (const m of mimeCandidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) {
        chosenMime = m;
        break;
      }
    }

    if (!chosenMime) {
      throw new Error('متصفحك الحالي لا يدعم الترميز المباشر لصيغة ' + formatType.toUpperCase() + '. اختر MP3 أو WAV.');
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const buffer = ctx.createBuffer(
      processedData.numberOfChannels,
      processedData.channels[0].length,
      processedData.sampleRate
    );
    for (let c = 0; c < processedData.numberOfChannels; c++) {
      buffer.copyToChannel(processedData.channels[c], c);
    }

    const dest = ctx.createMediaStreamDestination();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(dest);

    const chunks = [];
    const recorder = new MediaRecorder(dest.stream, {
      mimeType: chosenMime,
      audioBitsPerSecond: kbps * 1000
    });

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const duration = buffer.duration;
    const startTime = Date.now();
    const timer = setInterval(() => {
      if (onProgress) {
        const elapsed = (Date.now() - startTime) / 1000;
        const pct = Math.min(98, 50 + (elapsed / duration) * 48);
        onProgress('جاري بناء حاوية الصوت (' + formatType.toUpperCase() + ')...', pct);
      }
    }, 300);

    return new Promise((resolve) => {
      recorder.onstop = async () => {
        clearInterval(timer);
        await ctx.close();
        if (onProgress) onProgress('اكتمل التصدير', 100);
        const actualExt = chosenMime.includes('mp4') ? 'm4a' : (chosenMime.includes('ogg') ? 'ogg' : 'webm');
        resolve({
          blob: new Blob(chunks, { type: chosenMime }),
          ext: actualExt,
          label: actualExt.toUpperCase()
        });
      };

      recorder.start();
      source.start(0);
      source.onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };
    });
  }

  return {
    extractDirectAAC,
    decodeToAudioBuffer,
    computeWaveformPeaks,
    processAudioBuffer,
    encodeWAV,
    encodeMP3,
    encodeStreamContainer
  };
})();
