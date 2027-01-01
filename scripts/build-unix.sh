#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64) rid=osx-arm64 ;;
  Darwin-x86_64) rid=osx-x64 ;;
  Linux-aarch64) rid=linux-arm64 ;;
  Linux-x86_64) rid=linux-x64 ;;
  *) echo "Unsupported system"; exit 1 ;;
esac
test "$rid" = "${1:-$rid}"
dir="RePanel-1.0.0-rc.2-$rid"
mkdir "$dir"
dotnet publish src/RePanel.Host -c Release -r "$rid" --self-contained true -p:DebugType=None -o "$dir/app"
cp LICENSE README.md RePanel-Demo.html scripts/notify.py scripts/task.py "$dir/"
cp -R docs "$dir/"
cp scripts/start-unix.sh "$dir/Start-RePanel.command"
chmod 755 "$dir/Start-RePanel.command" "$dir/app/RePanel"
COPYFILE_DISABLE=1 tar -czf "$dir.tar.gz" "$dir"
