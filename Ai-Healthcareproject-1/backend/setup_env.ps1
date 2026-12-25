param(
    [Parameter(Mandatory = $true)]
    [string] $MongoUri,

    [string] $DatabaseName = "healthcare_ai"
)

$ErrorActionPreference = "Stop"

$backendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$envPath = Join-Path $backendDir ".env"

if ($MongoUri -notmatch "^mongodb(\+srv)?://") {
    throw "MongoUri must start with mongodb:// or mongodb+srv://"
}

@"
MONGO_URI=$MongoUri
DB_NAME=$DatabaseName
MONGO_TIMEOUT_MS=10000
MONGO_CONNECT_TIMEOUT_MS=10000
MONGO_SOCKET_TIMEOUT_MS=20000
MONGO_RETRY_ATTEMPTS=3
MONGO_RETRY_DELAY_SECONDS=2
MONGO_APP_NAME=AIHealthcareV4
"@ | Set-Content -Path $envPath -Encoding UTF8

Write-Host "Created $envPath"
