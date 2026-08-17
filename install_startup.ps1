# 创建「鲸鱼娘桌宠」开机自启快捷方式（放入 启动 文件夹，用 pythonw 隐藏黑框）
$ErrorActionPreference = 'Stop'

# 1) 定位 pythonw.exe
$pythonw = Get-Command pythonw.exe -ErrorAction SilentlyContinue
if (-not $pythonw) {
    $cands = @(
        "$env:LOCALAPPDATA\Programs\Python\Python312\pythonw.exe",
        "$env:LOCALAPPDATA\Programs\Python\Python311\pythonw.exe",
        "$env:LOCALAPPDATA\Programs\Python\Python310\pythonw.exe"
    )
    $found = $cands | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($found) { $pythonw = $found }
}
if (-not $pythonw) {
    Write-Host "[错误] 未找到 pythonw.exe，请先安装 Python 并勾选 Add to PATH。" -ForegroundColor Red
    exit 1
}
$target = if ($pythonw -is [string]) { $pythonw } else { $pythonw.Source }

# 2) 创建快捷方式到「启动」文件夹
$startup = [Environment]::GetFolderPath('Startup')
$lnk = Join-Path $startup '鲸鱼娘桌宠.lnk'
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnk)
$sc.TargetPath = $target
$sc.Arguments = '"C:\WhalePet\pet.py"'
$sc.WorkingDirectory = 'C:\WhalePet'
$sc.Description = '鲸鱼娘桌宠（开机自启）'
$sc.Save()

Write-Host "[OK] 已创建开机自启快捷方式：" -ForegroundColor Green
Write-Host "     $lnk"
Write-Host "下次开机后鲸鱼娘会自动出现在桌面右下角。"
Write-Host "（想取消自启：删除该 .lnk 文件即可）"