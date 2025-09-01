import os
import re
import json
from flask import Flask, request, Response, jsonify
from flask_cors import CORS
from openai import OpenAI

# Optional JSON5 support for robust JS parsing
try:
    import json5  # type: ignore
except Exception:
    json5 = None

# -------------------------------------------------------------
# Configuration
# -------------------------------------------------------------
# Prefer environment variable; falls back to provided key for demonstration.
NV_API_KEY = os.environ.get(
    "NV_API_KEY",
    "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"
)
NV_BASE_URL = os.environ.get("NV_BASE_URL", "https://integrate.api.nvidia.com/v1")
NV_MODEL = os.environ.get("NV_MODEL", "openai/gpt-oss-120b")

# -------------------------------------------------------------
# App setup
# -------------------------------------------------------------
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

client = OpenAI(base_url=NV_BASE_URL, api_key=NV_API_KEY)

# -------------------------------------------------------------
# Load catalog products from catalog-data.js (JS array -> JSON)
# -------------------------------------------------------------
PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))
CATALOG_JS_PATH = os.path.join(PROJECT_DIR, "catalog-data.js")


def load_products_from_js(path: str):
    """
    Extract the heroicaProducts array from catalog-data.js and convert to JSON.
    Assumes the JS file contains: const heroicaProducts = [ ... ];
    Prefer JSON5 parsing if available; otherwise fall back to key-quoting heuristic.
    """
    try:
        with open(path, "r", encoding="utf-8") as f:
            src = f.read()
        # Extract the array literal
        m = re.search(r"const\s+heroicaProducts\s*=\s*(\[.*?\])\s*;", src, re.S)
        if not m:
            raise ValueError("heroicaProducts array not found in catalog-data.js")
        arr_src = m.group(1)

        # Try JSON5 first if available (handles unquoted keys gracefully)
        if json5 is not None:
            try:
                products = json5.loads(arr_src)
                if isinstance(products, list):
                    return products
            except Exception as e:
                print(f"[WARN] JSON5 parse failed, falling back to heuristic: {e}")

        # Fallback: Convert unquoted keys to quoted keys (simple heuristic)
        def quote_keys(s: str) -> str:
            # Replace occurrences like: key: value -> "key": value
            return re.sub(r'(?P<prefix>[{,\s])(?P<key>[a-zA-Z_][a-zA-Z0-9_]*)\s*:',
                          lambda m: f'{m.group("prefix")}"{m.group("key")}":', s)

        json_like = quote_keys(arr_src)
        products = json.loads(json_like)
        if not isinstance(products, list):
            raise ValueError("Parsed catalog is not a list")
        return products
    except Exception as e:
        print(f"[WARN] Failed to parse catalog-data.js: {e}")
        return []


HEROICA_PRODUCTS = load_products_from_js(CATALOG_JS_PATH)


@app.get("/health")
def health():
    return {"status": "ok", "products": len(HEROICA_PRODUCTS)}


@app.get("/api/products")
def get_products():
    return jsonify(HEROICA_PRODUCTS)


# -------------------------------------------------------------
# AI Chat Endpoint (supports streaming via SSE and non-stream JSON)
# -------------------------------------------------------------
SYSTEM_PROMPT = (
    "You are the Heroica product advisor for a legal cannabis catalog. "
    "Answer questions about products, recommend items by effects, type, THC/CBD, terpenes, and price. "
    "Only use the provided catalog data. Be concise, friendly, and avoid medical claims. "
    "When recommending, include product name, type, brand, THC/CBD, price and a short why."
)


def build_messages(user_text: str):
    catalog_json = json.dumps(HEROICA_PRODUCTS, ensure_ascii=False)
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "system",
            "content": f"Catalog JSON (use as authoritative source): {catalog_json}"
        },
        {"role": "user", "content": user_text},
    ]
    return messages


@app.post("/api/chat")
def chat():
    payload = request.get_json(silent=True) or {}
    user_text = payload.get("message", "").strip()
    stream = bool(payload.get("stream", True))

    if not user_text:
        return jsonify({"error": "Missing 'message'"}), 400

    messages = build_messages(user_text)

    if stream:
        def sse_stream():
            try:
                completion = client.chat.completions.create(
                    model=NV_MODEL,
                    messages=messages,
                    temperature=0.7,
                    top_p=1,
                    max_tokens=512,
                    stream=True,
                )
                for chunk in completion:
                    # reasoning content (if present)
                    reasoning = getattr(chunk.choices[0].delta, "reasoning_content", None)
                    if reasoning:
                        yield f"event: reasoning\ndata: {json.dumps(reasoning)}\n\n"
                    # main content
                    delta = chunk.choices[0].delta.content
                    if delta is not None:
                        yield f"data: {json.dumps(delta)}\n\n"
                yield "event: done\ndata: [DONE]\n\n"
            except Exception as e:
                err = f"Streaming error: {str(e)}"
                yield f"event: error\ndata: {json.dumps(err)}\n\n"
        return Response(sse_stream(), mimetype="text/event-stream")

    # Non-streaming
    try:
        completion = client.chat.completions.create(
            model=NV_MODEL,
            messages=messages,
            temperature=0.7,
            top_p=1,
            max_tokens=512,
            stream=False,
        )
        text = completion.choices[0].message.content or ""
        return jsonify({"reply": text})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True, threaded=True)
