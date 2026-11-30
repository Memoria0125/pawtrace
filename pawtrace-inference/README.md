# PawTrace 离线视觉推理

在 M 盘的 `pawtrace-inference` 下用 PowerShell 创建环境并预装 CPU PyTorch。命令以可正常运行的 Python 3.11 为例。

```powershell
py -3.11 -m venv .venv
$env:HF_ENDPOINT = 'https://hf-mirror.com'
$env:HF_HOME = "$PWD/.cache/huggingface"
$env:YOLO_CONFIG_DIR = "$PWD/.cache/ultralytics"
$env:PIP_CACHE_DIR = "$PWD/.cache/pip"
$python = './.venv/Scripts/python.exe'
& $python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu --retries 5
& $python -m pip install . -i https://pypi.tuna.tsinghua.edu.cn/simple --retries 5
& $python -m experiments.smoke ../pawtrace-server/uploads/photos
$env:PAWTRACE_INDEX_JSON = "$PWD/experiments/smoke_index.json"
& $python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

YOLOv8n 和 MobileSAM 权重由 Ultralytics 首次获取，也可预置 `yolov8n.pt` 和 `mobile_sam.pt` 到服务目录，或用 `PAWTRACE_WEIGHTS_DIR` 指向存放目录。CLIP 权重走 Hugging Face 镜像。
如已下载相同的 LAION CLIP 检查点，可用 `PAWTRACE_CLIP_CHECKPOINT` 指向本地文件。
三份权重均已下载时，可设置 `YOLO_OFFLINE=true` 和 `HF_HUB_OFFLINE=1` 执行离线烟测。

本机烟测已缓存 YOLOv8n 和 MobileSAM 到 `.cache/mirrored`，CLIP 到 `.cache/clip-openclip.bin`。在已有虚拟环境中复跑时，设置以下变量后执行上述烟测命令。

```powershell
$env:PAWTRACE_WEIGHTS_DIR = "$PWD/.cache/mirrored"
$env:PAWTRACE_CLIP_CHECKPOINT = "$PWD/.cache/clip-openclip.bin"
$env:YOLO_OFFLINE = 'true'
$env:HF_HUB_OFFLINE = '1'
$env:OMP_NUM_THREADS = '4'
```

| 接口 | 请求 | 返回 |
| --- | --- | --- |
| `GET /health` | 无 | 模型就绪状态和版本 |
| `POST /detect` | multipart `photo` | 按面积排序的猫体框和耗时，最大框为默认目标 |
| `POST /embed` | multipart `photo` 和可选 `target`（从 0 开始） | 选中框、分割覆盖比例、归一化向量和各阶段耗时 |
| `POST /search` | JSON `vector`、`model_version`、可选 `k` | 余弦相似度排序结果 |

未配置离线向量文件时，服务从空索引启动。烟测使用照片编号作为索引 ID，模型未做训练或微调。烟测生成的裁剪图和向量文件仅供本地核对。

## 刷新只读库盘点

在 `M:/pawtrace/pawtrace-server` 执行，结果写入 `docs/数据盘点-库实况.md`。

```powershell
$env:NODE_PATH = 'M:/pawtrace/pawtrace-server/node_modules'
node --env-file=.env ../pawtrace-inference/experiments/db_inventory.cjs
```
