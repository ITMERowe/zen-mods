# Self-check on fake profiles in %TEMP%. Never touches the real Zen profile.
$ErrorActionPreference = 'Stop'
$tool = Join-Path $PSScriptRoot 'zen-transfer.ps1'
$t = Join-Path $env:TEMP "zentest-$(Get-Random)"
function Check($ok, $msg) { if (-not $ok) { throw "FAIL: $msg" }; Write-Host "ok: $msg" }
function New-Fake($root, $marker) {
    $p = Join-Path $root 'Profiles\abc.Default (release)'
    New-Item -ItemType Directory -Force "$p\chrome\zen-themes" | Out-Null
    Set-Content "$root\profiles.ini" "[Profile1]`nName=x`nPath=Profiles/other`nDefault=1`n[InstallABC]`nDefault=Profiles/abc.Default (release)"
    Set-Content "$p\prefs.js" $marker
    Set-Content "$p\chrome\zen-themes\mod.css" $marker
    Set-Content "$p\compatibility.ini" 'x'
    $p
}
try {
    $src = New-Fake "$t\a" 'SOURCE'
    $dst = New-Fake "$t\b" 'DEST'
    Set-Content "$src\places.sqlite" 'SOURCE-HISTORY'
    Set-Content "$src\zen-sessions.jsonlz4" 'SOURCE-SPACES'
    Set-Content "$src\logins.json" 'SOURCE-LOGINS'
    New-Item -ItemType Directory -Force "$src\storage\default\moz-extension+++id1", "$src\storage\default\https+++site" | Out-Null
    Set-Content "$src\storage\default\moz-extension+++id1\data" 'EXT'
    Set-Content "$dst\places.sqlite" 'DEST-HISTORY'
    & $tool export -ZenRoot "$t\a" -Zip "$t\p.zip" 3>$null
    & $tool import -ZenRoot "$t\b" -Zip "$t\p.zip"
    Check ((Get-Content "$dst\chrome\zen-themes\mod.css") -eq 'SOURCE') 'mods copied'
    Check ((Get-Content "$dst\storage\default\moz-extension+++id1\data") -eq 'EXT') 'extension data copied'
    Check ((Get-Content "$dst\places.sqlite") -eq 'DEST-HISTORY') 'local history kept'
    Check (-not (Test-Path "$dst\zen-sessions.jsonlz4") -and -not (Test-Path "$dst\logins.json") -and -not (Test-Path "$dst\storage\default\https+++site")) 'spaces, logins, site data not copied'
    Check (-not (Test-Path "$dst\compatibility.ini")) 'compatibility.ini removed'
    $bak = @(Get-ChildItem "$t\b\Profiles" -Filter '*.backup-*')
    Check ($bak.Count -eq 1 -and (Get-Content "$($bak[0].FullName)\prefs.js") -eq 'DEST') 'old profile backed up'
    Set-Content "$t\bad.zip" 'junk'
    $failed = $false; try { & $tool import -ZenRoot "$t\b" -Zip "$t\bad.zip" } catch { $failed = $true }
    Check ($failed -and (Get-Content "$dst\prefs.js") -eq 'SOURCE') 'bad zip leaves profile untouched'
}
finally { Remove-Item -LiteralPath $t -Recurse -Force -ErrorAction SilentlyContinue }
