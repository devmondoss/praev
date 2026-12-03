#!/bin/bash
# Tarea diaria local de `ops:daily` (macOS, launchd). Es desactivable y también se puede lanzar a mano.
#   npm run ops:schedule -- on [HH:MM]   prepara la copia de trabajo, instala y activa la tarea (09:30 por defecto)
#   npm run ops:schedule -- off          la desactiva y quita el archivo de launchd
#   npm run ops:schedule -- status       dice si está activa y cuándo corrió por última vez
#   npm run ops:schedule -- run          la ejecuta ahora mismo, igual que lo haría la tarea
#   npm run ops:schedule -- logs         muestra el final del registro
# Corre `npm run ops:daily -- --yes` con las llaves del keystore local (curator y resolver): solo
# funciona con el Mac encendido y escribe en testnet. Nada de esto se despliega a Vercel.
# macOS impide que un trabajo en segundo plano lea ~/Documents, así que la tarea usa una copia de
# trabajo fuera de esa carpeta (~/.praev-ops): `on` la crea desde este repo y copia `.env.local`
# (permisos 600); cada ejecución hace `git pull --ff-only` y `npm ci` si cambió el lockfile.
# Si cambias `.env.local`, vuelve a ejecutar `on`.
set -euo pipefail

LABEL="com.praev.ops-daily"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG="$HOME/Library/Logs/praev-ops-daily.log"
WORK="$HOME/.praev-ops"
NODE_DIR="$(dirname "$(command -v node)")"
RUN_PATH="$NODE_DIR:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
DOMAIN="gui/$(id -u)"

job() {
  cd "$WORK"
  echo "== $(date '+%Y-%m-%d %H:%M:%S %z') ops:daily"
  export PATH="$RUN_PATH"
  before="$(shasum package-lock.json | cut -d' ' -f1)"
  git pull --ff-only --quiet || echo "aviso: no se pudo actualizar la copia; se usa la versión que hay"
  [ "$(shasum package-lock.json | cut -d' ' -f1)" = "$before" ] || npm ci --silent
  npm run ops:daily -- --yes
  echo "== fin"
}

case "${1:-status}" in
  on)
    TIME="${2:-09:30}"
    [[ "$TIME" =~ ^([01][0-9]|2[0-3]):[0-5][0-9]$ ]] || { echo "hora inválida: usa HH:MM"; exit 1; }
    HOUR=$((10#${TIME%%:*})); MIN=$((10#${TIME##*:}))
    SRC="$(cd "$(dirname "$0")/.." && pwd)"
    [ -f "$SRC/.env.local" ] || { echo "falta $SRC/.env.local"; exit 1; }
    ORIGIN="$(git -C "$SRC" remote get-url origin)"
    if [ ! -d "$WORK/.git" ]; then git clone --quiet "$ORIGIN" "$WORK"; fi
    git -C "$WORK" pull --ff-only --quiet
    (cd "$WORK" && PATH="$RUN_PATH" npm ci --silent)
    install -m 600 "$SRC/.env.local" "$WORK/.env.local"
    mkdir -p "$(dirname "$PLIST")" "$(dirname "$LOG")"
    cat > "$PLIST" <<PLISTEOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array>
    <string>/bin/bash</string><string>$WORK/scripts/ops-schedule.sh</string><string>job</string>
  </array>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>$HOUR</integer><key>Minute</key><integer>$MIN</integer></dict>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict></plist>
PLISTEOF
    launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
    launchctl bootstrap "$DOMAIN" "$PLIST"
    echo "activa: todos los días a las $TIME (hora local). Copia: $WORK. Registro: $LOG"
    ;;
  off)
    launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
    rm -f "$PLIST"
    echo "desactivada y quitada. Nada correrá solo. (La copia $WORK queda; bórrala si quieres: rm -rf $WORK)"
    ;;
  status)
    if launchctl print "$DOMAIN/$LABEL" >/dev/null 2>&1; then
      echo "ACTIVA ($LABEL)"
      /usr/libexec/PlistBuddy -c "Print :StartCalendarInterval" "$PLIST" 2>/dev/null | tr -d '\n' | sed 's/  */ /g'; echo
    else
      echo "DESACTIVADA"
    fi
    if [ -f "$LOG" ]; then echo "último registro:"; grep "^== " "$LOG" | tail -2; else echo "aún sin registro"; fi
    ;;
  job) job ;;
  run)
    [ -d "$WORK/.git" ] || { echo "primero ejecuta: npm run ops:schedule -- on"; exit 1; }
    job 2>&1 | tee -a "$LOG"
    ;;
  logs) tail -n 60 "$LOG" ;;
  *) echo "uso: ops:schedule -- on [HH:MM] | off | status | run | logs"; exit 1 ;;
esac
