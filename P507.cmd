@echo off
setlocal
cd /d "%~dp0"
if not defined AIRC_P507_RESOURCES set "AIRC_P507_RESOURCES=D:\Code\DATN"
set "AIRC_AGENT_DEMO=1"
set "AIRC_P507_PROVIDER=words"
set "ACTION=start"
if /i "%~1"=="ollama" set "AIRC_P507_PROVIDER=ollama"
if /i "%~1"=="stop" set "ACTION=stop"
set "AIRC_API_PYTHON=%AIRC_P507_RESOURCES%\.local\api-venv\Scripts\python.exe"
set "PG_BIN_DIR=%AIRC_P507_RESOURCES%\.local\m3-postgres-embedded\package\native\bin"
set "PYTHONUTF8=1"
set "PYTHONPATH="
"%AIRC_API_PYTHON%" -c "import sys,psycopg,alembic,uvicorn;sys.exit(sys.version_info[:2]!=(3,13))" >nul 2>&1
if not errorlevel 1 goto launch
set "AIRC_API_PYTHON=%CD%\.local\p507-python\Scripts\python.exe"
"%AIRC_API_PYTHON%" -c "import psycopg,alembic,uvicorn" >nul 2>&1
if not errorlevel 1 goto launch
where uv >nul 2>&1
if errorlevel 1 goto missing
echo Preparing isolated Python 3.13 and verified API dependencies...
if not exist ".local\p507-python" uv venv --no-project --python 3.13 ".local\p507-python"
if not exist "%AIRC_API_PYTHON%" goto missing
uv pip install --python "%AIRC_API_PYTHON%" --only-binary :all: --require-hashes -r apps\api\requirements.lock
if errorlevel 1 goto missing
:launch
"%AIRC_API_PYTHON%" tools\airc_demo.py %ACTION%
set "RESULT=%ERRORLEVEL%"
pause
exit /b %RESULT%
:missing
echo Cannot prepare Python. Check uv and see docs\deployment\D09-OPERATIONS.md.
pause
exit /b 1
