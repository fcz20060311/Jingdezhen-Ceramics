param([string]$Instance = 'lpc:.\JDZMUSEUM')

$ErrorActionPreference = 'Stop'
$folder = Join-Path $env:LOCALAPPDATA 'JingdezhenMuseum'
$credentials = Join-Path $folder 'app.xml'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$settings = New-Object System.Data.SqlClient.SqlConnectionStringBuilder
$settings['Data Source'] = $Instance
$settings['Integrated Security'] = $true
$settings['Initial Catalog'] = 'master'
$settings['Connect Timeout'] = 8
$conn = New-Object System.Data.SqlClient.SqlConnection($settings.ConnectionString)
try {
    $conn.Open()
    $cmd = $conn.CreateCommand()
    $cmd.CommandTimeout = 60
    $sql = Get-Content -LiteralPath "$PSScriptRoot\init.sql" -Raw -Encoding UTF8
    foreach ($batch in ($sql -split '(?im)^GO\s*$')) {
        if (!$batch.Trim()) { continue }
        $cmd.CommandText = $batch
        $null = $cmd.ExecuteNonQuery()
    }
    $cmd.CommandText = "SELECT COUNT(*) FROM sys.server_principals WHERE name = N'jdz_exhibition'"
    if ($cmd.ExecuteScalar() -eq 0) {
        $bytes = New-Object byte[] 30
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        $rng.GetBytes($bytes)
        $rng.Dispose()
        $secret = 'A7#z' + [Convert]::ToBase64String($bytes)
        $login = New-Object System.Management.Automation.PSCredential('jdz_exhibition', (ConvertTo-SecureString $secret -AsPlainText -Force))
        $login | Export-Clixml -LiteralPath $credentials
        $cmd.CommandText = "CREATE LOGIN jdz_exhibition WITH PASSWORD = '$secret', DEFAULT_DATABASE = JingdezhenMuseum, CHECK_POLICY = ON"
        $null = $cmd.ExecuteNonQuery()
    } elseif (!(Test-Path -LiteralPath $credentials)) {
        throw 'Login already exists. Supply MUSEUM_DB_USER and MUSEUM_DB_PASSWORD or recover the local credential file.'
    }
    $cmd.CommandText = @"
IF USER_ID(N'jdz_exhibition') IS NULL
    CREATE USER jdz_exhibition FOR LOGIN jdz_exhibition WITH DEFAULT_SCHEMA = dbo;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.Category TO jdz_exhibition;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.Exhibit TO jdz_exhibition;
SELECT CONCAT(DB_NAME(), ' | categories: ', (SELECT COUNT(*) FROM dbo.Category), ' | exhibits: ', (SELECT COUNT(*) FROM dbo.Exhibit));
"@
    $cmd.ExecuteScalar()
} finally {
    $conn.Dispose()
}
