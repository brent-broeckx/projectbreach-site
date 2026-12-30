# Zips a finished Windows build into download/, where the site picks it up by itself.
#   npm run pack-game                                  uses the newest projectbreach/Builds/please-remain-alive_<version>
#   npm run pack-game -- -Build C:\path\to\build       uses another build folder
# The zip gets the name of the build folder.
param([string]$Build)
$ErrorActionPreference = 'Stop'
if (-not $Build) {
    $Build = Get-ChildItem (Join-Path $PSScriptRoot '..\..\projectbreach\Builds') -Directory -Filter 'please-remain-alive_*' | Sort-Object LastWriteTime | Select-Object -Last 1 -ExpandProperty FullName
    if (-not $Build) { throw 'There is no release build yet. Make one first: bash Tools/BuildGame.sh' }
}
$Build = (Resolve-Path $Build).Path
$folder = (Resolve-Path (Join-Path $PSScriptRoot '..\download')).Path
if (-not (Test-Path (Join-Path $Build 'pleaseremainalive.exe'))) { throw "No pleaseremainalive.exe in $Build" }

# A test build has a cheat menu in it (projectbreach/Assets/Breach/Runtime/DevMenu.cs). It must never reach the site.
$codes = 'Managed\Breach.Runtime.dll', 'il2cpp_data\Metadata\global-metadata.dat' | ForEach-Object { Join-Path $Build "pleaseremainalive_Data\$_" } | Where-Object { Test-Path $_ }
if (-not $codes) { throw "Found no game code in $Build, so it cannot be checked for the test menu." }
foreach ($code in $codes) {
    if ([Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($code)).Contains('BreachDevMenu')) {
        throw "$Build is a local build with the test menu in it. Make a release build first: bash Tools/BuildGame.sh"
    }
}

# Unity changes this file last. A build that is still being written must not be packed.
$stamp = (Get-Item (Join-Path $Build 'pleaseremainalive_Data\globalgamemanagers')).LastWriteTime
if (((Get-Date) - $stamp).TotalMinutes -lt 2) { throw 'This build changed less than two minutes ago. Wait until Unity is done.' }

$zip = Join-Path $folder ((Split-Path $Build -Leaf) + '.zip')
# Windows' own tar, because Compress-Archive stops at 2 GB. Unity's debug folders stay out.
# It is written elsewhere and moved into place when it is complete, so the site never offers half a file.
$temp = Join-Path $env:TEMP "breach-pack-$PID.zip"
& "$env:SystemRoot\System32\tar.exe" -a -c -f $temp --exclude '*DontShipItWithYourGame*' --exclude '*DoNotShip*' -C (Split-Path $Build) (Split-Path $Build -Leaf)
if ($LASTEXITCODE) { Remove-Item $temp -ErrorAction SilentlyContinue; throw "tar stopped with code $LASTEXITCODE" }
Move-Item $temp $zip -Force
(Get-Item $zip).LastWriteTime = Get-Date
'{0}  {1:N2} GB' -f $zip, ((Get-Item $zip).Length / 1GB)
Get-ChildItem $folder -Filter *.zip | Where-Object FullName -ne $zip | ForEach-Object { "Older zip still here, delete it if you like: $($_.Name)" }
