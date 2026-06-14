# fix_model_loading.py
import os
import torch

def fix_model_loading():
    # Check what's actually in the weights directory
    weights_dir = "weights"
    print("Files in weights directory:")
    for file in os.listdir(weights_dir):
        print(f"  - {file}")
    
    # Test loading one file directly
    test_file = os.path.join(weights_dir, "e1.pth")
    print(f"\nTrying to load: {test_file}")
    
    if os.path.exists(test_file):
        try:
            # Try to load the file with torch
            model_data = torch.load(test_file, map_location='cpu')
            print("SUCCESS: File loaded with torch!")
            print(f"File type: {type(model_data)}")
            if isinstance(model_data, dict):
                print(f"File keys: {list(model_data.keys())}")
            else:
                print("File is not a dictionary - might be a model state dict")
        except Exception as e:
            print(f"ERROR loading with torch: {e}")
    else:
        print("File doesn't exist!")

if __name__ == "__main__":
    fix_model_loading()