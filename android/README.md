# Dartline für Android

[APK für Android herunterladen](https://github.com/Whiskymitschuss/ThermoIQ/raw/refs/heads/main/downloads/Dartline.apk) · [SHA-256](../downloads/Dartline.apk.sha256)

Die App enthält alle Spieldateien und nutzt das Android System WebView. Sie benötigt Android 8.0 oder neuer und ein aktuelles System WebView. Das Paket fordert nur die Vibrationsberechtigung an. Das Betriebssystem stellt die Auswahl für lokale Bilder und Töne, den CSV-Speicherort und den Druckdialog für PDF bereit. Ein Internetzugang oder Webserver ist zum Spielen nicht erforderlich.

Die Android-Zurück-Geste schließt zuerst offene Dialoge, verlässt den Fokusmodus oder setzt den Zoom zurück. Vom Spiel führt sie zum Startbildschirm. Die App speichert die Daten lokal und getrennt vom Browser. Eine Deinstallation löscht die App-Daten.

## Entwicklung

Für den Build unter Linux werden Bash, JDK 21, zip, sha256sum, die Android-SDK-Plattform 36 und Android Build Tools 36.0.0 benötigt. Das Skript benutzt die lokal installierten Werkzeuge und kopiert nur die benötigten Webdateien ins APK. Android Studio und Gradle werden nicht benötigt.

Mit dem offiziellen SDK Manager lassen sich die beiden SDK-Pakete installieren.

```sh
sdkmanager "platforms;android-36" "build-tools;36.0.0"
```

Der Signaturschlüssel gehört außerhalb des Repositorys in einen privaten Ordner. Der Alias ist `dartline`. Für eigene unabhängige Builds kann ein neuer Schlüssel wie folgt erzeugt werden. Für Updates einer installierten Version muss der ursprüngliche Schlüssel erhalten bleiben.

```sh
umask 077
mkdir -p "$HOME/.config/dartline"
export DARTLINE_KEYSTORE="$HOME/.config/dartline/dartline.p12"
export DARTLINE_PASSWORD_FILE="$HOME/.config/dartline/key.pass"
# Nur bei der Ersteinrichtung ohne vorhandene Schlüsseldateien ausführen.
if [ ! -e "$DARTLINE_KEYSTORE" ] && [ ! -e "$DARTLINE_PASSWORD_FILE" ]; then
  openssl rand -hex 32 > "$DARTLINE_PASSWORD_FILE" &&
  keytool -genkeypair -keystore "$DARTLINE_KEYSTORE" -alias dartline \
    -keyalg RSA -keysize 3072 -dname "CN=Dartline" -validity 12000 \
    -storetype PKCS12 -storepass:file "$DARTLINE_PASSWORD_FILE"
fi
```

Setze `ANDROID_HOME` auf das SDK-Verzeichnis. Für einen neuen Release den Wert von `android:versionCode` im Manifest erhöhen und `android:versionName` anpassen. Im Projektstamm ausführen:

```sh
node test.cjs
./android/build.sh
(cd downloads && sha256sum -c Dartline.apk.sha256)
adb install -r downloads/Dartline.apk
```

Der Build erstellt `downloads/Dartline.apk` und überprüft APK-Signatur und Ausrichtung. Ein eigener Signaturschlüssel ist mit der APK aus diesem Repository nicht updatekompatibel. Die Paket-ID lautet `io.github.whiskymitschuss.dartline`.

## Tests

`python3 android/smoke.py` prüft die Dateien in der fertigen APK mit Python Playwright und Chromium im Offline-Modus. Der Test simuliert die Android-Schnittstelle für CSV und Druck. Die Systemdialoge selbst sind auf Android zu prüfen. Für einen Start auf einem verbundenen Testgerät nach der Installation eignet sich `adb shell am start -W -n io.github.whiskymitschuss.dartline/.DartlineActivity`.
