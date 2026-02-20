# PowerShell script to build Calorie Calculator Windows executable
Write-Host "Building Calorie Calculator executable..." -ForegroundColor Cyan
Write-Host ""

# Step 1: Clean up target folder if it exists
Write-Host "Step 0: Cleaning up previous build..." -ForegroundColor Gray
if (Test-Path "target") {
    Write-Host "Removing target folder..." -ForegroundColor Gray
    # Try to remove target folder, with retries
    $maxRetries = 3
    $retryCount = 0
    $deleted = $false
    
    while ($retryCount -lt $maxRetries -and -not $deleted) {
        try {
            Remove-Item -Path "target" -Recurse -Force -ErrorAction Stop
            $deleted = $true
            Write-Host "Target folder removed successfully." -ForegroundColor Green
        } catch {
            $retryCount++
            if ($retryCount -lt $maxRetries) {
                Write-Host "Retry ${retryCount}/${maxRetries}: Waiting before retry..." -ForegroundColor Yellow
                Start-Sleep -Seconds 2
            } else {
                Write-Host "Warning: Could not fully remove target folder. Continuing anyway..." -ForegroundColor Yellow
                Write-Host "You may need to close any applications using files in the target folder." -ForegroundColor Yellow
            }
        }
    }
}
Write-Host ""

# Step 1: Build the fat JAR
Write-Host "Step 1: Building fat JAR with all dependencies..." -ForegroundColor Yellow
& mvn clean package

