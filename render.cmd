@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "previousCP="
for /f "tokens=2 delims=:" %%i in ('chcp') do set "previousCP=%%i"
chcp 65001 >nul
set "result=1"
pushd "%~dp0" || goto directoryError
if not exist "tools\export.mjs" (
    echo 未找到 tools\export.mjs。请完整解压工程，保留原来的目录结构。
    goto finish
)
node -e "process.exit(parseInt(process.versions.node, 10) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
    echo 渲染需要 Node.js 24 或更高版本。请从 https://nodejs.org/ 安装后，重新打开此脚本。
    goto finish
)
node tools\export.mjs %*
set "result=%errorlevel%"

:finish
popd
goto done

:directoryError
echo 无法进入工程目录。请先完整解压工程，再运行此脚本。

:done
if "%~1"=="" (
    echo.
    echo 按任意键退出…
    pause >nul
)
if defined previousCP chcp %previousCP% >nul
exit /b %result%
