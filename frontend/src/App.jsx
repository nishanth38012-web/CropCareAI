
import { useState } from "react";
import "./App.css";

const languages = {
  en: {
    title: "CropCare AI",
    subtitle: "Smart Crop Disease Assistant",
    crop: "Select Crop",
    symptoms: "Describe crop symptoms",
    analyze: "Analyze Symptoms",
    voice: "Speak Symptoms",
    result: "Analysis Result",
    treatment: "Management",
    prevention: "Prevention",
    disclaimer:
      "Preliminary educational result only. Consult an agricultural expert before applying pesticides.",
  },
  te: {
    title: "CropCare AI",
    subtitle: "రైతుల కోసం పంట ఆరోగ్య సహాయకుడు",
    crop: "పంటను ఎంచుకోండి",
    symptoms: "పంట లక్షణాలను వివరించండి",
    analyze: "విశ్లేషించండి",
    voice: "మాట్లాడండి",
    result: "విశ్లేషణ ఫలితం",
    treatment: "నిర్వహణ",
    prevention: "నివారణ",
    disclaimer:
      "ఇది ప్రాథమిక సమాచారం మాత్రమే. పురుగుమందులు వాడే ముందు వ్యవసాయ నిపుణుడిని సంప్రదించండి.",
  },
  hi: {
    title: "CropCare AI",
    subtitle: "स्मार्ट फसल रोग सहायक",
    crop: "फसल चुनें",
    symptoms: "फसल के लक्षण बताएं",
    analyze: "विश्लेषण करें",
    voice: "बोलें",
    result: "विश्लेषण परिणाम",
    treatment: "प्रबंधन",
    prevention: "रोकथाम",
    disclaimer:
      "यह केवल प्रारंभिक जानकारी है। कीटनाशक इस्तेमाल करने से पहले कृषि विशेषज्ञ से सलाह लें।",
  },
  ta: {
    title: "CropCare AI",
    subtitle: "பயிர் நோய் உதவியாளர்",
    crop: "பயிரைத் தேர்ந்தெடுக்கவும்",
    symptoms: "பயிர் அறிகுறிகளை விவரிக்கவும்",
    analyze: "பகுப்பாய்வு செய்",
    voice: "பேசுங்கள்",
    result: "பகுப்பாய்வு முடிவு",
    treatment: "மேலாண்மை",
    prevention: "தடுப்பு",
    disclaimer:
      "இது ஆரம்பகட்ட தகவல் மட்டுமே. பூச்சிக்கொல்லி பயன்படுத்துவதற்கு முன் வேளாண் நிபுணரை அணுகவும்.",
  },
  kn: {
    title: "CropCare AI",
    subtitle: "ಸ್ಮಾರ್ಟ್ ಬೆಳೆ ರೋಗ ಸಹಾಯಕ",
    crop: "ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ",
    symptoms: "ಬೆಳೆ ಲಕ್ಷಣಗಳನ್ನು ವಿವರಿಸಿ",
    analyze: "ವಿಶ್ಲೇಷಿಸಿ",
    voice: "ಮಾತನಾಡಿ",
    result: "ವಿಶ್ಲೇಷಣೆ ಫಲಿತಾಂಶ",
    treatment: "ನಿರ್ವಹಣೆ",
    prevention: "ತಡೆಗಟ್ಟುವಿಕೆ",
    disclaimer:
      "ಇದು ಪ್ರಾಥಮಿಕ ಮಾಹಿತಿ ಮಾತ್ರ. ಕೀಟನಾಶಕ ಬಳಸುವ ಮೊದಲು ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.",
  },
};

