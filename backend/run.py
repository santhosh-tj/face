import os
from app import create_app
from app.models.user import User

app = create_app()

# Ensure indexes on first run
with app.app_context():
    User.ensure_indexes(app.db)


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=app.config.get("DEBUG", False))
