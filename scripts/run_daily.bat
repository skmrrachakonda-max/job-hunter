@echo off
setlocal enabledelayedexpansion

set "PROJECT_ROOT=C:\JobHunter"
set "AGY_NODE=C:\Users\Admin\AppData\Roaming\Antigravity\bin\agy-node.cmd"
set "LOGS_DIR=%PROJECT_ROOT%\data\logs"

cd /d "%PROJECT_ROOT%"

if not exist "%LOGS_DIR%" mkdir "%LOGS_DIR%"

for /f "usebackq tokens=*" %%i in (`powershell.exe -NoProfile -Command "[System.TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([System.DateTime]::UtcNow, 'India Standard Time').ToString('yyyyMMdd')"`) do set "LOG_DATE=%%i"

if "%LOG_DATE%"=="" set "LOG_DATE=%DATE:~10,4%%DATE:~4,2%%DATE:~7,2%"
set "LOG_FILE=%LOGS_DIR%\%LOG_DATE%.log"

echo ================================================================ >> "%LOG_FILE%"
echo Starting run at %DATE% %TIME% >> "%LOG_FILE%"
echo Working Directory: %CD% >> "%LOG_FILE%"

if not exist "%AGY_NODE%" (
  echo [ERROR] agy-node not found at "%AGY_NODE%" >> "%LOG_FILE%"
  echo [ERROR] agy-node not found at "%AGY_NODE%" 1>&2
  exit /b 2
)

set "TARGET_SCRIPT=%~1"
if "%TARGET_SCRIPT%"=="" (
  set "TARGET_SCRIPT=src\runner.js"
) else (
  shift
)

:: Strip project root prefix if passed as absolute path
if /i "%TARGET_SCRIPT:~0,13%"=="C:\JobHunter\" (
  set "TARGET_SCRIPT=%TARGET_SCRIPT:~13%"
)
if /i "%TARGET_SCRIPT:~0,13%"=="C:/JobHunter/" (
  set "TARGET_SCRIPT=%TARGET_SCRIPT:~13%"
)

:: SCRIPT ALLOWLIST VALIDATION (Defense-in-depth)
:: Only sanctioned entry points may be executed through run_daily.bat
set "ALLOWED=0"
if /i "%TARGET_SCRIPT%"=="src\runner.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="src/runner.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="scripts\preflight.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="scripts/preflight.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="scripts\fact-ids-check.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="scripts/fact-ids-check.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="tests\test_lock.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="tests/test_lock.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="tests\test_run_daily.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="tests/test_run_daily.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="tests\test_secrets.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="tests/test_secrets.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="tests\fixtures\exit_code_tester.js" set "ALLOWED=1"
if /i "%TARGET_SCRIPT%"=="tests/fixtures/exit_code_tester.js" set "ALLOWED=1"

if "%ALLOWED%"=="0" (
  echo [ERROR] Script "%TARGET_SCRIPT%" is not in the execution allowlist. >> "%LOG_FILE%"
  echo [ERROR] Script "%TARGET_SCRIPT%" is not in the execution allowlist. 1>&2
  exit /b 2
)

call "%AGY_NODE%" "%TARGET_SCRIPT%" %1 %2 %3 %4 %5 %6 %7 %8 %9 >> "%LOG_FILE%" 2>&1
set "EXIT_CODE=%ERRORLEVEL%"

echo Finished with exit code %EXIT_CODE% at %DATE% %TIME% >> "%LOG_FILE%"
echo ================================================================ >> "%LOG_FILE%"

exit /b %EXIT_CODE%
