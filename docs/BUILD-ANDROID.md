# Build and install on an Android phone

A runbook, written from doing it once on 2026-11-02. It includes the corporate-proxy problem that costs time.
Also available as a script: `scripts/build-android.sh`.

## 1. What you need

| Need | This Mac |
|---|---|
| Java 21 (Capacitor 8 requires it) | `~/.local/jdks/jdk-21.0.13+9/Contents/Home` |
| Android SDK platform 36 and build-tools 36.0.0 | `~/Library/Android/sdk` (installed with `sdkmanager`) |
| `adb` | `~/Library/Android/sdk/platform-tools/adb` |
| A phone with USB debugging on, cable in File transfer mode | OnePlus CPH2573, Android 16 |

Installing Java 21 without admin rights (Eclipse Temurin, into the home folder):

```bash
mkdir -p ~/.local/jdks/dl && cd ~/.local/jdks/dl
curl -fL -o temurin21.tar.gz "https://api.adoptium.net/v3/binary/latest/21/ga/mac/aarch64/jdk/hotspot/normal/eclipse"
tar -xzf temurin21.tar.gz -C ~/.local/jdks
```

Installing the SDK pieces (needs Java 21 on the path):

```bash
export JAVA_HOME=$(echo ~/.local/jdks/jdk-21*/Contents/Home) PATH="$JAVA_HOME/bin:$PATH"
~/Library/Android/sdk/cmdline-tools/latest/bin/sdkmanager "platforms;android-36" "build-tools;36.0.0"
```

## 2. The build, step by step

```bash
npm run check                    # tests first
npm run build                    # makes dist/
npx cap sync android             # copies dist/ and the plugins into android/  (REQUIRED after adding a plugin)
cd android
export JAVA_HOME=$(echo ~/.local/jdks/jdk-21*/Contents/Home) ANDROID_HOME=~/Library/Android/sdk
export PATH="$JAVA_HOME/bin:$PATH"
export JAVA_TOOL_OPTIONS="-Djavax.net.ssl.trustStore=$HOME/.local/jdks/cacerts-with-zscaler -Djavax.net.ssl.trustStorePassword=changeit"
./gradlew assembleDebug --console=plain
~/Library/Android/sdk/platform-tools/adb devices          # the phone must say "device"
~/Library/Android/sdk/platform-tools/adb -s <serial> install -r app/build/outputs/apk/debug/app-debug.apk
```

The app file is `android/app/build/outputs/apk/debug/app-debug.apk`. The first build takes about 7 minutes because
Gradle and its libraries download. Later builds are much faster.

**⚠ Remember:** `npx cap sync android` must run after any change to the web app or to a Capacitor plugin. Skipping it
installs an old copy of the app. This is the most likely cause of "my change is not on the phone".

## 3. The Zscaler certificate problem

**Symptom:** `PKIX path building failed: unable to find valid certification path` while Gradle downloads.

**Cause:** the company network runs Zscaler, which re-signs HTTPS traffic with its own root certificate. macOS trusts
it (IT installed it). Java keeps its own separate trust list and does not.

**Fix (does not disable any check):** make a private copy of Java's trust list and add the Zscaler root to it.

```bash
export JAVA_HOME=$(echo ~/.local/jdks/jdk-21*/Contents/Home) PATH="$JAVA_HOME/bin:$PATH"
security find-certificate -a -p -c "Zscaler" > ~/.local/jdks/zscaler-all.pem
cp "$JAVA_HOME/lib/security/cacerts" ~/.local/jdks/cacerts-with-zscaler && chmod u+w ~/.local/jdks/cacerts-with-zscaler
keytool -importcert -noprompt -trustcacerts -alias zscaler-root -file ~/.local/jdks/zscaler-all.pem \
  -keystore ~/.local/jdks/cacerts-with-zscaler -storepass changeit
```

Then use `JAVA_TOOL_OPTIONS` as in step 2. It applies only to the command where you set it. Do not use
`-Djavax.net.ssl.trustStoreType=KeychainStore`: it skips the normal root list and fails on other hosts.

**Second symptom:** `Downloading ... failed: timeout (10000ms)`. The proxy is slow on large files. The wrapper timeout
was raised to 120000 in `android/gradle/wrapper/gradle-wrapper.properties`.

## 4. Phone troubleshooting

| Symptom | Fix |
|---|---|
| `adb devices` is empty | Replug. Unlock the phone. Pull down the notification shade and choose **File transfer**. Accept "Allow USB debugging?" |
| Device was seen, then vanished | Cable or port. Try another. Run `adb kill-server && adb start-server` |
| Install blocked on a OnePlus | Developer options, turn on **Install via USB** |
| Wireless instead (Android 11+) | Developer options, Wireless debugging, Pair with code, then `adb pair <ip:port>` and `adb connect` |
| App installed but old | You skipped `npx cap sync android` |
| Notifications never arrive | Settings, Apps, Calc, Battery, **Don't optimize**; allow auto-launch |

## 5. Things that are set on purpose

- `SCHEDULE_EXACT_ALARM` is kept (the notification plugin adds it). Removing it hides Android's "Alarms & reminders" switch, so the
  owner could not turn it on. Check with `aapt2 dump permissions app-debug.apk`: INTERNET, RECEIVE_BOOT_COMPLETED, WAKE_LOCK, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM.
