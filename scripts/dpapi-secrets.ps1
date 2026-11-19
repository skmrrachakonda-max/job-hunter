<#
.SYNOPSIS
  Windows DPAPI Secret Vault for Job Hunter
.DESCRIPTION
  Safely stores and retrieves credentials encrypted with the current Windows user's DPAPI key.
.PARAMETER Action
  'get', 'set', 'list', 'remove'
.PARAMETER Name
  The secret name (e.g. REED_API_KEY, GMAIL_REFRESH_TOKEN)
.PARAMETER Value
  The plaintext value to store (for 'set' action)
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)]
  [ValidateSet('get', 'set', 'list', 'remove')]
  [string]$Action,

  [Parameter(Mandatory=$false)]
  [ValidatePattern('^[A-Z0-9_]{2,64}$')]
  [string]$Name,

  [Parameter(Mandatory=$false)]
  [string]$Value
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Security

$vaultDir = Join-Path $env:LOCALAPPDATA "JobHunter\vault"
if (-not (Test-Path $vaultDir)) {
  New-Item -ItemType Directory -Path $vaultDir -Force | Out-Null
}

# Optional static entropy bound to the current application scope
$entropy = [System.Text.Encoding]::UTF8.GetBytes("JobHunter_DPAPI_Entropy_v1")

switch ($Action) {
  'set' {
    if (-not $Name) { throw "Parameter -Name is required for action 'set'." }
    if ($null -eq $Value) { throw "Parameter -Value is required for action 'set'." }

    $plainBytes = [System.Text.Encoding]::UTF8.GetBytes($Value)
    $cipherBytes = [System.Security.Cryptography.ProtectedData]::Protect(
      $plainBytes,
      $entropy,
      [System.Security.Cryptography.DataProtectionScope]::CurrentUser
    )
    $filePath = Join-Path $vaultDir "$Name.dpapi"
    [System.IO.File]::WriteAllBytes($filePath, $cipherBytes)
    Write-Host "Secret '$Name' successfully encrypted and saved to DPAPI vault."
  }

  'get' {
    if (-not $Name) { throw "Parameter -Name is required for action 'get'." }
    $filePath = Join-Path $vaultDir "$Name.dpapi"
    if (-not (Test-Path $filePath)) {
      [Console]::Error.WriteLine("SECRET_NOT_FOUND:$Name")
      exit 1
    }
    $cipherBytes = [System.IO.File]::ReadAllBytes($filePath)
    $plainBytes = [System.Security.Cryptography.ProtectedData]::Unprotect(
      $cipherBytes,
      $entropy,
      [System.Security.Cryptography.DataProtectionScope]::CurrentUser
    )
    $plainText = [System.Text.Encoding]::UTF8.GetString($plainBytes)
    # Output cleanly with no trailing newline
    [Console]::Out.Write($plainText)
  }

  'list' {
    Get-ChildItem -Path $vaultDir -Filter "*.dpapi" | ForEach-Object {
      [System.IO.Path]::GetFileNameWithoutExtension($_.Name)
    }
  }

  'remove' {
    if (-not $Name) { throw "Parameter -Name is required for action 'remove'." }
    $filePath = Join-Path $vaultDir "$Name.dpapi"
    if (Test-Path $filePath) {
      Remove-Item -Path $filePath -Force
      Write-Host "Secret '$Name' removed from DPAPI vault."
    }
  }
}
