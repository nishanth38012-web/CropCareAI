import os
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

app = FastAPI(title="CropCare AI")
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DISEASES = {
    "tomato": [
        {
            "name": "Early Blight",
            "keywords": ["brown spots", "yellow leaves", "dark rings"],
            "symptoms": "Brown circular spots, often with ring-like patterns, on older leaves.",
            "treatment": "Remove severely affected leaves, avoid wetting foliage, and seek local agricultural guidance for suitable treatment.",
            "prevention": "Use healthy seedlings, rotate crops, maintain spacing and remove infected plant debris."
        },
        {
            "name": "Late Blight",
            "keywords": ["water soaked", "dark patches", "white growth"],
            "symptoms": "Water-soaked patches that become dark; pale growth may appear under humid conditions.",
            "treatment": "Get prompt confirmation from an agricultural expert. Remove affected plant material safely.",
            "prevention": "Use healthy planting material, improve air circulation and monitor crops during wet weather."
        },
        {
            "name": "Leaf Curl",
            "keywords": ["curled leaves", "yellow leaves", "stunted growth"],
            "symptoms": "Leaves curl, may turn yellow, and plant growth may be reduced.",
            "treatment": "Check for whiteflies and consult an agricultural officer to confirm the cause.",
            "prevention": "Use healthy seedlings and monitor for insect vectors."
        }
    ],
    "potato": [
        {
            "name": "Early Blight",
            "keywords": ["brown spots", "dark rings", "yellow leaves"],
            "symptoms": "Brown leaf spots with concentric rings, usually beginning on older leaves.",
            "treatment": "Remove affected foliage where appropriate and seek locally approved management advice.",
            "prevention": "Rotate crops, use healthy seed tubers and remove infected plant debris."
        },
        {
            "name": "Late Blight",
            "keywords": ["water soaked", "dark patches", "white growth"],
            "symptoms": "Dark water-soaked leaf lesions that can spread rapidly in humid weather.",
            "treatment": "Seek expert confirmation and locally approved management guidance.",
            "prevention": "Use healthy seed tubers, maintain field drainage and monitor during wet weather."
        }
    ],
    "cotton": [
        {
            "name": "Bacterial Blight",
            "keywords": ["angular spots", "water soaked", "black veins"],
            "symptoms": "Angular water-soaked leaf spots and darkened veins may occur.",
            "treatment": "Consult an agricultural expert for confirmation and locally appropriate management.",
            "prevention": "Use healthy certified seeds, remove infected crop residues and maintain field hygiene."
        },
        {
            "name": "Leaf Curl",
            "keywords": ["curled leaves", "yellow leaves", "stunted growth"],
            "symptoms": "Upward curling, thickened veins and reduced plant growth may be observed.",
            "treatment": "Check for whitefly infestation and obtain expert confirmation.",
            "prevention": "Monitor insect vectors, use recommended varieties and follow local agricultural advice."
        }
    ]
}

class DiagnosisRequest(BaseModel):
    crop: str
    symptoms: str
    language: str = "en"

@app.get("/")
def home():
    return {"project": "CropCare AI", "status": "Running"}

@app.get("/api/crops")
def get_crops():
    return {"crops": list(DISEASES.keys())}

@app.post("/api/diagnose")
def diagnose(data: DiagnosisRequest):
    crop = data.crop.lower().strip()
    symptoms = data.symptoms.lower()

    if crop not in DISEASES:
        return {"success": False, "message": "Crop not supported."}

    matches = []
    for disease in DISEASES[crop]:
        score = sum(1 for keyword in disease["keywords"] if keyword in symptoms)
        if score > 0:
            matches.append((score, disease))

    if not matches:
        return {
            "success": True,
            "identified": False,
            "message": "No close match found in the current demonstration database.",
            "recommendations": [
                "Record clear photographs of affected leaves.",
                "Check whether symptoms are spreading.",
                "Consult a local agricultural officer or KVK."
            ]
        }

    matches.sort(key=lambda item: item[0], reverse=True)
    disease = matches[0][1]

    return {
        "success": True,
        "identified": True,
        "result_type": "Possible disease based on symptom matching",
        "disease": disease["name"],
        "symptoms": disease["symptoms"],
        "treatment": disease["treatment"],
        "prevention": disease["prevention"],
        "disclaimer": "This is a preliminary educational result, not a confirmed diagnosis. Consult an agricultural expert before applying pesticides."
    }
@app.post("/api/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("en")
):
    api_key = os.getenv("OPENAI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OpenAI API key not configured."
        )

    try:
        audio_bytes = await audio.read()

        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="No audio received."
            )

        client = OpenAI(api_key=api_key)

        language_codes = {
            "en": "en",
            "te": "te",
            "hi": "hi",
            "ta": "ta",
            "kn": "kn"
        }

        result = client.audio.transcriptions.create(
            model="whisper-1",
            file=(
                audio.filename or "recording.webm",
                audio_bytes,
                audio.content_type or "audio/webm"
            ),
            language=language_codes.get(language, "en")
        )

        return {
            "success": True,
            "text": result.text
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Transcription failed: {str(e)}"
        )