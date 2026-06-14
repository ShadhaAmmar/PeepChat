# find_bad_images.py
import os
from PIL import Image
import glob

def check_images_in_folder(folder_path, folder_name):
    print(f"\n🔍 Checking {folder_name}: {folder_path}")
    
    if not os.path.exists(folder_path):
        print(f"❌ Folder doesn't exist: {folder_path}")
        return []
    
    bad_files = []
    image_count = 0
    
    # Check all common image formats
    for ext in ['*.jpg', '*.jpeg', '*.png', '*.bmp', '*.tiff']:
        pattern = os.path.join(folder_path, '**', ext)
        for filepath in glob.glob(pattern, recursive=True):
            image_count += 1
            try:
                with Image.open(filepath) as img:
                    img.verify()  # Verify it's a valid image
                # If we get here, the image is good
            except Exception as e:
                print(f"❌ CORRUPTED: {filepath}")
                print(f"   Error: {e}")
                bad_files.append(filepath)
    
    print(f"✅ Checked {image_count} images in {folder_name}")
    return bad_files

print("=" * 60)
print("FINDING CORRUPTED IMAGES")
print("=" * 60)

# Check both datasets from your config
bad_files = []

# Face dataset
bad_files += check_images_in_folder(
    "datasets/face_datasets/CelebA-Spoof-master/", 
    "Face Dataset"
)

# Cartoon dataset  
bad_files += check_images_in_folder(
    "datasets/cartoon_datasets/cartoonset100k_limited/",
    "Cartoon Dataset"
)

print("\n" + "=" * 60)
print("SUMMARY:")
print("=" * 60)

if bad_files:
    print(f"🚨 Found {len(bad_files)} corrupted images:")
    for i, bad_file in enumerate(bad_files, 1):
        print(f"  {i}. {bad_file}")
    
    print(f"\n💡 To delete all corrupted images, run:")
    print("import os")
    for bad_file in bad_files:
        print(f"os.remove(r'{bad_file}')")
else:
    print("✅ No corrupted images found!")

print(f"\n📁 Current directory: {os.getcwd()}")