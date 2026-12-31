#!/bin/bash
set -euo pipefail
case "$(uname -m)" in
arm64) rid=osx-arm64;;
x86_64) rid=osx-x64;;
*) exit 1;;
esac
export MACOSX_DEPLOYMENT_TARGET=14.0
bundle="RePanel Companion.app"
root="$bundle/Contents"
mkdir -p "$root/MacOS" "$root/Resources"
cp mac/Info.plist "$root/"
cp LICENSE "$root/Resources/"
swiftc -swift-version 5 -parse-as-library mac/Host.swift mac/Graph.swift mac/Companion.swift -o "$root/MacOS/Companion"
dotnet publish src/RePanel.Host -c Release -r "$rid" --self-contained true -p:DebugType=None -o "$root/Resources/app"
codesign --force --sign - "$bundle"
codesign --verify --strict "$bundle"
swiftc -swift-version 5 -parse-as-library mac/Host.swift mac/Graph.swift mac/Test.swift -o smoke
python3 mac/test.py "$PWD/$root/Resources/app/RePanel"
ditto -c -k --keepParent "$bundle" "RePanel-Companion-$rid.zip"
shasum -a 256 "RePanel-Companion-$rid.zip" > "$rid.sha256"
