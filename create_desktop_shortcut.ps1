$ErrorActionPreference = "Stop"
$exe = Join-Path $PSScriptRoot "dist\ClearSpace\ClearSpace.exe"
if (-not (Test-Path $exe)) {
    Write-Error "ClearSpace.exe not found at $exe. Run build_exe.ps1 first."
    exit 1
}
$desktop = [Environment]::GetFolderPath("Desktop")
$lnkPath = Join-Path $desktop "ClearSpace.lnk"
$shell = New-Object -ComObject WScript.Shell
$sc = $shell.CreateShortcut($lnkPath)
$sc.TargetPath = $exe
$sc.WorkingDirectory = Split-Path $exe -Parent
$sc.IconLocation = "$exe,0"
$sc.Description = "ClearSpace — Windows Storage & File Organization Assistant"
$sc.Save()
Write-Output "Desktop shortcut created: $lnkPath"
