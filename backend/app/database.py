from pathlib import Path
from sqlalchemy import event, text
from sqlmodel import SQLModel, Session, create_engine
from app.config import settings

if settings.database_url.startswith("sqlite:///"):
    db_path = settings.database_url.replace("sqlite:///", "", 1)
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)

connect_args = {"check_same_thread": False} if "sqlite" in settings.database_url else {}
engine = create_engine(settings.database_url, echo=False, connect_args=connect_args)

if "sqlite" in settings.database_url:

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragmas(dbapi_connection, connection_record):  # noqa: ARG001
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL;")
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.execute("PRAGMA busy_timeout=5000;")
        cursor.close()


def _ensure_schema_migrations() -> None:
    """Idempotently add v3 columns when upgrading an existing SQLite database."""
    if "sqlite" not in settings.database_url:
        return

    with engine.begin() as conn:
        video_cols = {
            row[1] for row in conn.execute(text("PRAGMA table_info(videos)")).fetchall()
        }
        if "is_favorite" not in video_cols:
            conn.execute(
                text("ALTER TABLE videos ADD COLUMN is_favorite BOOLEAN NOT NULL DEFAULT 0")
            )

        watch_cols = {
            row[1] for row in conn.execute(text("PRAGMA table_info(watch_logs)")).fetchall()
        }
        if "watched_sec" not in watch_cols:
            conn.execute(
                text("ALTER TABLE watch_logs ADD COLUMN watched_sec INTEGER NOT NULL DEFAULT 0")
            )


def init_db() -> None:
    import app.models  # noqa: F401

    SQLModel.metadata.create_all(engine)
    _ensure_schema_migrations()


def get_session():
    with Session(engine) as session:
        yield session
