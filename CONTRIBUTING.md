# Contributing to FableBox

Thank you for helping make **FableBox** a safer, calmer, and more joyful television experience for families!

## Development Setup

### Prerequisites
- **Python 3.11+**
- **Node.js 20+**
- **JDK 17** + **Android SDK Platform 35** (only needed if building `android-tv-shell`)

### 1. Backend (FastAPI + MCP v2 + SQLite)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Run all backend tests
pytest -v tests/
```

### 2. Web UI (Next.js 14)
```bash
cd web
cp .env.example .env.local
npm install
npm run typecheck
npm run build
```

### 3. Android Shell (Android 15+ / Google TV)
```bash
cd android-tv-shell
./gradlew assembleDebug
```

### 4. One-Command Local Stack
From the repository root:
```bash
./scripts/dev.sh
```

## Pull Request Guidelines
1. Keep the kid-facing `/tv` interface **100% free of search bars, autoplay walls, ads, and external links**.
2. Never allow unapproved or banned videos/channels to leak into `/api/tv/*` responses.
3. Add or update tests in `backend/tests/` for any API, database, or MCP tool changes.
4. Ensure `pytest -v tests/`, `npm run typecheck`, and `npm run build` all pass before opening a PR.
5. By contributing, you agree that your contributions will be licensed under the [Apache License 2.0](LICENSE).
