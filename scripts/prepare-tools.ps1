# Pripravi mapo tools/: arduino-cli.exe, jedro arduino:avr in (neobvezno) gonilnik CH340.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$tools = Join-Path $root 'tools'
New-Item -ItemType Directory -Force -Path $tools | Out-Null

$zip = Join-Path $tools 'arduino-cli.zip'
Invoke-WebRequest -Uri 'https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Windows_64bit.zip' -OutFile $zip
Expand-Archive -Path $zip -DestinationPath $tools -Force
Remove-Item $zip

$env:ARDUINO_DIRECTORIES_DATA = Join-Path $tools 'arduino-data'
$env:ARDUINO_DIRECTORIES_USER = Join-Path $tools 'arduino-user'
$env:ARDUINO_DIRECTORIES_DOWNLOADS = Join-Path $tools 'arduino-dl'
& (Join-Path $tools 'arduino-cli.exe') core update-index
if ($LASTEXITCODE -ne 0) { throw 'core update-index ni uspel' }
& (Join-Path $tools 'arduino-cli.exe') core install arduino:avr
if ($LASTEXITCODE -ne 0) { throw 'core install ni uspel' }
Remove-Item -Recurse -Force $env:ARDUINO_DIRECTORIES_DOWNLOADS, $env:ARDUINO_DIRECTORIES_USER -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force (Join-Path $env:ARDUINO_DIRECTORIES_DATA 'staging') -ErrorAction SilentlyContinue

# Gonilnik CH340 (best effort - če prenos ne uspe, se gradi brez njega)
$drv = Join-Path $tools 'drivers'
New-Item -ItemType Directory -Force -Path $drv | Out-Null
try {
  Invoke-WebRequest -Uri 'https://www.wch-ic.com/downloads/file/65.html' -OutFile (Join-Path $drv 'CH341SER.zip') -UserAgent 'Mozilla/5.0'
  Expand-Archive -Path (Join-Path $drv 'CH341SER.zip') -DestinationPath $drv -Force
  Remove-Item (Join-Path $drv 'CH341SER.zip')
  $exe = Get-ChildItem -Path $drv -Recurse -Filter 'CH341SER.EXE' | Select-Object -First 1
  if ($exe -and $exe.DirectoryName -ne $drv) { Copy-Item $exe.FullName (Join-Path $drv 'CH341SER.EXE') -Force }
} catch { Write-Warning "Gonilnika CH340 ni bilo mogoče prenesti: $_" }
