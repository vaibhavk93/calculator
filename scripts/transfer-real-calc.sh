#!/usr/bin/env bash
# Move the owner's data from the old debug-signed Calc to the new release-signed Calc on the same phone.
#
# Why this is needed: the release build is signed with the upload key (~/.calc-signing), the old Calc with a debug key.
# Android refuses to install one over the other, so the old app must be uninstalled, and uninstalling deletes its data.
# So the data is copied out FIRST, checked, kept on this Mac, and only then is anything removed.
#
#   scripts/transfer-real-calc.sh pull       READ ONLY. Copies the old Calc's saved data to ~/Calc-transfer/<time>/
#                                            and turns it into a normal Calc backup file. Prints what it holds.
#                                            Changes nothing on the phone.
#   scripts/transfer-real-calc.sh install <dir> --yes-uninstall-old
#                                            Uses a backup made by `pull`: checks it again, uninstalls the old Calc,
#                                            installs the release APK, copies the backup to the phone's Download/Calc.
#                                            Then, on the phone: Calc > Settings > Backup and export > Restore from a
#                                            backup > pick calc-transfer-....json > Replace everything.
#
# The QA copy (com.vaibhavkumawat.vkcalc.qa) is never touched. Run `pull` as often as you like; it is harmless.
# How it reads the data: the old Calc is a debug build, so `adb shell run-as` may read its own files (Capacitor
# Preferences live in shared_prefs/CapacitorStorage.xml, key vkcalc.data). This does not work on a release build.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDK="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
ADB="$SDK/platform-tools/adb"
PKG=com.vaibhavkumawat.vkcalc
APK="$ROOT/android/app/build/outputs/apk/release/app-release.apk"
fail() { echo "ERROR: $1" >&2; exit 1; }

[ -x "$ADB" ] || fail "adb not found at $ADB"
DEV="$("$ADB" devices | awk 'NR>1 && $2=="device" {print $1}')"
[ "$(printf '%s\n' "$DEV" | grep -c .)" -eq 1 ] || fail "Connect exactly one phone (adb devices shows $(printf '%s\n' "$DEV" | grep -c .))."
A() { "$ADB" -s "$DEV" "$@"; }

# Checks a backup file and prints its contents in words. Exit 1 when it is empty or broken.
check_backup() {
  python3 - "$1" <<'PY'
import json, sys
b = json.load(open(sys.argv[1], encoding='utf-8'))
assert b.get('kind') == 'vkcalc-backup', 'not a Calc backup'
d = b['data']
live = lambda xs: [x for x in xs if isinstance(x, dict) and x.get('deletedAt') is None]
counts = {
  'calculations in history': len(d.get('history') or []),
  'notes, lists and saved calculations': len(live(d.get('cards') or [])),
  'reminders': len(d.get('reminders') or []),
  'budget entries': len(live((d.get('budget') or {}).get('expenses') or [])),
  'portfolio holdings': len(d.get('portfolio') or []),
}
for k, v in counts.items(): print(f'  {v:>6}  {k}')
if sum(counts.values()) == 0: sys.exit('the backup holds nothing: refusing to go on')
PY
}

case "${1:-}" in
pull)
  A shell pm list packages | grep -qx "package:$PKG" || fail "The old Calc ($PKG) is not installed on this phone."
  OUT="$HOME/Calc-transfer/$(date +%Y-%m-%d_%H%M%S)"
  mkdir -p "$OUT" && chmod 700 "$OUT"
  A exec-out run-as "$PKG" cat shared_prefs/CapacitorStorage.xml > "$OUT/CapacitorStorage.xml" \
    || fail "Could not read the old Calc's data (run-as refused). Is it a release build? Then use Settings > Backup and export in it instead."
  chmod 600 "$OUT/CapacitorStorage.xml"
  python3 - "$OUT/CapacitorStorage.xml" "$OUT/calc-transfer-$(date +%Y-%m-%d).json" <<'PY'
import json, sys, datetime, xml.etree.ElementTree as ET
root = ET.parse(sys.argv[1]).getroot()
vals = {e.get('name'): (e.text or '') for e in root.findall('string')}
raw = vals.get('vkcalc.data')
if not raw: sys.exit('no vkcalc.data in the old Calc: nothing saved there?')
data = json.loads(raw)
backup = {'kind': 'vkcalc-backup', 'schemaVersion': data.get('schemaVersion', 3), 'exportedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'app': 'Calc', 'data': data}
open(sys.argv[2], 'w', encoding='utf-8').write(json.dumps(backup, ensure_ascii=False))
others = sorted(k for k in vals if k != 'vkcalc.data')
print('Other saved keys (not moved; the new Calc rebuilds them):', ', '.join(others) or 'none')
PY
  chmod 600 "$OUT"/*.json
  echo "Saved on this Mac: $OUT"
  check_backup "$OUT"/calc-transfer-*.json
  echo "Nothing on the phone was changed. Next: scripts/transfer-real-calc.sh install \"$OUT\" --yes-uninstall-old"
  ;;
install)
  DIR="${2:-}"; [ -d "$DIR" ] || fail "Give the folder that pull printed."
  [ "${3:-}" = "--yes-uninstall-old" ] || fail "This uninstalls the old Calc (its data goes with it). Add --yes-uninstall-old to confirm."
  FILE="$(ls "$DIR"/calc-transfer-*.json | head -1)"
  check_backup "$FILE" || fail "The backup did not check out; nothing was changed."
  [ -f "$APK" ] || fail "No release APK. Run: scripts/build-android.sh release"
  # One more safety copy straight before the uninstall, in case data changed since the pull.
  A exec-out run-as "$PKG" cat shared_prefs/CapacitorStorage.xml > "$DIR/CapacitorStorage-just-before-uninstall.xml" 2>/dev/null || true
  if A shell pm list packages | grep -qx "package:$PKG"; then
    if [ -s "$DIR/CapacitorStorage-just-before-uninstall.xml" ] && ! cmp -s "$DIR/CapacitorStorage.xml" "$DIR/CapacitorStorage-just-before-uninstall.xml"; then
      fail "The old Calc's data changed since the pull. Run pull again, then install with the new folder."
    fi
    A uninstall "$PKG"
  fi
  A install "$APK"
  A shell mkdir -p /sdcard/Download/Calc
  A push "$FILE" "/sdcard/Download/Calc/$(basename "$FILE")" >/dev/null
  A shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d "file:///sdcard/Download/Calc/$(basename "$FILE")" >/dev/null 2>&1 || true
  echo "Installed the release Calc. On the phone: Calc > Settings > Backup and export > Restore from a backup >"
  echo "Download/Calc/$(basename "$FILE") > Replace everything. Then check the counts above match. The copy stays in $DIR."
  ;;
*)
  sed -n '2,20p' "$0"; exit 1 ;;
esac
