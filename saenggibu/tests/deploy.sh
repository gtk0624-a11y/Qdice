#!/bin/sh
# 배포: 만들고 → 검사 통과해야만 → 깃허브에 올림 → 올라갔는지 확인.  사용: sh tests/deploy.sh "커밋 설명"
set -e
cd "$(dirname "$0")/.."
sh build.sh
python3 tests/check.py || { echo "검사 실패 — 배포하지 않았습니다."; exit 1; }
REPO="${QDICE:-/home/claude/qdice}"
mkdir -p "$REPO/saenggibu/tests"
cp index.html version.json src.html dodi.b64 build.sh "$REPO/saenggibu/"
cp tests/check.py tests/deploy.sh "$REPO/saenggibu/tests/"
cd "$REPO"
git add saenggibu/index.html saenggibu/version.json saenggibu/src.html saenggibu/dodi.b64 saenggibu/build.sh saenggibu/tests
git commit -q -m "$1" || true
git pull --rebase -q
git push -q
git fetch -q
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] && echo "배포 확인 완료: $(cat saenggibu/version.json)" || { echo "올라가지 않았습니다!"; exit 1; }
