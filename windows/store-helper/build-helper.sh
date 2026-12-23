#!/bin/bash
# Compile StoreEntitlement.exe (works on Linux with dotnet SDK 8:
# EnableWindowsTargeting cross-compiles; runtime test still needs Windows).
set -euo pipefail
cd "$(dirname "$0")"
dotnet publish StoreEntitlement.csproj -c Release -o /tmp/store-helper-out
cp /tmp/store-helper-out/StoreEntitlement.exe ../../builds/StoreEntitlement.exe
ls -lh ../../builds/StoreEntitlement.exe
