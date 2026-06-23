# Aura: AI Accessibility Assistant Agent

Aura is a state-of-the-art client-side Single Page Application (SPA) designed to serve as an intelligent accessibility bridge for users with visual, auditory, motor, or cognitive impairments. By combining modern web APIs, generative AI (Gemini 2.0 Flash), and accessibility audit heuristics, Aura enables complete hands-free navigation, real-time speech transcription, dynamic language translation, image-to-audio scene description, and personalization profiles.

---

## 🚀 Key Core Features

### 🎙️ 1. Speech Assistant & Translation
* **Speech-to-Text (STT)**: Real-time, continuous microphone transcription using the Web Speech API. Includes a live wave visualizer animating speech volume.
* **Text-to-Speech (TTS)**: Premium browser speech synthesis engine. Allows selecting system-installed voice profiles, adjusting pitch and speech rates, and is fully customized to avoid asynchronous interruption/cancellation bugs.
* **Smart Language Translation**: Instantly translates spoken or typed text between 13 distinct languages (English, Spanish, French, German, Chinese, Japanese, Hindi, Arabic, Portuguese, Russian, Italian, Korean, and Telugu).
  * **Gemini API Integration**: Uses generative AI for context-aware translations.
  * **Keyless MyMemory Fallback**: Automatically connects to the free MyMemory Translation REST API if no Gemini API Key is supplied, providing full real-world translations out-of-the-box.

### 👁️ 2. Vision AI Image Describer
* **Upload or Device Camera Stream**: Allows drag-and-drop file uploads or device camera snapshots.
* **Generative Multimodal Analysis**: Calls the Gemini 2.0 Flash API to generate detailed descriptions of scenes, colors, layout structures, and text (OCR) for visually impaired users.
* **Canvas RGB Analysis Fallback**: Conducts client-side canvas pixel inspection if offline or if no API key is configured, extracting dominant color values (warm, cool, neutral highlights) and textures.

### 🛠️ 3. Accessibility Code Auditor
* **WCAG 2.1 Heuristics Linting**: Analyzes pasted HTML snippets against Web Content Accessibility Guidelines.
* **Audited Rules**:
  * Missing `alt` tags on image elements.
  * Generic link text tags (e.g. "click here", "read more").
  * Input fields missing form labels (`<label for="...">` or `aria-label`).
  * Incorrect heading structures or skipped levels (e.g. `<h1>` to `<h3>`).
  * Invisible buttons lacking readable text or descriptive labels.
* **Interactive Report Dashboard**: Renders a dynamic score gauge (0-100), issue badges, and color-coded recommendations showing HTML-escaped fix suggestions.

### 🎮 4. Hands-Free Voice Navigation
* **Continuous Ambient Listening**: Captures voice commands to control the app completely hands-free (e.g. *"go to translation"*, *"enable dark mode"*, *"increase font size"*).
* **Keyboard Shortcuts**: Alt + (1-6) routing binds and a Double-Alt toggle to quickly activate/deactivate the voice navigator.

### ⚙️ 5. Personalization & Multi-Device Sync
* **Themes**: Supports default premium dark mode, light mode, high-contrast dark (yellow/black), and high-contrast light (black/white) profiles.
* **Overlay Filters**: Includes SVG matrix filters for Protanopia, Deuteranopia, and Tritanopia color blindness.
* **Dyslexia Support**: One-click typography overlay for the *Lexend* font and letter/word spacing adjustments.
* **Profile Sync**: Encodes local profile configurations into Base64 tokens. Users can copy-paste a code on secondary machines to instantly replicate their accessibility profile.

---

## 🛠️ Architecture and Workflow

The project is built on clean, modular, and framework-free JavaScript, communicating directly with Web APIs and Google Gemini AI client-side.

```mermaid
graph TD
    User([User Interface]) --> |Alt Shortcuts / Double-Alt| App[app.js - Coordinator]
    User --> |Mic Feed| Speech[speech.js - SpeechEngine]
    User --> |Camera snapshot / File| Vision[vision.js - VisionEngine]
    
    App --> |Route Tabs & Commands| Speech
    Speech --> |STT / Speech Recognition| SpeechAPI[Web Speech API]
    Speech --> |TTS / Speech Synthesis| SpeechAPI
    
    User --> |Translate Button| Translate[translation.js - TranslationEngine]
    Translate --> |Fetch API| GeminiAPI[Google Gemini 2.0 API]
    Translate --> |Fail / No Key Fallback| MyMemoryAPI[MyMemory Translation API]
    
    Vision --> |Multimodal Base64 Fetch| GeminiAPI
    Vision --> |Local Fallback| CanvasAPI[Canvas getImageData Color Analyzer]
    
    User --> |HTML Code Audit| Auditor[auditor.js - Code Auditor]
    Auditor --> |DOMParser Heuristics| AuditorReport[Visual Score & Recommendations]
    
    User --> |Settings Controls| Settings[settings.js - SettingsManager]
    Settings --> |Save Profile| LocalStorage[(localStorage)]
    Settings --> |Export/Import Profile| SyncCode[Base64 Sync Profile]
```

---

## 📂 Project Structure

```
capstone-project/
├── index.html            # Core HTML5 layout with landmark semantics and accessibility nodes
├── css/
│   └── styles.css        # Responsive styling system with theme support & visual variables
├── js/
│   ├── app.js            # Coordinator, routing system, and voice command navigator
│   ├── speech.js         # STT recognition, TTS playback, and screen-reader hover scripts
│   ├── translation.js    # Language translation integrations (Gemini / MyMemory)
│   ├── vision.js         # Canvas camera capture, image uploads, and visual description APIs
│   ├── auditor.js        # Heuristics-based WCAG accessibility linter
│   └── settings.js       # LocalStorage configurations and multi-device base64 sync
├── assets/               # Workspace static assets & wallpaper visuals
└── .gitignore            # Excludes temporary system files
```

---

## 💻 Setup and Installation Guide

Since the application is built on native, client-side web technologies, no heavy frameworks, compiler tools, or Node packaging dependencies are required. 

### 1. Clone the repository
```bash
git clone https://github.com/YOUR-USERNAME/aura-accessibility-agent.git
cd aura-accessibility-agent
```

### 2. Start a local server
To access device hardware like the camera and microphone, browsers require the page to be served from a secure origin (`localhost` or `HTTPS`). Start a local HTTP server using one of the following commands:

* **Using Python** (recommended):
  ```bash
  python -m http.server 8000
  ```
* **Using Node.js**:
  ```bash
  npx http-server -p 8000
  ```

### 3. Open in Browser
Navigate to: [http://localhost:8000/index.html](http://localhost:8000/index.html)

---

## ⚙️ Configuration (Optional)

To enable generative visual analysis (image descriptions) and advanced translations, add your Gemini API Key:
1. Open the app in your browser.
2. Go to the **Settings Profile** tab.
3. Paste your key in the **Gemini API Key** field.
4. The key is stored purely locally in your browser's secure `localStorage` and will never be shared with outside servers.
