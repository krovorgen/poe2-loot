# Downloads the daily T15 Expedition filter into the Path of Exile 2 folder.
# Started from a console, it also adds itself to the Task Scheduler. Administrator rights are not needed.
# To stop the updates, delete the task "T15 Expedition".
$ErrorActionPreference = 'Stop'
$site = 'https://krovorgen.github.io/poe2-loot/filters'
$folder = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'My Games\Path of Exile 2'
$filter = Join-Path $folder 'T15-Expedition.filter'
$self = Join-Path $folder 'T15-Expedition.ps1'

# The game must never find a half of the file.
$build = Invoke-RestMethod "$site/latest.json"
Invoke-RestMethod "$site/T15-Expedition.filter?v=$($build.sha256)" -OutFile "$filter.tmp"
if ((Get-FileHash "$filter.tmp").Hash -ne $build.sha256) { throw 'The download is broken, the old filter stays.' }
Move-Item "$filter.tmp" $filter -Force

# The scheduled copy has nothing more to do.
if ($PSCommandPath -eq $self) { return }

Invoke-RestMethod "$site/T15-Expedition.ps1" -OutFile $self
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$self`""
$daily = New-ScheduledTaskTrigger -Daily -At 12:00
# Without a user name this trigger needs an administrator, and right after logon the network may be down.
$logon = New-ScheduledTaskTrigger -AtLogOn -User ([Security.Principal.WindowsIdentity]::GetCurrent().Name)
$logon.Delay = 'PT1M'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries
Register-ScheduledTask 'T15 Expedition' -Action $action -Trigger $daily, $logon -Settings $settings -Force | Out-Null
"OK: $filter"
