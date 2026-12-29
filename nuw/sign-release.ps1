param([switch]$Initialize)
$ErrorActionPreference = 'Stop'
$vault = Join-Path $env:USERPROFILE '.android\itsaathi-release'
$key = Join-Path $vault 'store.p12'
$secret = Join-Path $vault 'password.dpapi'
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }
$signer = Join-Path $sdk 'build-tools\36.0.0\apksigner.bat'
$unsigned = Join-Path $PSScriptRoot 'android\app\build\outputs\apk\release\app-release-unsigned.apk'
$target = Join-Path $PSScriptRoot '..\dist\downloads'
if ($Initialize) {
    if (Test-Path $vault) { throw 'Signing directory exists. Use the original key.' }
    New-Item -ItemType Directory -Path $vault | Out-Null
    $bytes = New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $secret -Encoding ascii
}
$password = Get-Content $secret | ConvertTo-SecureString
try {
    $env:ITSAATHI_RELEASE_SECRET = [Net.NetworkCredential]::new('', $password).Password
    if ($Initialize) {
        & keytool -genkeypair -storetype PKCS12 -keystore $key -alias itsaathi -keyalg RSA -keysize 3072 -validity 12000 -dname 'CN=IT Saathi, O=IT Saathi, C=IN' -storepass:env ITSAATHI_RELEASE_SECRET
        if ($LASTEXITCODE) { throw 'Key creation failed' }
    }
    if (!(Test-Path $unsigned)) { throw 'Run :app:assembleRelease first.' }
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    $output = Join-Path $target 'IT-Saathi.apk'
    $stage = Join-Path $PSScriptRoot 'IT-Saathi-release.apk'
    & $signer sign --ks $key --ks-key-alias itsaathi --ks-pass env:ITSAATHI_RELEASE_SECRET --v4-signing-enabled false --out $stage $unsigned
    if ($LASTEXITCODE) { throw 'Signing failed' }
    & $signer verify --print-certs $stage
    if ($LASTEXITCODE) { throw 'APK verification failed' }
    Copy-Item -LiteralPath $stage -Destination $output -Force
} finally {
    Remove-Item Env:ITSAATHI_RELEASE_SECRET -ErrorAction SilentlyContinue
}
