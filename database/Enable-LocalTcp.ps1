$ErrorActionPreference = 'Stop'
$tcp='HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL16.JDZMUSEUM\MSSQLServer\SuperSocketNetLib\Tcp'
$local = @(Get-ChildItem $tcp | Get-ItemProperty | Where-Object { $_.IpAddress -eq '127.0.0.1' })
if ($local.Count -ne 1) {throw 'Loopback not found'}
if ((Get-ChildItem $tcp | Get-ItemProperty | Where-Object { $_.Enabled -eq 1 -and $_.IpAddress -ne '127.0.0.1' })) {throw 'Other IPs enabled'}
if ([System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains 1433) {throw 'Port already in use'}
Set-ItemProperty -LiteralPath $tcp -Name ListenOnAllIPs -Value 0
Set-ItemProperty -LiteralPath $local[0].PSPath -Name TcpDynamicPorts -Value ''
Set-ItemProperty -LiteralPath $local[0].PSPath -Name TcpPort -Value '1433'
Set-ItemProperty -LiteralPath $local[0].PSPath -Name Enabled -Value 1
Set-ItemProperty -LiteralPath $tcp -Name Enabled -Value 1
Restart-Service -Name 'MSSQL$JDZMUSEUM'
