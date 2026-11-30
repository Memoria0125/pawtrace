import os
from pathlib import Path
from time import perf_counter

import numpy as np
import open_clip
import torch
from PIL import Image
from PIL.Image import open as open_image
# Keep Pillow decoding independent of Ultralytics' optional HEIF auto-install.
from ultralytics import SAM, YOLO

MODEL_VERSION = "ViT-B-32/laion2b_s34b_b79k/mobilesam-neutral-crop-v1"
DIMENSION = 512


class NoCatError(ValueError):
    pass


class Pipeline:
    def __init__(self):
        weights = Path(os.getenv("PAWTRACE_WEIGHTS_DIR", "."))
        self.detector = YOLO(str(weights / "yolov8n.pt"))
        self.segmenter = SAM(str(weights / "mobile_sam.pt"))
        self.encoder, _, self.preprocess = open_clip.create_model_and_transforms(
            "ViT-B-32",
            pretrained=os.getenv("PAWTRACE_CLIP_CHECKPOINT", "laion2b_s34b_b79k"),
            device="cpu",
        )
        self.encoder.eval()

    def detect(self, image):
        start = perf_counter()
        result = self.detector.predict(image, device="cpu", classes=[15], verbose=False)[0]
        width, height = image.size
        detections = []
        for coords, confidence in zip(result.boxes.xyxy.tolist(), result.boxes.conf.tolist()):
            x1, y1, x2, y2 = np.rint(coords).astype(int).tolist()
            bbox = [max(0, x1), max(0, y1), min(width, x2), min(height, y2)]
            area = (bbox[2] - bbox[0]) * (bbox[3] - bbox[1])
            if bbox[2] > bbox[0] and bbox[3] > bbox[1]:
                detections.append({"bbox": bbox, "confidence": confidence, "area": area})
        detections.sort(key=lambda item: item["area"], reverse=True)
        return detections, (perf_counter() - start) * 1000

    def embed(self, image, target=0):
        detections, detect_ms = self.detect(image)
        if not detections:
            raise NoCatError(f"No cat detected ({detect_ms:.1f} ms)")
        if not 0 <= target < len(detections):
            raise ValueError("Target index is outside the detected cats")
        bbox = detections[target]["bbox"]
        x1, y1, x2, y2 = bbox
        start = perf_counter()
        result = self.segmenter.predict(image, bboxes=[bbox], device="cpu", verbose=False)[0]
        if result.masks is None or len(result.masks.data) != 1:
            raise ValueError("MobileSAM did not return one mask for the selected box")
        mask = result.masks.data[0].cpu().numpy()
        if mask.shape != (image.height, image.width):
            raise ValueError("MobileSAM mask is not aligned to the source image")
        mask = mask[y1:y2, x1:x2].astype(bool)
        if not mask.any():
            raise ValueError("MobileSAM returned an empty mask inside the box")
        crop = np.array(image.crop(tuple(bbox)))
        crop[~mask] = 127
        segment_ms = (perf_counter() - start) * 1000
        start = perf_counter()
        with torch.inference_mode():
            features = self.encoder.encode_image(self.preprocess(Image.fromarray(crop)).unsqueeze(0))
            vector = torch.nn.functional.normalize(features.float(), dim=-1)[0].tolist()
        return {
            "vector": vector,
            "model_version": MODEL_VERSION,
            "target": target,
            "bbox": bbox,
            "mask_fraction": float(mask.mean()),
            "timings_ms": {
                "detect": detect_ms,
                "segment": segment_ms,
                "embed": (perf_counter() - start) * 1000,
            },
        }
