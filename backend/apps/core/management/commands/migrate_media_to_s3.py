import mimetypes
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.core.storage import get_s3_client, is_s3_configured


class Command(BaseCommand):
    help = "Safely copy local MEDIA_ROOT and PRIVATE_MEDIA_ROOT files to configured S3/R2 storage."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="List files that would be uploaded without writing.")

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        if not dry_run and not is_s3_configured():
            raise CommandError(
                "S3/R2 storage is not configured. Set USE_S3_STORAGE=true, AWS_ACCESS_KEY_ID, "
                "AWS_SECRET_ACCESS_KEY, and AWS_STORAGE_BUCKET_NAME first (or pass --dry-run)."
            )

        client = None if dry_run else get_s3_client()
        uploaded = 0

        roots = [
            (Path(settings.MEDIA_ROOT), False),
            (Path(settings.PRIVATE_MEDIA_ROOT), True),
        ]
        for root, is_private in roots:
            if not root.exists():
                continue
            for file_path in root.rglob("*"):
                if not file_path.is_file():
                    continue
                rel = file_path.relative_to(root).as_posix()
                key = rel if is_private else f"public/{rel}"
                content_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
                if dry_run:
                    self.stdout.write(f"[DRY-RUN] {file_path} -> s3://.../{key} (private={is_private})")
                else:
                    extra = {"ContentType": content_type}
                    if is_private:
                        extra["ACL"] = "private"
                    with file_path.open("rb") as fh:
                        client.put_object(Bucket=settings.AWS_STORAGE_BUCKET_NAME, Key=key, Body=fh, **extra)
                    self.stdout.write(f"Uploaded {key}")
                uploaded += 1

        self.stdout.write(self.style.SUCCESS(f"Processed {uploaded} media file(s) (dry_run={dry_run})."))
