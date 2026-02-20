#!/bin/bash
# Bash script to build Calorie Calculator Linux executable/app-image
# This creates a portable Linux application that includes Java runtime

set -e  # Exit on error

echo "Building Calorie Calculator for Linux..." 
echo ""

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_ROOT"

# Step 0: Clean up target folder if it exists
echo "Step 0: Cleaning up previous build..."
if [ -d "target" ]; then
    echo "Removing target folder..."
    rm -rf target
    echo "Target folder removed successfully."
fi
echo ""

# Step 1: Build the fat JAR
echo "Step 1: Building fat JAR with all dependencies..."
mvn clean package

if [ $? -ne 0 ]; then
    echo "Build failed!"
    exit 1
fi

echo ""
echo "Step 2: Creating Linux app-image with jpackage..."
echo "Cleaning temporary files..."

# Use short temp directory
SHORT_TEMP_DIR="/tmp/jpackage-temp"
SHORT_DEST_DIR="target/dist"

# Remove existing dist folder
if [ -d "$SHORT_DEST_DIR" ]; then
    echo "Removing existing dist folder..."
    rm -rf "$SHORT_DEST_DIR"
fi

# Clean up temp directory
if [ -d "$SHORT_TEMP_DIR" ]; then
    rm -rf "$SHORT_TEMP_DIR"
fi

mkdir -p "$SHORT_TEMP_DIR"

echo "Using short paths to avoid path length limitations..."
echo ""

# Get absolute paths
JAR_FILE="$PROJECT_ROOT/target/calorie-macro-calculator-1.0.0-fat.jar"
DEST_DIR="$PROJECT_ROOT/target/dist"

# Check if JAR exists
if [ ! -f "$JAR_FILE" ]; then
    echo "Error: JAR file not found at $JAR_FILE"
    exit 1
fi

# Step 2.5: Find JavaFX modules for jpackage
echo "Step 2.5: Locating JavaFX modules..."
JAVAFX_VERSION="21.0.2"
JAVAFX_MODULES=("javafx.base" "javafx.controls" "javafx.graphics" "javafx.web" "javafx.fxml" "javafx.media")

# First, try to copy JavaFX dependencies to a local directory
JAVAFX_LIBS_DIR="$PROJECT_ROOT/target/javafx-libs"
if [ ! -d "$JAVAFX_LIBS_DIR" ]; then
    echo "Copying JavaFX dependencies..."
    mvn dependency:copy-dependencies \
        -DoutputDirectory=target/javafx-libs \
        -DincludeArtifactIds=javafx-controls,javafx-web,javafx-fxml,javafx-base,javafx-graphics,javafx-media \
        > /dev/null 2>&1
fi

# Use the local javafx-libs directory if it exists
JAVAFX_MODULE_PATH=""
if [ -d "$JAVAFX_LIBS_DIR" ]; then
    JAVAFX_MODULE_PATH="$JAVAFX_LIBS_DIR"
    echo "Found JavaFX modules in: $JAVAFX_LIBS_DIR"
