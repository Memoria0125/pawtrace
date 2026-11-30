import argparse
from importlib.metadata import version
import json
from pathlib import Path
import platform
from time import perf_counter

import numpy as np
from PIL import Image, ImageDraw, ImageOps

from app.pipeline import DIMENSION, MODEL_VERSION, Pipeline, open_image
from app.vector_index import VectorIndex


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("photos", type=Path)
    parser.add_argument("--k", type=int, default=3)
    args = parser.parse_args()
    if args.k < 1:
        parser.error("--k must be positive")
    output = Path(__file__).resolve().parent
    files = sorted(path for path in args.photos.rglob("*") if path.suffix.lower() in {
        ".jpg", ".jpeg", ".png", ".webp", ".bmp",
    })
    start = perf_counter()
    pipeline = Pipeline()
    load_ms = (perf_counter() - start) * 1000
    entries = {}
    timings = []
    failures = []
    thumbnails = []
    for position, path in enumerate(files, start=1):
        sample = f"P{position:02d}"
        print(f"{sample} {path.name}", flush=True)
        try:
            with open_image(path) as source:
                image = ImageOps.exif_transpose(source).convert("RGB")
            result = pipeline.embed(image)
        except (OSError, ValueError) as error:
            failures.append(f"- {sample} {path.name} — {error}")
            continue
        vector = result["vector"]
        if not np.isfinite(vector).all() or not np.isclose(np.linalg.norm(vector), 1, atol=1e-5):
            raise RuntimeError(f"Invalid normalized feature for {sample}")
        entries[sample] = vector
        timings.append((sample, path.name, result["timings_ms"]))
        thumb = image.crop(tuple(result["bbox"]))
        thumb.thumbnail((145, 112))
        thumbnails.append((sample, thumb))

    index = VectorIndex(DIMENSION)
    start = perf_counter()
    index.rebuild(entries)
    build_ms = (perf_counter() - start) * 1000
    lines = [
        "# 离线视觉管线 CPU 烟测", "",
        f"模型版本 `{MODEL_VERSION}`。扫描 {len(files)} 张，成功 {len(entries)} 张。",
        f"执行环境 {platform.platform()}，Python {platform.python_version()}，CPU 推理。",
        "依赖 " + "，".join(f"{package} {version(package)}"
                            for package in ("torch", "ultralytics", "open-clip-torch", "faiss-cpu")) + "。",
        f"模型加载 {load_ms:.1f} ms，FAISS 建索引 {build_ms:.2f} ms。样本仅用于链路烟测。",
        "", "| 样本 | 文件 | YOLO ms | MobileSAM ms | CLIP ms | FAISS 查询 ms | Top-K（排除自身） |",
        "| --- | --- | ---: | ---: | ---: | ---: | --- |",
    ]
    for sample, filename, timing in timings:
        start = perf_counter()
        matches = index.search(entries[sample], args.k + 1)
        search_ms = (perf_counter() - start) * 1000
        neighbors = [match for match in matches if match["id"] != sample][:args.k]
        ranked = ", ".join(f"{match['id']} ({match['similarity']:.3f})" for match in neighbors)
        lines.append(
            f"| {sample} | {filename} | {timing['detect']:.1f} | {timing['segment']:.1f} "
            f"| {timing['embed']:.1f} | {search_ms:.2f} | {ranked} |"
        )
    if entries:
        ids = list(entries)
        vectors = np.array(list(entries.values()), dtype=np.float32)
        similarities = vectors @ vectors.T
        lines.extend(["", "## 余弦相似度矩阵", "", "| 样本 | " + " | ".join(ids) + " |",
                      "| --- |" + " ---: |" * len(ids)])
        for sample, row in zip(ids, similarities):
            lines.append(f"| {sample} | " + " | ".join(f"{score:.3f}" for score in row) + " |")
        sheet = Image.new("RGB", (750, ((len(ids) + 4) // 5) * 135), "white")
        draw = ImageDraw.Draw(sheet)
        for i, (sample, thumb) in enumerate(thumbnails):
            x, y = (i % 5) * 150, (i // 5) * 135
            sheet.paste(thumb, (x, y))
            draw.text((x + 4, y + 114), sample, fill="black")
        sheet.save(output / "smoke_contact.png")
        (output / "smoke_index.json").write_text(
            json.dumps({"model_version": MODEL_VERSION, "entries": entries}), encoding="utf-8"
        )
    lines.extend(["", "## 跳过或失败的图片", "", *(failures or ["无。"]),
                  "", "## Top-K 肉眼核对", "", "待根据目标裁剪图检查。", ""])
    (output / "smoke_report.md").write_text("\n".join(lines), encoding="utf-8")
    if not entries:
        raise SystemExit("No image completed the pipeline")


if __name__ == "__main__":
    main()
