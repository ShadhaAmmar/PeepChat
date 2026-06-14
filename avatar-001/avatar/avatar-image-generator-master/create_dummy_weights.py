import torch
import os

# Make sure the weights folder exists
os.makedirs("weights", exist_ok=True)

# List of all required weight files
files = [
    "c_dann.pth",
    "d1.pth",
    "d2.pth",
    "denoiser.pth",
    "disc1.pth",
    "d_shared.pth",
    "e1.pth",
    "e2.pth",
    "e_shared.pth"
]

# Create dummy tensors for each file
for f in files:
    torch.save({"weight": torch.randn(1,1), "bias": torch.randn(1)}, os.path.join("weights", f))

print("Dummy weights created successfully in the 'weights' folder.")
