/* Aura Speech-to-Text & Text-to-Speech Engine */

const SpeechEngine = {
  recognition: null,
  isTranscribing: false,
  voices: [],
  screenReaderActive: false,
  hoverSpeechThrottle: null,

  init() {
    this.setupSpeechRecognition();
    this.setupSpeechSynthesis();
    this.bindUI();
  },

  // 1. Speech Recognition Setup (Speech-to-Text)
  setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Speech Recognition not supported in this browser.');
      const micStatus = document.getElementById('mic-status');
      if (micStatus) {
        micStatus.innerText = 'Unsupported';
        micStatus.className = 'badge-status badge-error';
      }
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;

    // Listeners
    this.recognition.onstart = () => {
      this.isTranscribing = true;
      this.updateMicUI(true);
    };

    this.recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const sttOutput = document.getElementById('stt-output');
      if (sttOutput) {
        // Append final transcript and display current interim progress
        if (finalTranscript) {
          sttOutput.value += (sttOutput.value ? ' ' : '') + finalTranscript;
        }
        
        // If there's interim text, show it at the end temporarily
        if (interimTranscript) {
          const placeholder = sttOutput.value ? sttOutput.value + '\n[' + interimTranscript + '...]' : interimTranscript;
          sttOutput.placeholder = placeholder;
        } else {
          sttOutput.placeholder = "Your spoken text will transcribe here in real-time, or you can type directly...";
        }
      }
    };

    this.recognition.onerror = (event) => {
      console.error('Speech Recognition Error', event.error);
      if (event.error === 'not-allowed') {
        alert('Microphone access denied. Please allow microphone permissions in settings.');
      }
      this.stopTranscribing();
    };

    this.recognition.onend = () => {
      this.isTranscribing = false;
      this.updateMicUI(false);
      
      // Resume global Voice Command Navigation if it was active
      if (typeof AuraApp !== 'undefined' && AuraApp.wasListeningCommandsActive) {
        setTimeout(() => {
          AuraApp.startListeningCommands();
          AuraApp.wasListeningCommandsActive = false;
        }, 500);
      }
    };
  },

  startTranscribing() {
    if (!this.recognition) return;
    
    // Temporarily pause global Voice Command Navigation to prevent mic conflict
    if (typeof AuraApp !== 'undefined' && AuraApp.isListeningCommands) {
      AuraApp.wasListeningCommandsActive = true;
      AuraApp.stopListeningCommands();
    }
    
    // Set active language from selector
    const langSelect = document.getElementById('stt-source-lang');
    if (langSelect) {
      this.recognition.lang = langSelect.value;
    }
    
    try {
      this.recognition.start();
    } catch (e) {
      console.error('Error starting recognition', e);
      // Resume if start failed
      if (typeof AuraApp !== 'undefined' && AuraApp.wasListeningCommandsActive) {
        AuraApp.startListeningCommands();
        AuraApp.wasListeningCommandsActive = false;
      }
    }
  },

  stopTranscribing() {
    if (this.recognition && this.isTranscribing) {
      this.recognition.stop();
    }
  },

  updateMicUI(active) {
    const status = document.getElementById('mic-status');
    const btn = document.getElementById('toggle-stt-btn');
    const visualizer = document.getElementById('stt-visualizer');

    if (active) {
      if (status) {
        status.innerText = 'Listening...';
        status.style.background = 'rgba(239, 68, 68, 0.2)';
        status.style.color = '#ef4444';
      }
      if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-microphone-slash"></i> Stop Transcribing';
        btn.className = 'btn btn-danger';
      }
      if (visualizer) visualizer.classList.remove('hidden');
    } else {
      if (status) {
        status.innerText = 'Ready';
        status.style.background = '';
        status.style.color = '';
      }
      if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-microphone"></i> Start Transcribing';
        btn.className = 'btn btn-success';
      }
      if (visualizer) visualizer.classList.add('hidden');
    }
  },

  // 2. Speech Synthesis Setup (Text-to-Speech)
  setupSpeechSynthesis() {
    if (!window.speechSynthesis) {
      console.warn('Speech Synthesis not supported in this browser.');
      return;
    }

    // Populate voices — Chrome loads them lazily, so we retry with an interval
    const populateVoiceList = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length === 0) return false; // Not ready yet

      this.voices = available;
      const select = document.getElementById('tts-voice');
      if (select) {
        select.innerHTML = '';

        // Add a default "Browser Default" option at the top
        const defaultOpt = document.createElement('option');
        defaultOpt.textContent = '— Browser Default Voice —';
        defaultOpt.value = '__default__';
        select.appendChild(defaultOpt);

        let hasSelected = false;
        this.voices.forEach((voice) => {
          const option = document.createElement('option');
          option.textContent = `${voice.name} (${voice.lang})`;
          option.setAttribute('data-lang', voice.lang);
          option.setAttribute('data-name', voice.name);
          option.value = voice.voiceURI;
          
          // Auto-select a reasonable English voice
          if (!hasSelected && voice.lang.startsWith('en')) {
            option.selected = true;
            hasSelected = true;
          }
          select.appendChild(option);
        });

        console.log(`Loaded ${this.voices.length} system voices.`);
      }
      return true;
    };

    // Immediate attempt
    if (!populateVoiceList()) {
      // If voices aren't ready, set up both the event handler AND a polling interval
      // Chrome fires onvoiceschanged, but Edge/Firefox may not — interval covers both
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
          populateVoiceList();
        };
      }

      // Polling fallback: retry every 100ms up to 5 seconds
      let retryCount = 0;
      const voicePoller = setInterval(() => {
        retryCount++;
        if (populateVoiceList() || retryCount > 50) {
          clearInterval(voicePoller);
        }
      }, 100);
    }
  },

  speakText(text, lang = null, onEndCallback = null) {
    if (!window.speechSynthesis || !text) return;

    // Support calling speakText(text, callback) directly
    if (typeof lang === 'function') {
      onEndCallback = lang;
      lang = null;
    }

    const runSpeak = () => {
      try {
        const utterance = new SpeechSynthesisUtterance(text);

        // Speed Rate
        const elSpeed = document.getElementById('tts-speed');
        if (elSpeed) utterance.rate = parseFloat(elSpeed.value);

        // Pitch
        const elPitch = document.getElementById('tts-pitch');
        if (elPitch) utterance.pitch = parseFloat(elPitch.value);

        // Language matching
        let voiceToUse = null;
        const voiceSelect = document.getElementById('tts-voice');
        
        // 1. If user selected a specific voice, check if it matches the language of the text if lang is provided
        if (voiceSelect && voiceSelect.value && voiceSelect.value !== '__default__') {
          const selectedVoice = this.voices.find(v => v.voiceURI === voiceSelect.value);
          if (selectedVoice) {
            if (lang) {
              const cleanLang = lang.split('-')[0].toLowerCase();
              const voiceLang = selectedVoice.lang.split('-')[0].toLowerCase();
              if (cleanLang === voiceLang) {
                voiceToUse = selectedVoice;
              }
            } else {
              voiceToUse = selectedVoice;
            }
          }
        }

        // 2. If no voice matches yet, and a language code is provided, try to find a voice that supports that language
        if (!voiceToUse && lang) {
          const cleanLang = lang.split('-')[0].toLowerCase();
          // Try exact match first
          voiceToUse = this.voices.find(v => v.lang.toLowerCase() === lang.toLowerCase() || v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase().replace('_', '-'));
          // Try prefix match
          if (!voiceToUse) {
            voiceToUse = this.voices.find(v => v.lang.toLowerCase().startsWith(cleanLang));
          }
        }

        if (voiceToUse) {
          utterance.voice = voiceToUse;
          utterance.lang = voiceToUse.lang;
        } else if (lang) {
          utterance.lang = lang;
        }

        if (onEndCallback) {
          utterance.onend = onEndCallback;
        }

        utterance.onerror = (event) => {
          console.error("SpeechSynthesisUtterance error event:", event.error, event);
        };

        // Chrome bug workaround: speech synthesis can stall.
        // Calling resume() before speaking clears the stalled state.
        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utterance);
        console.log(`Speech synthesis speaking: "${text.substring(0, 45)}${text.length > 45 ? '...' : ''}" [lang: ${utterance.lang || 'default'}]`);
      } catch (e) {
        console.error("Failed to run speak:", e);
      }
    };

    // Chrome speechSynthesis.cancel() is asynchronous.
    // Calling cancel() immediately followed by speak() in the same event tick will swallow the new speech.
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
      setTimeout(runSpeak, 150); // wait 150ms for browser engine to cancel and flush
    } else {
      setTimeout(runSpeak, 20); // small delay to decouple event loop tick
    }
  },

  stopSpeaking() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  },

  // 3. Accessibility screen-reader hover reader
  toggleScreenReaderMode() {
    const btn = document.getElementById('quick-tts-btn');
    this.screenReaderActive = !this.screenReaderActive;
    
    if (this.screenReaderActive) {
      if (btn) {
        btn.classList.add('active');
        btn.style.color = 'var(--color-success)';
      }
      this.speakText("Screen Reader mode active. Hover over text elements to read them.");
      
      // Bind hover events across layout elements
      document.body.addEventListener('mouseover', this.handleElementHover);
      document.body.addEventListener('focusin', this.handleElementHover);
    } else {
      if (btn) {
        btn.classList.remove('active');
        btn.style.color = '';
      }
      this.stopSpeaking();
      
      document.body.removeEventListener('mouseover', this.handleElementHover);
      document.body.removeEventListener('focusin', this.handleElementHover);
    }
  },

  // Hover Handler
  handleElementHover = (e) => {
    if (!this.screenReaderActive) return;

    const el = e.target;
    // Only read readable items that are relevant (e.g. headings, labels, button texts, paragraphs)
    const readTags = ['H1', 'H2', 'H3', 'H4', 'P', 'SPAN', 'BUTTON', 'A', 'LABEL', 'LI'];
    if (!readTags.includes(el.tagName)) return;

    // Avoid reading very tiny SVG elements or icons
    if (el.tagName === 'SPAN' && el.classList.contains('wave-bar')) return;
    if (el.closest('.sidebar-quick-settings')) return; // Avoid reading the settings buttons themselves on hover to prevent loops

    const textToRead = el.innerText || el.ariaLabel || el.placeholder;
    if (!textToRead) return;

    // Throttle to avoid stuttering on quick movements
    clearTimeout(this.hoverSpeechThrottle);
    this.hoverSpeechThrottle = setTimeout(() => {
      this.speakText(textToRead);
    }, 300);
  },

  bindUI() {
    // Transcription toggle
    const toggleSttBtn = document.getElementById('toggle-stt-btn');
    if (toggleSttBtn) {
      toggleSttBtn.addEventListener('click', () => {
        if (this.isTranscribing) {
          this.stopTranscribing();
        } else {
          this.startTranscribing();
        }
      });
    }

    // Clear output
    const clearSttBtn = document.getElementById('clear-stt-btn');
    if (clearSttBtn) {
      clearSttBtn.addEventListener('click', () => {
        const out = document.getElementById('stt-output');
        if (out) {
          out.value = '';
          out.placeholder = "Your spoken text will transcribe here in real-time, or you can type directly...";
        }
      });
    }

    // Speak original transcription
    const speakSttBtn = document.getElementById('speak-stt-btn');
    if (speakSttBtn) {
      speakSttBtn.addEventListener('click', () => {
        const out = document.getElementById('stt-output');
        const langSelect = document.getElementById('stt-source-lang');
        if (out && out.value) {
          const lang = langSelect ? langSelect.value : null;
          this.speakText(out.value, lang);
        }
      });
    }

    // Slider active number updates
    const elSpeed = document.getElementById('tts-speed');
    const speedVal = document.getElementById('speed-val');
    if (elSpeed && speedVal) {
      elSpeed.addEventListener('input', (e) => {
        speedVal.innerText = parseFloat(e.target.value).toFixed(1);
      });
    }

    const elPitch = document.getElementById('tts-pitch');
    const pitchVal = document.getElementById('pitch-val');
    if (elPitch && pitchVal) {
      elPitch.addEventListener('input', (e) => {
        pitchVal.innerText = parseFloat(e.target.value).toFixed(1);
      });
    }

    // Toggle Screen Reader Mode in sidebar
    const quickTtsBtn = document.getElementById('quick-tts-btn');
    if (quickTtsBtn) {
      quickTtsBtn.addEventListener('click', () => {
        this.toggleScreenReaderMode();
      });
    }

    // Test Voice button
    const testTtsBtn = document.getElementById('test-tts-btn');
    if (testTtsBtn) {
      testTtsBtn.addEventListener('click', () => {
        let testPhrase = "Hello, testing voice output. Audio is working correctly.";
        
        // Custom test phrase based on selected voice's language
        const voiceSelect = document.getElementById('tts-voice');
        let selectedLang = null;
        if (voiceSelect && voiceSelect.value && voiceSelect.value !== '__default__') {
          const selectedVoice = this.voices.find(v => v.voiceURI === voiceSelect.value);
          if (selectedVoice) {
            selectedLang = selectedVoice.lang;
            const prefix = selectedLang.split('-')[0].toLowerCase();
            
            // Basic translated tests
            if (prefix === 'te') {
              testPhrase = "నమస్కారం, ధ్వని అవుట్‌పుట్ పరీక్ష విజయవంతమైంది.";
            } else if (prefix === 'es') {
              testPhrase = "Hola, probando la salida de voz. El audio funciona correctamente.";
            } else if (prefix === 'fr') {
              testPhrase = "Bonjour, test de la sortie vocale. L'audio fonctionne correctement.";
            } else if (prefix === 'de') {
              testPhrase = "Hallo, Sprachausgabe wird getestet. Audio funktioniert einwandfrei.";
            } else if (prefix === 'hi') {
              testPhrase = "नमस्ते, आवाज आउटपुट का परीक्षण किया जा रहा है। ऑडियो ठीक से काम कर रहा है।";
            }
          }
        }
        
        if (typeof SettingsManager !== 'undefined') {
          SettingsManager.notify("Testing speech output...");
        }
        this.speakText(testPhrase, selectedLang);
      });
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  SpeechEngine.init();
});
