import torch
from flask import Flask, request, jsonify, send_from_directory, abort
from flask_cors import CORS
from models import Avatar_Generator_Model
from utils import configure_model
from PIL import Image
import io
import os

# -------------------- CONFIG --------------------
ALLOWED_EXTENSIONS = {'jpg', 'jpeg', 'png'}
CONFIG_FILENAME = "config.json"
DOWNLOAD_DIRECTORY = None
MODEL = None

# -------------------- FLASK APP --------------------
app = Flask(__name__)
CORS(app)

# -------------------- HELPERS --------------------
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_latest_weights():
    """Find the latest weights folder with epoch_ prefix"""
    weights_base_path = "weights_trained/"
    if not os.path.exists(weights_base_path):
        print(f"❌ Weights directory not found: {weights_base_path}")
        return None
    
    # Find all epoch folders
    epoch_folders = []
    for item in os.listdir(weights_base_path):
        if item.startswith("epoch_") and os.path.isdir(os.path.join(weights_base_path, item)):
            try:
                epoch_num = int(item.split('_')[1])
                epoch_folders.append((epoch_num, item))
            except (ValueError, IndexError):
                continue
    
    if not epoch_folders:
        print("❌ No epoch folders found in weights_trained/")
        return None
    
    # Sort by epoch number and get the latest
    epoch_folders.sort(reverse=True)
    
    for epoch_num, folder in epoch_folders:
        folder_path = os.path.join(weights_base_path, folder)
        
        if not folder_path.endswith(os.sep):
            folder_path += os.sep
            
        # Check if all required weight files exist
        required_files = ['e1.pth', 'e_shared.pth', 'e2.pth', 'd_shared.pth', 'd2.pth', 'd1.pth', 
                         'denoiser.pth', 'disc1.pth', 'c_dann.pth', 'disc2.pth']
        
        all_files_exist = True
        missing_files = []
        for file in required_files:
            file_path = folder_path + file
            if not os.path.exists(file_path):
                all_files_exist = False
                missing_files.append(file)
        
        if all_files_exist:
            print(f"✅ Found valid weights: {folder} (epoch {epoch_num})")
            return folder_path
        else:
            print(f"⚠️  {folder} is missing files: {missing_files}")
    
    print("❌ No complete weight sets found in any epoch folder")
    return None

def face_to_cartoon(doc_name, face_bytes):
    if MODEL is None:
        raise RuntimeError("MODEL is not loaded with weights.")
        
    extension = doc_name.split('.')[-1].lower()
    img = Image.open(io.BytesIO(face_bytes))

    if not os.path.exists(DOWNLOAD_DIRECTORY):
        os.makedirs(DOWNLOAD_DIRECTORY)

    format_image = "PNG" if extension == "png" else "JPEG"
    filename_face = f"{doc_name}"
    path_face = os.path.join(DOWNLOAD_DIRECTORY, filename_face)
    img.save(path_face, format=format_image, quality=80, optimize=True, progressive=True)

    filename_cartoon = f"{doc_name.split('.')[0]}_cartoon.jpg"
    path_cartoon = os.path.join(DOWNLOAD_DIRECTORY, filename_cartoon)
    
    MODEL.generate(path_face, path_cartoon)
    return filename_cartoon

# -------------------- ROUTES --------------------
@app.route('/send_image', methods=['POST'])
def upload_file():
    if 'face_image' not in request.files:
        return jsonify({'message': 'No file part in the request'}), 400

    file = request.files['face_image']
    if file and allowed_file(file.filename):
        try:
            filename_cartoon = face_to_cartoon(file.filename, file.read())
            return jsonify({'message': 'File successfully processed', 'filename_cartoon': filename_cartoon}), 201
        except Exception as e:
            return jsonify({'message': str(e)}), 500
    else:
        return jsonify({'message': f'File type not allowed: {file.filename}'}), 400

@app.route('/predict', methods=['POST'])
def predict():
    filename = request.form.get('filename_cartoon')
    try:
        return send_from_directory(DOWNLOAD_DIRECTORY, filename=filename, as_attachment=True)
    except FileNotFoundError:
        abort(404)

@app.route('/data/<filename>')
def serve_image(filename):
    try:
        return send_from_directory(DOWNLOAD_DIRECTORY, filename)
    except FileNotFoundError:
        abort(404)

@app.route('/reload_weights', methods=['POST'])
def reload_weights():
    """Reload the model with the latest available weights"""
    global MODEL
    try:
        weights_path = get_latest_weights()
        if weights_path:
            MODEL.load_weights(weights_path)
            return jsonify({'message': f'Model reloaded with weights from {os.path.basename(weights_path.rstrip(os.sep))}'}), 200
        else:
            return jsonify({'message': 'No valid weights found to reload'}), 404
    except Exception as e:
        return jsonify({'message': f'Error reloading weights: {str(e)}'}), 500

