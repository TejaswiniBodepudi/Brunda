param(
    [string]$ContainerName = "tejstitch-postgres",
    [string]$Database = "tejstitch_db",
    [string]$Username = "tejstitch_user",
    [string]$BackupDir = ".\backups"
)

$ErrorActionPreference = "Stop"
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir | Out-Null
}
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $BackupDir "tejstitch_${Database}_${timestamp}.sql"

Write-Host "Creating PostgreSQL backup at $outFile ..."
docker exec $ContainerName pg_dump -U $Username -d $Database --no-owner --no-acl | Out-File -FilePath $outFile -Encoding utf8
Write-Host "Backup complete: $outFile"
