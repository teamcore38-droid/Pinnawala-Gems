import argparse
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
import tensorflow as tf


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "gem_model.h5"
LABEL_PATH = BASE_DIR / "labels.txt"
CONFIDENCE_THRESHOLD = 70.0


def load_labels():
    return [line.strip() for line in LABEL_PATH.read_text(encoding="utf-8").splitlines() if line.strip()]


def status():
    try:
        if not MODEL_PATH.exists():
            return {"ready": False, "message": f"AI model not found at {MODEL_PATH}"}
        if not LABEL_PATH.exists():
            return {"ready": False, "message": f"Labels not found at {LABEL_PATH}"}

        # Loading the model proves TensorFlow can read the .h5 file in this environment.
        tf.keras.models.load_model(MODEL_PATH)
        return {"ready": True, "message": "AI model is ready."}
    except Exception as exc:
        return {"ready": False, "message": str(exc)}


def preprocess_image(image_path):
    img = Image.open(image_path).convert("RGB")
    img = img.resize((224, 224))
    img_array = np.array(img) / 255.0
    return np.expand_dims(img_array, axis=0)


def predict(image_path):
    model = tf.keras.models.load_model(MODEL_PATH)
    labels = load_labels()

    processed_image = preprocess_image(image_path)
    predictions = model.predict(processed_image, verbose=0)
    predicted_class_idx = int(np.argmax(predictions[0]))
    confidence = float(predictions[0][predicted_class_idx]) * 100

    if confidence < CONFIDENCE_THRESHOLD:
        return {
            "gem_type": "Unrecognized Gem",
            "confidence": round(confidence, 1),
            "description": "AI confidence is below the review threshold. Please upload a clearer gemstone image.",
        }

    gem_type = labels[predicted_class_idx] if labels else "Unknown"
    clean_gem_type = gem_type.replace("_", " ")

    if gem_type == "Not_a_Gem":
        description = "This does not appear to be a recognized gemstone. Please upload a clear image of a gem."
    else:
        description = f"Identified as {clean_gem_type}. Recommended for further physical inspection to verify market value."

    return {
        "gem_type": clean_gem_type,
        "confidence": round(confidence, 1),
        "description": description,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("image_path", nargs="?")
    parser.add_argument("--status", action="store_true")
    args = parser.parse_args()

    try:
      result = status() if args.status else predict(args.image_path)
      print(json.dumps(result))
    except Exception as exc:
      print(json.dumps({"error": str(exc)}))
      sys.exit(1)


if __name__ == "__main__":
    main()
