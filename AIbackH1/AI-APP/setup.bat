@echo off
echo ===============================
echo Setting up Multi-User Voice Assistant 
echo IMPORTANT : PYTHON VERSION MUST BE 3.10
echo U MUST ENABLE DEVELOPER MODE IN WINDOWS 
echo ===============================
echo.
python -m venv venv
call venv\Scripts\activate
REM Upgrade pip first
python -m pip install --upgrade pip

REM Install core Python packages
python -m pip install numpy==1.23.5
python -m pip install sounddevice
python -m pip install scipy==1.11.1
python -m pip install openai-whisper
python -m pip install groq
python -m pip install speechbrain==0.5.13
REM Install torch and torchaudio with official PyTorch CPU wheels for Windows
python -m pip install torch==2.2.0 torchaudio==2.2.0 --index-url https://download.pytorch.org/whl/cpu
python -m pip install soundfile
python -m pip install huggingface_hub==0.14.1
echo python -c "import torchaudio; torchaudio.set_audio_backend('soundfile')" > fix_backend.py
python fix_backend.py
del fix_backend.py

REM Create voices folder if it doesn't exist
if not exist voices (
    mkdir voices
    echo ✅ Created 'voices' folder for reference audio
)

echo.
echo ✅ Setup complete!
echo You can now run your assistant using:
echo python conversation.py
echo if the api key isnt working anymore , get a new one from : https://console.groq.com/keys
pause
