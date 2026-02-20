package com.caloriecalc;

import com.sun.jna.Native;
import com.sun.jna.Pointer;
import com.sun.jna.platform.win32.WinDef;
import javafx.application.Application;
import javafx.application.Platform;
import javafx.scene.Scene;
import javafx.scene.paint.Color;
import javafx.scene.web.WebEngine;
import javafx.scene.web.WebView;
import javafx.stage.Stage;
import netscape.javascript.JSObject;
import java.lang.reflect.Method;
import javafx.scene.image.Image;

public class CalorieApp extends Application {
    
    private CalculatorService calculatorService;
    
    // Windows API constants for dark mode
    private static final int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
    private static final int TRUE = 1;
    
    @Override
    public void start(Stage primaryStage) {
        calculatorService = new CalculatorService();
        
        // Create WebView
        WebView webView = new WebView();
        WebEngine webEngine = webView.getEngine();
        
        // Load HTML from resources
        String htmlPath = getClass().getResource("/web/index.html").toExternalForm();
        webEngine.load(htmlPath);
        
        // Inject Java object into JavaScript after page loads
        webEngine.getLoadWorker().stateProperty().addListener((obs, oldState, newState) -> {
            if (newState == javafx.concurrent.Worker.State.SUCCEEDED) {
                JSObject window = (JSObject) webEngine.executeScript("window");
                window.setMember("calculatorService", calculatorService);
            }
        });
        
        // Create scene with dark background (9:16 ratio - 405x720)
        Scene scene = new Scene(webView, 405, 720, Color.web("#0a0a0a"));
        
        // Use native Windows window controls (minimize and close only)
        primaryStage.setTitle("Calorie & Macro Calculator");
        primaryStage.setResizable(false);
        primaryStage.setScene(scene);
        
        // Set window icon (try PNG first, then ICO)
        try {
            Image icon = new Image(getClass().getResourceAsStream("/icon.png"));
            primaryStage.getIcons().add(icon);
        } catch (Exception e1) {
            try {
                // Fallback to ICO if PNG not found
                Image icon = new Image(getClass().getResourceAsStream("/icon.ico"));
                primaryStage.getIcons().add(icon);
            } catch (Exception e2) {
                // Icon file not found or couldn't be loaded - app will still work
                System.err.println("Could not load icon: " + e2.getMessage());
            }
        }
        
        // Enable Windows 11 dark mode title bar
        primaryStage.setOnShown(e -> enableDarkMode(primaryStage));
        
        primaryStage.show();
    }
    
    /**
     * Enables Windows 11 dark mode for the title bar using JNA to call Windows API.
     */
    private void enableDarkMode(Stage stage) {
        if (!System.getProperty("os.name").toLowerCase().contains("win")) {
            return; // Only works on Windows
        }
        
        Platform.runLater(() -> {
            try {
                // Get the native window handle using reflection
                Method getPeer = Stage.class.getDeclaredMethod("getPeer");
                getPeer.setAccessible(true);
                Object peer = getPeer.invoke(stage);
                
                Method getRawHandle = peer.getClass().getMethod("getRawHandle");
                getRawHandle.setAccessible(true);
                long hwndValue = (Long) getRawHandle.invoke(peer);
                
                // Use JNA to call DwmSetWindowAttribute
                DwmApi dwmApi = Native.load("dwmapi", DwmApi.class);
                WinDef.DWORDByReference pvAttribute = new WinDef.DWORDByReference(new WinDef.DWORD(TRUE));
                
                // Create HWND from the long value using Pointer
                WinDef.HWND hwnd = new WinDef.HWND();
                hwnd.setPointer(Pointer.createConstant(hwndValue));
                
                int result = dwmApi.DwmSetWindowAttribute(
                    hwnd,
                    DWMWA_USE_IMMERSIVE_DARK_MODE,
                    pvAttribute,
                    new WinDef.DWORD(4) // sizeof(int)
                );
                
                if (result != 0) {
                    // If API call fails, try alternative
                    tryAlternativeDarkMode();
                }
            } catch (Exception e) {
                // If reflection or JNA fails, try alternative method
                tryAlternativeDarkMode();
            }
        });
    }
    
    /**
     * Alternative method using system properties (fallback)
     */
    private void tryAlternativeDarkMode() {
        try {
            System.setProperty("javafx.application.useSystemMenuBar", "false");
        } catch (Exception e) {
            // Silent fail - app will still work
        }
    }
    
    /**
     * Interface for Windows DWM API
     */
    public interface DwmApi extends com.sun.jna.Library {
        int DwmSetWindowAttribute(
            WinDef.HWND hwnd,
            int dwAttribute,
            WinDef.DWORDByReference pvAttribute,
            WinDef.DWORD cbAttribute
        );
    }
    
    public static void main(String[] args) {
        System.setProperty("javafx.application.useSystemMenuBar", "false");
        launch(args);
    }
}

