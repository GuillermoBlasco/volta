"""Makes the jog, the run and the two jumps with Ajian Motion (MIT), at the speeds and strides of src/play/gait.js.

    git clone https://github.com/Ajian-Motion/ajian-motion CHECKOUT && git -C CHECKOUT checkout f2fcfedcf6abe4a17a82ee0635134a606dac328e
    uv run --python 3.11 --with numpy --with scipy python tools/motion/make_ajian.py CHECKOUT OUT

OUT gets one BVH for each clip. A clip that is there already is kept.
"""
import os, subprocess, sys

SEEDS = (8, 77, 244, 582, 1307)
STRIDE = {'jog': {'speed': 3.31, 'tempo': .93}, 'run': {'speed': 5.9, 'tempo': .95}}
CLIPS = {f'{name}-{seed}': ('move/Cruise', {'gait': 'run', 'seconds': 7, 'seed': seed, **o}) for name, o in STRIDE.items() for seed in SEEDS}
CLIPS['spring'] = ('jump/Spring', {'height': .345})
CLIPS['leap'] = ('jump/ShortLeft', {'left': 'false', 'height': .4, 'speed': 4.5})

if __name__ == '__main__':
    checkout, out = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for name, (preset, o) in CLIPS.items():
        path = os.path.abspath(os.path.join(out, name + '.bvh'))
        if os.path.exists(path): continue
        subprocess.run([sys.executable, '-B', os.path.join(checkout, 'motion.py'), '--preset', preset, *(a for k, v in o.items() for a in ('--set', f'{k}={v}')), '--out', path], check=True)
