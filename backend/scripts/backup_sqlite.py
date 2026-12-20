"""Create and verify a timestamped online SQLite backup without modifying the source DB."""
import hashlib
import json
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_SRC = BACKEND_DIR / "db.sqlite3"
BACKUP_DIR = BACKEND_DIR / "backups"


def create_verified_sqlite_backup(src_path: Path = DEFAULT_SRC, out_dir: Path = BACKUP_DIR) -> dict:
    if not src_path.exists():
        raise FileNotFoundError(f"Source SQLite database not found: {src_path}")
    out_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    dest_path = out_dir / f"db_backup_{ts}.sqlite3"
    manifest_path = out_dir / f"db_backup_{ts}.manifest.json"

    src_conn = sqlite3.connect(f"file:{src_path}?mode=ro", uri=True)
    try:
        dest_conn = sqlite3.connect(dest_path)
        try:
            src_conn.backup(dest_conn)
        finally:
            dest_conn.close()
    finally:
        src_conn.close()

    # Verify backup readability, integrity, FK consistency, and exact row counts vs source
    verify_src = sqlite3.connect(f"file:{src_path}?mode=ro", uri=True)
    verify_dst = sqlite3.connect(f"file:{dest_path}?mode=ro", uri=True)
    try:
        integrity = verify_dst.execute("PRAGMA integrity_check").fetchall()
        fk_violations = verify_dst.execute("PRAGMA foreign_key_check").fetchall()
        src_tables = [
            r[0]
            for r in verify_src.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            ).fetchall()
        ]
        dst_tables = [
            r[0]
            for r in verify_dst.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            ).fetchall()
        ]
        if src_tables != dst_tables:
            raise RuntimeError("Backup table list does not match source SQLite database.")

        row_counts: dict[str, int] = {}
        for t in dst_tables:
            s_cnt = verify_src.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
            d_cnt = verify_dst.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
            if s_cnt != d_cnt:
                raise RuntimeError(f"Row count mismatch on {t}: src={s_cnt} dst={d_cnt}")
            row_counts[t] = d_cnt
    finally:
        verify_src.close()
        verify_dst.close()

    sha256 = hashlib.sha256(dest_path.read_bytes()).hexdigest()
    manifest = {
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "source_path": str(src_path),
        "backup_path": str(dest_path),
        "backup_size_bytes": dest_path.stat().st_size,
        "sha256": sha256,
        "integrity_check": [row[0] for row in integrity],
        "foreign_key_violations": len(fk_violations),
        "table_count": len(row_counts),
        "row_counts": row_counts,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    result = create_verified_sqlite_backup()
    print(json.dumps({k: v for k, v in result.items() if k != "row_counts"}, indent=2))
    print("tables_verified:", result["table_count"])
    if result["integrity_check"] != ["ok"] or result["foreign_key_violations"] != 0:
        sys.exit(1)
