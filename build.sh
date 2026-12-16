set -e
cat parts/p?? > site/27-LEFT-Mac.zip
echo "5ac26ded225547a4802da8b7f53c90f52f2101a6e8b8825f7eb942c80cad5e19  site/27-LEFT-Mac.zip" | sha256sum -c -
