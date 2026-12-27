# ==============================================================================
#  Generátor hlasového komentáře (ElevenLabs API) pro simulátor ProArt X870E
#  Výchozí model: eleven_v4  |  Výchozí hlas: Martin TVY
# ==============================================================================
#  BEZPEČNOST:
#  - API klíč se NIKDE neukládá na disk ani na GitHub.
#  - Při spuštění ho zadáš bezpečně (skrytě) přímo v tomto okně PowerShellu.
# ==============================================================================

param(
  [string]$VoiceName = "Martin TVY",
  [string]$VoiceId = "Hu7ssBNZP90BWnGlw4bH",
  [string]$ModelId = "eleven_v4",
  [string]$OutputFormat = "mp3_44100_128",
  [string]$OnlyIds = "",
  [string]$Level = "",
  [switch]$Force
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ScenariosPath = Join-Path $ScriptDir "js\scenarios.js"
$AudioRoot = Join-Path $ScriptDir "assets\audio"
$ManifestPath = Join-Path $ScriptDir "js\audio-manifest.js"

if (-not (Test-Path $ScenariosPath)) {
  Write-Host "CHYBA: Nenalezen soubor $ScenariosPath" -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor DarkYellow
Write-Host "  ElevenLabs Generátor komentáře (ProArt X870E simulátor)" -ForegroundColor Yellow
Write-Host "  Model: $ModelId  |  Voice ID: $VoiceId" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor DarkYellow
Write-Host ""

# 1. Načtení API klíče bezpečně z prostředí nebo skrytým zadáním
$apiKey = $env:ELEVENLABS_API_KEY
if ([string]::IsNullOrWhiteSpace($apiKey)) {
  $secKey = Read-Host "Zadej svuj ElevenLabs API klic (neuklada se)" -AsSecureString
  $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secKey)
  try {
    $apiKey = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  } finally {
    [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

if ([string]::IsNullOrWhiteSpace($apiKey)) {
  Write-Host "CHYBA: Nebyl zadan API klic." -ForegroundColor Red
  exit 1
}

# Ocisteni klice od mezer, uvozovek a neviditelnych znaku
$apiKey = ($apiKey.Trim() -replace '^["'']+|["'']+$', '' -replace '[\r\n\t\s]', '')

if (-not $apiKey.StartsWith("sk_")) {
  Write-Host "VAROVANI: Zadany klic NEZACINA na 'sk_' (delka $($apiKey.Length) znaku)." -ForegroundColor Red
  Write-Host "Pozor: ElevenLabs API klic musi zacinat na 'sk_...' (ne ID klice)." -ForegroundColor Yellow
}

function Get-ApiErrorDetail($errRecord) {
  try {
    if ($errRecord.ErrorDetails -and $errRecord.ErrorDetails.Message) {
      return $errRecord.ErrorDetails.Message
    }
    $resp = $errRecord.Exception.Response
    if ($resp -and $resp.GetResponseStream) {
      $sr = New-Object System.IO.StreamReader($resp.GetResponseStream())
      $txt = $sr.ReadToEnd()
      $sr.Close()
      if (-not [string]::IsNullOrWhiteSpace($txt)) { return $txt }
    }
  } catch {}
  return $errRecord.Exception.Message
}

$headers = @{
  "xi-api-key" = $apiKey
}

# 2. Vyhledání Voice ID podle názvu hlasu (Martin TVY)
if ([string]::IsNullOrWhiteSpace($VoiceId)) {
  Write-Host "Hledam hlas '$VoiceName' na tvem ElevenLabs uctu..." -ForegroundColor Cyan
  $voicesResp = Invoke-RestMethod -Uri "https://api.elevenlabs.io/v1/voices" -Method Get -Headers $headers
  $exact = $voicesResp.voices | Where-Object { $_.name -eq $VoiceName } | Select-Object -First 1
  if (-not $exact) {
    $partial = $voicesResp.voices | Where-Object { $_.name -like "*$VoiceName*" }
    if ($partial.Count -eq 1) {
      $exact = $partial[0]
    } elseif ($partial.Count -gt 1) {
      Write-Host "Nalezeno vice odpovidajicich hlasu:" -ForegroundColor Yellow
      $partial | ForEach-Object { Write-Host "  - $($_.name)  (ID: $($_.voice_id))" }
      $VoiceId = Read-Host "Zadej presne Voice ID"
    } else {
      Write-Host "Hlas '$VoiceName' nebyl nalezen. Dostupne hlasy:" -ForegroundColor Yellow
      $voicesResp.voices | Select-Object -First 25 | ForEach-Object { Write-Host "  - $($_.name)  (ID: $($_.voice_id))" }
      $VoiceId = Read-Host "Zadej Voice ID rucne"
    }
  }
  if ($exact) {
    $VoiceId = $exact.voice_id
    Write-Host "Nalezen hlas: $($exact.name)  (ID: $VoiceId)" -ForegroundColor Green
  }
} else {
  Write-Host "Pouzivam zadane Voice ID: $VoiceId" -ForegroundColor Green
  try {
    $vInfo = Invoke-RestMethod -Uri "https://api.elevenlabs.io/v1/voices/$VoiceId" -Method Get -Headers $headers
    if ($vInfo -and $vInfo.name) {
      Write-Host "Overeny nazev hlasu: $($vInfo.name)" -ForegroundColor Green
    }
  } catch {
    $detail = Get-ApiErrorDetail $_
    Write-Host "Poznamka (hlas): $detail" -ForegroundColor DarkYellow
  }
}

if ([string]::IsNullOrWhiteSpace($VoiceId)) {
  Write-Host "CHYBA: Chybi Voice ID." -ForegroundColor Red
  exit 1
}

# 3. Ověření dostupnosti modelu eleven_v4 na účtu
try {
  $modelsResp = Invoke-RestMethod -Uri "https://api.elevenlabs.io/v1/models" -Method Get -Headers $headers
  $modelMatch = $modelsResp | Where-Object { $_.model_id -eq $ModelId } | Select-Object -First 1
  if ($modelMatch) {
    Write-Host "Model overen: $($modelMatch.name) ($($modelMatch.model_id))" -ForegroundColor Green
  } else {
    Write-Host "VAROVANI: Model '$ModelId' nebyl v seznamu /v1/models. Dostupne TTS modely:" -ForegroundColor Yellow
    $modelsResp | Where-Object { $_.can_do_text_to_speech } | ForEach-Object {
      Write-Host "  - $($_.model_id)  ($($_.name))"
    }
    $override = Read-Host "Stiskni Enter pro pouziti '$ModelId', nebo zadej jiny model_id"
    if (-not [string]::IsNullOrWhiteSpace($override)) { $ModelId = $override.Trim() }
  }
} catch {
  $detail = Get-ApiErrorDetail $_
  Write-Host "CHYBA pri overeni API klice / modelu:" -ForegroundColor Red
  Write-Host "  $detail" -ForegroundColor Yellow
  if ($detail -match "invalid_api_key|api_key_id_used|missing_permissions|unauthorized") {
    Write-Host "Ukoncuji, aby se zbytecne neposilalo 49 neplatnych pozadavku." -ForegroundColor Red
    exit 1
  }
}

# 4. Načtení všech kroků a textů přímo z js/scenarios.js
$src = [System.IO.File]::ReadAllText($ScenariosPath, [System.Text.Encoding]::UTF8)
$stepPattern = "(?s)\{\s*id:\s*'([a-z]\d+)',\s*component:.*?basic:\s*'((?:\\'|[^'])*)',\s*advanced:\s*'((?:\\'|[^'])*)'"
$matches = [regex]::Matches($src, $stepPattern)

$steps = @()
$basicChars = 0
$advChars = 0
foreach ($m in $matches) {
  $id = $m.Groups[1].Value
  $basicText = $m.Groups[2].Value -replace "\\'", "'"
  $advText = $m.Groups[3].Value -replace "\\'", "'"
  $steps += [PSCustomObject]@{
    Id       = $id
    Basic    = $basicText
    Advanced = $advText
  }
  $basicChars += $basicText.Length
  $advChars += $advText.Length
}

$levelsToRun = @()
$testOnly = $false

if (-not [string]::IsNullOrWhiteSpace($OnlyIds)) {
  $filterIds = @($OnlyIds -split '[,\s]+' | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | ForEach-Object { $_.Trim().ToLower() })
  $targetSteps = @($steps | Where-Object { $filterIds -contains $_.Id.ToLower() })
  if ($targetSteps.Count -eq 0) {
    Write-Host "CHYBA: Zadne z zadanych ID ($OnlyIds) nebylo nalezeno v scenarios.js." -ForegroundColor Red
    exit 1
  }
  if ($Level -eq "advanced") { $levelsToRun = @("advanced") }
  elseif ($Level -eq "both") { $levelsToRun = @("basic", "advanced") }
  else { $levelsToRun = @("basic") }
  Write-Host ""
  Write-Host "Vybrano k pregenerovani ($($levelsToRun -join '+')): $(($targetSteps | ForEach-Object { $_.Id }) -join ', ')" -ForegroundColor Cyan
} else {
  Write-Host ""
  Write-Host "Nalezeno kroku v scenarios.js: $($steps.Count)" -ForegroundColor Cyan
  Write-Host "  [1] Zakladni rezim   ($($steps.Count) MP3, cca $basicChars znaku)"
  Write-Host "  [2] Pokrocily rezim  ($($steps.Count) MP3, cca $advChars znaku)"
  Write-Host "  [3] Oba rezimy       ($($steps.Count * 2) MP3, cca $($basicChars + $advChars) znaku)"
  Write-Host "  [T] Test (jen 1. krok 'p1' v Zakladnim rezimu pro overeni hlasu)"
  Write-Host ""
  $choice = (Read-Host "Vyber volbu [1 / 2 / 3 / T]").Trim().ToUpper()

  switch ($choice) {
    "1" { $levelsToRun = @("basic") }
    "2" { $levelsToRun = @("advanced") }
    "3" { $levelsToRun = @("basic", "advanced") }
    "T" { $levelsToRun = @("basic"); $testOnly = $true }
    default {
      Write-Host "Neplatna volba, ukoncuji." -ForegroundColor Red
      exit 1
    }
  }
  $targetSteps = if ($testOnly) { @($steps | Where-Object { $_.Id -eq "p1" } | Select-Object -First 1) } else { $steps }
}
$ttsUri = "https://api.elevenlabs.io/v1/text-to-speech/$VoiceId`?output_format=$OutputFormat"

$generated = 0
$skipped = 0
$failed = 0

foreach ($lvl in $levelsToRun) {
  $outDir = Join-Path $AudioRoot $lvl
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null

  Write-Host ""
  Write-Host "--- Generuji vrstvu: $lvl ---" -ForegroundColor Yellow

  foreach ($st in $targetSteps) {
    $outFile = Join-Path $outDir "$($st.Id).mp3"
    if ((Test-Path $outFile) -and (-not $Force)) {
      Write-Host "  [PRESKOCENO] $lvl/$($st.Id).mp3 (jiz existuje)" -ForegroundColor DarkGray
      $skipped++
      continue
    }

    $text = if ($lvl -eq "basic") { $st.Basic } else { $st.Advanced }

    $payloadObj = @{
      text           = $text
      model_id       = $ModelId
      voice_settings = @{
        stability        = 0.5
        similarity_boost = 0.78
      }
    }
    $payloadJson = $payloadObj | ConvertTo-Json -Depth 4 -Compress
    $bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($payloadJson)

    try {
      Invoke-RestMethod -Uri $ttsUri -Method Post -Headers $headers -ContentType "application/json; charset=utf-8" -Body $bodyBytes -OutFile $outFile
      $sizeKB = [Math]::Round((Get-Item $outFile).Length / 1KB, 1)
      Write-Host "  [OK] $lvl/$($st.Id).mp3 ($sizeKB KB)" -ForegroundColor Green
      $generated++
    } catch {
      $detail = Get-ApiErrorDetail $_
      Write-Host "  [CHYBA] $lvl/$($st.Id).mp3 -> $detail" -ForegroundColor Red
      $failed++
      if ($failed -ge 2) {
        Write-Host "Zastavuji po opakovane chybe (viz detail vyse)." -ForegroundColor Red
        break
      }
    }
  }
}

# 5. Aktualizace js/audio-manifest.js podle skutečně existujících MP3 souborů
function Get-AudioIds($subfolder) {
  $p = Join-Path $AudioRoot $subfolder
  if (-not (Test-Path $p)) { return @() }
  return @(Get-ChildItem $p -Filter "*.mp3" | ForEach-Object { $_.BaseName } | Sort-Object)
}

$basicIds = Get-AudioIds "basic"
$advIds = Get-AudioIds "advanced"

$basicJs = ($basicIds | ForEach-Object { "'$_'" }) -join ", "
$advJs = ($advIds | ForEach-Object { "'$_'" }) -join ", "

$manifestContent = @"
/**
 * Automaticky generovaný seznam dostupných hlasových nahrávek (ElevenLabs).
 * Tento soubor aktualizuje skript generate-voice.ps1 po vygenerování MP3 souborů.
 */
window.BoardSim = window.BoardSim || {};
window.BoardSim.AUDIO_FILES = {
  basic: [$basicJs],
  advanced: [$advJs]
};
"@

[System.IO.File]::WriteAllText($ManifestPath, $manifestContent, [System.Text.UTF8Encoding]::new($false))

Write-Host ""
Write-Host "==========================================================" -ForegroundColor DarkYellow
Write-Host "  HOTOVO! Vygenerovano: $generated | Preskoceno: $skipped | Chyby: $failed" -ForegroundColor Green
Write-Host "  Manifest aktualizovan: js/audio-manifest.js" -ForegroundColor Gray
Write-Host "  (basic: $($basicIds.Count) MP3 | advanced: $($advIds.Count) MP3)" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor DarkYellow
Write-Host ""
Write-Host "Dalsi krok: obnov index.html v prohlizeci (F5) a klikni na Prehrat!" -ForegroundColor Cyan
Write-Host "Pro nahrani na GitHub Pages staci poslat slozku assets/audio a js/audio-manifest.js." -ForegroundColor Gray
