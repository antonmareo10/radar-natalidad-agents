# Deploys the two sites to their own Vercel projects:
#   web/                    -> radar-natalidad-agents  (https://radar-natalidad-agents.vercel.app)
#   companion/mi-cole-2030  -> mi-cole-2030            (https://mi-cole-2030.vercel.app)
# It refuses to run with failing tests, links each folder explicitly, deploys to production and
# removes the link again, so a later "vercel deploy" cannot land in another project by accident.
#   powershell -File tools/deploy.ps1 [-Only site|companion]
param([ValidateSet("all", "site", "companion")][string]$Only = "all")
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
npm test --silent | Out-Null
if ($LASTEXITCODE -ne 0) { throw "npm test failed: not deploying." }
$targets = @(
  @{ dir = "web"; project = "radar-natalidad-agents"; key = "site" },
  @{ dir = "companion\mi-cole-2030"; project = "mi-cole-2030"; key = "companion" }
)
foreach ($t in $targets) {
  if ($Only -ne "all" -and $Only -ne $t.key) { continue }
  Push-Location $t.dir
  try {
    vercel link --yes --project $t.project | Out-Null
    $linked = (Get-Content .vercel\project.json | ConvertFrom-Json).projectName
    if ($linked -ne $t.project) { throw "Linked to '$linked', expected '$($t.project)'." }
    vercel deploy --prod --yes
  } finally {
    if (Test-Path .vercel) { Remove-Item -Recurse -Force .vercel }
    Pop-Location
  }
}
