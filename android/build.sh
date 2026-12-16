#!/usr/bin/env bash
# Builds android/build/my-space.apk from this folder + the web app in the repo root.
#
# Needs: JDK 17+ (javac), zip, and an Android SDK (ANDROID_HOME or ANDROID_SDK_ROOT)
# with platform android-34 and build-tools 34.0.0.
#
# Signing: set KEYSTORE (path to a PKCS12 file), KEYSTORE_PASSWORD and (optional) KEY_ALIAS.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="$ROOT/android"
OUT="$APP/build"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
BT_VERSION="${BUILD_TOOLS_VERSION:-34.0.0}"
PLATFORM_VERSION="${PLATFORM_VERSION:-34}"
BT="$SDK/build-tools/$BT_VERSION"
ANDROID_JAR="$SDK/platforms/android-$PLATFORM_VERSION/android.jar"
KEY_ALIAS="${KEY_ALIAS:-myspace}"

if [ ! -x "$BT/aapt2" ] || [ ! -f "$ANDROID_JAR" ]; then
  echo "Android SDK packages not found: need platforms;android-$PLATFORM_VERSION and build-tools;$BT_VERSION under $SDK" >&2
  exit 1
fi

rm -rf "$OUT"
mkdir -p "$OUT/res-compiled" "$OUT/gen" "$OUT/classes" "$OUT/dex" "$APP/assets/www/icons"

echo "==> Copying the web app into assets/www"
cp "$ROOT/index.html" "$ROOT/style.css" "$ROOT/script.js" "$ROOT/manifest.json" "$APP/assets/www/"
cp "$ROOT/icons/"* "$APP/assets/www/icons/"

echo "==> Compiling resources"
"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/res-compiled"
mapfile -t FLATS < <(find "$OUT/res-compiled" -name '*.flat')

echo "==> Linking resources, manifest and assets"
"$BT/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$APP/AndroidManifest.xml" \
  --java "$OUT/gen" \
  -A "$APP/assets" \
  --auto-add-overlay \
  -0 arsc \
  --min-sdk-version 23 \
  --target-sdk-version 34 \
  "${FLATS[@]}"

echo "==> Compiling Java"
javac -encoding UTF-8 -Xlint:-options --release 8 -classpath "$ANDROID_JAR" -d "$OUT/classes" \
  "$APP/src/io/github/reza11ta/myspace/MainActivity.java" \
  "$OUT/gen/io/github/reza11ta/myspace/R.java"

echo "==> Converting to dex"
DEX_FILES="$(find "$OUT/classes" -name '*.class')"
"$BT/d8" --lib "$ANDROID_JAR" --min-api 23 --output "$OUT/dex" $DEX_FILES

echo "==> Adding classes.dex to the APK"
(cd "$OUT/dex" && zip -q -j "$OUT/base.apk" classes.dex)

echo "==> Aligning"
"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"

if [ -z "${KEYSTORE:-}" ] || [ -z "${KEYSTORE_PASSWORD:-}" ]; then
  echo "KEYSTORE and KEYSTORE_PASSWORD must be set to sign the APK" >&2
  exit 1
fi

echo "==> Signing"
"$BT/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-type PKCS12 \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "env:KEYSTORE_PASSWORD" \
  --key-pass "env:KEYSTORE_PASSWORD" \
  --out "$OUT/my-space.apk" \
  "$OUT/aligned.apk"

"$BT/apksigner" verify "$OUT/my-space.apk"

echo "==> Done: $OUT/my-space.apk"