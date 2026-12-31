# Ada Khata environment check - non-destructive, installs nothing.
$fail = 0
function Report($name, $status, $detail) {
    Write-Host ("[{0}] {1} {2}" -f $status, $name, $detail)
    if ($status -eq "FAIL") { $script:fail++ }
}
function Check-Cmd($name, $cmd, $args, $required) {
    $found = Get-Command $cmd -ErrorAction SilentlyContinue
    if ($found) {
        $ver = (& $cmd $args 2>&1 | Select-Object -First 1)
        Report $name "PASS" "- $ver"
    } elseif ($required) {
        Report $name "FAIL" "- not found on PATH"
    } else {
        Report $name "WARN" "- not found (needed for native Android builds)"
    }
}

Write-Host "Ada Khata environment check"
Write-Host "---------------------------"
Check-Cmd "Node.js" "node" "--version" $true
Check-Cmd "npm" "npm" "--version" $true
Check-Cmd "JDK (java)" "java" "-version" $false
Check-Cmd "adb" "adb" "version" $false

if ($env:ANDROID_HOME -and (Test-Path $env:ANDROID_HOME)) {
    Report "ANDROID_HOME" "PASS" "- $env:ANDROID_HOME"
} elseif (Test-Path "$env:LOCALAPPDATA\Android\Sdk") {
    Report "ANDROID_HOME" "WARN" "- not set, but SDK found at $env:LOCALAPPDATA\Android\Sdk"
} else {
    Report "ANDROID_HOME" "WARN" "- not set and no SDK found (install Android Studio for device builds)"
}

if ($env:JAVA_HOME -and (Test-Path $env:JAVA_HOME)) {
    Report "JAVA_HOME" "PASS" "- $env:JAVA_HOME"
} else {
    Report "JAVA_HOME" "WARN" "- not set (set it to your JDK 17 folder for native builds)"
}

Write-Host "---------------------------"
if ($fail -gt 0) {
    Write-Host "Result: $fail required item(s) missing. See SETUP_WINDOWS.md"
    exit 1
}
Write-Host "Result: OK for Guest mode development. WARN items are only needed for npx expo run:android."
