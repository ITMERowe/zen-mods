# Export or import a Zen Browser profile (Windows).
param(
    [ValidateSet('export', 'import')][string]$Mode,
    [string]$Zip = (Join-Path $PSScriptRoot 'zen-profile.zip'),
    [string]$ZenRoot = (Join-Path $env:APPDATA 'zen'),
    [string]$ProfilePath   # set only if auto-detection fails
)
$ErrorActionPreference = 'Stop'
# Only these are copied. History, bookmarks, spaces, tabs, cookies and saved logins are not listed.
$include = 'prefs.js', 'user.js', 'xulstore.json', 'search.json.mozlz4', 'handlers.json', 'containers.json',
    'chrome', 'zen-themes.json', 'zen-keyboard-shortcuts.json',
    'extensions', 'extensions.json', 'extension-preferences.json', 'extension-settings.json', 'addons.json',
    'browser-extension-data', 'storage-sync-v2.sqlite', 'storage-sync-v2.sqlite-wal',
    'storage\default\moz-extension+++*'

function Copy-Included($from, $to) {
    foreach ($pattern in $include) {
        foreach ($item in @(Get-Item -Path (Join-Path ([WildcardPattern]::Escape($from)) $pattern) -Force -ErrorAction SilentlyContinue)) {
            $target = Join-Path $to $item.FullName.Substring($from.Length + 1)
            New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
            if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
            Copy-Item -LiteralPath $item.FullName -Destination $target -Recurse -Force
        }
    }
    # Drop Firefox account / sync settings: they belong to the signed-in user, not the setup.
    $prefs = Join-Path $to 'prefs.js'
    if (Test-Path -LiteralPath $prefs) {
        $kept = @(Get-Content -LiteralPath $prefs -Encoding UTF8 | Where-Object { $_ -notmatch '^user_pref\("(services\.sync|identity\.fxaccounts)\.' })
        [IO.File]::WriteAllLines($prefs, [string[]]$kept)
    }
}
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Find-ZenProfile {
    $ini = Join-Path $ZenRoot 'profiles.ini'
    if (-not (Test-Path -LiteralPath $ini)) { throw "No profiles.ini in $ZenRoot. Install Zen and open it once." }
    $sections = @(); $current = $null
    foreach ($line in Get-Content -LiteralPath $ini -Encoding UTF8) {
        if ($line -match '^\[(.+)\]$') { $current = @{ Name = $matches[1] }; $sections += $current }
        elseif ($current -and $line -match '^([^=]+)=(.*)$') { $current[$matches[1]] = $matches[2] }
    }
    # [Install...] Default= is the profile Zen really opens; Default=1 is the older marker.
    $paths = @($sections | Where-Object { $_.Name -like 'Install*' -and $_.Default } | ForEach-Object { $_.Default } | Select-Object -Unique)
    if (-not $paths) { $paths = @($sections | Where-Object { $_.Default -eq '1' } | ForEach-Object { $_.Path }) }
    if (-not $paths) { $paths = @($sections | Where-Object { $_.Path } | ForEach-Object { $_.Path }) }
    if ($paths.Count -ne 1) { throw "Cannot pick one profile. Rerun with -ProfilePath (see about:profiles, Root Directory)." }
    $p = $paths[0] -replace '/', '\'
    if ([IO.Path]::IsPathRooted($p)) { $p } else { Join-Path $ZenRoot $p }
}

if (-not $Mode) {
    $choice = Read-Host "1 = Export from this PC, 2 = Import to this PC"
    $Mode = switch ($choice) { '1' { 'export' } '2' { 'import' } default { throw 'Enter 1 or 2.' } }
}
if (Get-Process -Name zen -ErrorAction SilentlyContinue) { throw 'Zen is running. Close it completely, then run again.' }

if (-not $ProfilePath) { $ProfilePath = Find-ZenProfile }
$ProfilePath = [IO.Path]::GetFullPath($ProfilePath).TrimEnd('\')
$Zip = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Zip)

if ($Mode -eq 'export') {
    if (-not (Test-Path -LiteralPath (Join-Path $ProfilePath 'prefs.js'))) { throw "Not a Zen profile: $ProfilePath" }
    if (Test-Path -LiteralPath $Zip) { throw "$Zip already exists. Move or delete it first." }
    if ($Zip.StartsWith("$ProfilePath\", [StringComparison]::OrdinalIgnoreCase)) { throw 'Save the zip outside the profile folder.' }
    $picked = Join-Path ([IO.Path]::GetTempPath()) "zen-export-$(Get-Random)"
    try { Copy-Included $ProfilePath $picked; [IO.Compression.ZipFile]::CreateFromDirectory($picked, $Zip) }
    catch { if (Test-Path -LiteralPath $Zip) { Remove-Item -LiteralPath $Zip }; throw }
    finally { if (Test-Path -LiteralPath $picked) { Remove-Item -LiteralPath $picked -Recurse -Force } }
    Write-Host "Exported to $Zip"
    Write-Warning 'Extension data and settings can hold tokens or private info. Keep the zip private and delete it after import.'
}
else {
    if (-not (Test-Path -LiteralPath $Zip)) { throw "Zip not found: $Zip" }
    $archive = [IO.Compression.ZipFile]::OpenRead($Zip)
    try { $valid = [bool]($archive.Entries | Where-Object { $_.FullName -eq 'prefs.js' }) } finally { $archive.Dispose() }
    if (-not $valid) { throw 'This zip is not a Zen profile export (no prefs.js).' }

    # Extract to a temp folder first, so a bad zip never touches the current profile.
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $staging = "$ProfilePath.new-$stamp"
    $backup = "$ProfilePath.backup-$stamp"
    $unzipped = "$ProfilePath.unzip-$stamp"
    try {
        [IO.Compression.ZipFile]::ExtractToDirectory($Zip, $unzipped)
        # Start from this PC's profile so its history and spaces stay, then lay the setup on top.
        if (Test-Path -LiteralPath $ProfilePath) { Copy-Item -LiteralPath $ProfilePath -Destination $staging -Recurse -Force }
        else { New-Item -ItemType Directory $staging | Out-Null }
        Copy-Included $unzipped $staging
        # Removing these makes Zen rescan the extensions.
        foreach ($name in 'compatibility.ini', 'addonStartup.json.lz4', 'parent.lock') {
            $f = Join-Path $staging $name
            if (Test-Path -LiteralPath $f) { Remove-Item -LiteralPath $f }
        }
        $hadProfile = Test-Path -LiteralPath $ProfilePath
        if ($hadProfile) { Rename-Item -LiteralPath $ProfilePath -NewName (Split-Path $backup -Leaf) }
        try { Rename-Item -LiteralPath $staging -NewName (Split-Path $ProfilePath -Leaf) }
        catch { if ($hadProfile) { Rename-Item -LiteralPath $backup -NewName (Split-Path $ProfilePath -Leaf) }; throw }
    }
    finally {
        foreach ($d in $staging, $unzipped) { if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force } }
    }
    Write-Host 'Import done. Start Zen.'
    if ($hadProfile) { Write-Host "Old profile kept at $backup" }
}