@app.route('/available_weights')
def available_weights():
    """List all available weight folders"""
    weights_base_path = "weights_trained/"
    if not os.path.exists(weights_base_path):
        return jsonify({'message': 'Weights directory not found'}), 404
    
    epoch_folders = []
    for item in os.listdir(weights_base_path):
        if item.startswith("epoch_") and os.path.isdir(os.path.join(weights_base_path, item)):
            try:
                epoch_num = int(item.split('_')[1])
                folder_path = os.path.join(weights_base_path, item)
                
                # Check which files exist
                required_files = ['e1.pth', 'e_shared.pth', 'e2.pth', 'd_shared.pth', 'd2.pth', 'd1.pth', 
                                 'denoiser.pth', 'disc1.pth', 'c_dann.pth', 'disc2.pth']
                existing_files = []
                missing_files = []
                
                for file in required_files:
                    if os.path.exists(os.path.join(folder_path, file)):
                        existing_files.append(file)
                    else:
                        missing_files.append(file)
                
                epoch_folders.append({
                    'epoch': epoch_num,
                    'folder': item,
                    'path': folder_path,
                    'complete': len(missing_files) == 0,
                    'existing_files': len(existing_files),
                    'total_files': len(required_files)
                })
            except (ValueError, IndexError):
                continue
    
    epoch_folders.sort(key=lambda x: x['epoch'], reverse=True)
    return jsonify({'available_weights': epoch_folders})

