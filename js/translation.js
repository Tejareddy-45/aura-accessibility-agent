/* Aura Multi-lingual Translator Engine */

const TranslationEngine = {
  // Direct client-side mocks for standard expressions when offline/no key is provided
  localDictionary: {
    en: {
      hello: "Hello",
      welcome: "Welcome to Aura, your accessibility assistant.",
      help: "How can I help you today?",
      mic: "Microphone active. Listening for speech.",
      done: "Operation completed successfully.",
      thanks: "Thank you for using our accessible dashboard."
    },
    es: {
      hello: "Hola",
      welcome: "Bienvenido a Aura, tu asistente de accesibilidad.",
      help: "¿Cómo puedo ayudarte hoy?",
      mic: "Micrófono activo. Escuchando voz.",
      done: "Operación completada con éxito.",
      thanks: "Gracias por utilizar nuestro panel accesible."
    },
    fr: {
      hello: "Bonjour",
      welcome: "Bienvenue sur Aura, votre assistant d'accessibilité.",
      help: "Comment puis-je vous aider aujourd'hui?",
      mic: "Microphone actif. Écoute de la voix.",
      done: "Opération complétée avec succès.",
      thanks: "Merci d'utiliser notre tableau de bord accessible."
    },
    de: {
      hello: "Hallo",
      welcome: "Willkommen bei Aura, Ihrem Barrierefreiheits-Assistenten.",
      help: "Wie kann ich Ihnen heute helfen?",
      mic: "Mikrofon aktiv. Sprachaufnahme läuft.",
      done: "Vorgang erfolgreich abgeschlossen.",
      thanks: "Vielen Dank, dass Sie unser barrierefreies Dashboard nutzen."
    },
    zh: {
      hello: "你好",
      welcome: "欢迎使用 Aura 辅助功能助手。",
      help: "今天我能为您提供什么帮助？",
      mic: "麦克风已激活。正在聆听语音。",
      done: "操作成功完成。",
      thanks: "感谢您使用我们的无障碍控制面板。"
    },
    ja: {
      hello: "こんにちは",
      welcome: "アクセシビリティアシスタントの Aura へようこそ。",
      help: "今日はどのようなお手伝いをしましょうか？",
      mic: "マイクが有効です。音声を聴き取っています。",
      done: "操作が正常に完了しました。",
      thanks: "アクセシブルなダッシュボードをご利用いただきありがとうございます。"
    },
    hi: {
      hello: "नमस्ते",
      welcome: "ऑरा में आपका स्वागत है, जो आपका पहुंच सहायक है।",
      help: "आज मैं आपकी कैसे मदद कर सकता हूँ?",
      mic: "माइक्रोफ़ोन सक्रिय है। आवाज सुनी जा रही है।",
      done: "ऑपरेशन सफलतापूर्वक पूरा हुआ।",
      thanks: "हमारे सुलभ डैशबोर्ड का उपयोग करने के लिए धन्यवाद।"
    },
    ar: {
      hello: "مرحباً",
      welcome: "مرحباً بك في أورا، مساعد إمكانية الوصول الخاص بك.",
      help: "كيف يمكنني مساعدتك اليوم؟",
      mic: "الميكروفون نشط. جاري الاستماع.",
      done: "تمت العملية بنجاح.",
      thanks: "شكراً لاستخدامك لوحة التحكم سهلة الاستخدام الخاصة بنا."
    },
    pt: {
      hello: "Olá",
      welcome: "Bem-vindo ao Aura, seu assistente de acessibilidade.",
      help: "Como posso ajudar você hoje?",
      mic: "Microfone ativo. Ouvindo fala.",
      done: "Operação concluída com sucesso.",
      thanks: "Obrigado por usar nosso painel de acessibilidade."
    },
    ru: {
      hello: "Здравствуйте",
      welcome: "Добро пожаловать в Aura, вашего помощника по доступности.",
      help: "Чем я могу помочь вам сегодня?",
      mic: "Микрофон активен. Прослушивание речи.",
      done: "Операция успешно завершена.",
      thanks: "Благодарим вас за использование нашей панели доступности."
    },
    it: {
      hello: "Ciao",
      welcome: "Benvenuto in Aura, il tuo assistente per l'accessibilidade.",
      help: "Come posso aiutarti oggi?",
      mic: "Microfono attivo. Ascolto in corso.",
      done: "Operazione completata con successo.",
      thanks: "Grazie per aver utilizzato la nostra dashboard accessibile."
    },
    ko: {
      hello: "안녕하세요",
      welcome: "접근성 도우미 Aura에 오신 것을 환영합니다.",
      help: "오늘 어떻게 도와드릴까요?",
      mic: "마이크 활성화. 음성 인식 중.",
      done: "작업이 성공적으로 완료되었습니다.",
      thanks: "웹 접근성 대시보드를 이용해 주셔서 감사합니다."
    },
    te: {
      hello: "నమస్కారం",
      welcome: "ఆరా కి స్వాగతం, మీ ఆక్సెసిబిలిటీ సహాయకుడు.",
      help: "ఈ రోజు మీకు ఎలా సహాయం చేయగలను?",
      mic: "మైక్రోఫోన్ ఆన్ చేయబడింది. ధ్వని వినబడుతున్నది.",
      done: "కార్యాచరణ విజయవంతంగా పూర్తయింది.",
      thanks: "మా ఆక్సెసిబిలిటీ డాష్‌బోర్డ్‌ను ఉపయోగించినందుకు ధన్యవాదాలు."
    }
  },

  languagesNames: {
    en: "English",
    es: "Spanish (Español)",
    fr: "French (Français)",
    de: "German (Deutsch)",
    zh: "Chinese (中文)",
    ja: "Japanese (日本語)",
    hi: "Hindi (हिन्दी)",
    ar: "Arabic (العربية)",
    pt: "Portuguese (Português)",
    ru: "Russian (Русский)",
    it: "Italian (Italiano)",
    ko: "Korean (한국어)",
    te: "Telugu (తెలుగు)"
  },

  init() {
    this.bindUI();
  },

  async translate(text, targetLang, callback) {
    if (!text) {
      callback("");
      return;
    }

    // Check if Gemini API key exists
    const apiKey = SettingsManager.profile.geminiKey;
    
    if (apiKey) {
      try {
        const result = await this.translateWithGemini(text, targetLang, apiKey);
        callback(result);
      } catch (err) {
        console.error("Gemini Translation failed, falling back to local simulation:", err);
        this.fallbackTranslate(text, targetLang, callback);
      }
    } else {
      this.fallbackTranslate(text, targetLang, callback);
    }
  },

  async translateWithGemini(text, targetLangCode, apiKey) {
    const targetLangName = this.languagesNames[targetLangCode] || targetLangCode;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const prompt = `Translate the following text into ${targetLangName}. Respond only with the translated text itself. Do not include any quotes, explanations, headers, or surrounding chat filler.
Text to translate:
${text}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text.trim();
  },

  async fallbackTranslate(text, targetLang, callback) {
    // Check if it's a known short phrase in the dictionary
    const normText = text.toLowerCase().trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
    let matchKey = null;

    if (normText.includes("hello") || normText.includes("hola") || normText.includes("bonjour") || normText.includes("hallo")) {
      matchKey = "hello";
    } else if (normText.includes("welcome")) {
      matchKey = "welcome";
    } else if (normText.includes("help") || normText.includes("how can i help")) {
      matchKey = "help";
    } else if (normText.includes("mic") || normText.includes("microphone") || normText.includes("listening")) {
      matchKey = "mic";
    } else if (normText.includes("done") || normText.includes("completed")) {
      matchKey = "done";
    } else if (normText.includes("thank") || normText.includes("thanks")) {
      matchKey = "thanks";
    }

    if (matchKey && this.localDictionary[targetLang] && this.localDictionary[targetLang][matchKey]) {
      callback(this.localDictionary[targetLang][matchKey]);
      return;
    }

    // Try using the free MyMemory translation API (keyless)
    try {
      const sourceLangSelect = document.getElementById('stt-source-lang');
      let sourceLang = 'en';
      if (sourceLangSelect && sourceLangSelect.value) {
        sourceLang = sourceLangSelect.value.split('-')[0].toLowerCase();
      }
      
      const cleanTargetLang = targetLang.split('-')[0].toLowerCase();
      
      const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${cleanTargetLang}`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.responseData && data.responseData.translatedText) {
          callback(data.responseData.translatedText);
          return;
        }
      }
    } catch (e) {
      console.warn("MyMemory translation failed, using mock format:", e);
    }

    // Default simulation fallback
    const suffix = this.languagesNames[targetLang] || targetLang;
    const translationText = `[Translated to ${suffix}]: ${text}`;
    callback(translationText);
  },

  bindUI() {
    // Click translate
    const transBtn = document.getElementById('translate-btn');
    if (transBtn) {
      transBtn.addEventListener('click', () => {
        const textInput = document.getElementById('stt-output');
        const targetSelect = document.getElementById('translate-target-lang');
        const outputField = document.getElementById('translation-output');
        
        if (textInput && targetSelect && outputField) {
          if (!textInput.value.trim()) {
            outputField.value = "Please record speech or enter text to translate.";
            return;
          }
          
          outputField.value = "Translating text...";
          transBtn.disabled = true;
          
          this.translate(textInput.value, targetSelect.value, (translatedText) => {
            outputField.value = translatedText;
            transBtn.disabled = false;
            
            // Auto read if selected option exists (optional screen-reader enhancement)
            if (SettingsManager.profile.theme.includes('high-contrast')) {
              SettingsManager.notify(`Translated to ${this.languagesNames[targetSelect.value]}`);
            }
          });
        }
      });
    }

    // Read Translation Button
    const speakTransBtn = document.getElementById('speak-translation-btn');
    if (speakTransBtn) {
      speakTransBtn.addEventListener('click', () => {
        const outputField = document.getElementById('translation-output');
        const targetSelect = document.getElementById('translate-target-lang');
        if (outputField && outputField.value && !outputField.value.startsWith("Translating")) {
          // Play speech
          if (typeof SpeechEngine !== 'undefined') {
            const lang = targetSelect ? targetSelect.value : null;
            SpeechEngine.speakText(outputField.value, lang);
          }
        }
      });
    }

    // Copy Translation to clipboard
    const copyTransBtn = document.getElementById('copy-translation-btn');
    if (copyTransBtn) {
      copyTransBtn.addEventListener('click', () => {
        const outputField = document.getElementById('translation-output');
        if (outputField && outputField.value && !outputField.value.startsWith("Translating")) {
          navigator.clipboard.writeText(outputField.value).then(() => {
            SettingsManager.notify("Translation copied to clipboard!");
          });
        }
      });
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  TranslationEngine.init();
});