function App() {
  const [language, setLanguage] = useState("en");
  const [crop, setCrop] = useState("tomato");
  const [symptoms, setSymptoms] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const t = languages[language];

  async function analyze() {
    if (!symptoms.trim()) {
      setError("Please enter crop symptoms first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/diagnose",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ crop, symptoms, language }),
        }
      );

      if (!response.ok) {
        throw new Error("Backend connection failed");
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError("Unable to connect. Please start the backend server.");
    } finally {
      setLoading(false);
    }
  }

  async function voiceInput() {
    if (!window.isSecureContext) {
      setError("Voice input requires localhost or HTTPS.");
      return;
    }

    if (
      window.cropRecorder &&
      window.cropRecorder.state === "recording"
    ) {
      window.cropRecorder.stop();
      return;
    }

    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone is not supported in this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      const recorder = new MediaRecorder(stream);
      const chunks = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        window.cropRecorder = null;

        try {
          setError("Processing voice...");

          const audioBlob = new Blob(chunks, {
            type: recorder.mimeType || "audio/webm",
          });

          const formData = new FormData();
          formData.append("audio", audioBlob, "recording.webm");
          formData.append("language", language);

          const response = await fetch(
            "http://127.0.0.1:8000/api/transcribe",
            {
              method: "POST",
              body: formData,
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Transcription failed");
          }

          setSymptoms(data.text || "");
          setError("");
        } catch (err) {
          setError(err.message || "Voice processing failed.");
        }
      };

      window.cropRecorder = recorder;
      recorder.start();

      setError("Recording... Click voice button again to stop.");
    } catch (err) {
      setError("Microphone access failed: " + err.message);
    }
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      setError("Speech output is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = {
      en: "en-IN",
      te: "te-IN",
      hi: "hi-IN",
      ta: "ta-IN",
      kn: "kn-IN",
    }[language];

    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="app">
      <nav className="navbar">
        <div className="brand">
          <span className="brand-icon">🌱</span> CropCare <b>AI</b>
        </div>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          aria-label="Language"
        >
          <option value="en">English</option>
          <option value="te">తెలుగు</option>
          <option value="hi">हिन्दी</option>
          <option value="ta">தமிழ்</option>
          <option value="kn">ಕನ್ನಡ</option>
        </select>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-tag">
            🌾 SMART AGRICULTURE • AI ASSISTANT
          </div>

          <h1>
            {t.title}
            <br />
            <span>Grow Healthy. Grow Smart.</span>
          </h1>

          <p>
            {t.subtitle}. Understand crop symptoms and explore
            responsible management guidance in your language.
          </p>

          <div className="hero-stats">
            <div>
              <strong>05</strong>
              <small>Languages</small>
            </div>
            <div>
              <strong>03</strong>
              <small>Crop Types</small>
            </div>
            <div>
              <strong>24/7</strong>
              <small>Access</small>
            </div>
          </div>
        </section>

        <section className="workspace">
          <div className="section-heading">
            <span className="eyebrow">CROP HEALTH CHECK</span>
            <h2>Let's understand your crop</h2>
            <p>Enter the crop and describe the visible symptoms.</p>
          </div>

          <div className="form-card">
            <label>{t.crop}</label>

            <select
              className="crop-select"
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
            >
              <option value="tomato">🍅 Tomato</option>
              <option value="potato">🥔 Potato</option>
              <option value="cotton">🌿 Cotton</option>
            </select>

            <label>{t.symptoms}</label>

            <textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Example: Brown spots on leaves and yellowing..."
              rows="5"
            />

            <div className="form-actions">
              <button className="voice-btn" onClick={voiceInput}>
                🎙️ {t.voice}
              </button>

              <button
                className="analyze-btn"
                onClick={analyze}
                disabled={loading}
              >
                {loading ? "Analyzing..." : `✦ ${t.analyze}`}
              </button>
            </div>

            {error && <p className="error">{error}</p>}
          </div>

          {result && (
            <section className="result-card">
              <span className="eyebrow">{t.result}</span>

              {result.identified ? (
                <>
                  <h2>🔎 {result.disease}</h2>
                  <p className="result-type">{result.result_type}</p>
                  <p>{result.symptoms}</p>

                  <div className="advice-grid">
                    <div>
                      <h3>🌿 {t.treatment}</h3>
                      <p>{result.treatment}</p>
                    </div>

                    <div>
                      <h3>🛡️ {t.prevention}</h3>
                      <p>{result.prevention}</p>
                    </div>
                  </div>

                  <button
                    className="voice-btn"
                    onClick={() =>
                      speak(
                        `${result.disease}. ${result.treatment}. ${result.prevention}`
                      )
                    }
                  >
                    🔊 Read result aloud
                  </button>
                </>
              ) : (
                <p>{result.message || "No close match found."}</p>
              )}

              <p className="disclaimer">
                ⚠️ {result.disclaimer || t.disclaimer}
              </p>
            </section>
          )}
        </section>

        <section className="features">
          <div>
            <span>🌍</span>
            <h3>Local Languages</h3>
            <p>Five language interface options.</p>
          </div>

          <div>
            <span>🎙️</span>
            <h3>Voice Interaction</h3>
            <p>Voice recording and speech output prototype.</p>
          </div>

          <div>
            <span>🌱</span>
            <h3>Crop Guidance</h3>
            <p>Preliminary symptom matching and prevention tips.</p>
          </div>
        </section>
      </main>

      <footer>
        © 2026 CropCare AI · Built for smarter, responsible farming
      </footer>
    </div>
  );
}

export default App;
