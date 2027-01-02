# Read-only. Decrypt the one-purpose device key under the Windows user who set it up.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][ValidateSet('mid','final')][string]$Period)
$ErrorActionPreference = 'Stop'
$keyPath = Join-Path $env:LOCALAPPDATA 'AlgorithmWorld\2027-1.reader'
if (!(Test-Path -LiteralPath $keyPath)) { throw 'Report reader is not configured for this Windows profile.' }
$secure = Get-Content -Raw -LiteralPath $keyPath | ConvertTo-SecureString
$handler = [System.Net.Http.HttpClientHandler]::new()
$handler.AllowAutoRedirect = $false
$client = [System.Net.Http.HttpClient]::new($handler)
$client.Timeout = [TimeSpan]::FromSeconds(25)
try {
  $device = [System.Net.NetworkCredential]::new('', $secure)
  $client.DefaultRequestHeaders.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$device.Password)
  $url = 'https://hgu-lantern-cafe.nicole-family-27da2896.workers.dev/term-report/2027-1/' + $Period
  $res = $client.GetAsync($url).GetAwaiter().GetResult()
  if ([int]$res.StatusCode -eq 204) {
    Write-Output ('{"term":"2027-1","period":"' + $Period + '","status":"not-ready"}')
    return
  }
  if ([int]$res.StatusCode -ne 200) { throw ('Report unavailable (HTTP ' + [int]$res.StatusCode + ').') }
  $data = $res.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
  if ($data.term -ne '2027-1' -or $data.period -ne $Period -or $data.status -ne 'closed' -or $data.groups.Count -ne 3) {
    throw 'Invalid report envelope.'
  }
  $data | ConvertTo-Json -Depth 10 -Compress
} finally {
  $client.Dispose()
  $secure.Dispose()
}
