# Redbok portable Android debug build. No global PATH/registry changes.
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location $root
if(-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME 'bin\javac.exe'))){
  $portable=Join-Path (Split-Path -Parent $root) 'tools\jdk21'
  $jdk=Get-ChildItem -LiteralPath $portable -Directory -ErrorAction SilentlyContinue | Where-Object {Test-Path (Join-Path $_.FullName 'bin\javac.exe')} | Select-Object -First 1
  if(-not $jdk){throw 'Set JAVA_HOME to an installed JDK 21, or put a portable JDK 21 under ../tools/jdk21.'}
  $env:JAVA_HOME=$jdk.FullName
}
$env:PATH=(Join-Path $env:JAVA_HOME 'bin')+';'+$env:PATH
if(-not $env:ANDROID_HOME){$env:ANDROID_HOME=Join-Path $env:LOCALAPPDATA 'Android\Sdk'}
if(-not (Test-Path (Join-Path $env:ANDROID_HOME 'platforms\android-35'))){throw 'Android SDK platform 35 is required.'}
& (Join-Path $env:JAVA_HOME 'bin\java.exe') -version
npm.cmd run android:sync
if($LASTEXITCODE){exit $LASTEXITCODE}
Push-Location android
try{& .\gradlew.bat --no-daemon assembleDebug; if($LASTEXITCODE){exit $LASTEXITCODE}}
finally{Pop-Location}
Get-Item -LiteralPath (Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk') | Select-Object FullName,Length
