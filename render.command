#!/bin/sh
run_export() {
    case $0 in
        */*) root=${0%/*} ;;
        *) root=. ;;
    esac
    CDPATH= cd -P -- "${root:-/}" || {
        printf '%s\n' '无法进入工程目录。请先完整解压工程，再运行此脚本。' >&2
        return 1
    }
    if [ ! -f tools/export.mjs ]; then
        printf '%s\n' '未找到 tools/export.mjs。请完整解压工程，保留原来的目录结构。' >&2
        return 1
    fi
    if ! node -e 'process.exit(parseInt(process.versions.node, 10) >= 24 ? 0 : 1)' >/dev/null 2>&1; then
        printf '%s\n' '渲染需要 Node.js 24 或更高版本。请从 https://nodejs.org/ 安装后，重新打开终端再试。' >&2
        return 1
    fi
    node tools/export.mjs "$@"
}

run_export "$@"
result=$?
if [ "$#" -eq 0 ] && [ -t 0 ]; then
    printf '\n按回车键退出…'
    read -r answer
fi
exit "$result"
