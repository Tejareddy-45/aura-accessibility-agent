/* Aura Principal Application Coordinator & Voice Navigator */

const AuraApp = {
  activeTab: 'dashboard',
  commandListener: null,
  isListeningCommands: false,
  doubleAltTimer: 0,

  init() {
    this.setupTabs();
    this.setupVoiceCommands();
    this.setupKeyboardShortcuts();
    this.bindUI();
  },

  // 1. Sidebar Tab Routing
  switchTab(tabId) {
    const tabs = document.querySelectorAll('.tab-panel');
    const tabBtns = document.querySelectorAll('.nav-tab');
    
    let targetPanel = null;
    tabs.forEach(panel => {
      if (panel.id === `tab-${tabId}`) {
        panel.classList.add('active');
        panel.hidden = false;
        targetPanel = panel;
      } else {
        panel.classList.remove('active');
        panel.hidden = true;
      }
    });

    tabBtns.forEach(btn => {
      const isSelected = btn.getAttribute('data-tab') === tabId;
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      btn.classList.toggle('active', isSelected);
    });

    this.activeTab = tabId;
    
    // Announce tab changes to screen reader if custom speech engine is ready
    if (typeof SpeechEngine !== 'undefined' && SpeechEngine.screenReaderActive) {
      const header = targetPanel ? targetPanel.querySelector('h2') : null;
      const desc = header ? header.innerText : `${tabId} tab active`;
      SpeechEngine.speakText(`${desc} view loaded.`);
    }

    // Stop camera feed if we leave the Vision AI tab
    if (tabId !== 'vision' && typeof VisionEngine !== 'undefined') {
      VisionEngine.stopCamera();
    }
  },

  setupTabs() {
    const tabBtns = document.querySelectorAll('.nav-tab');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.getAttribute('data-tab');
        this.switchTab(tabId);
      });
    });

    // Handle dashboard feature card clicks
    const featureCards = document.querySelectorAll('.feature-card');
    featureCards.forEach(card => {
      card.addEventListener('click', () => {
        const targetTab = card.getAttribute('data-target-tab');
        if (targetTab) {
          this.switchTab(targetTab);
        }
      });
    });
  },

  // 2. Ambient Voice Navigation Engine
  setupVoiceCommands() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition is not supported in this browser. Voice Navigation is disabled.");
      this.updateVoiceIndicatorStatus("Unsupported", false);
      return;
    }

    this.commandListener = new SpeechRecognition();
    this.commandListener.continuous = true;
    this.commandListener.interimResults = false;
    this.commandListener.lang = 'en-US'; // Set navigation language to English by default

    this.commandListener.onstart = () => {
      this.isListeningCommands = true;
      this.updateVoiceIndicatorStatus("Listening", true);
    };

    this.commandListener.onresult = (event) => {
      const resultText = event.results[event.results.length - 1][0].transcript.trim().toLowerCase();
      console.log('Voice Command Received:', resultText);
      this.processCommand(resultText);
    };

    this.commandListener.onerror = (event) => {
      console.error('Voice Command Error', event.error);
      // Ignore silence or abort errors - let onend auto-restart keep the mic active
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return;
      }
      this.stopListeningCommands();
    };

    this.commandListener.onend = () => {
      // Auto-restart if we are supposed to be active (e.g. shut down due to silence timeout)
      if (this.isListeningCommands) {
        try {
          this.commandListener.start();
        } catch (e) {
          console.error("Auto-restart voice commands failed:", e);
          this.isListeningCommands = false;
          this.updateVoiceIndicatorStatus("Idle", false);
        }
      } else {
        this.updateVoiceIndicatorStatus("Idle", false);
      }
    };
  },

  toggleVoiceCommandMode() {
    if (!this.commandListener) {
      alert("Voice Command Navigation is not supported on this browser. Try Chrome or Edge.");
      return;
    }

    if (this.isListeningCommands) {
      this.isListeningCommands = false; // Prevents onend from auto-restarting
      this.stopListeningCommands();
    } else {
      this.isListeningCommands = true;
      this.startListeningCommands();
    }
  },

  startListeningCommands() {
    if (this.commandListener) {
      try {
        this.commandListener.start();
        this.updateVoiceIndicatorStatus("Listening", true);
      } catch (e) {
        console.error(e);
      }
    }
  },

  stopListeningCommands() {
    if (this.commandListener) {
      try {
        this.commandListener.stop();
      } catch (e) {
        console.error(e);
      }
    }
  },

  processCommand(phrase) {
    const showCmdBox = document.getElementById('command-realtime-text');
    if (showCmdBox) {
      showCmdBox.innerText = `Recognized: "${phrase}"`;
    }

    // Normalized phrase for flexible checks
    const p = phrase.toLowerCase().trim();

    // 1. Navigation Commands
    if (p.includes("translat") || p.includes("speech") || p.includes("speak") || p.includes("talk")) {
      this.switchTab('speech');
      this.flashFeedback("Navigated to Speech & Translation");
    } else if (p.includes("dashboard") || p.includes("home") || p.includes("overview")) {
      this.switchTab('dashboard');
      this.flashFeedback("Navigated to Dashboard");
    } else if (p.includes("vision") || p.includes("image") || p.includes("picture") || p.includes("photo") || p.includes("camera")) {
      this.switchTab('vision');
      this.flashFeedback("Navigated to Vision AI");
    } else if (p.includes("setting") || p.includes("profile") || p.includes("preferences")) {
      this.switchTab('settings');
      this.flashFeedback("Navigated to Settings Profile");
    } else if (p.includes("audit") || p.includes("code") || p.includes("scanner")) {
      this.switchTab('auditor');
      this.flashFeedback("Navigated to Code Auditor");
    } else if (p.includes("voice") || p.includes("navigation") || p.includes("command")) {
      this.switchTab('voice-control');
      this.flashFeedback("Navigated to Voice Controls");
    } 
    
    // 2. Accessibility / Layout Adjustments
    else if (p.includes("dark mode") || p.includes("enable dark") || p.includes("theme dark") || p.includes("dark theme")) {
      if (typeof SettingsManager !== 'undefined') {
        SettingsManager.profile.theme = 'theme-default';
        SettingsManager.saveToStorage();
        SettingsManager.applySettings();
        this.flashFeedback("Premium Dark theme enabled");
      }
    } else if (p.includes("light mode") || p.includes("enable light") || p.includes("theme light") || p.includes("light theme")) {
      if (typeof SettingsManager !== 'undefined') {
        SettingsManager.profile.theme = 'theme-light';
        SettingsManager.saveToStorage();
        SettingsManager.applySettings();
        this.flashFeedback("Light theme enabled");
      }
    } else if (p.includes("increase font") || p.includes("bigger font") || p.includes("bigger text") || p.includes("increase text") || p.includes("font size up") || p.includes("larger text")) {
      if (typeof SettingsManager !== 'undefined' && SettingsManager.profile.fontScale < 2.0) {
        SettingsManager.profile.fontScale = Math.min(2.0, SettingsManager.profile.fontScale + 0.1);
        SettingsManager.saveToStorage();
        SettingsManager.applySettings();
        this.flashFeedback(`Font size scaled to ${SettingsManager.profile.fontScale.toFixed(1)}x`);
      }
    } else if (p.includes("decrease font") || p.includes("smaller font") || p.includes("smaller text") || p.includes("decrease text") || p.includes("font size down") || p.includes("tiny text")) {
      if (typeof SettingsManager !== 'undefined' && SettingsManager.profile.fontScale > 0.8) {
        SettingsManager.profile.fontScale = Math.max(0.8, SettingsManager.profile.fontScale - 0.1);
        SettingsManager.saveToStorage();
        SettingsManager.applySettings();
        this.flashFeedback(`Font size scaled to ${SettingsManager.profile.fontScale.toFixed(1)}x`);
      }
    } else if (p.includes("read page") || p.includes("speak page") || p.includes("read text") || p.includes("explain page")) {
      this.readCurrentPageSummary();
    } else {
      // Unrecognized commands feedback
      this.flashFeedback(`Command heard: "${phrase}" (Try navigation phrases)`);
    }
  },

  readCurrentPageSummary() {
    if (typeof SpeechEngine === 'undefined') return;

    let summaryText = "";
    switch(this.activeTab) {
      case 'dashboard':
        summaryText = "Accessibility Dashboard. Aura agent is active. You can run speech transcription, translate layouts, or inspect image visual parameters.";
        break;
      case 'speech':
        summaryText = "Speech Assistant and Translation page. Record live speech or type text to translate into 12 distinct target languages.";
        break;
      case 'vision':
        summaryText = "Vision AI and Image Description. Upload visual assets or turn on device webcam to get descriptions of scenes.";
        break;
      case 'auditor':
        summaryText = "HTML Code Auditor. Paste source files code to examine WCAG labels, images alt text values, and headings hierarchy structures.";
        break;
      case 'voice-control':
        summaryText = "Voice Navigation panel. Active microphone captures commands, facilitating complete keyboard-less browsing.";
        break;
      case 'settings':
        summaryText = "Settings profile. Personalize color contrast themes, dyslexic fonts options, and synchronizations tokens.";
        break;
    }
    
    SpeechEngine.speakText(summaryText);
  },

  updateVoiceIndicatorStatus(state, active) {
    const sidebarIndicator = document.getElementById('sidebar-voice-indicator');
    const mainMicControl = document.getElementById('main-mic-control');
    const mainLabel = document.getElementById('main-voice-label');
    const mainSub = document.getElementById('main-voice-subtitle');
    const pulseIndicator = document.getElementById('voice-listen-pulse');

    if (sidebarIndicator) {
      const dot = sidebarIndicator.querySelector('.pulse-dot');
      const text = sidebarIndicator.querySelector('.status-text');
      if (dot) dot.className = `pulse-dot ${active ? 'active' : ''}`;
      if (text) text.innerText = `Voice Navigator ${state}`;
    }

    if (mainMicControl) {
      mainMicControl.classList.toggle('listening', active);
    }

    if (mainLabel && mainSub) {
      if (active) {
        mainLabel.innerText = "Listening for Commands...";
        mainSub.innerText = "Speak a command clearly. Say 'Go to Settings' or 'Read Page'.";
      } else {
        mainLabel.innerText = "Voice Agent Inactive";
        mainSub.innerText = "Click the microphone to start listening for control commands";
      }
    }

    if (pulseIndicator) {
      pulseIndicator.classList.toggle('hidden', !active);
    }
  },

  flashFeedback(msg) {
    if (typeof SettingsManager !== 'undefined') {
      SettingsManager.notify(msg);
    }
  },

  // 3. Keyboard Accessibility Binds
  setupKeyboardShortcuts() {
    // Listen for Alt shortcut commands
    // Alt + 1 : Dashboard
    // Alt + 2 : Speech
    // Alt + 3 : Vision
    // Alt + 4 : Auditor
    // Alt + 5 : Voice Control
    // Alt + 6 : Settings
    
    window.addEventListener('keydown', (e) => {
      // Hotkey combinations
      if (e.altKey) {
        let matched = true;
        switch (e.key) {
          case '1': this.switchTab('dashboard'); break;
          case '2': this.switchTab('speech'); break;
          case '3': this.switchTab('vision'); break;
          case '4': this.switchTab('auditor'); break;
          case '5': this.switchTab('voice-control'); break;
          case '6': this.switchTab('settings'); break;
          default: matched = false;
        }

        if (matched) {
          e.preventDefault();
        }
      }

      // Detect double press of "Alt" key to toggle voice command mode
      if (e.key === 'Alt') {
        const now = Date.now();
        if (now - this.doubleAltTimer < 350) {
          e.preventDefault();
          this.toggleVoiceCommandMode();
          this.doubleAltTimer = 0;
        } else {
          this.doubleAltTimer = now;
        }
      }
    });
  },

  bindUI() {
    // Large "Start Voice Command Mode" button on dashboard
    const activateVoiceBtn = document.getElementById('activate-nav-voice');
    if (activateVoiceBtn) {
      activateVoiceBtn.addEventListener('click', () => {
        this.switchTab('voice-control');
        this.startListeningCommands();
      });
    }

    // Voice control panel mic button
    const mainMicBtn = document.getElementById('main-mic-control');
    if (mainMicBtn) {
      mainMicBtn.addEventListener('click', () => {
        this.toggleVoiceCommandMode();
      });

      // Keyboard activation for focused button
      mainMicBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.toggleVoiceCommandMode();
        }
      });
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  AuraApp.init();
});
