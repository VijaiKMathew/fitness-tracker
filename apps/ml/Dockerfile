FROM python:3.12-slim
WORKDIR /srv/apps/ml
COPY apps/ml/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY apps/ml/main.py .
COPY shared /srv/shared
USER nobody
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
