# Esegue tutti i test in Microsoft Edge senza aprire finestre e mostra il rapporto.
# Uso, dalla cartella del progetto:  powershell -ExecutionPolicy Bypass -File tests\esegui-test.ps1
# Esce con codice 0 se tutti i test passano, 1 altrimenti.

$ErrorActionPreference = "Stop"

$edge = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) {
    Write-Error "Microsoft Edge non trovato. Apri tests\index.html in un browser per vedere i risultati."
}

$pagina = (Resolve-Path (Join-Path $PSScriptRoot "index.html")).Path
$indirizzo = "file:///" + ($pagina -replace "\\", "/")
$profilo = Join-Path $env:TEMP "quiz-biblico-test-edge"

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$dom = & $edge --headless --disable-gpu --log-level=3 --no-first-run --allow-file-access-from-files "--user-data-dir=$profilo" --dump-dom $indirizzo | Out-String

$trovato = [regex]::Match($dom, "=== RAPPORTO ===(.*?)=== FINE ===", "Singleline")
if (-not $trovato.Success) {
    Write-Host "Rapporto non trovato: forse un file di test ha un errore di sintassi." -ForegroundColor Red
    Write-Host "Apri tests\index.html nel browser e guarda la console."
    exit 1
}

$rapporto = [System.Net.WebUtility]::HtmlDecode($trovato.Groups[1].Value).Trim()
foreach ($riga in $rapporto -split "`n") {
    $colore = if ($riga -match "^ERRORE|^\s{6}") { "Red" } elseif ($riga -match "^ok") { "Green" } else { "White" }
    Write-Host $riga -ForegroundColor $colore
}

if ($rapporto -match "falliti: 0\s*$") { exit 0 } else { exit 1 }
