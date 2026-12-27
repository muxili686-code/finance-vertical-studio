@echo off
setlocal
set "studio_node=%~dp0.runtime\node.exe"
if not exist "%studio_node%" set "studio_node=node"
"%studio_node%" "%~dp0agent.mjs" %*
exit /b %errorlevel%
