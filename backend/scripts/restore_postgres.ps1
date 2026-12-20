<#
.SYNOPSIS
Restores a verified PostgreSQL custom-format dump (.dump) into a SEPARATE target database.
Refuses to overwrite any existing database unless empty and newly created for restore verification.
#>
param(
    [Parameter(Mandatory=$true)][string]$DumpFile,
    [Parameter(Mandatory=$true)][string]$TargetDbName,
    [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } elseif ($env:POSTGRES_HOST) { $env:POSTGRES_HOST } else { "localhost" }),
    [string]$DbPort = $(if ($env:DB_PORT) { $env:DB_PORT } elseif ($env:POSTGRES_PORT) { $env:POSTGRES_PORT } else { "5432" }),
    [string]$DbUser = $(if ($env:DB_USER) { $env:DB_USER } elseif ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { "tejstitch_user" }),
    [string]$DockerContainer = ""
)

$ErrorActionPreference = "Stop"
if (-not (Test-Path $DumpFile)) { throw "Dump file not found: $DumpFile" }

$shaFile = "${DumpFile}.sha256"
if (Test-Path $shaFile) {
    $expected = ((Get-Content $shaFile -Raw).Trim().Split()[0]).ToUpper()
    $actual = (Get-FileHash -Path $DumpFile -Algorithm SHA256).Hash.ToUpper()
    if ($expected -ne $actual) { throw "SHA-256 checksum mismatch for $DumpFile" }
}

if ($TargetDbName -in @("postgres", "template0", "template1", "tejstitch_db")) {
    throw "Safety block: refuse to overwrite primary/system DB '$TargetDbName'. Specify a separate restore database."
}

if ($DockerContainer) {
    $exists = (& docker exec $DockerContainer psql -U $DbUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$TargetDbName'").Trim()
    if ($exists -eq "1") {
        throw "Safety block: database '$TargetDbName' already exists. Choose a fresh restore-verification database name."
    }
    & docker exec $DockerContainer createdb -U $DbUser $TargetDbName
    if ($LASTEXITCODE -ne 0) { throw "createdb failed" }
    Get-Content -Raw -Encoding Byte $DumpFile | Out-Null
    & cmd /c "docker exec -i $DockerContainer pg_restore -U $DbUser -d $TargetDbName --no-owner --no-acl --exit-on-error < `"$DumpFile`""
    if ($LASTEXITCODE -ne 0) { throw "docker pg_restore failed with exit code $LASTEXITCODE" }
    $tables = (& docker exec $DockerContainer psql -U $DbUser -d $TargetDbName -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'").Trim()
} else {
    if (-not $env:PGPASSWORD -and $env:POSTGRES_PASSWORD) { $env:PGPASSWORD = $env:POSTGRES_PASSWORD }
    if (-not $env:PGPASSWORD -and $env:DB_PASSWORD) { $env:PGPASSWORD = $env:DB_PASSWORD }
    $exists = (& psql -h $DbHost -p $DbPort -U $DbUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$TargetDbName'").Trim()
    if ($exists -eq "1") {
        throw "Safety block: database '$TargetDbName' already exists. Choose a fresh restore-verification database name."
    }
    & createdb -h $DbHost -p $DbPort -U $DbUser $TargetDbName
    if ($LASTEXITCODE -ne 0) { throw "createdb failed" }
    & pg_restore -h $DbHost -p $DbPort -U $DbUser -d $TargetDbName --no-owner --no-acl --exit-on-error $DumpFile
    if ($LASTEXITCODE -ne 0) { throw "pg_restore failed with exit code $LASTEXITCODE" }
    $tables = (& psql -h $DbHost -p $DbPort -U $DbUser -d $TargetDbName -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'").Trim()
}

Write-Output "RESTORE_VERIFIED: database=$TargetDbName public_tables=$tables source=$DumpFile"
