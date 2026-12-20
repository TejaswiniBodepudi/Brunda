"""Safe, verifiable SQLite-to-PostgreSQL data migration utility for TEJSTITCH.

Never deletes or modifies db.sqlite3. Creates a verified hot SQLite backup first,
exports all domain + auth/audit/token data with natural keys, checks target PostgreSQL
emptiness, imports inside a transaction, resets sequences, and verifies 1:1 row counts.
"""
import argparse
import io
import json
import os
import sqlite3
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from backup_sqlite import create_verified_sqlite_backup  # noqa: E402

EXPORT_APPS = [
    "accounts",
    "catalog",
    "measurements",
    "orders",
    "engagement",
    "token_blacklist",
    "auth.group",
    "admin.logentry",
]


def _get_sqlite_model_counts(python_exe: str, fixture_out: Path) -> dict[str, int]:
    """Run in an isolated subprocess against SQLite fallback so DB connections never cross-wire."""
    code = (
        "import json, os, sys; "
        "os.environ['USE_SQLITE_FALLBACK']='true'; "
        "import django; django.setup(); "
        "from django.apps import apps; "
        "from django.core.management import call_command; "
        "out = {}; "
        "targets = ['accounts','catalog','measurements','orders','engagement','token_blacklist']; "
        "for cfg in apps.get_app_configs():\n"
        "    if cfg.label in targets:\n"
        "        for m in cfg.get_models():\n"
        "            out[m._meta.label] = m.objects.count()\n"
        f"with open(r'{fixture_out}', 'w', encoding='utf-8') as f:\n"
        f"    call_command('dumpdata', *{EXPORT_APPS!r}, natural_foreign=True, natural_primary=True, indent=2, stdout=f)\n"
        "print(json.dumps(out))"
    )
    proc = subprocess.run(
        [python_exe, "-c", code],
        cwd=str(BACKEND_DIR),
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout.strip().splitlines()[-1])


def migrate_to_postgres(run_migrate: bool = False) -> dict:
    # Step 1: Always take & verify a timestamped SQLite hot backup first
    backup_manifest = create_verified_sqlite_backup()
    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    fixture_path = BACKEND_DIR / "backups" / f"sqlite_export_{ts}.json"

    # Step 2: Count & export source rows cleanly under SQLite fallback subprocess
    src_counts = _get_sqlite_model_counts(sys.executable, fixture_path)

    # Step 3: Initialize Django targeting PostgreSQL (must NOT be sqlite3)
    os.environ["USE_SQLITE_FALLBACK"] = "false"
    os.environ["DJANGO_TESTING"] = "false"
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

    import django

    django.setup()
    from django.apps import apps
    from django.core.management import call_command
    from django.db import connection, transaction

    if connection.vendor != "postgresql":
        raise RuntimeError(
            f"Target DB vendor must be 'postgresql', got '{connection.vendor}'. "
            "Set DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD or DATABASE_URL."
        )

    with connection.cursor() as cur:
        cur.execute("SELECT version()")
        pg_version = cur.fetchone()[0]

    if run_migrate:
        call_command("migrate", verbosity=1)
    call_command("migrate", check=True)

    # Step 4: Verify target domain tables are empty (never overwrite existing PG records)
    domain_labels = ["accounts", "catalog", "measurements", "orders", "engagement", "token_blacklist"]
    non_empty = []
    for cfg in apps.get_app_configs():
        if cfg.label in domain_labels:
            for model in cfg.get_models():
                cnt = model.objects.count()
                if cnt > 0:
                    non_empty.append(f"{model._meta.label}={cnt}")
    if non_empty:
        raise RuntimeError(
            "Target PostgreSQL database is not empty; aborting import to protect existing data: "
            + ", ".join(non_empty)
        )

    # Step 5: Atomic fixture load + PostgreSQL sequence reset
    with transaction.atomic():
        call_command("loaddata", str(fixture_path), verbosity=1)
        sql_buf = io.StringIO()
        for label in ["accounts", "catalog", "measurements", "orders", "engagement", "token_blacklist", "auth", "admin"]:
            call_command("sqlsequencereset", label, stdout=sql_buf, no_color=True)
        reset_sql = sql_buf.getvalue().strip()
        if reset_sql:
            with connection.cursor() as cur:
                cur.execute(reset_sql)

    # Step 6: Verify 1:1 target record counts
    pg_counts: dict[str, int] = {}
    mismatches = []
    for label, expected in src_counts.items():
        model = apps.get_model(label)
        actual = model.objects.count()
        pg_counts[label] = actual
        if actual != expected:
            mismatches.append(f"{label}: sqlite={expected} postgres={actual}")

    if mismatches:
        raise RuntimeError("Row count mismatch after PostgreSQL import: " + "; ".join(mismatches))

    return {
        "postgresql_version": pg_version,
        "sqlite_backup_path": backup_manifest["backup_path"],
        "sqlite_backup_sha256": backup_manifest["sha256"],
        "fixture_path": str(fixture_path),
        "models_verified": len(pg_counts),
        "source_counts": src_counts,
        "postgres_counts": pg_counts,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Migrate TEJSTITCH data safely from SQLite to PostgreSQL.")
    parser.add_argument("--migrate", action="store_true", help="Run Django migrations on PostgreSQL before loading.")
    args = parser.parse_args()
    summary = migrate_to_postgres(run_migrate=args.migrate)
    print(json.dumps(summary, indent=2))