- `applicationId` is `com.vaibhavkumawat.vkcalc`. Do not change it: a different id installs as a different app.
- Debug builds are signed with `~/.android/debug.keystore`. Reinstalling from the same Mac keeps your data. A build from
  another computer has a different key and cannot update it: export a backup first (Settings).

## 6. Release builds and the upload key (EVOLUTION-PLAN Q1)

- **The key:** `~/.calc-signing/calc-upload.jks` (PKCS12, RSA 4096, alias `calc-upload`, valid to 2054), made 2026-11-25.
  Its passwords are in `~/.calc-signing/keystore.properties` (owner-only, 0600). Neither is in the repo; `android/.gitignore`
  also ignores `*.jks`, `*.keystore` and `keystore.properties` in case one is ever copied in.
  SHA-256 of the certificate: `5F:72:32:26:4C:CB:46:78:EB:57:04:39:56:4A:D8:61:93:65:7C:47:AA:07:A6:29:8D:66:AD:60:22:55:45:A9`.
- **Back it up now (only the owner can):** put both files and the password in your password manager, plus one offline copy
  (a USB stick kept somewhere else). Lose them and, without Play App Signing, the app can never be updated again.
- **Play App Signing:** on the first upload, choose "Let Google manage and protect your app signing key". Google then holds
  the key that signs what phones get, and this file is only the *upload* key: if it is lost, Play support can reset it.
- **Build:** `scripts/build-android.sh release` makes `android/app/build/outputs/bundle/release/app-release.aab`, refuses to run
  without the key settings, checks the bundle is signed, and never installs it. Gradle reads the settings from
  `CALC_KEYSTORE_PROPERTIES` or the default path above (`android/app/build.gradle`).
- **Moving the owner's data to the release build:** `scripts/transfer-real-calc.sh pull` (read only: copies the old
  Calc's data to `~/Calc-transfer/<time>/` through `run-as` and makes a normal backup file, printing its counts), then
  `scripts/transfer-real-calc.sh install <folder> --yes-uninstall-old` (re-checks, refuses if the data changed since the
  pull, uninstalls the old Calc, installs `app-release.apk`, puts the backup in Download/Calc). Then restore it in the app.
  Dry-run on 2026-11-25 without a phone: a fake preferences file with `& " < > ₹` and Kannada text converted and restored
  in the browser with every character intact. Captured-but-unreviewed bank texts waiting in the old app's encrypted queue
  do not move (their key belongs to the old install): open the old Calc's Inbox first.
- The release app id is `com.vaibhavkumawat.vkcalc`, the same as the owner's current debug-signed Calc. Android will not
  install a release build over that copy (different key): export a backup, uninstall, install from Play, restore.

## 7. Backup folder plugin (Download/Calc)

`android/app/src/main/java/com/vaibhavkumawat/vkcalc/BackupFilePlugin.java` is a small local Capacitor plugin (Java, not Kotlin: the project has no Kotlin Gradle plugin). It is registered in `MainActivity` before `super.onCreate`. The web side is `src/lib/backupFile.ts`.

- **Save:** `MediaStore.Downloads` with `RELATIVE_PATH = Download/Calc/`. Creates the folder, needs no storage permission, Android 10+ only (older phones get a "failed" result).
- **Does the folder exist?** MediaStore cannot see an empty folder, and an app only sees files it made itself. So `hasBackupFolder()` means "this app already saved a file in Download/Calc". "No files yet" is treated as "folder absent", and the app asks once. The answer is remembered in Preferences under `vkcalc.backupFolderOk`.
- **Open folder:** tries `ACTION_VIEW` on the document URI `primary:Download/Calc` (opens the system Files app on the folder), and falls back to `ACTION_VIEW_DOWNLOADS` (the Downloads list). The saved file's own URI is not used, because that opens the file, not the folder.
- **Limit (unverified on a phone):** which of the two intents works on Android 16 depends on the phone's Files app. Test on the OnePlus. If the first fails, the user lands in Downloads and sees the Calc folder there.
- A same-name file is renamed by Android to `name (1).json`; the returned path shows the real name.


## Calc QA: a second copy for tests

`scripts/build-android.sh qa install` installs **Calc QA** (`com.vaibhavkumawat.vkcalc.qa`) beside the real app. It has its own name, icon and empty data, so automated taps can never change real entries. Start it with
`adb shell am start -n com.vaibhavkumawat.vkcalc.qa/com.vaibhavkumawat.vkcalc.MainActivity`. It is a `qa` build type in `android/app/build.gradle` that copies `debug` and adds `.qa` to the id. Never add a suffix to `debug`: the owner's data lives there.

## JVM unit tests (the SMS capture queue)

`cd android && ./gradlew testDebugUnitTest --console=plain` (same `JAVA_HOME` and `JAVA_TOOL_OPTIONS` as step 2; needs the network the first time to fetch junit). Results: `android/app/build/test-results/testDebugUnitTest/`. `SmsQueueStoreTest` covers the queue cap, 30-day expiry, duplicates, atomic writes, a bad record, the sender filter and "no logging in the capture classes".
