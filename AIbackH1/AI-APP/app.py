from flask import Flask, request, jsonify
from flask_cors import CORS  
from scipy.io.wavfile import write
from speechbrain.pretrained import SpeakerRecognition
import whisper
from groq import Groq
import uuid
import os
from pydub import AudioSegment
import io
from pydub import AudioSegment
from flask import send_from_directory

ffmpeg_path = os.path.join(os.path.dirname(__file__), "ffmpeg")
os.environ["PATH"] = ffmpeg_path + os.pathsep + os.environ["PATH"]

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# Load models

fs = 16000
model = whisper.load_model("base")
def convert_to_wav(input_bytes: bytes, target_sample_rate: int = 16000) -> bytes:
 
    # Load audio from memory (bytes)
    audio = AudioSegment.from_file(io.BytesIO(input_bytes))

    # Convert to desired format
    audio = audio.set_frame_rate(target_sample_rate)
    audio = audio.set_channels(1)         
    audio = audio.set_sample_width(2)     

    # Export to WAV in memory
    wav_buffer = io.BytesIO()
    audio.export(wav_buffer, format="wav")

    return wav_buffer.getvalue()

verification = SpeakerRecognition.from_hparams(
    source="speechbrain/spkrec-ecapa-voxceleb",
    savedir="pretrained_models/spkrec"
)

client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

VOICE_FOLDER = "voices/"
os.makedirs(VOICE_FOLDER, exist_ok=True)
IMAGE_FOLDER = "cartoonimages/"
os.makedirs(IMAGE_FOLDER, exist_ok=True)

# -----------------------------
# Speaker identification
# -----------------------------
def identify_speaker(audio_file):
    best_speaker = None
    best_score = 0.0

    for file in os.listdir(VOICE_FOLDER):
        if file.endswith(".wav"):
            ref = os.path.join(VOICE_FOLDER, file)
            score, prediction = verification.verify_files(ref, audio_file)

            if score > best_score:
                best_score = score
                best_speaker = file.replace(".wav", "")

    if best_score < 0.25:
        return None, best_score

    return best_speaker, float(best_score)


# ======================================================
# 1️⃣ REGISTER VOICEPRINT (REST API)
# ======================================================
@app.route("/api/register_voice", methods=["POST"])
def register_voice():
    # VALIDATION
    if "name" not in request.form:
        return jsonify({"error": "Name is required"}), 400
    if "audio" not in request.files:
        return jsonify({"error": "Audio file is required"}), 400
    if "photo" not in request.files:
        return jsonify({"error": "Photo file is required"}), 400

    name = request.form["name"].strip().lower()

    audio_file = request.files["audio"]
    photo_file = request.files["photo"]

    if audio_file.filename == "":
        return jsonify({"error": "Audio file is empty"}), 400
    if photo_file.filename == "":
        return jsonify({"error": "Photo file is empty"}), 400

    # FILE SAVE PATHS
    audio_path = os.path.join(VOICE_FOLDER, f"{name}.wav")
    photo_path = os.path.join(IMAGE_FOLDER, f"{name}.png")  # or .jpg
    
    # SAVE THE FILES
    audio_file.save(audio_path)
    photo_file.save(photo_path)
    
    return jsonify({
        "status": "ok",
        "message": "Voiceprint + photo saved",
        "audio_file": audio_path,
        "photo_file": photo_path
    })

# ======================================================
# 2️⃣ TALK (accepts voice OR text)
# ======================================================
@app.route("/api/talk", methods=["POST"])
def talk():

    # -----------------------------------
    # 🅰️ CASE 1: AUDIO PROVIDED
    # -----------------------------------
    if "audio" in request.files:
        audio_file = request.files["audio"]
        
        temp_file = f"temp/temp_{uuid.uuid4()}.wav"
        audio_file.save(temp_file)

        # Identify speaker
        speaker, score = identify_speaker(temp_file)
        print("done")
        if not speaker:
            os.remove(temp_file)
            return jsonify({
                "speaker": None,
                "text": "",
                "reply": "Unknown speaker"
            })

        # Transcription
        result = model.transcribe(temp_file)
        text = result["text"]
        
        # Chat reply
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": f"You are talking to {speaker}."},
                {"role": "user", "content": text}
            ]
        )
        reply = response.choices[0].message.content
       
        os.remove(temp_file)

        return jsonify({
            "mode": "voice",
            "speaker": speaker,
            "text": text,
            "reply": reply
        })

    # -----------------------------------
    # 🅱️ CASE 2: TEXT PROVIDED
    # -----------------------------------
    data = request.get_json() or request.form

    if not data or "text" not in data:
        return jsonify({"error": "Either audio or text is required"}), 400

    user_text = data["text"]

    # Generic reply (no speaker identification possible)
    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "user", "content": user_text}
        ]
    )
    reply = response.choices[0].message.content

    return jsonify({
        "mode": "text",
        "speaker": None,
        "text": user_text,
        "reply": reply
        
    })
@app.route("/api/identify_speaker", methods=["POST"])
def api_identify_speaker():
    print("Received request for speaker identification")

    # Check if audio file exists
    if "audio" not in request.files:
        return jsonify({"error": "No audio file provided"}), 400

    audio_file = request.files["audio"]

    # Save temporarily
    temp_path = "tempoo/temp_identify.wav"
    audio_file.save(temp_path)

    # Call your speaker identification function
    speaker, score = identify_speaker(temp_path)

    # Remove temp file
    if os.path.exists(temp_path):
        os.remove(temp_path)

    print(f"Identified speaker: {speaker} with score: {score}")

    # If no speaker was found
    if speaker is None:
        return jsonify({
            "speaker": None,
            "score": score,
            "status": "unknown",
            "photo": None
        })
    
    png_path = os.path.join(IMAGE_FOLDER, f"{speaker}.png")
    jpg_path = os.path.join(IMAGE_FOLDER, f"{speaker}.jpg")

    if os.path.exists(png_path):
        photo_url = f"/images/{speaker}.png"
    elif os.path.exists(jpg_path):
        photo_url = f"/images/{speaker}.jpg"
    else:
        photo_url = None  

    return jsonify({
        "speaker": speaker,
        "score": score,
        "status": "identified",
        "photo": photo_url
    })
@app.route('/cartoonimages/<path:filename>')
def serve_images(filename):
    return send_from_directory(IMAGE_FOLDER, filename)
# -----------------------------
if __name__ == "__main__":
  app.run(host="127.0.0.1", port=5001, debug=True)