if ($LASTEXITCODE -ne 0) {
    Write-Host "Build failed!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "Step 2: Creating Windows executable with jpackage..." -ForegroundColor Yellow
Write-Host "Cleaning temporary files..." -ForegroundColor Gray

# Use very short paths to avoid Windows 32000 character limit
# Create temp directory in root C: drive for shortest possible path
$shortTempDir = "C:\jpt"
$shortDestDir = "target\dist"

# CRITICAL: Remove any existing dist folder to prevent recursive loops
if (Test-Path $shortDestDir) {
    Write-Host "Removing existing dist folder to prevent recursion..." -ForegroundColor Yellow
    $maxRetries = 5
    $retryCount = 0
    $deleted = $false
    while ($retryCount -lt $maxRetries -and -not $deleted) {
        try {
            Remove-Item -Path $shortDestDir -Recurse -Force -ErrorAction Stop
            $deleted = $true
            Write-Host "Dist folder removed successfully." -ForegroundColor Green
        } catch {
            $retryCount++
            if ($retryCount -lt $maxRetries) {
                Write-Host "Retry ${retryCount}/${maxRetries}: Waiting before retry..." -ForegroundColor Yellow
                Start-Sleep -Seconds 2
            } else {
                Write-Host "ERROR: Could not remove dist folder. Please manually delete: $shortDestDir" -ForegroundColor Red
                Write-Host "This folder may be causing the recursive loop issue." -ForegroundColor Red
                Read-Host "Press Enter to exit"
                exit 1
            }
        }
    }
}

# Check current path length and warn if too long
$currentPath = (Get-Location).Path
if ($currentPath.Length -gt 50) {
    Write-Host ""
    Write-Host "WARNING: Current path is long: $currentPath" -ForegroundColor Yellow
    Write-Host "If build fails with path length error, try:" -ForegroundColor Yellow
    Write-Host "  .\build-exe-short-path.ps1" -ForegroundColor Cyan
    Write-Host "This will build from C:\build\calcalc (shorter path)" -ForegroundColor Gray
    Write-Host ""
}

# Clean up any previous jpackage temp files
if (Test-Path $shortTempDir) {
    Remove-Item -Path $shortTempDir -Recurse -Force -ErrorAction SilentlyContinue
}
# Also clean old temp location
$oldTempDir = "$env:TEMP\jpackage-temp"
if (Test-Path $oldTempDir) {
    Remove-Item -Path $oldTempDir -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host "Using short paths to avoid Windows path length limitations..." -ForegroundColor Gray
Write-Host ""

# Get absolute paths to avoid any path resolution issues
$projectRoot = (Get-Location).Path
$jarFile = Join-Path $projectRoot "target\calorie-macro-calculator-1.0.0-fat.jar"
$destDir = Join-Path $projectRoot "target\dist"

# Check if JAR exists
if (-not (Test-Path $jarFile)) {
    Write-Host "Error: JAR file not found at $jarFile" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Step 2.5: Find JavaFX modules for jpackage
Write-Host "Step 2.5: Locating JavaFX modules..." -ForegroundColor Yellow
$javafxVersion = "21.0.2"
$javafxModules = @(
    "javafx.base",
    "javafx.controls", 
    "javafx.graphics",
    "javafx.web",
    "javafx.fxml",
    "javafx.media"
)

# First, try to copy JavaFX dependencies to a local directory
$javafxLibsDir = Join-Path $projectRoot "target\javafx-libs"
if (-not (Test-Path $javafxLibsDir)) {
    Write-Host "Copying JavaFX dependencies..." -ForegroundColor Gray
    & mvn dependency:copy-dependencies -DoutputDirectory=target\javafx-libs "-DincludeArtifactIds=javafx-controls,javafx-web,javafx-fxml,javafx-base,javafx-graphics,javafx-media" | Out-Null
}

# Use the local javafx-libs directory if it exists
$javafxModulePath = @()
if (Test-Path $javafxLibsDir) {
    $javafxModulePath += $javafxLibsDir
    Write-Host "Found JavaFX modules in: $javafxLibsDir" -ForegroundColor Green
} else {
    # Fallback to Maven repository
    Write-Host "Checking Maven repository for JavaFX modules..." -ForegroundColor Gray
    $mavenRepo = "$env:USERPROFILE\.m2\repository"
    foreach ($module in $javafxModules) {
        $moduleJar = Join-Path $mavenRepo "org\openjfx\$module\$javafxVersion\$module-$javafxVersion.jar"
        $moduleJarWin = Join-Path $mavenRepo "org\openjfx\$module\$javafxVersion\$module-$javafxVersion-win.jar"
        
        if (Test-Path $moduleJar) {
            $moduleDir = Split-Path $moduleJar -Parent
            if ($javafxModulePath -notcontains $moduleDir) {
                $javafxModulePath += $moduleDir
            }
        }
        if (Test-Path $moduleJarWin) {
            $moduleDir = Split-Path $moduleJarWin -Parent
            if ($javafxModulePath -notcontains $moduleDir) {
                $javafxModulePath += $moduleDir
            }
        }
    }
}

$javafxModulePathStr = $javafxModulePath -join ";"
$useCustomRuntime = $false

# CRITICAL FIX: Create a temporary input directory with ONLY the JAR file
# This prevents jpackage from including the output directory in the input
$tempInputDir = Join-Path $projectRoot "target\jpackage-input"
if (Test-Path $tempInputDir) {
    Remove-Item -Path $tempInputDir -Recurse -Force -ErrorAction SilentlyContinue
}
New-Item -ItemType Directory -Path $tempInputDir -Force | Out-Null

Write-Host "Creating isolated input directory with JAR file only..." -ForegroundColor Gray
Copy-Item -Path $jarFile -Destination $tempInputDir -Force

# Check for icon file
$iconFile = Join-Path $projectRoot "icon.ico"
if (-not (Test-Path $iconFile)) {
    # Try alternative locations
    $iconFile = Join-Path $projectRoot "src\main\resources\icon.ico"
    if (-not (Test-Path $iconFile)) {
        $iconFile = Join-Path $projectRoot "app.ico"
    }
}

# Create executable using jpackage (app-image type doesn't require WiX)
# CRITICAL: Use the isolated input directory that contains ONLY the JAR file
# This prevents recursive folder creation
$jpackageArgs = @(
    "--input", $tempInputDir,
    "--name", "CCalc",
    "--main-jar", "calorie-macro-calculator-1.0.0-fat.jar",
    "--main-class", "com.caloriecalc.CalorieApp",
    "--type", "app-image",
    "--dest", $destDir,
    "--temp", $shortTempDir,
    "--java-options", "--add-opens java.base/java.lang=ALL-UNNAMED",
    "--java-options", "--add-opens java.base/java.lang.reflect=ALL-UNNAMED",
    "--java-options", "--add-opens java.desktop/sun.awt=ALL-UNNAMED"
)

# Add icon if found
if (Test-Path $iconFile) {
    Write-Host "Using icon: $iconFile" -ForegroundColor Gray
    $jpackageArgs += "--icon", $iconFile
} else {
    Write-Host "Note: No icon file found. To add an icon, place 'icon.ico' in the project root." -ForegroundColor Yellow
    Write-Host "      Supported locations: icon.ico, app.ico, or src\main\resources\icon.ico" -ForegroundColor Gray
}

# Add JavaFX modules if found
if ($javafxModulePathStr -and $javafxModulePath.Count -gt 0) {
    Write-Host "Adding JavaFX modules to runtime..." -ForegroundColor Gray
    $jpackageArgs += "--module-path", $javafxModulePathStr
    $jpackageArgs += "--add-modules", ($javafxModules -join ",")
} else {
    Write-Host "Warning: JavaFX modules not found. Application may not run correctly." -ForegroundColor Yellow
    Write-Host "Consider using a JDK with JavaFX built-in (e.g., Liberica JDK FX or Zulu FX)." -ForegroundColor Yellow
}

& jpackage $jpackageArgs

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "jpackage failed! Possible issues:" -ForegroundColor Red
    Write-Host "1. Make sure you have JDK 14 or later installed" -ForegroundColor Yellow
    Write-Host "2. jpackage is included with JDK 14+ and is located in the JDK bin directory" -ForegroundColor Yellow
    Write-Host "3. Verify jpackage is in your PATH: jpackage --version" -ForegroundColor Yellow
    Write-Host "4. Path length issue: The script uses C:\jpt as temp directory" -ForegroundColor Yellow
    Write-Host "   If you still get path errors, try:" -ForegroundColor Yellow
    Write-Host "   a) Build from a shorter path: cd C:\build" -ForegroundColor White
    Write-Host "   b) Enable Windows long path support (requires admin)" -ForegroundColor White
    Write-Host "   c) Clean temp: Remove C:\jpt if it exists" -ForegroundColor White
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Build successful!" -ForegroundColor Green
Write-Host "Application created in: target\dist\CCalc\" -ForegroundColor Green
Write-Host "Executable: target\dist\CCalc\CCalc.exe" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Note: This is an app-image (portable application)." -ForegroundColor Yellow
Write-Host "You can distribute the entire 'CCalc' folder." -ForegroundColor Yellow
Write-Host "The .exe file inside can be run directly without installation." -ForegroundColor Yellow
Write-Host ""
Write-Host "Cleaning up temporary files..." -ForegroundColor Gray
# Clean up temp directory
if (Test-Path $shortTempDir) {
    Remove-Item -Path $shortTempDir -Recurse -Force -ErrorAction SilentlyContinue
}
# Clean up temporary input directory
if (Test-Path $tempInputDir) {
    Remove-Item -Path $tempInputDir -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Host ""
Read-Host "Press Enter to exit"

