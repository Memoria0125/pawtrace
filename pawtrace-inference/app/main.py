from contextlib import asynccontextmanager
from io import BytesIO
import json
import os
from pathlib import Path
from threading import Lock

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field

from .pipeline import DIMENSION, MODEL_VERSION, NoCatError, Pipeline, open_image
from .vector_index import VectorIndex


@asynccontextmanager
async def lifespan(app):
    app.state.pipeline = Pipeline()
    app.state.lock = Lock()
    app.state.index = VectorIndex(DIMENSION)
    seed = os.getenv("PAWTRACE_INDEX_JSON")
    if seed:
        data = json.loads(Path(seed).read_text(encoding="utf-8"))
        if data["model_version"] != MODEL_VERSION:
            raise ValueError("Offline index model version does not match the pipeline")
        app.state.index.rebuild(data["entries"])
    yield


app = FastAPI(lifespan=lifespan)


def read_image(photo):
    data = photo.file.read(12 * 1024 * 1024 + 1)
    if len(data) > 12 * 1024 * 1024:
        raise HTTPException(413, "Image exceeds 12 MiB")
    try:
        with open_image(BytesIO(data)) as image:
            if image.width * image.height > 24_000_000:
                raise HTTPException(413, "Image exceeds 24 megapixels")
            return ImageOps.exif_transpose(image).convert("RGB")
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as error:
        raise HTTPException(422, "Invalid image") from error


class SearchRequest(BaseModel):
    vector: list[float]
    model_version: str
    k: int = Field(default=5, ge=1, le=100)


@app.get("/health")
def health():
    return {"status": "ready", "device": "cpu", "model_version": MODEL_VERSION}


@app.post("/detect")
def detect(photo: UploadFile = File(...)):
    image = read_image(photo)
    with app.state.lock:
        detections, elapsed = app.state.pipeline.detect(image)
    return {"detections": detections, "default_target": 0 if detections else None, "detect_ms": elapsed}


@app.post("/embed")
def embed(photo: UploadFile = File(...), target: int = Form(0, ge=0)):
    image = read_image(photo)
    try:
        with app.state.lock:
            return app.state.pipeline.embed(image, target)
    except NoCatError as error:
        raise HTTPException(422, str(error)) from error
    except ValueError as error:
        raise HTTPException(422, str(error)) from error


@app.post("/search")
def search(request: SearchRequest):
    if request.model_version != MODEL_VERSION:
        raise HTTPException(422, "Model version does not match the index")
    try:
        return {"matches": app.state.index.search(request.vector, request.k)}
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
