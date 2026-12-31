"""Hugging Face Space entry: serves the FastAPI vision API with a small Gradio demo.

Docker Spaces are paid on this account, so the free Gradio Space hosts the
same FastAPI app (mounted) and exposes /analyze and /health.
"""
import gradio as gr
import uvicorn

from wardrobe_vision import analyze_image, app, ImageRequest


def demo(image_url):
    result = analyze_image(ImageRequest(image_url=image_url))
    return {k: v for k, v in result.items() if k != "embedding"}


demo_ui = gr.Interface(
    fn=demo,
    inputs=gr.Textbox(label="Image URL"),
    outputs=gr.JSON(label="CLIP result"),
    title="Wardrobe AI Vision",
    description="CLIP clothing classification used by Wardrobe AI. API: POST /analyze",
)

app = gr.mount_gradio_app(app, demo_ui, path="/gradio")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=7860)
