# Compila el lanzador de Windows (tools/launcher.cs) a build/CAP-Prof-Launcher.exe
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (-not (Test-Path $csc)) { throw 'No se encontró csc.exe (.NET Framework 4.x)' }
$out = Join-Path $root 'build\CAP-Prof-Launcher.exe'
& $csc /nologo /target:winexe /platform:anycpu /optimize+ "/win32icon:$(Join-Path $root 'build\icon.ico')" "/out:$out" (Join-Path $root 'tools\launcher.cs')
if ($LASTEXITCODE -ne 0) { throw "csc falló con código $LASTEXITCODE" }
Write-Output "Lanzador creado: $out"
