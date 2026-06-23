/* Aura Vision AI & Image Description Engine */

const VisionEngine = {
  cameraStream: null,
  selectedImageBase64: null, // Holds PNG base64 representation of selected file or snapshot
  selectedMimeType: "image/png",

  init() {
    this.bindUI();
  },

  // 1. Camera Feed Activation
  async startCamera() {
    const video = document.getElementById('camera-feed');
    const placeholder = document.getElementById('camera-placeholder');
    const captureBtn = document.getElementById('capture-snapshot-btn');
    const toggleCamBtn = document.getElementById('toggle-camera-btn');

    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "environment" }
      });
      
      if (video) {
        video.srcObject = this.cameraStream;
        video.classList.remove('hidden');
      }
      if (placeholder) placeholder.classList.add('hidden');
      if (captureBtn) captureBtn.disabled = false;
      
      if (toggleCamBtn) {
        toggleCamBtn.innerHTML = '<i class="fa-solid fa-power-off"></i> Turn off Camera';
        toggleCamBtn.className = 'btn btn-danger';
      }
      SettingsManager.notify("Webcam activated. Ready for capture.");
    } catch (err) {
      console.error("Camera access failed:", err);
      alert("Unable to access camera. Check browser permissions or try uploading a file instead.");
    }
  },

  stopCamera() {
    const video = document.getElementById('camera-feed');
    const placeholder = document.getElementById('camera-placeholder');
    const captureBtn = document.getElementById('capture-snapshot-btn');
    const toggleCamBtn = document.getElementById('toggle-camera-btn');

    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.cameraStream = null;
    }

    if (video) {
      video.srcObject = null;
      video.classList.add('hidden');
    }
    if (placeholder) placeholder.classList.remove('hidden');
    if (captureBtn) captureBtn.disabled = true;

    if (toggleCamBtn) {
      toggleCamBtn.innerHTML = '<i class="fa-solid fa-power-off"></i> Turn on Camera';
      toggleCamBtn.className = 'btn btn-outline';
    }
  },

  captureSnapshot() {
    const video = document.getElementById('camera-feed');
    if (!this.cameraStream || !video) return;

    // Create virtual canvas to capture frame
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    
    // Draw current video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Extract base64
    const dataUrl = canvas.toDataURL('image/png');
    this.selectedImageBase64 = dataUrl.split(',')[1]; // Exclude mime prefix
    this.selectedMimeType = "image/png";

    // Set preview
    this.showPreview(dataUrl);
    this.stopCamera(); // Turn camera off after capturing
  },

  // 2. Local File Upload Handling
  handleFileSelect(file) {
    if (!file || !file.type.startsWith('image/')) {
      alert("Please select a valid image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      this.selectedImageBase64 = dataUrl.split(',')[1];
      this.selectedMimeType = file.type;
      this.showPreview(dataUrl);
    };
    reader.readAsDataURL(file);
  },

  showPreview(dataUrl) {
    const previewBox = document.getElementById('image-preview-container');
    const previewImg = document.getElementById('preview-image');
    const analyzeBtn = document.getElementById('analyze-image-btn');

    if (previewImg && previewBox) {
      previewImg.src = dataUrl;
      previewBox.classList.remove('hidden');
    }
    if (analyzeBtn) {
      analyzeBtn.disabled = false;
    }
  },

  clearPreview() {
    const previewBox = document.getElementById('image-preview-container');
    const previewImg = document.getElementById('preview-image');
    const analyzeBtn = document.getElementById('analyze-image-btn');

    if (previewImg && previewBox) {
      previewImg.src = '';
      previewBox.classList.add('hidden');
    }
    if (analyzeBtn) {
      analyzeBtn.disabled = true;
    }
    this.selectedImageBase64 = null;
  },

  // 3. Image Analysis (Gemini API or Local fallback)
  async analyzeImage() {
    if (!this.selectedImageBase64) return;

    const status = document.getElementById('vision-status');
    const altBox = document.getElementById('vision-alt-suggest');
    const descBox = document.getElementById('vision-desc-body');
    const speakBtn = document.getElementById('speak-desc-btn');

    if (status) status.classList.remove('hidden');
    if (altBox) altBox.innerText = "Analyzing image content...";
    if (descBox) descBox.innerHTML = "<p class='placeholder-text'>AI is inspecting image details...</p>";
    if (speakBtn) speakBtn.disabled = true;

    const apiKey = SettingsManager.profile.geminiKey;

    if (apiKey) {
      try {
        const response = await this.analyzeWithGemini(this.selectedImageBase64, this.selectedMimeType, apiKey);
        this.displayResults(response);
      } catch (err) {
        console.error("Gemini Vision AI Analysis failed:", err);
        this.runLocalSimulatedAnalysis();
      }
    } else {
      // Offline/No Key Fallback Simulation
      setTimeout(() => {
        this.runLocalSimulatedAnalysis();
      }, 1500);
    }
  },

  async analyzeWithGemini(base64Data, mimeType, apiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const prompt = `You are a visual assistant for blind or visually impaired users. Inspect the image and provide:
1. A concise, clear Alt Text (maximum 120 characters) summarizing the core subject. Format it exactly like: "ALT: [your alt text]"
2. A detailed visual breakdown (colors, subject details, background, text, layout). Format it exactly like: "BREAKDOWN: [your details]"
Be highly descriptive, accurate, and professional.`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data
                }
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}`);
    }

    const data = await response.json();
    const contentText = data.candidates[0].content.parts[0].text;
    
    // Parse response
    let altText = "Accessibility image description.";
    let breakdown = contentText;

    const altMatch = contentText.match(/ALT:\s*(.*?)(?=\n|BREAKDOWN|$)/i);
    const breakMatch = contentText.match(/BREAKDOWN:\s*([\s\S]*?)$/i);

    if (altMatch && altMatch[1]) {
      altText = altMatch[1].trim();
    }
    if (breakMatch && breakMatch[1]) {
      breakdown = breakMatch[1].trim();
    }

    return { alt: altText, breakdown: breakdown };
  },

  // Runs a canvas pixel inspection to simulate actual image understanding
  runLocalSimulatedAnalysis() {
    const previewImg = document.getElementById('preview-image');
    if (!previewImg || !previewImg.src) return;

    // Load image onto canvas to extract colors
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = previewImg.src;

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 100, 100);
      
      const imgData = ctx.getImageData(0, 0, 100, 100).data;
      
      let totalR = 0, totalG = 0, totalB = 0;
      for (let i = 0; i < imgData.length; i += 4) {
        totalR += imgData[i];
        totalG += imgData[i+1];
        totalB += imgData[i+2];
      }
      
      const pixelCount = imgData.length / 4;
      const avgR = Math.round(totalR / pixelCount);
      const avgG = Math.round(totalG / pixelCount);
      const avgB = Math.round(totalB / pixelCount);
      
      // Determine dominant tones
      let colorType = "balanced, neutral tones";
      if (avgR > avgG + 20 && avgR > avgB + 20) {
        colorType = "warm reddish and orange tones";
      } else if (avgG > avgR + 20 && avgG > avgB + 20) {
        colorType = "vibrant green and nature colors";
      } else if (avgB > avgR + 20 && avgB > avgG + 20) {
        colorType = "cool blue and aquatic tones";
      } else if (avgR > 210 && avgG > 210 && avgB > 210) {
        colorType = "bright, high-exposure white highlights";
      } else if (avgR < 50 && avgG < 50 && avgB < 50) {
        colorType = "shadowed, low-lit dark tones";
      }

      const mockAlt = `Image displaying dominant ${colorType}.`;
      const mockBreakdown = `**Offline Analysis Report:**
