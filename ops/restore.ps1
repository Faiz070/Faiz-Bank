param([Parameter(Mandatory = $true)][string]$BackupFile, [switch]$Force)
$ErrorActionPreference = "Stop"
if (-not $Force) { throw "Restore replaces database tables. Review the backup, then pass -Force to continue." }
$path = (Resolve-Path -LiteralPath $BackupFile).Path
if ((Get-Item -LiteralPath $path).Length -eq 0) { throw "Backup file is empty." }
$sql = [System.IO.File]::ReadAllText($path)
if ([string]::IsNullOrWhiteSpace($sql)) { throw "Backup file is empty." }
$sql | docker compose --env-file .env exec -T mysql sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
if ($LASTEXITCODE -ne 0) { throw "Restore failed with exit code $LASTEXITCODE" }
Write-Output "Restore completed from $path"
