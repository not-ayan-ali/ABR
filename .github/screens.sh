#!/bin/bash
# Used by the Android screens workflow
apk=abr-mobile/android/app/build/outputs/apk/release/app-release.apk
# Same size and text setting as the phone the problem was reported on
adb shell wm density 424
adb shell settings put system font_scale "$FONT_SCALE"
adb shell settings put global hide_error_dialogs 1
sleep 20
adb install "$apk"
app=$(node -p "require('./abr-mobile/app.json').expo.android.package")
mkdir -p shots
(cd shots && MAESTRO_CLI_NO_ANALYTICS=1 maestro test -e APP_ID="$app" ../abr-mobile/.maestro/screens.yaml)
result=$?
adb exec-out screencap -p > shots/99-last.png
sudo apt-get install -y -q imagemagick > /dev/null 2>&1
for f in $(find shots "$HOME/.maestro/tests" -name '*.png' | sort -u); do
  echo "@@SHOT $(basename "$f" | tr -d ' ')"
  convert "$f" -resize 720x -quality 72 jpg:- | base64 -w 4000
  echo "@@END"
done
exit $result
