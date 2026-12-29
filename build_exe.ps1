$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot
$py = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) {
    Write-Error "Virtual environment not found at $py"
    exit 1
}

& $py "clearspace\webui\icon_gen.py"

& $py -m PyInstaller `
    --onedir `
    --windowed `
    --noconfirm `
    --name ClearSpace `
    --icon "clearspace\webui\assets\clearspace.ico" `
    --add-data "clearspace\webui\assets;clearspace\webui\assets" `
    --collect-all webview `
    --collect-all pythonnet `
    --collect-all clr_loader `
    main.py

Write-Output ""
Write-Output "Build complete: $(Join-Path $PSScriptRoot 'dist\ClearSpace\ClearSpace.exe')"
