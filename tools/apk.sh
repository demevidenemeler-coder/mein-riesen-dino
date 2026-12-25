#!/bin/bash
# Baut aus spiel/index.html die Android-App apk/Mein-Riesen-Dino.apk (ohne Netz, ohne Gradle).
# Gebraucht werden das Android-SDK (build-tools, eine Plattform) und ein JDK mit javac.
set -euo pipefail
PRUEF=(); ZIEL=apk/Mein-Riesen-Dino.apk; if [ "${1:-}" = pruef ]; then PRUEF=(--debug-mode); ZIEL=apk/pruef.apk; fi
cd "$(dirname "$0")/.."
SDK=${ANDROID_HOME:-$HOME/Android/Sdk}
BT=$SDK/build-tools/36.0.0
PLATTFORM=$SDK/platforms/android-36/android.jar
if [ -z "${JAVA_HOME:-}" ]; then for j in "$HOME/.local/jdk-21" /usr/lib/jvm/default-java; do [ -x "$j/bin/javac" ] && export JAVA_HOME=$j && break; done; fi
export PATH=$JAVA_HOME/bin:$PATH
# Der Schlüssel liegt absichtlich außerhalb des Projekts: Nur mit demselben Schlüssel lässt sich die App
# später aktualisieren, ohne dass der Spielstand verloren geht. Er gehört nie ins Netz.
SCHLUESSEL=${DINO_SCHLUESSEL:-$HOME/.local/share/mein-riesen-dino}
if [ ! -f "$SCHLUESSEL/dino.p12" ]; then
  mkdir -p "$SCHLUESSEL"; chmod 700 "$SCHLUESSEL"
  (umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > "$SCHLUESSEL/passwort")
  keytool -genkeypair -keystore "$SCHLUESSEL/dino.p12" -storetype PKCS12 -storepass:file "$SCHLUESSEL/passwort" \
    -alias dino -keyalg RSA -keysize 3072 -validity 20000 -dname "CN=Mein Riesen-Dino" 2>/dev/null
  chmod 600 "$SCHLUESSEL/dino.p12"; echo "Neuer Schlüssel: $SCHLUESSEL"
fi
NR=$(( ($(date +%s) - 1767225600) / 60 )) # wächst von selbst, damit jede neue App die alte ersetzen darf
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/assets" "$T/klassen" "$T/dex" apk
cp spiel/index.html "$T/assets/index.html"
"$BT/aapt2" compile --dir android/res -o "$T/res.zip"
"$BT/aapt2" link -o "$T/roh.apk" -I "$PLATTFORM" --manifest android/AndroidManifest.xml --java "$T/gen" -A "$T/assets" \
  "${PRUEF[@]}" --min-sdk-version 26 --target-sdk-version 35 --version-code "$NR" --version-name "$(date +%Y.%m.%d)" "$T/res.zip"
javac -nowarn -Xlint:-options -source 11 -target 11 -classpath "$PLATTFORM" -d "$T/klassen" $(find "$T/gen" -name '*.java') $(find android/src -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$PLATTFORM" --output "$T/dex" $(find "$T/klassen" -name '*.class')
(cd "$T/dex" && zip -q "$T/roh.apk" classes.dex)
"$BT/zipalign" -f -P 16 4 "$T/roh.apk" "$T/gerade.apk"
"$BT/apksigner" sign --ks "$SCHLUESSEL/dino.p12" --ks-type PKCS12 --ks-pass "file:$SCHLUESSEL/passwort" --ks-key-alias dino \
  --out "$ZIEL" "$T/gerade.apk"
rm -f "$ZIEL.idsig"
"$BT/apksigner" verify --verbose "$ZIEL" | head -5
ls -l "$ZIEL"
