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
sudo apt-get install -y -q ffmpeg > /dev/null 2>&1
film() { # name, frames per second
  adb pull /sdcard/$1.mp4 $1.mp4 && ffmpeg -loglevel error -i $1.mp4 -vf fps=$2,scale=360:-1,tile=6x2 -frames:v 1 shots/film-$1.png
}
adb shell screenrecord --time-limit 5 /sdcard/turn.mp4 & sleep 1.5
adb shell input swipe 200 1200 950 1200 2000; wait; film turn 4
adb shell am force-stop "$app"
adb shell screenrecord --time-limit 9 /sdcard/launch.mp4 & sleep 1
adb shell monkey -p "$app" 1 > /dev/null; wait; film launch 1.4
adb exec-out screencap -p > shots/99-last.png
sudo apt-get install -y -q imagemagick > /dev/null 2>&1
for f in $(find shots "$HOME/.maestro/tests" -name '*.png' | sort -u); do
  echo "@@SHOT $(basename "$f" | tr -d ' ')"
  case $f in *film*) size=2160x ;; *) size=720x ;; esac
  convert "$f" -resize $size -quality 72 jpg:- | base64 -w 4000
  echo "@@END"
done
exit $result
