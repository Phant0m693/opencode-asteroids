---
description: Crea un worktree de Git en .worktrees/<nombre>
agent: build
---

Analiza este argumento y deriva un nombre corto para el worktree en kebab-case
(minúsculas, sin espacios ni acentos, solo letras, números y guiones):

$ARGUMENTS

Ejecuta únicamente este comando con la herramienta de shell, desde el directorio
actual, sin cambiar de directorio y sin ninguna otra acción:

git worktree add ".worktrees/<nombre>"

Reemplaza <nombre> por el nombre que derivaste. No leas archivos ni ejecutes
otros comandos. Si el comando falla, no intentes corregirlo ni ejecutes nada más;
responde solo con el resultado del comando.
