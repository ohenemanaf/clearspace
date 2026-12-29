; ClearSpace Per-User Windows Installer (Inno Setup 6)
; Requires NO Administrator privileges (PrivilegesRequired=lowest)

#ifndef MyAppVersion
  #define MyAppVersion "3.1.0"
#endif

[Setup]
AppId={{8E9B7D42-5C3A-4E21-B19F-6F3A9C8E4B11}
AppName=ClearSpace
AppVersion={#MyAppVersion}
AppPublisher=ohenemanaf
AppPublisherURL=https://github.com/ohenemanaf/clearspace
AppSupportURL=https://github.com/ohenemanaf/clearspace/issues
AppUpdatesURL=https://github.com/ohenemanaf/clearspace/releases/latest
DefaultDirName={localappdata}\Programs\ClearSpace
DefaultGroupName=ClearSpace
AllowNoIcons=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
OutputDir=..\dist\installer
OutputBaseFilename=ClearSpace-Windows-Setup
SetupIconFile=..\clearspace\webui\assets\clearspace.ico
UninstallDisplayIcon={app}\ClearSpace.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\dist\ClearSpace\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\ClearSpace"; Filename: "{app}\ClearSpace.exe"
Name: "{group}\ClearSpace (Demo Sandbox)"; Filename: "{app}\ClearSpace.exe"; Parameters: "--demo"
Name: "{autodesktop}\ClearSpace"; Filename: "{app}\ClearSpace.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\ClearSpace.exe"; Description: "{cm:LaunchProgram,ClearSpace}"; Flags: nowait postinstall skipifsilent
