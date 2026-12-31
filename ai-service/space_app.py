"""Hugging Face Space entry: FastAPI vision API on a free Gradio Space.

Docker Spaces are paid on this account, so the free ZeroGPU Gradio Space
hosts the same FastAPI routes (/analyze, /health) via gradio.Server, which
is a FastAPI server. ZeroGPU requires one @spaces.GPU function at startup;
CLIP itself runs on CPU.
"""
try:
    import spaces
except ImportError:  # local run
    class spaces:
        @staticmethod
        def GPU(fn=None, **kwargs):
            return fn if fn else (lambda f: f)


@spaces.GPU(duration=60)
def gpu_probe():
    return "ok"


from gradio import Server

from wardrobe_vision import ImageRequest, analyze_image

app = Server()
app.api(name="gpu_probe")(gpu_probe)


@app.get("/")
def read_root():
    return {"message": "Wardrobe AI Vision. POST /analyze with {\"image_url\": \"...\"}"}


@app.get("/health")
def health():
    return {"status": "Vision AI running with CLIP"}


@app.post("/analyze")
def analyze(data: ImageRequest):
    return analyze_image(data)


if __name__ == "__main__":
    app.launch(server_name="0.0.0.0", server_port=7860)
