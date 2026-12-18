param(
    [string]$Tomcat = 'D:\Tomcat\apache-tomcat-10.0.27',
    [int]$Port = 18080,
    [switch]$Stop
)

$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot 'target'
$base = Join-Path $root 'museum-tomcat'
$app = Join-Path $root 'restful-1.0-SNAPSHOT.war'
$runtime = Join-Path $base 'museum.war'
$javaArgs = @("-Dcatalina.home=$Tomcat", "-Dcatalina.base=$base", "-Djava.io.tmpdir=$base\temp",
    '-Dfile.encoding=UTF-8', "-Djava.util.logging.config.file=$base\conf\logging.properties",
    '-Djava.util.logging.manager=org.apache.juli.ClassLoaderLogManager',
    '-cp', "$Tomcat\bin\bootstrap.jar;$Tomcat\bin\tomcat-juli.jar", 'org.apache.catalina.startup.Bootstrap')
$credentials = Join-Path $env:LOCALAPPDATA 'JingdezhenMuseum\app.xml'
if (!(Test-Path -LiteralPath "$Tomcat\bin\bootstrap.jar")) { throw 'Set -Tomcat to the Tomcat 10 directory.' }
if ($Stop) {
    if (!(Test-Path -LiteralPath "$base\conf\server.xml")) { throw 'No local server configuration found.' }
    & java @javaArgs stop
    exit $LASTEXITCODE
}
if (!(Test-Path -LiteralPath $app)) { throw 'Run mvn package first.' }
$listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
if ($listeners.Port -contains $Port -or $listeners.Port -contains 18005 -or $Port -eq 18005) {
    throw "Port $Port or 18005 is already in use."
}
foreach ($dir in 'conf','logs','temp','work','webapps') {
    New-Item -ItemType Directory -Force -Path "$base\$dir" | Out-Null
}
foreach ($name in 'web.xml','context.xml','catalina.properties','logging.properties') {
    Copy-Item -LiteralPath "$Tomcat\conf\$name" -Destination "$base\conf"
}
Copy-Item -LiteralPath $app -Destination $runtime
$docBase = [System.Security.SecurityElement]::Escape($runtime)
$shutdown = [Guid]::NewGuid().ToString('N')
@"
<Server address="127.0.0.1" port="18005" shutdown="$shutdown">
    <Service name="Catalina">
        <Connector address="127.0.0.1" port="$Port" protocol="HTTP/1.1" URIEncoding="UTF-8" maxPostSize="9437184" />
        <Engine name="Catalina" defaultHost="localhost">
            <Host name="localhost" appBase="webapps" autoDeploy="false" deployOnStartup="false" unpackWARs="true">
                <Context path="/museum" docBase="$docBase" />
            </Host>
        </Engine>
    </Service>
</Server>
"@ | Set-Content -LiteralPath "$base\conf\server.xml" -Encoding UTF8
try {
    if (!$env:MUSEUM_DB_USER -and (Test-Path -LiteralPath $credentials)) {
        $login = Import-Clixml -LiteralPath $credentials
        $env:MUSEUM_DB_USER = $login.UserName
        $env:MUSEUM_DB_PASSWORD = $login.GetNetworkCredential().Password
    }
    if (!$env:MUSEUM_DB_USER -or !$env:MUSEUM_DB_PASSWORD) { throw 'Initialize the museum database first.' }
    Write-Host "http://127.0.0.1:$Port/museum/"
    & java @javaArgs start
    if ($LASTEXITCODE -ne 0) { throw 'Tomcat failed to start.' }
} finally {
    if ($login) {
        $env:MUSEUM_DB_USER = $null
        $env:MUSEUM_DB_PASSWORD = $null
    }
}
