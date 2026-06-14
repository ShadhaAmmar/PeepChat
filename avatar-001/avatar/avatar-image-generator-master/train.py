import argparse
from utils import parse_arguments, set_seed, configure_model
from models import Avatar_Generator_Model
import os
import sys
import wandb

CONFIG_FILENAME = "config.json"
PROJECT_WANDB = "avatar_image_generator"
ENTITY = "iamigos"


def is_there_arg(args, master_arg):
    if(master_arg in args):
        return True
    else:
        return False


def train(config_file, use_wandb, run_name, run_notes, resume_epoch=None):
    set_seed(32)
    config = configure_model(config_file, use_wandb)
    
    if use_wandb:
        wandb.init(project=PROJECT_WANDB, entity=ENTITY, config=config, name=run_name, notes=run_notes)
        config = wandb.config
        wandb.watch_called = False
    
    xgan = Avatar_Generator_Model(config, use_wandb)
    
    # RESUME TRAINING FROM SPECIFIC EPOCH
    if resume_epoch is not None:
        weights_path = f"weights_trained/epoch_{resume_epoch}/"
        if os.path.exists(weights_path):
            print(f"Resuming training from epoch {resume_epoch}")
            xgan.load_weights(weights_path)
        else:
            print(f"Warning: Weights not found at {weights_path}, starting from scratch")
            resume_epoch = None  # Reset if weights not found
    
    # Pass resume_epoch to the train method
    xgan.train(resume_epoch=resume_epoch)


def parse_arguments_wiath_resume():
    """Custom argument parser that includes resume_epoch"""
    parser = argparse.ArgumentParser(description='Train Avatar Generator')
    parser.add_argument('-w', '--wandb', action='store_true', 
                       help='Use Weights & Biases for logging')
    parser.add_argument('-nw', '--no-wandb', dest='wandb', action='store_false',
                       help='Do not use Weights & Biases for logging')
    parser.add_argument('-n', '--run_name', type=str, default=None,
                       help='Name of the run for W&B')
    parser.add_argument('-nt', '--run_notes', type=str, default=None,
                       help='Notes for the run')
    parser.add_argument('-r', '--resume_epoch', type=int, default=None,
                       help='Resume training from specific epoch')
    
    # Set default for wandb if not provided
    parser.set_defaults(wandb=False)
    
    return parser.parse_args()


if __name__ == '__main__':
    use_sweep = is_there_arg(sys.argv, '--use_sweep')

    if not use_sweep:
        # Use our custom parser instead of the one from utils
        args = parse_arguments_with_resume()
        use_wandb = args.wandb
        run_name = args.run_name
        run_notes = args.run_notes
        resume_epoch = args.resume_epoch
    else:
        use_wandb = True
        run_name = None
        run_notes = None
        resume_epoch = None

    train(CONFIG_FILENAME, use_wandb=use_wandb, run_name=run_name, run_notes=run_notes, resume_epoch=resume_epoch)