# Calorie & Macro Calculator

A JavaFX desktop application for calculating calorie deficits and macro splits. This application creates standalone executables that include an embedded Java runtime, so users don't need Java installed.

## Features

- Calculate daily calorie deficits
- Calculate macro splits (protein, carbs, fats)
- Modern dark-themed UI
- Cross-platform support (Windows, Linux)
- Standalone executables (no Java installation required)

## Prerequisites

### For Development
- **JDK 17 or later** - Download from [Adoptium](https://adoptium.net/) or [Oracle](https://www.oracle.com/java/technologies/downloads/)
- **Maven** - Verify with `mvn -version`
- **jpackage** - Included with JDK 14+ (verify with `jpackage --version`)

### For Building Windows Installer
- **WiX Toolset v3.x** (optional) - Only needed for creating `.exe` installer packages
  - Download from: https://wixtoolset.org/releases/
  - Or install via Chocolatey: `choco install wixtoolset`
  - Or via Winget: `winget install WiXToolset.WiXToolset`

### For Building Linux Packages
- **fakeroot** and **dpkg-dev** (for DEB packages on Debian/Ubuntu)
- **rpm-build** (for RPM packages on Fedora/CentOS/RHEL)

## Quick Start

### Building on Windows

#### Portable Application (Recommended - No WiX Required)

```powershell
.\build-exe.ps1
```

This creates a portable folder at `target\dist\CCalc\` with `CCalc.exe` inside. Users can run it directly without installation.

**Note:** If you get an execution policy error, run:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

#### Windows Installer (Requires WiX)

1. Install WiX Toolset (see [WiX Installation](#wix-installation) below)
2. Run:
```powershell
.\build-installer-exe.ps1
```

This creates a Windows installer `.exe` file at `target\dist\CCalc-1.0.0.exe`.

### Building on Linux

#### Portable App-Image (Recommended)

```bash
chmod +x build-linux.sh
./build-linux.sh
```

This creates a portable application at `target/dist/CCalc/`. Run with:
```bash
cd target/dist/CCalc
./bin/CCalc
```

#### DEB Package (Debian/Ubuntu)

```bash
chmod +x build-linux-deb.sh
./build-linux-deb.sh
```

Install with:
```bash
sudo dpkg -i target/dist/CCalc_1.0.0-1_amd64.deb
```

#### RPM Package (Fedora/CentOS/RHEL)

```bash
chmod +x build-linux-rpm.sh
./build-linux-rpm.sh
```

Install with:
```bash
sudo rpm -i target/dist/CCalc-1.0.0-1.x86_64.rpm
```

## Adding an Application Icon

### Windows
1. Create or obtain an `.ico` file (multi-resolution recommended: 16x16, 32x32, 48x48, 256x256)
2. Place it as `icon.ico` in the project root
3. The build script will automatically detect and use it

**Quick conversion:** Use online tools like [convertio.co](https://convertio.co/png-ico/) to convert PNG/JPG to ICO format.

### Linux
1. Create or obtain a `.png` file (recommended sizes: 32x32, 48x48, 64x64, 128x128, 256x256)
2. Place it as `icon.png` in the project root or `src/main/resources/icon.png`
3. The build script will automatically detect and use it

**Note:** The icon will appear in:
- The executable file icon (Windows/Linux)
- The window title bar (when the application runs)

## WiX Installation

WiX Toolset is only required if you want to create Windows installer packages (`.exe` installers). For portable applications, WiX is not needed.

### Method 1: Download and Install

1. Download from: https://wixtoolset.org/releases/
2. Extract to `C:\Program Files (x86)\WiX Toolset v3.11\` or `C:\wix\`
3. Add the `bin` folder to your PATH:
   - Press `Win + X` → System → Advanced system settings
   - Environment Variables → System variables → Path → Edit
   - Add: `C:\Program Files (x86)\WiX Toolset v3.11\bin` (or `C:\wix\bin`)
4. Verify: `candle.exe -?`

### Method 2: Using Chocolatey

```powershell
choco install wixtoolset
```

### Method 3: Using Winget

```powershell
winget install WiXToolset.WiXToolset
```

## Project Structure

```
Traffic/
├── src/
│   └── main/
│       ├── java/com/caloriecalc/
│       │   ├── CalorieApp.java      # Main application class
│       │   └── CalculatorService.java
│       └── resources/
│           ├── web/                 # HTML/CSS/JS UI
│           ├── icon.ico             # Windows icon
│           └── icon.png             # Linux icon
├── build-exe.ps1                    # Windows portable build
├── build-installer-exe.ps1          # Windows installer build
├── build-linux.sh                   # Linux app-image build
├── build-linux-deb.sh               # Linux DEB package build
├── build-linux-rpm.sh               # Linux RPM package build
└── pom.xml                          # Maven configuration
```

## Build Output

### Windows
- **Portable:** `target\dist\CCalc\CCalc.exe`
- **Installer:** `target\dist\CCalc-1.0.0.exe`

### Linux
- **App-Image:** `target/dist/CCalc/bin/CCalc`
- **DEB Package:** `target/dist/CCalc_1.0.0-1_amd64.deb`
- **RPM Package:** `target/dist/CCalc-1.0.0-1.x86_64.rpm`

All builds include:
- Application code
- JavaFX libraries
- JNA libraries
- Bundled Java runtime (JRE) - ~150-200 MB

## Troubleshooting

### "jpackage is not recognized"
- Ensure JDK 14+ is installed (not just JRE)
- Add JDK `bin` directory to PATH
- Verify: `jpackage --version`

### "JavaFX runtime components are missing"
- The build script automatically downloads JavaFX modules
- Ensure Maven can access the internet
- Alternatively, use a JDK with JavaFX built-in (Liberica JDK FX or Zulu FX)

### "candle.exe is not recognized" (Windows Installer)
- WiX Toolset is not installed or not in PATH
- See [WiX Installation](#wix-installation) above

### "fakeroot: command not found" (Linux DEB)
```bash
sudo apt-get install fakeroot dpkg-dev
```

### "rpmbuild: command not found" (Linux RPM)
```bash
sudo yum install rpm-build
# or
sudo dnf install rpm-build
```

### Build takes a long time
- Normal - jpackage bundles a full JRE (~150-200 MB)
- First build is slower, subsequent builds are faster

### Path length issues (Windows)
- Build from a shorter path (e.g., `C:\build`)
- The script uses short temp directories to minimize path length
- Enable Windows long path support (requires admin)

## Distribution

### Windows
- **Portable:** Zip the entire `CCalc` folder and distribute
- **Installer:** Distribute the `.exe` installer file

### Linux
- **App-Image:** Create tarball: `tar -czf CCalc-linux.tar.gz -C target/dist CCalc`
- **Packages:** Distribute `.deb` or `.rpm` files directly or via repositories

## Cross-Platform Building

**Important:** jpackage creates platform-specific packages. You cannot build a Linux package on Windows or vice versa.

To build for multiple platforms:
1. Build on Windows → Windows executable
2. Build on Linux → Linux app-image/package
3. Build on macOS → macOS app bundle (not included in this project)

Alternatively, use CI/CD services (GitHub Actions, GitLab CI, etc.) to build for multiple platforms automatically.

## Development

### Running from Source

```bash
mvn clean package
java -jar target/calorie-macro-calculator-1.0.0-fat.jar
```

### Building JAR Only

```bash
mvn clean package
```

Output: `target/calorie-macro-calculator-1.0.0-fat.jar`

## License

[Add your license information here]

## Contributing

[Add contribution guidelines here]

