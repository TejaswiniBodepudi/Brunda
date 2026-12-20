<#
.SYNOPSIS
Creates a timestamped, SHA-256 checksummed PostgreSQL logical backup (pg_dump -Fc).
Uses PGPASSWORD environment variable; never exposes passwords in CLI arguments.
#>
param(
    [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } elseif ($env:POSTGRES_HOST) { $env:POSTGRES_HOST } else { "localhost" }),
    [string]$DbPort = $(if ($env:DB_PORT) { $env:DB_PORT } elseif ($env:POSTGRES_PORT) { $env:POSTGRES_PORT } else { "5432" }),
    [string]$DbName = $(if ($env:DB_NAME) { $env:DB_NAME } elseif ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { "tejstitch_db" }),
    [string]$DbUser = $(if ($env:DB_USER) { $env:DB_USER } elseif ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { "tejstitch_user" }),
    [string]$BackupDir = "$PSScriptRoot\..\backups",
    [string]$DockerContainer = ""
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$ts = (Get-Date).ToUniversalTime().ToString("yyyyMMdd_HHmmss")
$dumpFile = Join-Path $BackupDir "pg_${DbName}_${ts}.dump"

if ($DockerContainer) {
    $containerDump = "/tmp/pg_${DbName}_${ts}.dump"
    & docker exec $DockerContainer pg_dump -U $DbUser -d $DbName -Fc --no-owner --no-acl -f $containerDump
    if ($LASTEXITCODE -ne 0) { throw "docker pg_dump failed with exit code $LASTEXITCODE" }
    & docker cp "${DockerContainer}:${containerDump}" $dumpFile
    if ($LASTEXITCODE -ne 0) { throw "docker cp failed with exit code $LASTEXITCODE" }
    & docker exec $DockerContainer rm -f $containerDump | Out-Null
    $tocCount = (& docker exec -i $DockerContainer pg_restore --list - < $dumpFile | Measure-Object -Line).Lines
} else {
    if (-not $env:PGPASSWORD -and $env:POSTGRES_PASSWORD) { $env:PGPASSWORD = $env:POSTGRES_PASSWORD }
    if (-not $env:PGPASSWORD -and $env:DB_PASSWORD) { $env:PGPASSWORD = $env:DB_PASSWORD }
    & pg_dump -h $DbHost -p $DbPort -U $DbUser -d $DbName -Fc --no-owner --no-acl -f $dumpFile
    if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }
    $tocCount = (& pg_restore --list $dumpFile | Measure-Object -Line).Lines
}

$hash = (Get-FileHash -Path $dumpFile -Algorithm SHA256).Hash
Set-Content -Path "${dumpFile}.sha256" -Value "$hash  $(Split-Path $dumpFile -Leaf)"

Write-Output "BACKUP_VERIFIED: file=$dumpFile size=$((Get-Item $dumpFile).Length) sha256=$hash toc_lines=$tocCount"
