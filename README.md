# AquaCheck AI

Smart water quality analyzer for pH, TDS and turbidity. This repository builds an installable Android app (APK) with GitHub Actions. You do not need Android Studio.

- Demo mode works with no hardware. All simulated readings are labelled DEMO.
- Real mode talks to an ESP32 over Bluetooth LE (see `firmware/`). It has not been tested on real hardware yet.

## Get your APK in 6 steps

1. **Create a GitHub account** at github.com if you do not have one.
2. **Create a new repository.** Click **+ > New repository**, name it `aquacheck-ai`, choose Private or Public, and click **Create repository**. Do not tick "Add a README".
3. **Upload these files.** On the empty repository page click **uploading an existing file**, drag in everything from this folder (including the hidden `.github` folder, `src`, `vendor`, `native`, `firmware`), and click **Commit changes**.
   - Tip: if the hidden `.github/workflows/android-apk.yml` file does not upload, use **Add file > Create new file**, type `.github/workflows/android-apk.yml` as the name, and paste the file's contents.
   - Or use git: `git init && git add . && git commit -m "AquaCheck" && git branch -M main && git remote add origin <your repo URL> && git push -u origin main`
4. **Run the build.** Open the **Actions** tab. If it asks, click **I understand my workflows, go ahead and enable them**. Pick **Build Android APK** and click **Run workflow**. It takes about 5-10 minutes.
5. **Download the APK.** Open the finished run, scroll to **Artifacts**, and download **AquaCheck-AI-debug-apk**. Unzip it to get `app-debug.apk`.
6. **Install it on your phone.** Copy the APK to your Android phone (USB, Drive, email). Open it and allow **Install unknown apps** when Android asks. Open **AquaCheck AI**.

If the build fails, open the failed step in the Actions log and read the red error. The most common fixes are listed under Troubleshooting.

## Try it
- Tap **Start new test**. The demo device connects, reads, then shows sample type, acidic/basic, and drinkable or not.
- Open **Profile** to change reference limits, calibrate, or export data.

## Using a real ESP32 probe
1. Wire a pH sensor, TDS sensor and turbidity sensor to ESP32 ADC1 pins (34, 35, 32 in the template).
2. Open `firmware/aquacheck_esp32.ino` in the Arduino IDE (install the ESP32 board package), and upload it.
3. **Calibrate each sensor** and replace the placeholder `convert*()` functions. pH needs buffer solutions (4.00 and 7.00), TDS needs a standard solution, turbidity needs a certified standard. Never use uncalibrated numbers.
4. In the app go to **Profile > Device > Bluetooth** (or Device connection), switch to **Real device (Bluetooth)**, tap **Scan**, allow the Bluetooth/Location permission, and pick `AquaCheck-ESP32`.
5. If it does not connect, check the name starts with `AquaCheck` and the UUIDs match in the sketch and in `src/engine.ts` (`AQUA_SERVICE`, `AQUA_READINGS`).

## Change the app
Edit `src/app.tsx`, `src/engine.ts` or `src/styles.css` in GitHub (pencil icon) and commit. Each push to `main` builds a new APK. To run locally: `npm install`, `npm run build`, `npx cap add android`, `npx cap sync android`, then open `android/` in Android Studio.

## Next steps
- **App icon and name:** add a 1024x1024 `assets/icon-only.png` and run `npx @capacitor/assets generate --android` before the build step.
- **Release APK for sharing or Google Play:** create a keystore, store it and its passwords as GitHub Secrets, and add a signing step. Never commit the keystore. Play Store also needs an AAB (`./gradlew bundleRelease`).
- **App id:** change `appId` in `capacitor.config.json` (for example `com.yourname.aquacheck`) before publishing.
- **Test with real water:** compare readings with a calibrated meter or a lab before trusting them.

## Troubleshooting
- *Actions tab shows no workflow:* the `.github/workflows` folder was not uploaded. Create the file in the GitHub web editor (step 3 tip).
- *`npm install` fails:* re-run the workflow; if it persists, check the package versions in `package.json`.
- *Gradle or Java error:* the workflow uses Java 17 and Capacitor 6. Do not change one without the other.
- *"App not installed" on the phone:* uninstall any older copy, or allow install from your file manager or browser.
- *Bluetooth shows no devices:* turn Bluetooth and Location on, allow the permissions in Android Settings > Apps > AquaCheck AI, and keep the probe close.
- *PDF export:* in the app it opens the Android share sheet so you can save to Files or Drive.

AquaCheck results are screening indicators. pH, TDS and turbidity cannot show that water is safe to drink; that needs laboratory testing for bacteria and chemicals.
