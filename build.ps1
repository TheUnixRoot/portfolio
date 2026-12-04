$ErrorActionPreference = "Stop"

New-Item -ItemType Directory -Path "html", "docs" -Force | Out-Null

Get-ChildItem -Path "sources" -Filter "*.typ" | ForEach-Object {
    $name = $_.BaseName
    Write-Host "Compiling $($_.Name) -> html/$name.html & docs/$name.pdf"
    typst compile --features html --format html $_.FullName "html/$name.html"
    typst compile $_.FullName "docs/$name.pdf"
}

$pythonCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $pythonCmd) {
    $pythonCmd = Get-Command python3 -ErrorAction SilentlyContinue
}
if (-not $pythonCmd) {
    throw "Python runtime not found in PATH."
}

Write-Host "Post-processing generated HTML..."
& $pythonCmd.Source "scripts/postprocess_html.py"
