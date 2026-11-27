#Requires -Version 7.0
param(
    [Parameter(Mandatory)] [string]$JavaHome,
    [Parameter(Mandatory)] [string]$AndroidJar,
    [Parameter(Mandatory)] [string]$BuildTools,
    [Parameter(Mandatory)] [string]$KeyStore,
    [string]$KeyAlias = 'skin-gallery-release'
)
$ErrorActionPreference = 'Stop'

$versionName = '1.0.1'
$versionCode = 2
$minSdk = 26
$targetSdk = 35
if (-not $env:SKIN_GALLERY_SIGNING_PASSWORD) {
    throw 'Set SKIN_GALLERY_SIGNING_PASSWORD before signing the APK.'
}

$java = Join-Path $JavaHome 'bin/java.exe'
$javac = Join-Path $JavaHome 'bin/javac.exe'
$aapt = Join-Path $BuildTools 'aapt2.exe'
$align = Join-Path $BuildTools 'zipalign.exe'
$d8 = Join-Path $BuildTools 'lib/d8.jar'
$apksigner = Join-Path $BuildTools 'lib/apksigner.jar'
foreach ($file in @($java, $javac, $aapt, $align, $d8, $apksigner, $AndroidJar, $KeyStore)) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Required build input missing: $file" }
}

$stage = Join-Path ([IO.Path]::GetTempPath()) ('skin-gallery-build-' + [guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $stage
foreach ($name in @('AndroidManifest.xml', 'assets', 'res', 'src')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $stage -Recurse
}
foreach ($name in @('generated', 'classes', 'dex')) {
    $null = New-Item -ItemType Directory -Path (Join-Path $stage $name)
}

function Invoke-BuildTool([string]$Tool, [string[]]$Arguments) {
    & $Tool @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Build step failed: $([IO.Path]::GetFileName($Tool)) ($LASTEXITCODE)" }
}

Push-Location -LiteralPath $stage
try {
    Invoke-BuildTool $aapt @('compile', '--dir', 'res', '-o', 'resources.zip')
    Invoke-BuildTool $aapt @(
        'link', '-I', $AndroidJar, '--manifest', 'AndroidManifest.xml', '--java', 'generated',
        '--min-sdk-version', $minSdk, '--target-sdk-version', $targetSdk,
        '--version-code', $versionCode, '--version-name', $versionName,
        '-o', 'unsigned.apk', 'resources.zip'
    )
    $sources = @(Get-ChildItem -LiteralPath 'src','generated' -Recurse -Filter '*.java' -File |
        ForEach-Object { [IO.Path]::GetRelativePath($stage, $_.FullName) })
    Invoke-BuildTool $javac (@('-encoding', 'UTF-8', '--release', '8', '-classpath', $AndroidJar, '-d', 'classes') + $sources)
    $classes = @(Get-ChildItem -LiteralPath 'classes' -Recurse -Filter '*.class' -File |
        ForEach-Object { [IO.Path]::GetRelativePath($stage, $_.FullName) })
    Invoke-BuildTool $java (@('-cp', $d8, 'com.android.tools.r8.D8', '--release', '--min-api', $minSdk,
        '--lib', $AndroidJar, '--output', 'dex') + $classes)

    $apk = [IO.Compression.ZipFile]::Open((Join-Path $stage 'unsigned.apk'), 'Update')
    try {
        $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $apk, (Join-Path $stage 'dex/classes.dex'), 'classes.dex', 'Optimal')
        $assetRoot = Join-Path $stage 'assets'
        foreach ($file in Get-ChildItem -LiteralPath $assetRoot -Recurse -File) {
            $relative = [IO.Path]::GetRelativePath($assetRoot, $file.FullName).Replace('\', '/')
            $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $apk, $file.FullName, "assets/$relative", 'Optimal')
        }
    } finally {
        $apk.Dispose()
    }
    Invoke-BuildTool $align @('-f', '4', 'unsigned.apk', 'aligned.apk')
    Invoke-BuildTool $java @('-jar', $apksigner, 'sign', '--ks', $KeyStore, '--ks-key-alias', $KeyAlias,
        '--ks-pass', 'env:SKIN_GALLERY_SIGNING_PASSWORD', '--out', 'signed.apk', 'aligned.apk')
    Invoke-BuildTool $java @('-jar', $apksigner, 'verify', '--verbose', '--print-certs', 'signed.apk')
    Invoke-BuildTool $align @('-c', '4', 'signed.apk')
} finally {
    Pop-Location
}

$dist = Join-Path $PSScriptRoot 'dist'
$null = New-Item -ItemType Directory -Path $dist -Force
$out = Join-Path $dist "lol-skin-gallery-v$versionName.apk"
[IO.File]::Copy((Join-Path $stage 'signed.apk'), $out, $false)
Get-Item -LiteralPath $out | Select-Object -ExpandProperty FullName
