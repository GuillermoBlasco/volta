"""Divide a head crop into background, skin, hair, clothes and accessories."""

import cv2 as cv
import numpy as np

BACKGROUND, SKIN, HAIR, CLOTHES, ACCESSORIES = range(5)
MODEL = 'segment/selfie_multiclass_256x256.tflite'
OUTPUT = np.array([BACKGROUND, HAIR, SKIN, SKIN, CLOTHES, ACCESSORIES])


def segmenter(path):
    """Return a function that labels an RGB square at any size. The model sees 256 pixels across."""
    from ai_edge_litert.interpreter import Interpreter
    model = Interpreter(model_path=str(path), num_threads=1)
    model.allocate_tensors()
    source, target = model.get_input_details()[0], model.get_output_details()[0]

    def label(rgb, size):
        side = source['shape'][1]
        small = cv.resize(rgb, (side, side), interpolation=cv.INTER_AREA)
        model.set_tensor(source['index'], small[None].astype('f') / 255)
        model.invoke()
        scores = cv.resize(model.get_tensor(target['index'])[0], (size, size), interpolation=cv.INTER_CUBIC)
        return OUTPUT[scores.argmax(2)]

    return label


def rendered(path):
    """Read the exact labels that views.py renders. A pixel takes the part that covers most of it."""
    red, green, blue, alpha = cv.cvtColor(cv.imread(str(path), cv.IMREAD_UNCHANGED), cv.COLOR_BGRA2RGBA).transpose(2, 0, 1) / 255
    skin, hair, clothes = red * alpha, green * alpha, blue * alpha
    return np.argmax([1 - alpha, skin, hair, clothes, alpha - skin - hair - clothes], axis=0)
