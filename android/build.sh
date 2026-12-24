#!/usr/bin/env bash
# Build the offline APK with Android SDK tools and a local signing identity.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK}"
: "${DARTLINE_KEYSTORE:?Provide a private PKCS12 keystore (alias dartline)}"
: "${DARTLINE_PASSWORD_FILE:?Specify a private file containing the keystore password}"
tools="${DARTLINE_BUILD_TOOLS:-$ANDROID_HOME/build-tools/36.0.0}"
platform="${DARTLINE_ANDROID_JAR:-$ANDROID_HOME/platforms/android-36/android.jar}"
work=$(mktemp -d)
mkdir -p "$work"/{assets/fonts,assets/icons,classes,dex} downloads
cp index.html app.js board.js club.js engine.js match.js fireworks.js sounds.js \
   style.css club.css match.css dart.svg trophy.svg manifest.webmanifest "$work/assets/"
cp fonts/*.woff2 fonts/*.txt "$work/assets/fonts/"
cp icons/*.png "$work/assets/icons/"

"$tools/aapt2" compile --dir android/res -o "$work/res.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
   -A "$work/assets" -o "$work/base.apk" "$work/res.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 \
   -Xlint:-options -bootclasspath "$tools/core-lambda-stubs.jar:$platform" -d "$work/classes" \
   android/src/io/github/whiskymitschuss/dartline/*.java
"$tools/d8" --release --min-api 26 --lib "$platform" --output "$work/dex" \
    "$work"/classes/io/github/whiskymitschuss/dartline/*.class
zip -qj "$work/base.apk" "$work/dex/classes.dex"
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
"$tools/apksigner" sign --ks "$DARTLINE_KEYSTORE" --ks-key-alias dartline \
   --ks-pass "file:$DARTLINE_PASSWORD_FILE" --out "$work/Dartline.apk" "$work/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$work/Dartline.apk"
"$tools/zipalign" -c 4 "$work/Dartline.apk"
cp "$work/Dartline.apk" downloads/
(cd downloads && sha256sum Dartline.apk > Dartline.apk.sha256)
