set -e
cat parts/p?? > site/27-LEFT-Mac.zip
echo "c02f97757ac0799eb3417dfbfe6ff561d12044b45781754483cac299834b95a9  site/27-LEFT-Mac.zip" | sha256sum -c -
