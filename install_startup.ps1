# === install_startup.ps1 ===
# 创建「鲸鱼娘桌宠3D」开机自启快捷方式（指向 electron.exe，无黑框）
$ErrorActionPreference = 'Stop'

$appDir = 'C:\WhalePet'
$electron = Join-Path $appDir 'node_modules\electron\dist\electron.exe'

if (-not (Test-Path $electron)) {
    Write-Host "[错误] 未找到 electron.exe，请先在 $appDir 下运行 npm install" -ForegroundColor Red
    exit 1
}

$startup = [Environment]::GetFolderPath('Startup')
$lnk = Join-Path $startup '鲸鱼娘桌宠3D.lnk'

# 删除旧版 2D 桌宠的快捷方式（若存在）
$oldLnk = Join-Path $startup '鲸鱼娘桌宠.lnk'
if (Test-Path $oldLnk) { Remove-Item $oldLnk -Force }

$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnk)
$sc.TargetPath = $electron
$sc.Arguments = "`"$appDir`""
$sc.WorkingDirectory = $appDir
$sc.Description = '鲸鱼娘桌宠3D（开机自启）'
$sc.Save()

Write-Host "[OK] 已创建开机自启快捷方式：" -ForegroundColor Green
Write-Host "     $lnk"
Write-Host "下次开机后小肥鱼会自动出现在桌面右下角。"
Write-Host "（取消自启：删除该 .lnk 文件即可）"