* **Composition:** Client-side pixel parsing detects a dominant color scheme comprising RGB values roughly equivalent to (${avgR}, ${avgG}, ${avgB}), indicating a scene with **${colorType}**.
* **Visual Context:** The texture contains uniform, smooth elements indicating digital graphics, photographs, or captured snapshots.
* **Important System Note:** To obtain complete generative descriptions, objects identification, and text reading (OCR) for your photos, please enter a valid **Gemini API Key** in the **Settings Profile** tab. The app will then connect to Gemini 2.0 Flash to narrate your pictures!`;

      this.displayResults({ alt: mockAlt, breakdown: mockBreakdown });
    };

    img.onerror = () => {
      // Basic fallback if drawing fails
      this.displayResults({
        alt: "Accessibility image preview uploaded by user.",
        breakdown: `**Canvas Analysis Timeout:**
The file uploaded has been loaded into browser memory.
To perform full visual descriptions, text extraction (OCR), and identify people or items, please add a **Gemini API Key** inside the **Settings Profile** tab.`
      });
    };
  },

  displayResults(result) {
    const status = document.getElementById('vision-status');
    const altBox = document.getElementById('vision-alt-suggest');
    const descBox = document.getElementById('vision-desc-body');
    const speakBtn = document.getElementById('speak-desc-btn');

    if (status) status.classList.add('hidden');
    if (altBox) altBox.innerText = result.alt;
    if (descBox) {
      // Support markdown-like structure for the description body
      descBox.innerHTML = result.breakdown
        .replace(/\n/g, '<br>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)(?=<br>|$)/g, '<li>$1</li>');
    }
    if (speakBtn) speakBtn.disabled = false;

    // Direct announcement for screen reader users
    SettingsManager.notify("AI Description Generated. Press 'Read Description Aloud' to listen.");
  },

  bindUI() {
    // 1. Tab switches for Camera vs Upload
    const subUpload = document.getElementById('subtab-upload-btn');
    const subCamera = document.getElementById('subtab-camera-btn');
    const uploadPane = document.getElementById('vision-upload-pane');
    const cameraPane = document.getElementById('vision-camera-pane');

    if (subUpload && subCamera && uploadPane && cameraPane) {
      subUpload.addEventListener('click', () => {
        subUpload.classList.add('active');
        subCamera.classList.remove('active');
        uploadPane.classList.add('active');
        cameraPane.classList.remove('active');
        subUpload.setAttribute('aria-selected', 'true');
        subCamera.setAttribute('aria-selected', 'false');
        this.stopCamera();
      });

      subCamera.addEventListener('click', () => {
        subCamera.classList.add('active');
        subUpload.classList.remove('active');
        cameraPane.classList.add('active');
        uploadPane.classList.remove('active');
        subCamera.setAttribute('aria-selected', 'true');
        subUpload.setAttribute('aria-selected', 'false');
        this.startCamera();
      });
    }

    // Toggle Camera Power
    const toggleCamBtn = document.getElementById('toggle-camera-btn');
    if (toggleCamBtn) {
      toggleCamBtn.addEventListener('click', () => {
        if (this.cameraStream) {
          this.stopCamera();
        } else {
          this.startCamera();
        }
      });
    }

    // Capture Snapshot
    const captureBtn = document.getElementById('capture-snapshot-btn');
    if (captureBtn) {
      captureBtn.addEventListener('click', () => {
        this.captureSnapshot();
      });
    }

    // Dropzone logic
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('image-file-input');

    if (dropZone && fileInput) {
      dropZone.addEventListener('click', () => fileInput.click());
      
      dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
      });

      dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
      });

      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
          this.handleFileSelect(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
          this.handleFileSelect(e.target.files[0]);
        }
      });
    }

    // Remove preview image
    const removePreviewBtn = document.getElementById('remove-preview-btn');
    if (removePreviewBtn) {
      removePreviewBtn.addEventListener('click', () => {
        this.clearPreview();
      });
    }

    // Analyze Image Trigger
    const analyzeBtn = document.getElementById('analyze-image-btn');
    if (analyzeBtn) {
      analyzeBtn.addEventListener('click', () => {
        this.analyzeImage();
      });
    }

    // Read Description
    const speakDescBtn = document.getElementById('speak-desc-btn');
    if (speakDescBtn) {
      speakDescBtn.addEventListener('click', () => {
        const altText = document.getElementById('vision-alt-suggest').innerText;
        const descText = document.getElementById('vision-desc-body').innerText;
        if (typeof SpeechEngine !== 'undefined') {
          SpeechEngine.speakText(`Alt Text: ${altText}. Full breakdown: ${descText}`);
        }
      });
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  VisionEngine.init();
});
