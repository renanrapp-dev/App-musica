#!/usr/bin/env bash
# Gera dois arquivos a partir de src/:
#  index.html                     app instalável (PWA) com login e banco Firebase, para publicar no GitHub Pages
#  dist/musicflow-claude.html     versão para rodar dentro do Claude (usa o banco do próprio Claude)
set -e
cd "$(dirname "$0")"
APP=$(cat src/0[1-7]-*.js)
mkdir -p dist
{ cat src/artifact-head.html src/00-style.html; echo '<script>'; echo "$APP"; echo '</script>'; } > dist/musicflow-claude.html
{
cat <<'HEAD'
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>MusicFlow</title>
<meta name="description" content="Gestão de alunos, aulas e mensalidades para professores de música.">
<meta name="theme-color" content="#24445C">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="MusicFlow">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600&display=swap">
<style>html{padding-top:env(safe-area-inset-top,0px)}body{margin:0}</style>
<script src="config.js"></script>
</head>
<body>
HEAD
cat src/00-style.html
echo '<script>'; cat src/08-adapter.js src/09-standalone.js; echo "$APP"; echo '</script>'
echo "<script>if('serviceWorker' in navigator&&location.protocol!=='file:'){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});}</script>"
echo '</body></html>'
} > index.html
echo "gerado: index.html e dist/musicflow-claude.html"
