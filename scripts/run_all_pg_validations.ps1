# ==============================================================================
# Isolated PostgreSQL / Supabase Test Execution Runner
# ==============================================================================
$ErrorActionPreference = "Stop"

$pgCtl = "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe"
$psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
$dataDir = Resolve-Path ".\.tmp_pg_cluster"
$port = 55432

Write-Host ">>> Starting isolated local PostgreSQL 18 server on port $port..." -ForegroundColor Cyan
& $pgCtl -D $dataDir -o "-p $port -F" start
Start-Sleep -Seconds 3

try {
  Write-Host ">>> Initializing database 'nisarg_test_clean'..." -ForegroundColor Cyan
  & $psql -h 127.0.0.1 -p $port -U postgres -d postgres -c "DROP DATABASE IF EXISTS nisarg_test_clean WITH (FORCE);"
  & $psql -h 127.0.0.1 -p $port -U postgres -d postgres -c "CREATE DATABASE nisarg_test_clean;"

  Write-Host ">>> Executing test_pg_notifications.sql against nisarg_test_clean..." -ForegroundColor Cyan
  & $psql -h 127.0.0.1 -p $port -U postgres -d nisarg_test_clean -f "scripts/test_pg_notifications.sql"
  if ($LASTEXITCODE -ne 0) {
    throw "scripts/test_pg_notifications.sql failed with exit code $LASTEXITCODE"
  }

  Write-Host ">>> Initializing database 'nisarg_test_existing'..." -ForegroundColor Cyan
  & $psql -h 127.0.0.1 -p $port -U postgres -d postgres -c "DROP DATABASE IF EXISTS nisarg_test_existing WITH (FORCE);"
  & $psql -h 127.0.0.1 -p $port -U postgres -d postgres -c "CREATE DATABASE nisarg_test_existing;"

  Write-Host ">>> Executing test_pg_existing_database.sql against nisarg_test_existing..." -ForegroundColor Cyan
  & $psql -h 127.0.0.1 -p $port -U postgres -d nisarg_test_existing -f "scripts/test_pg_existing_database.sql"
  if ($LASTEXITCODE -ne 0) {
    throw "scripts/test_pg_existing_database.sql failed with exit code $LASTEXITCODE"
  }

  Write-Host ">>> ALL POSTGRESQL ENGINE TESTS COMPLETED SUCCESSFULLY! <<<" -ForegroundColor Green
}
finally {
  Write-Host ">>> Stopping isolated local PostgreSQL 18 server..." -ForegroundColor Cyan
  & $pgCtl -D $dataDir stop
}

