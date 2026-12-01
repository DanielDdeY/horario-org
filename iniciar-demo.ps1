param(
  [int]$Puerto = 8088,
  [string]$BaseDatos = (Join-Path ([IO.Path]::GetTempPath()) 'horario-organizador-demo\horario.db')
)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$rutas = @('C:\ghcup\bin', 'C:\ghcup\msys64\usr\bin', 'C:\Program Files\swipl\bin')
$env:Path = ($rutas -join ';') + ';' + $env:Path
if (!(Get-Command stack -ErrorAction SilentlyContinue)) { throw 'Stack debe estar instalado y disponible en el PATH.' }
$motor = Get-Command swipl -ErrorAction SilentlyContinue
if (!$motor) { throw 'SWI-Prolog debe estar instalado y disponible en el PATH.' }

# Reutiliza la caché de la demostración previa cuando esté disponible.
$cacheDemo = Join-Path ([IO.Path]::GetTempPath()) 'horario-org-m2b-stack'
$opciones = @('--skip-msys', '--no-install-msys')
if (!$env:STACK_ROOT -and (Test-Path -LiteralPath $cacheDemo)) { $opciones += @('--stack-root', $cacheDemo) }
& stack @opciones build
if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación del backend.' }
$instalacion = & stack @opciones path --local-install-root
if ($LASTEXITCODE -ne 0) { throw 'Stack no pudo localizar el ejecutable.' }
$ejecutable = Join-Path ($instalacion | Select-Object -Last 1).Trim() 'bin\horario-servidor.exe'
$directorioDatos = Split-Path -Parent ([IO.Path]::GetFullPath($BaseDatos))
New-Item -ItemType Directory -Force -Path $directorioDatos | Out-Null
$env:HORARIO_MODO_DEMO = '1'
$env:HORARIO_FRONTEND = Join-Path $PSScriptRoot 'frontend'
$env:HORARIO_PUERTO = [string]$Puerto
$env:HORARIO_BD = [IO.Path]::GetFullPath($BaseDatos)
$env:HORARIO_MIGRACIONES = Join-Path $PSScriptRoot 'backend\migrations'
$env:HORARIO_SWIPL = $motor.Source
$env:HORARIO_MOTOR_ARGS = '-q -f none -s prolog_engine/main.pl'
$env:HORARIO_MOTOR_DIR = $PSScriptRoot
Write-Host "Organizador disponible en http://localhost:$Puerto"
& $ejecutable
