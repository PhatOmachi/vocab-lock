# Parakeet TDT 0.6B v3 (int8) chạy bằng CPU, API kiểu OpenAI.
# Mã máy chủ: github.com/groxaxo/parakeet-tdt-0.6b-v3-fastapi-openai, ghim đúng một phiên bản đã đọc qua.
# Khác bản gốc: bỏ silero-vad (kéo theo PyTorch vài GB, chỉ dùng cho file dài hơn 75 giây) và ffmpeg (Vocab Lock gửi sẵn WAV).
FROM python:3.10-slim

ARG COMMIT=06464cd06a0f75426ce46e94c2d04ee7e26f48c0
RUN useradd --create-home app
WORKDIR /app

ADD https://github.com/groxaxo/parakeet-tdt-0.6b-v3-fastapi-openai/archive/${COMMIT}.tar.gz /tmp/src.tar.gz
RUN tar -xzf /tmp/src.tar.gz -C /app --strip-components=1 && rm /tmp/src.tar.gz \
 && pip install --no-cache-dir "onnx-asr[hub]==0.12.0" "onnxruntime==1.23.2" "numpy<2" \
      "fastapi>=0.115" "uvicorn[standard]>=0.30" "python-multipart>=0.0.9" psutil \
 && mkdir -p models && chown -R app models

COPY gate.py .
USER app
ENV HF_HOME=/app/models HF_HUB_CACHE=/app/models PYTHONUNBUFFERED=1 \
    PARAKEET_USE_GPU=false PARAKEET_DEFAULT_MODEL=parakeet-tdt-0.6b-v3 \
    PARAKEET_BATCHED=0 PARAKEET_INFER_WORKERS=1
EXPOSE 5092
CMD ["uvicorn", "gate:app", "--host", "0.0.0.0", "--port", "5092", "--no-access-log"]
