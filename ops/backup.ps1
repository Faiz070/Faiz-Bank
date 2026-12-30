param([string]$OutputDirectory = "backups")
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$destination = Join-Path $root $OutputDirectory
New-Item -ItemType Directory -Force -Path $destination | Out-Null
$file = Join-Path $destination ("bank-{0}.sql" -f (Get-Date -Format "yyyyMMdd-HHmmss"))
$dump = docker compose --env-file .env exec -T mysql sh -c 'exec mysqldump --single-transaction --routines --triggers --events --hex-blob -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
if ($LASTEXITCODE -ne 0) { throw "mysqldump failed with exit code $LASTEXITCODE" }
[System.IO.File]::WriteAllText($file, ($dump -join "`n"), [System.Text.UTF8Encoding]::new($false))
Write-Output "Database backup written to $file"
