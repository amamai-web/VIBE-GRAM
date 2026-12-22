# VIBE GRAM — Project Documentation

## 1. Project Overview
VIBE GRAM is an Android terminal-development environment with Python-based development tools and the KYRO-V programming-language foundation.

## 2. Android Application
- Application name: VIBE GRAM
- Android package ID: com.amamai.terminal
- Version: 1.0.0
- Main source project: AMAMAI-TERMINAL-ANDROID
- APK output: app/build/outputs/apk/debug/app-debug.apk

## 3. Main Source Components
- Java application files: app/src/main/java/
- Python application files: app/src/main/python/
- Android resources and logo: app/src/main/res/
- Speech engine: AmamaiSpeech.java
- Main activity: MainActivity.java

## 4. Python Development Environment
The application includes Python-based terminal and development modules. These provide the foundation for project management, Python execution, KYRO-V development, security, and update-management features.

## 5. KYRO-V Programming Language
- Project directory in this package: kyro-v/
- Foundation version: 0.1.0-foundation
- Includes a lexer/tokenizer and parser.
- Supports variables, numeric and string expressions, arithmetic, print statements, and error reporting.
- The foundation does not execute Python or operating-system commands.

## 6. Source Code Package
Archive: VIBE-GRAM-SOURCE-CODE.zip

The archive contains the Android application source and KYRO-V foundation files. Generated build files, APKs, local configuration, and private signing-key files are excluded.

## 7. Build Information
The previously built debug APK is located at:
app/build/outputs/apk/debug/app-debug.apk

The Android project can be built from its project directory using its Gradle wrapper, when available.

## 8. Security
Private signing keys must be stored separately in a secure backup. Never publish private keys, passwords, authentication files, or other secrets with the source code.

## 9. Public Project URL
Public HTTPS hosting has not yet been configured. The project URL must be added after deployment and verification.

## 10. Project Status
- Android APK: previously built.
- Source code ZIP: created and integrity-checked.
- Documentation: created by this command.
- Public HTTPS URL: pending deployment.
