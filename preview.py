"""Private demo only. Never point this process at production data."""

from app import app, ROOT, init

app.config.update(DATABASE=str(ROOT / "data/demo.sqlite"), DEMO=True)
with app.app_context():
    init()
