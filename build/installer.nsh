; Comportamiento del instalador NSIS de CAP Prof.
; Al instalar una version nueva, si CAP Prof esta abierto, se cierra por la fuerza
; (sin preguntar al usuario) y la instalacion continua.

; Cierra el lanzador ("CAP Prof.exe") y el proceso Electron ("CAP Prof Electron.exe")
; con sus procesos hijos.
!macro capForceCloseApp
  nsExec::Exec 'taskkill /F /T /IM "CAP Prof.exe"'
  Pop $0
  nsExec::Exec 'taskkill /F /T /IM "CAP Prof Electron.exe"'
  Pop $0
  Sleep 700
!macroend

; Se ejecuta en .onInit, tanto en la instancia normal como en la elevada.
; Asi la app ya esta cerrada antes de desinstalar la version anterior.
!macro customInit
  !insertmacro capForceCloseApp
!macroend

; Desinstalador: cierra la app antes de borrar archivos.
!macro customUnInit
  !insertmacro capForceCloseApp
!macroend

; Sustituye la comprobacion por defecto (que muestra el aviso "la aplicacion esta en ejecucion").
!macro customCheckAppRunning
  !insertmacro capForceCloseApp
!macroend
