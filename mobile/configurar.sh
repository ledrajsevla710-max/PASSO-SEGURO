#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node preparar.mjs
if [[ ! -d android ]]; then node_modules/.bin/cap add android; fi
node_modules/.bin/cap sync android
app=android/app/src/main
res=$app/res
icon=www/assets/icones/passo-seguro-v2-512.png
sed -i 's/android:allowBackup="true"/android:allowBackup="false" android:usesCleartextTraffic="false"/' "$app/AndroidManifest.xml"
# O alarme diário tolera atrasos. A biblioteca usa a alternativa sem horário exato.
manifest="$app/AndroidManifest.xml"
if ! grep -q 'android.permission.SCHEDULE_EXACT_ALARM' "$manifest"; then
  sed -i '/<\/manifest>/i\    <uses-permission xmlns:tools="http://schemas.android.com/tools" android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />' "$manifest"
fi
if ! grep -q 'applicationIdSuffix' android/app/build.gradle; then
  sed -i '/^    buildTypes {/a\        debug {\n            debuggable false\n            applicationIdSuffix ".teste"\n            versionNameSuffix "-teste"\n        }' android/app/build.gradle
fi
# A captura usa o seletor de arquivos do Android e seu aplicativo de câmera.
cat > "$app/java/br/app/passoseguro/autocuidado/MainActivity.java" <<'JAVA'
package br.app.passoseguro.autocuidado;
import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        super.onCreate(savedInstanceState);
    }
}
JAVA
for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  dir="$res/mipmap-${pair%:*}"
  size=${pair#*:}
  convert "$icon" -resize "${size}x${size}" "$dir/ic_launcher.png"
  cp "$dir/ic_launcher.png" "$dir/ic_launcher_round.png"
  convert www/assets/icones/passo-seguro-v2-maskable-512.png -resize "$((size*9/4))x$((size*9/4))" "$dir/ic_launcher_foreground.png"
done
rm -f "$res"/drawable*/splash.png
cat > "$res/drawable/splash.xml" <<'XML'
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@android:color/white"/>
    <item android:gravity="center" android:width="120dp" android:height="120dp"
          android:drawable="@mipmap/ic_launcher"/>
</layer-list>
XML