else
    # Fallback to Maven repository
    echo "Checking Maven repository for JavaFX modules..."
    MAVEN_REPO="$HOME/.m2/repository"
    JAVAFX_PATHS=()
    
    for module in "${JAVAFX_MODULES[@]}"; do
        MODULE_JAR="$MAVEN_REPO/org/openjfx/$module/$JAVAFX_VERSION/$module-$JAVAFX_VERSION.jar"
        MODULE_JAR_LINUX="$MAVEN_REPO/org/openjfx/$module/$JAVAFX_VERSION/$module-$JAVAFX_VERSION-linux.jar"
        
        if [ -f "$MODULE_JAR" ]; then
            MODULE_DIR=$(dirname "$MODULE_JAR")
            if [[ ! " ${JAVAFX_PATHS[@]} " =~ " ${MODULE_DIR} " ]]; then
                JAVAFX_PATHS+=("$MODULE_DIR")
            fi
        fi
        if [ -f "$MODULE_JAR_LINUX" ]; then
            MODULE_DIR=$(dirname "$MODULE_JAR_LINUX")
            if [[ ! " ${JAVAFX_PATHS[@]} " =~ " ${MODULE_DIR} " ]]; then
                JAVAFX_PATHS+=("$MODULE_DIR")
            fi
        fi
    done
    
    if [ ${#JAVAFX_PATHS[@]} -gt 0 ]; then
        IFS=':' JAVAFX_MODULE_PATH="${JAVAFX_PATHS[*]}"
    fi
fi

# CRITICAL FIX: Create a temporary input directory with ONLY the JAR file
# This prevents jpackage from including the output directory in the input
TEMP_INPUT_DIR="$PROJECT_ROOT/target/jpackage-input"
if [ -d "$TEMP_INPUT_DIR" ]; then
    rm -rf "$TEMP_INPUT_DIR"
fi
mkdir -p "$TEMP_INPUT_DIR"

echo "Creating isolated input directory with JAR file only..."
cp "$JAR_FILE" "$TEMP_INPUT_DIR/"

# Check for icon file (Linux uses PNG format)
ICON_FILE=""
if [ -f "$PROJECT_ROOT/icon.png" ]; then
    ICON_FILE="$PROJECT_ROOT/icon.png"
elif [ -f "$PROJECT_ROOT/src/main/resources/icon.png" ]; then
    ICON_FILE="$PROJECT_ROOT/src/main/resources/icon.png"
elif [ -f "$PROJECT_ROOT/app.png" ]; then
    ICON_FILE="$PROJECT_ROOT/app.png"
fi

# Create app-image using jpackage
echo "Creating Linux app-image with jpackage..."
JPACKAGE_ARGS=(
    "--input" "$TEMP_INPUT_DIR"
    "--name" "CCalc"
    "--main-jar" "calorie-macro-calculator-1.0.0-fat.jar"
    "--main-class" "com.caloriecalc.CalorieApp"
    "--type" "app-image"
    "--dest" "$DEST_DIR"
    "--temp" "$SHORT_TEMP_DIR"
    "--java-options" "--add-opens=java.base/java.lang=ALL-UNNAMED"
    "--java-options" "--add-opens=java.base/java.lang.reflect=ALL-UNNAMED"
    "--java-options" "--add-opens=java.desktop/sun.awt=ALL-UNNAMED"
)

# Add icon if found
if [ -n "$ICON_FILE" ]; then
    echo "Using icon: $ICON_FILE"
    JPACKAGE_ARGS+=("--icon" "$ICON_FILE")
else
    echo "Note: No icon file found. To add an icon, place 'icon.png' in the project root."
    echo "      Supported locations: icon.png, app.png, or src/main/resources/icon.png"
fi

# Add JavaFX modules if found
if [ -n "$JAVAFX_MODULE_PATH" ]; then
    echo "Adding JavaFX modules to runtime..."
    JPACKAGE_ARGS+=("--module-path" "$JAVAFX_MODULE_PATH")
    MODULES_STR=$(IFS=','; echo "${JAVAFX_MODULES[*]}")
    JPACKAGE_ARGS+=("--add-modules" "$MODULES_STR")
else
    echo "Warning: JavaFX modules not found. Application may not run correctly."
    echo "Consider using a JDK with JavaFX built-in (e.g., Liberica JDK FX or Zulu FX)."
fi

# Run jpackage
jpackage "${JPACKAGE_ARGS[@]}"

if [ $? -ne 0 ]; then
    echo ""
    echo "jpackage failed! Possible issues:"
    echo "1. Make sure you have JDK 14 or later installed"
    echo "2. jpackage is included with JDK 14+ and is located in the JDK bin directory"
    echo "3. Verify jpackage is in your PATH: jpackage --version"
    echo "4. Make sure you're running on Linux (jpackage creates platform-specific packages)"
    exit 1
fi

echo ""
echo "========================================"
echo "Build successful!"
echo "Application created in: target/dist/CCalc/"
echo "Executable: target/dist/CCalc/bin/CCalc"
echo "========================================"
echo ""
echo "Note: This is an app-image (portable application)."
echo "You can distribute the entire 'CCalc' folder."
echo "The executable inside can be run directly without installation."
echo ""

# Clean up temp directory
echo "Cleaning up temporary files..."
rm -rf "$SHORT_TEMP_DIR"
rm -rf "$TEMP_INPUT_DIR"
echo ""

echo "To run the application:"
echo "  cd target/dist/CCalc"
echo "  ./bin/CCalc"
echo ""