# -------------------- MAIN --------------------
@app.route('/')
def home():
    return '''
    <!DOCTYPE html>
    <html>
    <head>
        <title>Avatar Generator</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            form { margin: 20px 0; }
            input[type="file"] { margin: 10px 0; }
            input[type="submit"], button { 
                padding: 10px 20px; 
                background: #007bff; 
                color: white; 
                border: none; 
                border-radius: 4px; 
                cursor: pointer; 
                font-size: 16px;
                margin: 5px;
            }
            button.secondary {
                background: #6c757d;
            }
            .images-container { 
                display: flex; 
                gap: 20px; 
                margin: 20px 0; 
            }
            .image-box { 
                text-align: center; 
                border: 1px solid #ddd; 
                padding: 10px; 
                border-radius: 8px;
            }
            .image-box img { 
                max-width: 300px; 
                max-height: 300px; 
            }
            .hidden { 
                display: none; 
            }
            .loading {
                color: #007bff;
                font-weight: bold;
            }
            .status {
                padding: 10px;
                background: #f8f9fa;
                border-radius: 4px;
                margin: 10px 0;
            }
            .controls {
                margin: 20px 0;
                padding: 15px;
                background: #f8f9fa;
                border-radius: 8px;
            }
            .complete { color: #28a745; }
            .incomplete { color: #dc3545; }
        </style>
    </head>
    <body>
        <h1>🎨 Avatar Image Generator</h1>
        <p>Upload a face image to convert it to cartoon!</p>
        
        <div class="controls">
            <h3>Model Controls</h3>
            <div class="status" id="modelStatus">
                Loading model status...
            </div>
            <button onclick="reloadWeights()" class="secondary">🔄 Reload Latest Weights</button>
            <button onclick="showAvailableWeights()" class="secondary">📁 Show Available Weights</button>
        </div>

        <form id="uploadForm" action="/send_image" method="post" enctype="multipart/form-data">
            <input type="file" name="face_image" accept="image/jpeg,image/png" required id="fileInput">
            <br><br>
            <input type="submit" value="Convert to Cartoon" id="submitBtn">
        </form>

        <div id="loading" class="hidden loading">
            ⏳ Processing image... This may take a few seconds.
        </div>

        <div id="results" class="hidden">
            <h2>Results:</h2>
            <div class="images-container">
                <div class="image-box">
                    <h3>Original Image</h3>
                    <img id="originalImage" src="" alt="Original">
                </div>
                <div class="image-box">
                    <h3>Cartoon Version</h3>
                    <img id="cartoonImage" src="" alt="Cartoon">
                </div>
            </div>
            <button onclick="resetForm()">Convert Another Image</button>
        </div>

        <div id="weightsList" class="hidden">
            <h3>Available Weight Files:</h3>
            <ul id="weightsListItems"></ul>
            <button onclick="hideWeightsList()">Close</button>
        </div>

        <script>
            const form = document.getElementById('uploadForm');
            const fileInput = document.getElementById('fileInput');
            const submitBtn = document.getElementById('submitBtn');
            const loading = document.getElementById('loading');
            const results = document.getElementById('results');
            const originalImage = document.getElementById('originalImage');
            const cartoonImage = document.getElementById('cartoonImage');
            const modelStatus = document.getElementById('modelStatus');
            const weightsList = document.getElementById('weightsList');
            const weightsListItems = document.getElementById('weightsListItems');

            // Load model status on page load
            window.addEventListener('load', loadModelStatus);

            async function loadModelStatus() {
                try {
                    const response = await fetch('/available_weights');
                    const data = await response.json();
                    if (response.ok && data.available_weights && data.available_weights.length > 0) {
                        const latest = data.available_weights[0];
                        const statusClass = latest.complete ? 'complete' : 'incomplete';
                        modelStatus.innerHTML = `
                            <span class="${statusClass}">
                                ${latest.complete ? '✅' : '⚠️'} 
                                Using: <strong>${latest.folder}</strong> 
                                (Epoch ${latest.epoch}) - 
                                ${latest.existing_files}/${latest.total_files} files
                                ${latest.complete ? '' : ' - INCOMPLETE'}
                            </span>
                        `;
                    } else {
                        modelStatus.innerHTML = '❌ No weights found';
                    }
                } catch (error) {
                    modelStatus.innerHTML = '❌ Error loading model status';
                }
            }

            async function reloadWeights() {
                try {
                    const response = await fetch('/reload_weights', {method: 'POST'});
                    const data = await response.json();
                    if (response.ok) {
                        alert('✅ ' + data.message);
                        loadModelStatus();
                    } else {
                        alert('❌ ' + data.message);
                    }
                } catch (error) {
                    alert('❌ Error reloading weights: ' + error.message);
                }
            }

            async function showAvailableWeights() {
                try {
                    const response = await fetch('/available_weights');
                    const data = await response.json();
                    if (response.ok && data.available_weights) {
                        weightsListItems.innerHTML = '';
                        data.available_weights.forEach(weight => {
                            const li = document.createElement('li');
                            const status = weight.complete ? '✅' : '⚠️';
                            li.innerHTML = `
                                <strong>${weight.folder}</strong> 
                                (Epoch ${weight.epoch}) - 
                                ${weight.existing_files}/${weight.total_files} files
                                ${weight.complete ? '' : ' - INCOMPLETE'}
                            `;
                            weightsListItems.appendChild(li);
                        });
                        weightsList.classList.remove('hidden');
                    } else {
                        alert('No weights available');
                    }
                } catch (error) {
                    alert('Error loading weights list: ' + error.message);
                }
            }

            function hideWeightsList() {
                weightsList.classList.add('hidden');
            }

            // Show original image when file is selected
            fileInput.addEventListener('change', function(e) {
                if (this.files && this.files[0]) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        originalImage.src = e.target.result;
                    }
                    reader.readAsDataURL(this.files[0]);
                }
            });

            form.addEventListener('submit', async function(e) {
                e.preventDefault();
                
                // Show loading
                loading.classList.remove('hidden');
                submitBtn.disabled = true;
                
                try {
                    const formData = new FormData(form);
                    const response = await fetch('/send_image', {
                        method: 'POST',
                        body: formData
                    });
                    
                    const data = await response.json();
                    
                    if (response.ok) {
                        // Show cartoon image
                        cartoonImage.src = '/data/' + data.filename_cartoon + '?t=' + new Date().getTime();
                        
                        // Show results
                        loading.classList.add('hidden');
                        results.classList.remove('hidden');
                    } else {
                        alert('Error: ' + data.message);
                        loading.classList.add('hidden');
                    }
                } catch (error) {
                    alert('Error: ' + error.message);
                    loading.classList.add('hidden');
                }
                
                submitBtn.disabled = false;
            });

            function resetForm() {
                form.reset();
                results.classList.add('hidden');
                originalImage.src = '';
                cartoonImage.src = '';
            }
        </script>
    </body>
    </html>
    '''

if __name__ == "__main__":
    use_wandb = False
    config = configure_model(CONFIG_FILENAME, use_wandb=use_wandb)
    DOWNLOAD_DIRECTORY = config.download_directory

    MODEL = Avatar_Generator_Model(config, use_wandb=use_wandb)

    # Load the latest available weights automatically
    weights_path = get_latest_weights()
    if weights_path:
        print(f"✅ Loading trained weights from: {weights_path}")
        try:
            MODEL.load_weights(weights_path)
            print("Model loaded successfully! Ready for testing.")
        except Exception as e:
            print(f"❌ Error loading weights: {e}")
            print("Trying to find alternative weights...")
            
            # Try epoch_25 as fallback
            epoch_25_path = "weights_trained/epoch_25/"
            if os.path.exists(epoch_25_path):
                print(f"🔄 Trying fallback: {epoch_25_path}")
                MODEL.load_weights(epoch_25_path)
                print("Model loaded with epoch_25 weights.")
            else:
                print("❌ No valid weights found. Please train the model first.")
                exit(1)
    else:
        print("❌ No valid weights found. Please train the model first.")
        exit(1)

    print("Server running at http://0.0.0.0:9999")
    print("Upload a face image to test cartoon generation!")
    print("You can reload weights without restarting the server using the web interface.")
    app.run(host="0.0.0.0", port=9999, debug=True)