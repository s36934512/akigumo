$ErrorActionPreference = "Stop"

Set-Location $PSScriptRoot

$ComposeFile = "compose.prod.yaml"
$EnvFile = ".env.prod"

function Invoke-Docker {
    & docker @args

    if ($LASTEXITCODE -ne 0) {
        throw "Docker 指令執行失敗，結束代碼：$LASTEXITCODE"
    }
}

try {
    Write-Host "開始初始化與啟動正式環境服務..." -ForegroundColor Cyan

    # 1. 檢查 Docker
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw "系統未安裝 Docker，請先安裝 Docker Desktop。"
    }

    # 2. 檢查 Docker Engine
    docker info *> $null

    if ($LASTEXITCODE -ne 0) {
        throw "Docker Engine 尚未啟動，請先啟動 Docker Desktop。"
    }

    # 3. 檢查必要檔案
    foreach ($File in @($ComposeFile, $EnvFile)) {
        if (-not (Test-Path -LiteralPath $File -PathType Leaf)) {
            throw "找不到必要設定檔：$File"
        }
    }

    $ComposeArgs = @(
        "compose",
        "--env-file", $EnvFile,
        "-f", $ComposeFile
    )

    # 4. 驗證 Compose 設定
    Write-Host "正在驗證環境設定..." -ForegroundColor Cyan
    Invoke-Docker @ComposeArgs config --quiet

    # 5. 下載映像檔
    Write-Host "正在下載正式環境映像檔..." -ForegroundColor Cyan
    Invoke-Docker @ComposeArgs pull

    # 6. 啟動服務
    Write-Host "正在啟動服務..." -ForegroundColor Cyan
    Invoke-Docker @ComposeArgs up -d --wait --wait-timeout 300

    # 7. 顯示服務狀態
    Invoke-Docker @ComposeArgs ps

    Write-Host "服務啟動完成！" -ForegroundColor Green

    exit 0
}
catch {
    Write-Host "安裝失敗：$_" -ForegroundColor Red
    exit 1
}