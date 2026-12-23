# PhysiqueLog — Local Ollama Vision Service (`apps/ml`)

Decoupled FastAPI microservice for Phase 3/4 AI-assisted 4-zone scoring using **local Ollama Vision** models (start small with `moondream` or `llama3.2-vision`, then scale to larger models).

## Run Locally (with `uv`)
```bash
uv venv
uv pip install -r requirements.txt
ollama pull moondream
OLLAMA_MODEL=moondream uv run uvicorn main:app --reload --port 8001
```
