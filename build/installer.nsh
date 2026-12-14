!macro customInstall
  IfFileExists "$INSTDIR\resources\tools\drivers\CH341SER.EXE" 0 educode_nodrv
  MessageBox MB_YESNO "Želite namestiti gonilnik CH340? Potreben je za večino klonov Arduino Nano." IDNO educode_nodrv
  ExecWait '"$INSTDIR\resources\tools\drivers\CH341SER.EXE"'
  educode_nodrv:
!macroend
