#!/usr/bin/env bash
# Junta os arquivos de src/ em um único index.html
set -e
cd "$(dirname "$0")"
{ cat src/00-head.html; echo '<script>'; cat src/0[1-7]-*.js; echo '</script>'; } > index.html
echo "index.html gerado"
