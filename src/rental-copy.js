// Keep portal labels and command output literal so they can be located on the host.
export const copy = {
  "en": {
    "portal": "Open Lium",
    "play": "Play",
    "pause": "Pause",
    "replay": "Replay",
    "previous": "Previous step",
    "next": "Next step",
    "seek": "Timeline",
    "rate": "Playback speed",
    "full": "Toggle full screen",
    "source": "Lium documentation",
    "steps": [
      [
        "Confirm Pearl is running",
        "Start with no renters. Look for Running in Node Activity. Record clocks, temperature and watts before testing."
      ],
      [
        "Get the script and check it",
        "Open a terminal on the Linux host. Save the source once in a new private folder and stay there. Review it before running any code."
      ],
      [
        "Try 810 MHz for 15 minutes",
        "After CHECK, use trial. The script detects the GPU model. It limits core speed and locks memory to 810 MHz only during verified Pearl mining."
      ],
      [
        "Check watts and idle pay",
        "WAIT means no new lock. At ECO, read clocks.mem and power.draw. Compare settled Idle pay per idle GPU-hour. Stop if output, rewards or stability drop."
      ],
      [
        "Stop and verify the reset",
        "Check for DEFAULT in the log, no .armed files and normal clocks under load. If a marker remains, leave it in place and investigate."
      ],
      [
        "Switch automatically per GPU",
        "After a clean trial and reset, run watch and type YES. A rental signal triggers a reset on that GPU. Only verified Pearl activity can reapply the lock."
      ]
    ],
    "experiment": "Experimental",
    "update": "Update, Dec 18, 2026: Lium has updated its executor and Pearl miner since script 1.1. On hosts running the newer versions, 1.1 declines to lock and leaves the clocks as they are: safe, but no saving. Version 1.2 is being tested on a real idle card and will be posted here.",
    "warning": "For experienced Linux hosts only. This needs root and Docker access. It has not been tested during a real rental handoff. Driver failure, lost rewards or slower rentals are possible. Never run alongside another clock tool.",
    "read": "Read source",
    "save": "Save as pearl_guard.py",
    "inspect": "Review the source first. Check the file hash against the full value below. A match does not prove safety. Run the read-only check. Stop unless it says CHECK.",
    "try": "Only if all GPUs are unrented and running official Pearl, enter YES after reviewing the prompt. The trial lasts up to 15 minutes. Disconnecting does not stop it.",
    "stop": "Stop now",
    "failure": "If clocks fail to reset, pause new rentals and contact an administrator. Never reboot with a tenant.",
    "sample": "Example savings in 30 days",
    "calc": "Estimate your savings",
    "before": "Before (W)",
    "after": "After (W)",
    "hours": "Idle hours per day",
    "price": "USD per kWh",
    "note": "Use whole-host readings during comparable idle periods. Subtract any drop in idle pay from the savings. No income is guaranteed.",
    "share": "Copy link",
    "copied": "Copied",
    "estimate": "Your 30-day estimate",
    "setup": "Set up 810 MHz",
    "copyCmd": "Copy",
    "vram": "Memory target",
    "core": "Core ceiling",
    "cap": "Expected Pearl cap",
    "heat": "Stop at",
    "scope": "Only on GPUs running Lium Pearl. Each card switches independently.",
    "confirm": "The script checks Lium’s power limit. Leave watts and offsets unchanged. These are limits, not measured power.",
    "watchNote": "Watch ends on stop or reboot. Local signals can lag a booking. Check the first handoff in person.",
    "demo": "Command preview"
  },
  "zh-CN": {
    "portal": "打开 Lium 后台",
    "play": "播放",
    "pause": "暂停",
    "replay": "重播",
    "previous": "上一步",
    "next": "下一步",
    "seek": "播放进度",
    "rate": "播放速度",
    "full": "切换全屏",
    "source": "Lium 官方文档",
    "steps": [
      [
        "确认官方 Pearl 正在挖矿",
        "先确认整机没有租客。在 Node Activity 找到 Running，用下方命令记录调整前的显存、核心、温度和功耗。"
      ],
      [
        "保存源码并做只读检查",
        "打开矿机的 Linux 终端。用下方命令把源码保存到新的私有目录，后续都在同一终端操作。运行前先阅读源码。"
      ],
      [
        "试用 810 MHz，最长 15 分钟",
        "显示 CHECK 后再试用。程序自动识别显卡型号，仅在确认该卡正在挖官方 Pearl 时限制核心、锁定显存 810 MHz。"
      ],
      [
        "核对频率、功耗与空闲奖励",
        "WAIT 表示仍在等待。出现 ECO 后看 clocks.mem 和 power.draw，按每个空闲卡时对比已结算的 Idle pay。产出、奖励或稳定性下降就停止。"
      ],
      [
        "停止试用并确认解锁",
        "查日志里的 DEFAULT、确认没有残留 .armed 文件，并在正常负载下核对频率。如有残留，请保留标记并排查。"
      ],
      [
        "开启逐卡自动切换",
        "试用结束且解锁正常后，运行 watch 并输入 YES。检测到接单就尝试解除对应卡的两种锁。退租后等该卡重新挖官方 Pearl 才再锁。"
      ]
    ],
    "experiment": "实验性",
    "update": "2026-12-18 更新：脚本 1.1 发布后，Lium 更新了执行程序和 Pearl 挖矿程序。在已是新版本的主机上，1.1 会拒绝锁频、不改动频率：安全，但不省电。1.2 正在真实的空闲显卡上测试，通过后发布在这里。",
    "warning": "仅适合有经验的 Linux 机主。需要 root 和 Docker 权限，尚未验证真实租约交接，可能导致驱动异常、奖励损失或租客性能下降。不要与其他调频工具同时运行。",
    "read": "查看源码",
    "save": "另存为 pearl_guard.py",
    "inspect": "先审查代码，再对照完整校验值。校验相同不能证明代码安全。运行只读检查，未显示 CHECK 就停止。",
    "try": "仅在全部显卡无租客且正在运行官方 Pearl 时试用。看清提示再输入 YES。最长 15 分钟，断开连接不会停止。",
    "stop": "立即停止",
    "failure": "若频率未恢复，请暂停新接单，联系管理员。有租客时不要重启。",
    "sample": "30 天电费节省示例",
    "calc": "算算你能省多少",
    "before": "调整前（瓦）",
    "after": "调整后（瓦）",
    "hours": "每日空闲小时",
    "price": "每度电价（美元）",
    "note": "使用相近空闲时段的整机实测功耗。若空闲奖励减少，还要从节省的电费中扣除差额。实际收益不保证。",
    "share": "复制链接",
    "copied": "已复制",
    "estimate": "你的 30 天估算",
    "setup": "开始设置 810 MHz",
    "copyCmd": "复制",
    "vram": "显存目标",
    "core": "核心频率上限",
    "cap": "预期 Pearl 功耗上限",
    "heat": "停止温度",
    "scope": "只对正在运行 Lium 官方 Pearl 的显卡生效，每张卡独立切换。",
    "confirm": "程序只核对 Lium 的功耗上限。请勿手动改瓦数或频率偏移。上限与实际功耗有区别。",
    "watchNote": "停止服务或重启后，监控结束。本机信号可能晚于平台接单，首次交接请现场核对。",
    "demo": "命令示范"
  },
  "zh-TW": {
    "portal": "開啟 Lium 後台",
    "play": "播放",
    "pause": "暫停",
    "replay": "重播",
    "previous": "上一步",
    "next": "下一步",
    "seek": "播放進度",
    "rate": "播放速度",
    "full": "切換全螢幕",
    "source": "Lium 官方文件",
    "steps": [
      [
        "確認 Pearl 正在挖礦",
        "確認整機無租客。在 Node Activity 找到 Running，記錄調整前的時脈、溫度與功耗。"
      ],
      [
        "儲存原始碼並檢查",
        "在主機的 Linux 終端機用下方指令把原始碼存入新的私人目錄。留在該目錄，先審閱再執行。"
      ],
      [
        "試用 810 MHz，最長 15 分鐘",
        "看到 CHECK 後執行 trial。程式會偵測型號，僅在該卡挖官方 Pearl 時限制核心並將顯存鎖至 810 MHz。"
      ],
      [
        "核對耗電和獎勵",
        "WAIT 代表等待。出現 ECO 後看 clocks.mem 與 power.draw，比較每個閒置 GPU 小時已結算的 Idle pay。產出、獎勵或穩定性下降就停止。"
      ],
      [
        "停止並確認解鎖",
        "檢查日誌的 DEFAULT、確認無 .armed 檔案且負載時時脈正常。若有標記，請保留並排查。"
      ],
      [
        "逐卡自動切換",
        "試用順利且解鎖後執行 watch 並輸入 YES。收到出租訊號即嘗試解除該卡的兩種限制，重新挖官方 Pearl 才會再鎖。"
      ]
    ],
    "experiment": "實驗性",
    "update": "2026-12-18 更新：腳本 1.1 發布後，Lium 更新了執行程式和 Pearl 挖礦程式。在已是新版本的主機上，1.1 會拒絕鎖頻、不改動頻率：安全，但不省電。1.2 正在真實的閒置顯示卡上測試，通過後發布在這裡。",
    "warning": "僅適合熟悉 Linux 的機主。需要 root 和 Docker 權限，尚未驗證實際租約交接。可能造成驅動異常、獎勵損失或效能下降。請勿與其他調頻工具同時使用。",
    "read": "查看原始碼",
    "save": "另存為 pearl_guard.py",
    "inspect": "先審查程式碼，再比對完整雜湊值。相同不代表安全。執行唯讀檢查，未顯示 CHECK 就停止。",
    "try": "只在所有卡都未出租且正在執行官方 Pearl 時試用。看清提示再輸入 YES。最長 15 分鐘，中斷連線不會停止。",
    "stop": "立即停止",
    "failure": "若時脈未復原，請暫停新租約並聯絡管理員。有租客時勿重新啟動。",
    "sample": "30 天電費節省範例",
    "calc": "試算可省多少",
    "before": "調整前（瓦）",
    "after": "調整後（瓦）",
    "hours": "每天閒置時數",
    "price": "每度電價（美元）",
    "note": "請用相近閒置時段的整機實測功耗。若閒置獎勵減少，須扣除差額。實際收益沒有保證。",
    "share": "複製連結",
    "copied": "已複製",
    "estimate": "你的 30 天估算",
    "setup": "設定 810 MHz",
    "copyCmd": "複製",
    "vram": "顯存目標",
    "core": "核心時脈上限",
    "cap": "預期 Pearl 功耗上限",
    "heat": "停止溫度",
    "scope": "只套用於正在執行官方 Pearl 的 GPU，各卡獨立切換。",
    "confirm": "程式只核對 Lium 的功耗上限。請勿修改瓦數或時脈偏移。上限與實際耗電不同。",
    "watchNote": "停止服務或重新開機後監控結束。本機訊號可能延遲，首次交接請在場確認。",
    "demo": "指令示範"
  },
  "ja": {
    "portal": "Lium を開く",
    "play": "再生",
    "pause": "一時停止",
    "replay": "もう一度再生",
    "previous": "前の手順",
    "next": "次の手順",
    "seek": "再生位置",
    "rate": "再生速度",
    "full": "全画面切替",
    "source": "Lium 公式資料",
    "steps": [
      [
        "Pearl の稼働を確認",
        "全 GPU の貸し出しがない状態で Node Activity の Running を確認。変更前のクロック、温度、電力を記録します。"
      ],
      [
        "ソースを保存して確認",
        "ホストの Linux 端末で新しい非公開フォルダに保存し、そのまま作業します。実行前にコードを確認してください。"
      ],
      [
        "810 MHz を最長 15 分試す",
        "CHECK の後で trial を実行。機種を自動判別し、公式 Pearl 採掘中だけコアを制限してメモリを 810 MHz に固定します。"
      ],
      [
        "電力と報酬を確認",
        "WAIT は待機中。ECO で clocks.mem と power.draw を確認。GPU の待機 1 時間あたりの確定 Idle pay を比較し、出力や報酬、安定性が落ちたら停止します。"
      ],
      [
        "停止して解除を確認",
        "ログの DEFAULT、.armed がないこと、負荷時のクロックを確認。残った印は消さずに調査します。"
      ],
      [
        "GPU ごとに自動切り替え",
        "正常に解除後、watch で YES を入力。貸出を検知すると該当 GPU の両制限の解除を試み、公式 Pearl 再開を確認すると再適用します。"
      ]
    ],
    "experiment": "実験機能",
    "update": "2026-12-18 更新：スクリプト 1.1 の公開後、Lium は executor と Pearl マイナーを更新しました。新しいバージョンのホストでは、1.1 はロックせずクロックをそのままにします（安全ですが節電にはなりません）。1.2 を実際の空き GPU でテスト中で、合格後ここで公開します。",
    "warning": "Linux 上級者向け。root と Docker の権限が必要です。実際の貸出切替では未検証です。ドライバー障害や報酬・性能低下のおそれがあります。他の調整ツールと併用しないでください。",
    "read": "ソースを見る",
    "save": "pearl_guard.py として保存",
    "inspect": "コードを確認しハッシュ全体を照合します。一致しても安全の保証はありません。読み取り専用の確認で CHECK が出なければ中止します。",
    "try": "全 GPU が未貸出で公式 Pearl 稼働中のみ、表示を確認して YES と入力します。最長 15 分間。切断しても停止しません。",
    "stop": "今すぐ停止",
    "failure": "元に戻らない場合は新規貸出を停止し管理者に連絡してください。貸出中は再起動しないでください。",
    "sample": "30 日間の節約例",
    "calc": "節約額を試算",
    "before": "変更前（W）",
    "after": "変更後（W）",
    "hours": "1 日の待機時間",
    "price": "USD/kWh",
    "note": "同様の待機条件で測定したマシン全体の電力を入力してください。報酬が下がった場合は差額を引きます。収益の保証はありません。",
    "share": "リンクをコピー",
    "copied": "コピー済み",
    "estimate": "30 日間の試算",
    "setup": "810 MHz を設定",
    "copyCmd": "コピー",
    "vram": "メモリ目標",
    "core": "コア上限",
    "cap": "想定される Pearl の電力上限",
    "heat": "停止温度",
    "scope": "公式 Pearl を実行中の GPU だけが個別に切り替わります。",
    "confirm": "Lium の電力上限は確認のみです。電力やオフセットを変更しないでください。上限と実測値は異なります。",
    "watchNote": "停止または再起動で監視終了。検知が遅れる場合があるため、初回の切り替えは立ち会って確認してください。",
    "demo": "コマンド例"
  },
  "ko": {
    "portal": "Lium 열기",
    "play": "재생",
    "pause": "일시 정지",
    "replay": "다시 재생",
    "previous": "이전 단계",
    "next": "다음 단계",
    "seek": "재생 위치",
    "rate": "재생 속도",
    "full": "전체 화면 전환",
    "source": "Lium 공식 문서",
    "steps": [
      [
        "Pearl 채굴 확인",
        "임대 중인 카드가 없는지 확인하고 Node Activity에서 Running을 찾으세요. 변경 전 클럭과 온도, 전력을 기록하세요."
      ],
      [
        "소스 저장 및 검사",
        "호스트 Linux 터미널에서 새 비공개 폴더에 저장한 뒤 해당 폴더에서 계속하세요. 실행 전에 소스를 검토하세요."
      ],
      [
        "810 MHz 최대 15분 시험",
        "CHECK 후 trial을 실행하세요. 모델을 감지해 공식 Pearl 채굴 중에만 코어를 제한하고 메모리를 810 MHz로 고정합니다."
      ],
      [
        "전력 및 보상 확인",
        "WAIT는 대기 상태입니다. ECO에서 clocks.mem과 power.draw를 보고 GPU당 유휴 시간별 확정 Idle pay를 비교하세요. 성능, 보상, 안정성이 떨어지면 중지하세요."
      ],
      [
        "중지 후 잠금 해제 확인",
        "로그의 DEFAULT와 부하 시 클럭을 확인하세요. .armed 파일이 남으면 지우지 말고 조사하세요."
      ],
      [
        "GPU별 자동 전환",
        "정상 해제 후 watch를 실행해 YES를 입력하세요. 임대 감지 시 해당 카드만 두 제한 해제를 시도하고 공식 Pearl 재개 후 다시 적용합니다."
      ]
    ],
    "experiment": "실험 기능",
    "update": "2026-12-18 업데이트: 스크립트 1.1 공개 이후 Lium이 executor와 Pearl 마이너를 업데이트했습니다. 새 버전을 쓰는 호스트에서는 1.1이 클럭을 고정하지 않고 그대로 둡니다. 안전하지만 절전 효과는 없습니다. 1.2를 실제 유휴 GPU에서 테스트 중이며, 통과하면 여기에 공개합니다.",
    "warning": "Linux 숙련자용입니다. root 및 Docker 권한이 필요하며 실제 대여 전환 시 검증되지 않았습니다. 드라이버 오류, 보상 손실, 성능 저하가 생길 수 있습니다. 다른 클럭 도구와 함께 쓰지 마세요.",
    "read": "소스 보기",
    "save": "pearl_guard.py로 저장",
    "inspect": "코드를 검토하고 전체 해시를 대조하세요. 일치해도 안전이 보장되지는 않습니다. 읽기 전용 확인에 CHECK가 없으면 중단하세요.",
    "try": "모든 GPU가 미대여 상태로 공식 Pearl을 실행할 때만 안내를 읽고 YES를 입력하세요. 최대 15분이며 접속을 끊어도 중지되지 않습니다.",
    "stop": "즉시 중지",
    "failure": "복구 실패 시 신규 대여를 중지하고 관리자에게 연락하세요. 대여 중에는 재부팅하지 마세요.",
    "sample": "30일 절약 예시",
    "calc": "절약액 계산",
    "before": "변경 전(W)",
    "after": "변경 후(W)",
    "hours": "하루 대기 시간",
    "price": "kWh당 달러",
    "note": "비슷한 대기 조건에서 측정한 시스템 전체 전력을 입력하세요. 보상이 줄었다면 절약액에서 차액을 빼세요. 수익은 보장되지 않습니다.",
    "share": "링크 복사",
    "copied": "복사됨",
    "estimate": "30일 예상 절약액",
    "setup": "810 MHz 설정",
    "copyCmd": "복사",
    "vram": "메모리 목표",
    "core": "코어 상한",
    "cap": "예상 Pearl 전력 제한",
    "heat": "중지 온도",
    "scope": "공식 Pearl을 실행하는 GPU마다 따로 전환합니다.",
    "confirm": "Lium 전력 제한은 확인만 합니다. 전력과 오프셋을 바꾸지 마세요. 제한값과 실측값은 다릅니다.",
    "watchNote": "중지하거나 재부팅하면 감시가 끝납니다. 감지가 늦을 수 있어 첫 전환을 직접 확인하세요.",
    "demo": "명령 예시"
  },
  "es": {
    "portal": "Abrir Lium",
    "play": "Reproducir",
    "pause": "Pausar",
    "replay": "Repetir",
    "previous": "Paso anterior",
    "next": "Paso siguiente",
    "seek": "Progreso",
    "rate": "Velocidad",
    "full": "Pantalla completa",
    "source": "Documentación de Lium",
    "steps": [
      [
        "Confirmar Pearl",
        "Empieza sin alquileres. Busca Running en Node Activity y anota frecuencias, temperatura y vatios."
      ],
      [
        "Guardar y comprobar el código",
        "Usa la terminal Linux del equipo. Guarda el código en una carpeta privada nueva y sigue allí. Revísalo antes de ejecutarlo."
      ],
      [
        "Probar 810 MHz hasta 15 min",
        "Tras CHECK, ejecuta trial. Detecta el modelo y solo durante Pearl oficial limita el núcleo y fija la memoria a 810 MHz."
      ],
      [
        "Revisar consumo y pago",
        "WAIT indica espera. En ECO revisa clocks.mem y power.draw. Compara Idle pay liquidado por hora de GPU libre. Para si baja la producción, el pago o la estabilidad."
      ],
      [
        "Parar y verificar",
        "Comprueba DEFAULT en el registro, que no haya archivos .armed y que las frecuencias con carga sean normales. Conserva e investiga cualquier marca restante."
      ],
      [
        "Automatizar por GPU",
        "Tras una prueba y restauración correctas, ejecuta watch y escribe YES. Al detectar un alquiler intenta liberar esa GPU. Solo vuelve a aplicar los límites al confirmar Pearl."
      ]
    ],
    "experiment": "Experimental",
    "update": "Actualización, 18 dic 2026: Lium ha actualizado su executor y el minero Pearl desde el script 1.1. En hosts con las versiones nuevas, 1.1 no bloquea y deja las frecuencias como están: es seguro, pero no ahorra. La versión 1.2 se está probando en una tarjeta inactiva real y se publicará aquí.",
    "warning": "Solo para expertos en Linux. Requiere root y Docker. Sin probar al pasar a un alquiler real. Puede fallar el controlador o reducirse el pago o el rendimiento. No combines herramientas de frecuencia.",
    "read": "Ver código",
    "save": "Guardar como pearl_guard.py",
    "inspect": "Revisa el código y compara el hash completo. Una coincidencia no garantiza seguridad. Ejecuta la consulta de solo lectura y detente si no aparece CHECK.",
    "try": "Solo con todas las GPU libres y Pearl oficial activo, lee el aviso y escribe YES. Hasta 15 minutos. Desconectarte no detiene la prueba.",
    "stop": "Detener ahora",
    "failure": "Si no se restablecen las frecuencias, pausa nuevos alquileres y contacta al administrador. No reinicies con clientes activos.",
    "sample": "Ahorro de ejemplo en 30 días",
    "calc": "Calcula tu ahorro",
    "before": "Antes (W)",
    "after": "Después (W)",
    "hours": "Horas inactivas al día",
    "price": "USD por kWh",
    "note": "Mide la máquina completa en períodos de inactividad similares. Resta al ahorro cualquier reducción del pago. No se garantizan ingresos.",
    "share": "Copiar enlace",
    "copied": "Copiado",
    "estimate": "Tu cálculo de 30 días",
    "setup": "Configurar 810 MHz",
    "copyCmd": "Copiar",
    "vram": "Memoria objetivo",
    "core": "Límite del núcleo",
    "cap": "Límite previsto de Pearl",
    "heat": "Parar a",
    "scope": "Cada GPU cambia por separado y solo al ejecutar Pearl de Lium.",
    "confirm": "El programa comprueba el límite de Lium. No cambies vatios ni ajustes de frecuencia. El límite difiere del consumo real.",
    "watchNote": "La vigilancia termina al parar o reiniciar. La señal puede tardar. Supervisa el primer alquiler.",
    "demo": "Ejemplo de comandos"
  },
  "pt-BR": {
    "portal": "Abrir Lium",
    "play": "Reproduzir",
    "pause": "Pausar",
    "replay": "Repetir",
    "previous": "Etapa anterior",
    "next": "Próxima etapa",
    "seek": "Progresso",
    "rate": "Velocidade",
    "full": "Alternar tela cheia",
    "source": "Documentação do Lium",
    "steps": [
      [
        "Confirmar o Pearl",
        "Comece sem locações. Veja Running em Node Activity e anote as frequências, a temperatura e os watts."
      ],
      [
        "Salvar e verificar o código",
        "No terminal Linux da máquina, salve o código em uma nova pasta privada e fique nela. Revise antes de executar."
      ],
      [
        "Testar 810 MHz por até 15 min",
        "Após CHECK, execute trial. Ele identifica o modelo e só limita o núcleo e fixa a memória em 810 MHz durante o Pearl oficial."
      ],
      [
        "Conferir consumo e ganhos",
        "WAIT indica espera. Em ECO confira clocks.mem e power.draw. Compare o Idle pay liquidado por hora de GPU ociosa. Pare se cair a produção, o pagamento ou a estabilidade."
      ],
      [
        "Parar e verificar",
        "Confira DEFAULT no log, a ausência de .armed e as frequências em carga. Preserve e investigue marcas restantes."
      ],
      [
        "Automatizar por GPU",
        "Após restaurar com sucesso, execute watch e digite YES. Ao detectar locação, tenta liberar os dois limites da placa alugada e só os reaplica quando o Pearl voltar."
      ]
    ],
    "experiment": "Experimental",
    "update": "Atualização, 18 dez 2026: a Lium atualizou o executor e o minerador Pearl desde o script 1.1. Em hosts com as versões novas, o 1.1 não trava e deixa as frequências como estão: é seguro, mas não economiza. A versão 1.2 está em teste numa placa ociosa real e será publicada aqui.",
    "warning": "Para usuários experientes em Linux. Exige root e Docker. Não foi testado na transição para aluguel real. Pode haver falha do driver, perda de pagamentos ou desempenho. Não combine com outras ferramentas de clock.",
    "read": "Ver código",
    "save": "Salvar como pearl_guard.py",
    "inspect": "Revise o código e compare o hash completo. A igualdade não garante segurança. Execute a verificação de leitura e pare se não aparecer CHECK.",
    "try": "Só com todas as GPUs livres e o Pearl oficial ativo, leia o aviso e digite YES. Até 15 minutos. Desconectar não encerra o teste.",
    "stop": "Parar agora",
    "failure": "Se os clocks não voltarem, pause novos aluguéis e procure um administrador. Não reinicie durante aluguéis.",
    "sample": "Exemplo de economia em 30 dias",
    "calc": "Calcule sua economia",
    "before": "Antes (W)",
    "after": "Depois (W)",
    "hours": "Horas ociosas por dia",
    "price": "USD por kWh",
    "note": "Use medições da máquina inteira em períodos ociosos semelhantes. Desconte qualquer queda do pagamento. Não há garantia de renda.",
    "share": "Copiar link",
    "copied": "Copiado",
    "estimate": "Estimativa de 30 dias",
    "setup": "Configurar 810 MHz",
    "copyCmd": "Copiar",
    "vram": "Meta de memória",
    "core": "Limite do núcleo",
    "cap": "Limite previsto do Pearl",
    "heat": "Parar em",
    "scope": "Cada GPU alterna de forma independente apenas ao executar o Pearl oficial.",
    "confirm": "Confira o limite da Lium sem alterar watts ou offsets. O consumo real pode variar.",
    "watchNote": "O monitoramento termina ao parar ou reiniciar. A detecção pode atrasar. Acompanhe a primeira troca.",
    "demo": "Exemplo de comandos"
  },
  "fr": {
    "portal": "Ouvrir Lium",
    "play": "Lire",
    "pause": "Pause",
    "replay": "Revoir",
    "previous": "Étape précédente",
    "next": "Étape suivante",
    "seek": "Position de lecture",
    "rate": "Vitesse",
    "full": "Plein écran",
    "source": "Documentation Lium",
    "steps": [
      [
        "Confirmer Pearl",
        "Commencez sans location. Cherchez Running dans Node Activity. Notez fréquences, température et watts."
      ],
      [
        "Enregistrer et vérifier le code",
        "Dans le terminal Linux de la machine, enregistrez le code dans un nouveau dossier privé. Restez-y et lisez le code avant exécution."
      ],
      [
        "Tester 810 MHz pendant 15 min au plus",
        "Après CHECK, lancez trial. Le script détecte le modèle et limite le cœur et fixe la mémoire à 810 MHz uniquement pendant le minage Pearl officiel."
      ],
      [
        "Vérifier consommation et paiement",
        "WAIT indique une attente. En ECO, contrôlez clocks.mem et power.draw. Comparez Idle pay réglé par heure de GPU libre. Arrêtez si production, paiement ou stabilité diminuent."
      ],
      [
        "Arrêter et contrôler",
        "Vérifiez DEFAULT dans le journal, les fréquences en charge et l’absence de fichier .armed. Conservez et examinez toute trace restante."
      ],
      [
        "Automatiser par GPU",
        "Après un retour normal, lancez watch et tapez YES. Dès la détection d’une location, le script tente de libérer le GPU concerné. Les limites reviennent après confirmation de Pearl."
      ]
    ],
    "experiment": "Expérimental",
    "update": "Mise à jour du 18 déc. 2026 : Lium a mis à jour son executor et le mineur Pearl depuis le script 1.1. Sur les hôtes aux nouvelles versions, 1.1 ne verrouille pas et laisse les fréquences telles quelles : c'est sûr, mais sans économie. La version 1.2 est testée sur une vraie carte inactive et sera publiée ici.",
    "warning": "Pour experts Linux uniquement. Accès root et Docker requis. Aucune validation lors du passage à une location réelle. Risques de panne du pilote et de baisse de revenus ou de performances. Évitez tout autre outil de fréquence.",
    "read": "Voir le code",
    "save": "Enregistrer sous pearl_guard.py",
    "inspect": "Lisez le code et comparez le hachage complet. Une correspondance ne garantit pas la sécurité. Lancez le contrôle en lecture seule. Arrêtez si CHECK ne s’affiche pas.",
    "try": "Uniquement si tous les GPU sont libres et Pearl officiel actif, lisez le message et saisissez YES. Durée maximale de 15 minutes, même après déconnexion.",
    "stop": "Arrêter maintenant",
    "failure": "En cas d’échec de restauration, suspendez les nouvelles locations et contactez un administrateur. Ne redémarrez pas pendant une location.",
    "sample": "Exemple sur 30 jours",
    "calc": "Estimer les économies",
    "before": "Avant (W)",
    "after": "Après (W)",
    "hours": "Heures d’inactivité par jour",
    "price": "USD par kWh",
    "note": "Mesurez toute la machine sur des périodes d’inactivité comparables. Déduisez toute baisse de rémunération des économies. Revenus non garantis.",
    "share": "Copier le lien",
    "copied": "Copié",
    "estimate": "Estimation sur 30 jours",
    "setup": "Régler à 810 MHz",
    "copyCmd": "Copier",
    "vram": "Mémoire cible",
    "core": "Plafond du cœur",
    "cap": "Limite Pearl attendue",
    "heat": "Arrêt à",
    "scope": "Seuls les GPU qui exécutent le Pearl officiel basculent, chacun séparément.",
    "confirm": "Le script vérifie le plafond de Lium. Ne modifiez ni watts ni décalages. La consommation réelle peut varier.",
    "watchNote": "Arrêt du suivi à la fermeture du service ou au redémarrage. Le signal peut tarder. Surveillez la première location.",
    "demo": "Exemple de commandes"
  },
  "de": {
    "portal": "Lium öffnen",
    "play": "Abspielen",
    "pause": "Pause",
    "replay": "Wiederholen",
    "previous": "Zurück",
    "next": "Weiter",
    "seek": "Zeitachse",
    "rate": "Geschwindigkeit",
    "full": "Vollbild umschalten",
    "source": "Lium-Dokumentation",
    "steps": [
      [
        "Pearl prüfen",
        "Ohne Mieter starten. Unter Node Activity auf Running achten. Takte, Temperatur und Watt notieren."
      ],
      [
        "Code speichern und prüfen",
        "Im Linux-Terminal des Hosts den Code in einem neuen privaten Ordner speichern. Dort bleiben und vor der Ausführung prüfen."
      ],
      [
        "810 MHz bis zu 15 Min. testen",
        "Nach CHECK trial starten. Das Skript erkennt das Modell und begrenzt nur beim offiziellen Pearl den Kern und fixiert den Speicher auf 810 MHz."
      ],
      [
        "Verbrauch und Vergütung prüfen",
        "WAIT bedeutet warten. Bei ECO clocks.mem und power.draw prüfen. Abgerechneten Idle pay pro freier GPU-Stunde vergleichen. Bei sinkender Leistung, Vergütung oder Stabilität stoppen."
      ],
      [
        "Stoppen und prüfen",
        "Im Protokoll DEFAULT und unter Last normale Takte prüfen. Es darf keine .armed-Datei bleiben. Reste aufbewahren und untersuchen."
      ],
      [
        "Pro GPU automatisch umschalten",
        "Nach erfolgreichem Zurücksetzen watch starten und YES eingeben. Bei erkannter Miete versucht das Skript beide Sperren dieser GPU zu lösen. Erst nach bestätigtem Pearl-Start greifen sie wieder."
      ]
    ],
    "experiment": "Experimentell",
    "update": "Update vom 18.12.2026: Lium hat seit Skript 1.1 seinen Executor und den Pearl-Miner aktualisiert. Auf Hosts mit den neuen Versionen sperrt 1.1 nicht und lässt die Takte unverändert: sicher, aber ohne Ersparnis. Version 1.2 wird auf einer echten freien Karte getestet und danach hier veröffentlicht.",
    "warning": "Nur für Linux-Profis mit Root- und Docker-Zugriff. Keine Tests beim Wechsel zu echten Mietern. Treiberausfall, Vergütungs- oder Leistungsverlust sind möglich. Keine weiteren Taktwerkzeuge verwenden.",
    "read": "Quelltext ansehen",
    "save": "Als pearl_guard.py speichern",
    "inspect": "Code prüfen und vollständigen Hash vergleichen. Gleichheit garantiert keine Sicherheit. Nur lesend prüfen und ohne CHECK abbrechen.",
    "try": "Nur bei komplett freiem Rechner mit offiziellem Pearl die Meldung lesen und YES eingeben. Bis zu 15 Minuten. Trennen beendet den Test nicht.",
    "stop": "Jetzt stoppen",
    "failure": "Bei fehlgeschlagener Rücksetzung neue Vermietungen pausieren und den Administrator kontaktieren. Bei laufender Vermietung nie neu starten.",
    "sample": "Sparbeispiel für 30 Tage",
    "calc": "Ersparnis berechnen",
    "before": "Vorher (W)",
    "after": "Nachher (W)",
    "hours": "Leerlaufstunden pro Tag",
    "price": "USD pro kWh",
    "note": "Miss den ganzen Rechner bei vergleichbarem Leerlauf. Ziehe eine geringere Vergütung von der Ersparnis ab. Keine Einnahmengarantie.",
    "share": "Link kopieren",
    "copied": "Kopiert",
    "estimate": "Schätzung für 30 Tage",
    "setup": "810 MHz einrichten",
    "copyCmd": "Kopieren",
    "vram": "Speichertakt",
    "core": "Kerntakt bis",
    "cap": "Erwartetes Pearl-Limit",
    "heat": "Stopp bei",
    "scope": "Nur GPUs mit offiziellem Pearl schalten einzeln um.",
    "confirm": "Das Skript prüft das Lium-Limit. Watt und Offsets unverändert lassen. Der Verbrauch kann abweichen.",
    "watchNote": "Stopp oder Neustart beendet die Überwachung. Signale können verspätet eintreffen. Erste Übergabe begleiten.",
    "demo": "Befehlsbeispiel"
  },
  "it": {
    "portal": "Apri Lium",
    "play": "Riproduci",
    "pause": "Pausa",
    "replay": "Ripeti",
    "previous": "Passaggio precedente",
    "next": "Passaggio successivo",
    "seek": "Avanzamento",
    "rate": "Velocità",
    "full": "Schermo intero",
    "source": "Documentazione Lium",
    "steps": [
      [
        "Verifica Pearl",
        "Inizia senza noleggi. Cerca Running in Node Activity e annota frequenze, temperatura e watt."
      ],
      [
        "Salva e verifica il codice",
        "Dal terminale Linux del server salva il codice in una nuova cartella privata. Rimani lì e leggilo prima di eseguirlo."
      ],
      [
        "Prova 810 MHz fino a 15 min",
        "Dopo CHECK esegui trial. Rileva il modello e solo durante Pearl ufficiale limita il core e blocca la memoria a 810 MHz."
      ],
      [
        "Controlla consumo e compenso",
        "WAIT indica attesa. In ECO controlla clocks.mem e power.draw. Confronta Idle pay liquidato per ora di GPU libera. Fermati se calano produzione, compensi o stabilità."
      ],
      [
        "Arresta e verifica",
        "Verifica DEFAULT nel registro, frequenze normali sotto carico e assenza di file .armed. Conserva e verifica eventuali residui."
      ],
      [
        "Automatizza per GPU",
        "Dopo il ripristino esegui watch e digita YES. Al rilevamento del noleggio tenta di liberare quella GPU. Riapplica i limiti solo quando conferma Pearl."
      ]
    ],
    "experiment": "Sperimentale",
    "update": "Aggiornamento del 18 dic 2026: dopo lo script 1.1 Lium ha aggiornato l'executor e il miner Pearl. Sugli host con le nuove versioni, 1.1 non blocca e lascia le frequenze come sono: è sicuro, ma non fa risparmiare. La versione 1.2 è in prova su una vera scheda inattiva e sarà pubblicata qui.",
    "warning": "Solo per esperti Linux con accesso root e Docker. Non testato al passaggio a un noleggio reale. Rischio di guasti del driver, perdita di compensi o prestazioni. Non usare altri strumenti di clock.",
    "read": "Leggi il codice",
    "save": "Salva come pearl_guard.py",
    "inspect": "Esamina il codice e confronta l’hash completo. La corrispondenza non garantisce sicurezza. Esegui il controllo di sola lettura e fermati se non compare CHECK.",
    "try": "Solo con tutte le GPU libere e Pearl ufficiale attivo, leggi il messaggio e digita YES. Fino a 15 minuti. La disconnessione non ferma la prova.",
    "stop": "Interrompi subito",
    "failure": "Se il ripristino fallisce, sospendi nuovi noleggi e contatta un amministratore. Non riavviare durante il noleggio.",
    "sample": "Esempio di risparmio in 30 giorni",
    "calc": "Stima il risparmio",
    "before": "Prima (W)",
    "after": "Dopo (W)",
    "hours": "Ore inattive al giorno",
    "price": "USD per kWh",
    "note": "Misura l’intera macchina in periodi di inattività simili. Sottrai dal risparmio eventuali cali del compenso. Nessun reddito garantito.",
    "share": "Copia link",
    "copied": "Copiato",
    "estimate": "Stima su 30 giorni",
    "setup": "Imposta 810 MHz",
    "copyCmd": "Copia",
    "vram": "Memoria prevista",
    "core": "Limite del core",
    "cap": "Limite Pearl previsto",
    "heat": "Stop a",
    "scope": "Il cambio avviene per ogni GPU che esegue Pearl ufficiale.",
    "confirm": "Lo script verifica il limite di Lium. Non modificare watt o offset. Il consumo reale può variare.",
    "watchNote": "Il monitoraggio termina allo stop o al riavvio. Possibili ritardi. Segui il primo passaggio.",
    "demo": "Esempio di comandi"
  },
  "ru": {
    "portal": "Открыть Lium",
    "play": "Пуск",
    "pause": "Пауза",
    "replay": "Сначала",
    "previous": "Назад",
    "next": "Далее",
    "seek": "Шкала времени",
    "rate": "Скорость",
    "full": "На весь экран",
    "source": "Документация Lium",
    "steps": [
      [
        "Проверьте Pearl",
        "Начните без арендаторов. Найдите Running в Node Activity. Запишите частоты, температуру и мощность."
      ],
      [
        "Сохраните и проверьте код",
        "В терминале Linux хоста сохраните код в новой закрытой папке. Останьтесь в ней. Прочитайте код перед запуском."
      ],
      [
        "Проба 810 МГц до 15 минут",
        "После CHECK запустите trial. Скрипт определит модель, ограничит ядро и зафиксирует память на 810 МГц только во время официального Pearl."
      ],
      [
        "Сравните расход и выплаты",
        "WAIT означает ожидание. При ECO проверьте clocks.mem и power.draw. Сравните начисленный Idle pay за час простоя одной карты. При снижении выработки, выплат или стабильности остановитесь."
      ],
      [
        "Остановите и проверьте сброс",
        "Проверьте DEFAULT в журнале, частоты под нагрузкой и отсутствие .armed. Если метки остались, сохраните их и выясните причину."
      ],
      [
        "Автоматика для каждой карты",
        "После успешного сброса запустите watch и введите YES. При обнаружении аренды скрипт пытается снять оба ограничения с этой карты. Повторное применение только при подтверждении Pearl."
      ]
    ],
    "experiment": "Эксперимент",
    "update": "Обновление от 18.12.2026: после выхода скрипта 1.1 Lium обновил executor и майнер Pearl. На хостах с новыми версиями 1.1 не фиксирует частоты и оставляет их как есть: это безопасно, но без экономии. Версия 1.2 проходит проверку на реальной простаивающей карте и будет опубликована здесь.",
    "warning": "Только для опытных пользователей Linux с доступом root и Docker. Передача реальному арендатору не проверена. Возможны сбой драйвера и потеря выплат или скорости. Не запускайте вместе с другими средствами настройки частот.",
    "read": "Исходный код",
    "save": "Сохранить как pearl_guard.py",
    "inspect": "Изучите код и сравните весь хеш. Совпадение не гарантирует безопасность. Запустите проверку без изменений. Если нет CHECK, остановитесь.",
    "try": "Только если все GPU свободны и запущен официальный Pearl, прочтите запрос и введите YES. До 15 минут. Разрыв соединения не завершает тест.",
    "stop": "Остановить",
    "failure": "При сбое восстановления приостановите новую аренду и обратитесь к администратору. Не перезагружайте при активной аренде.",
    "sample": "Пример экономии за 30 дней",
    "calc": "Рассчитать экономию",
    "before": "До (Вт)",
    "after": "После (Вт)",
    "hours": "Часов простоя в день",
    "price": "USD за кВт·ч",
    "note": "Измерьте мощность всего компьютера при схожем простое. Вычтите из экономии снижение выплат. Доход не гарантирован.",
    "share": "Скопировать ссылку",
    "copied": "Скопировано",
    "estimate": "Ваш расчёт на 30 дней",
    "setup": "Настроить 810 МГц",
    "copyCmd": "Копировать",
    "vram": "Частота памяти",
    "core": "Предел ядра",
    "cap": "Ожидаемый лимит Pearl",
    "heat": "Остановка при",
    "scope": "Каждая карта переключается отдельно и только при работе официального Pearl.",
    "confirm": "Скрипт проверяет лимит Lium. Не меняйте мощность и смещения. Реальный расход может отличаться.",
    "watchNote": "Остановка службы или перезагрузка завершает наблюдение. Сигнал может запоздать. Проверьте первую передачу лично.",
    "demo": "Пример команд"
  },
  "tr": {
    "portal": "Lium’u aç",
    "play": "Oynat",
    "pause": "Duraklat",
    "replay": "Tekrar oynat",
    "previous": "Önceki adım",
    "next": "Sonraki adım",
    "seek": "Zaman çizelgesi",
    "rate": "Hız",
    "full": "Tam ekran",
    "source": "Lium belgeleri",
    "steps": [
      [
        "Pearl durumunu kontrol edin",
        "Kiracı yokken başlayın. Node Activity içinde Running bulun. Hız, sıcaklık ve watt değerlerini kaydedin."
      ],
      [
        "Kodu kaydedip kontrol edin",
        "Makinenin Linux terminalinde kodu yeni bir özel klasöre kaydedin. Aynı klasörde kalın. Çalıştırmadan önce inceleyin."
      ],
      [
        "810 MHz ile en fazla 15 dk deneyin",
        "CHECK sonrası trial çalıştırın. Model algılanır. Yalnızca resmi Pearl sırasında çekirdek sınırlanır ve bellek 810 MHz’e sabitlenir."
      ],
      [
        "Güç ve ödemeyi kontrol edin",
        "WAIT bekleme demektir. ECO durumunda clocks.mem ve power.draw değerlerine bakın. Boş GPU saati başına kesinleşmiş Idle pay karşılaştırın. Üretim, ödeme veya kararlılık düşerse durun."
      ],
      [
        "Durdurup sıfırlamayı doğrulayın",
        "Günlükte DEFAULT, yük altında normal hızlar ve .armed dosyası kalmadığını kontrol edin. Kalan işaretleri silmeden inceleyin."
      ],
      [
        "Kart başına otomatik geçiş",
        "Sıfırlama başarılıysa watch çalıştırıp YES yazın. Kiralama algılanınca ilgili kartın iki sınırını kaldırmayı dener. Resmi Pearl doğrulanınca tekrar uygular."
      ]
    ],
    "experiment": "Deneysel",
    "update": "Güncelleme, 18 Ara 2026: Lium, betik 1.1'den sonra executor'ını ve Pearl madencisini güncelledi. Yeni sürümleri çalıştıran sunucularda 1.1 kilitlemez ve frekansları olduğu gibi bırakır: güvenlidir ama tasarruf sağlamaz. Sürüm 1.2 gerçek bir boşta kartta test ediliyor ve burada yayımlanacak.",
    "warning": "Yalnızca deneyimli Linux kullanıcıları için. Root ve Docker erişimi gerekir. Gerçek kiralama geçişinde denenmedi. Sürücü arızası, ödeme veya performans kaybı olabilir. Başka frekans araçlarıyla çalıştırmayın.",
    "read": "Kaynağı oku",
    "save": "pearl_guard.py olarak kaydet",
    "inspect": "Kodu inceleyin ve özetin tamamını karşılaştırın. Eşleşme güvenlik garantisi sağlamaz. Salt okunur kontrolü çalıştırın. CHECK yoksa durun.",
    "try": "Tüm GPU’lar boş ve resmi Pearl çalışıyorsa istemi okuyup YES yazın. En fazla 15 dakika sürer. Bağlantıyı kesmek testi durdurmaz.",
    "stop": "Şimdi durdur",
    "failure": "Sıfırlama başarısızsa yeni kiralamaları duraklatın ve yöneticiye başvurun. Kiracı varken yeniden başlatmayın.",
    "sample": "30 günlük tasarruf örneği",
    "calc": "Tasarrufu hesapla",
    "before": "Önce (W)",
    "after": "Sonra (W)",
    "hours": "Günlük boş saat",
    "price": "kWh başına USD",
    "note": "Tüm makineyi benzer boş dönemlerde ölçün. Ödemedeki azalmayı tasarruftan çıkarın. Gelir garantisi yoktur.",
    "share": "Bağlantıyı kopyala",
    "copied": "Kopyalandı",
    "estimate": "30 günlük tahmin",
    "setup": "810 MHz ayarla",
    "copyCmd": "Kopyala",
    "vram": "Bellek hedefi",
    "core": "Çekirdek sınırı",
    "cap": "Beklenen Pearl sınırı",
    "heat": "Durdurma sıcaklığı",
    "scope": "Yalnızca resmi Pearl çalışan kartlar ayrı ayrı geçiş yapar.",
    "confirm": "Betik Lium sınırını kontrol eder. Watt ve ofsetleri değiştirmeyin. Gerçek tüketim farklı olabilir.",
    "watchNote": "Durdurma veya yeniden başlatma izlemeyi bitirir. Sinyal gecikebilir. İlk geçişi izleyin.",
    "demo": "Örnek komutlar"
  },
  "id": {
    "portal": "Buka Lium",
    "play": "Putar",
    "pause": "Jeda",
    "replay": "Ulangi",
    "previous": "Langkah sebelumnya",
    "next": "Langkah berikutnya",
    "seek": "Linimasa",
    "rate": "Kecepatan",
    "full": "Layar penuh",
    "source": "Dokumentasi Lium",
    "steps": [
      [
        "Pastikan Pearl berjalan",
        "Mulai tanpa penyewa. Cari Running di Node Activity. Catat clock, suhu, dan watt."
      ],
      [
        "Simpan dan periksa kode",
        "Di terminal Linux host, simpan kode dalam folder privat baru. Tetap di sana dan periksa kode sebelum menjalankannya."
      ],
      [
        "Coba 810 MHz hingga 15 menit",
        "Setelah CHECK jalankan trial. Skrip mendeteksi model, membatasi inti dan mengunci memori ke 810 MHz hanya selama Pearl resmi berjalan."
      ],
      [
        "Periksa daya dan imbalan",
        "WAIT berarti menunggu. Saat ECO periksa clocks.mem dan power.draw. Bandingkan Idle pay final per jam GPU kosong. Hentikan bila hasil, imbalan, atau stabilitas turun."
      ],
      [
        "Hentikan dan periksa reset",
        "Periksa DEFAULT di log, clock normal saat dibebani dan pastikan tidak ada berkas .armed. Simpan dan periksa penanda yang tersisa."
      ],
      [
        "Otomatis per GPU",
        "Setelah reset berhasil, jalankan watch lalu ketik YES. Saat sewa terdeteksi, skrip mencoba melepas dua batas GPU terkait. Batas diterapkan lagi saat Pearl terkonfirmasi."
      ]
    ],
    "experiment": "Eksperimental",
    "update": "Pembaruan, 18 Des 2026: sejak skrip 1.1, Lium memperbarui executor dan penambang Pearl. Di host dengan versi baru, 1.1 tidak mengunci dan membiarkan frekuensi apa adanya: aman, tetapi tidak menghemat. Versi 1.2 sedang diuji pada kartu menganggur sungguhan dan akan dipasang di sini.",
    "warning": "Khusus pengguna Linux berpengalaman dengan akses root dan Docker. Belum diuji saat beralih ke penyewa nyata. Driver bisa gagal, bayaran atau kinerja bisa turun. Jangan gabungkan dengan alat pengatur frekuensi lain.",
    "read": "Baca kode",
    "save": "Simpan sebagai pearl_guard.py",
    "inspect": "Tinjau kode dan cocokkan seluruh hash. Kecocokan tidak menjamin keamanan. Jalankan pemeriksaan baca saja. Berhenti jika CHECK tidak muncul.",
    "try": "Hanya jika semua GPU bebas dan Pearl resmi aktif, baca petunjuk lalu ketik YES. Maksimal 15 menit. Memutus koneksi tidak menghentikan uji coba.",
    "stop": "Hentikan sekarang",
    "failure": "Jika frekuensi gagal pulih, jeda sewa baru dan hubungi admin. Jangan mulai ulang saat ada penyewa.",
    "sample": "Contoh penghematan 30 hari",
    "calc": "Hitung penghematan",
    "before": "Sebelum (W)",
    "after": "Sesudah (W)",
    "hours": "Jam menganggur per hari",
    "price": "USD per kWh",
    "note": "Ukur seluruh mesin dalam kondisi menganggur yang serupa. Kurangi penghematan dengan penurunan bayaran. Pendapatan tidak dijamin.",
    "share": "Salin tautan",
    "copied": "Tersalin",
    "estimate": "Estimasi 30 hari",
    "setup": "Atur 810 MHz",
    "copyCmd": "Salin",
    "vram": "Target memori",
    "core": "Batas inti",
    "cap": "Perkiraan batas Pearl",
    "heat": "Berhenti pada",
    "scope": "Setiap GPU beralih sendiri hanya saat menjalankan Pearl resmi.",
    "confirm": "Skrip memeriksa batas Lium. Jangan ubah watt atau offset. Konsumsi aktual bisa berbeda.",
    "watchNote": "Pemantauan berakhir saat dihentikan atau komputer dimulai ulang. Sinyal bisa terlambat. Awasi peralihan pertama.",
    "demo": "Contoh perintah"
  },
  "vi": {
    "portal": "Mở Lium",
    "play": "Phát",
    "pause": "Tạm dừng",
    "replay": "Phát lại",
    "previous": "Bước trước",
    "next": "Bước sau",
    "seek": "Tiến trình",
    "rate": "Tốc độ",
    "full": "Toàn màn hình",
    "source": "Tài liệu Lium",
    "steps": [
      [
        "Xác nhận Pearl",
        "Bắt đầu khi không có người thuê. Tìm Running trong Node Activity. Ghi lại xung, nhiệt độ và công suất."
      ],
      [
        "Lưu và kiểm tra mã",
        "Mở terminal Linux trên máy cho thuê. Lưu mã vào thư mục riêng mới và tiếp tục tại đó. Đọc mã trước khi chạy."
      ],
      [
        "Thử 810 MHz tối đa 15 phút",
        "Sau CHECK, chạy trial. Mã nhận dạng GPU, chỉ giới hạn xung nhân và khóa bộ nhớ ở 810 MHz khi đào Pearl chính thức."
      ],
      [
        "Xem điện năng và tiền thưởng",
        "WAIT là đang chờ. Khi ECO xuất hiện, xem clocks.mem và power.draw. So sánh Idle pay đã chốt theo giờ GPU rảnh. Dừng nếu sản lượng, tiền hoặc độ ổn định giảm."
      ],
      [
        "Dừng và kiểm tra mở khóa",
        "Kiểm tra DEFAULT trong nhật ký, xung khi có tải và không còn tệp .armed. Nếu còn, giữ lại để điều tra."
      ],
      [
        "Tự chuyển từng GPU",
        "Sau khi mở khóa thành công, chạy watch rồi nhập YES. Khi phát hiện cho thuê, mã thử gỡ cả hai khóa của GPU đó. Chỉ khóa lại sau khi xác nhận Pearl."
      ]
    ],
    "experiment": "Thử nghiệm",
    "update": "Cập nhật 18/12/2026: sau bản script 1.1, Lium đã cập nhật executor và trình đào Pearl. Trên máy chủ chạy phiên bản mới, 1.1 sẽ không khóa và để nguyên xung nhịp: an toàn nhưng không tiết kiệm. Bản 1.2 đang được thử trên một card rảnh thật và sẽ được đăng tại đây.",
    "warning": "Chỉ dành cho người thạo Linux có quyền root và Docker. Chưa thử khi bàn giao cho khách thuê thật. Có thể lỗi trình điều khiển, mất thưởng hoặc giảm hiệu năng. Không dùng cùng công cụ chỉnh xung khác.",
    "read": "Xem mã nguồn",
    "save": "Lưu thành pearl_guard.py",
    "inspect": "Đọc mã và đối chiếu toàn bộ giá trị băm. Trùng khớp không đảm bảo an toàn. Chạy kiểm tra chỉ đọc. Dừng nếu không thấy CHECK.",
    "try": "Chỉ khi tất cả GPU chưa cho thuê và chạy Pearl chính thức, đọc lời nhắc rồi nhập YES. Tối đa 15 phút. Ngắt kết nối không dừng thử nghiệm.",
    "stop": "Dừng ngay",
    "failure": "Nếu không khôi phục được, tạm dừng nhận thuê mới và liên hệ quản trị viên. Không khởi động lại khi có khách thuê.",
    "sample": "Ví dụ tiết kiệm trong 30 ngày",
    "calc": "Tính tiền tiết kiệm",
    "before": "Trước (W)",
    "after": "Sau (W)",
    "hours": "Giờ chờ mỗi ngày",
    "price": "USD mỗi kWh",
    "note": "Đo toàn bộ máy trong các khoảng chờ tương tự. Trừ phần thưởng bị giảm khỏi tiền tiết kiệm. Không đảm bảo thu nhập.",
    "share": "Sao chép liên kết",
    "copied": "Đã sao chép",
    "estimate": "Ước tính 30 ngày",
    "setup": "Thiết lập 810 MHz",
    "copyCmd": "Sao chép",
    "vram": "Xung bộ nhớ",
    "core": "Trần xung nhân",
    "cap": "Giới hạn Pearl dự kiến",
    "heat": "Ngừng ở",
    "scope": "Từng GPU tự chuyển riêng khi chạy Pearl chính thức.",
    "confirm": "Mã chỉ kiểm tra giới hạn của Lium. Giữ nguyên số watt và độ lệch xung. Điện năng thực tế có thể khác.",
    "watchNote": "Giám sát kết thúc khi dừng hoặc khởi động lại. Tín hiệu có thể trễ. Hãy theo dõi lần chuyển đầu.",
    "demo": "Lệnh minh họa"
  },
  "th": {
    "portal": "เปิด Lium",
    "play": "เล่น",
    "pause": "หยุดชั่วคราว",
    "replay": "เล่นซ้ำ",
    "previous": "ขั้นก่อนหน้า",
    "next": "ขั้นถัดไป",
    "seek": "ตำแหน่งการเล่น",
    "rate": "ความเร็ว",
    "full": "สลับเต็มจอ",
    "source": "เอกสาร Lium",
    "steps": [
      [
        "ตรวจว่า Pearl ทำงาน",
        "เริ่มเมื่อไม่มีผู้เช่า ดู Running ใน Node Activity จดความถี่ อุณหภูมิ และวัตต์"
      ],
      [
        "บันทึกและตรวจโค้ด",
        "เปิดเทอร์มินัล Linux ของเครื่อง บันทึกในโฟลเดอร์ส่วนตัวใหม่ ทำต่อในโฟลเดอร์เดิม อ่านโค้ดก่อนรัน"
      ],
      [
        "ลอง 810 MHz สูงสุด 15 นาที",
        "เมื่อเห็น CHECK ให้รัน trial สคริปต์ตรวจรุ่น จำกัดคอร์และล็อกหน่วยความจำที่ 810 MHz เฉพาะเมื่อขุด Pearl ทางการ"
      ],
      [
        "ตรวจไฟและรางวัล",
        "WAIT คือรอ เมื่อเห็น ECO ตรวจ clocks.mem และ power.draw เปรียบเทียบ Idle pay ที่สรุปแล้วต่อชั่วโมงว่างของ GPU หากผลผลิต รางวัล หรือความเสถียรลดลงให้หยุด"
      ],
      [
        "หยุดและตรวจการปลดล็อก",
        "ดู DEFAULT ในบันทึก ตรวจความถี่เมื่อมีโหลดและต้องไม่มีไฟล์ .armed ถ้ามีให้เก็บไว้ตรวจสอบ"
      ],
      [
        "สลับอัตโนมัติแยกการ์ด",
        "หลังปลดล็อกสำเร็จ รัน watch และพิมพ์ YES เมื่อตรวจพบการเช่าจะพยายามปลดทั้งสองล็อกเฉพาะการ์ดนั้น ล็อกใหม่เมื่อยืนยันว่า Pearl ทำงานแล้ว"
      ]
    ],
    "experiment": "ทดลอง",
    "update": "อัปเดต 18 ธ.ค. 2026: หลังสคริปต์ 1.1 Lium ได้อัปเดต executor และตัวขุด Pearl บนโฮสต์ที่ใช้เวอร์ชันใหม่ 1.1 จะไม่ล็อกและปล่อยความถี่ไว้ตามเดิม ปลอดภัยแต่ไม่ประหยัดไฟ เวอร์ชัน 1.2 กำลังทดสอบบนการ์ดว่างจริงและจะเผยแพร่ที่นี่",
    "warning": "สำหรับผู้ใช้ Linux ที่มีประสบการณ์และสิทธิ์ root กับ Docker เท่านั้น ยังไม่ได้ทดสอบขณะส่งต่อให้ผู้เช่าจริง อาจเกิดปัญหาไดรเวอร์ เสียรายได้หรือประสิทธิภาพลดลง ห้ามใช้ร่วมกับเครื่องมือปรับความถี่อื่น",
    "read": "ดูโค้ด",
    "save": "บันทึกเป็น pearl_guard.py",
    "inspect": "ตรวจโค้ดและเทียบค่าแฮชทั้งหมด ค่าตรงกันไม่ได้รับรองความปลอดภัย ใช้การตรวจสอบแบบอ่านอย่างเดียว หากไม่พบ CHECK ให้หยุด",
    "try": "เมื่อทุกการ์ดว่างและรัน Pearl ทางการเท่านั้น ให้อ่านข้อความแล้วพิมพ์ YES ทดลองไม่เกิน 15 นาที ตัดการเชื่อมต่อแล้วการทดลองยังดำเนินต่อ",
    "stop": "หยุดทันที",
    "failure": "หากคืนค่าไม่ได้ ให้พักรับงานใหม่และติดต่อผู้ดูแล ห้ามรีสตาร์ตเมื่อมีผู้เช่า",
    "sample": "ตัวอย่างการประหยัดใน 30 วัน",
    "calc": "คำนวณเงินที่ประหยัด",
    "before": "ก่อน (W)",
    "after": "หลัง (W)",
    "hours": "ชั่วโมงว่างต่อวัน",
    "price": "USD ต่อ kWh",
    "note": "วัดไฟทั้งเครื่องในช่วงว่างที่ใกล้เคียงกัน หักค่าตอบแทนที่ลดลงจากเงินที่ประหยัดได้ ไม่รับประกันรายได้",
    "share": "คัดลอกลิงก์",
    "copied": "คัดลอกแล้ว",
    "estimate": "ประมาณการ 30 วัน",
    "setup": "ตั้งค่า 810 MHz",
    "copyCmd": "คัดลอก",
    "vram": "เป้าหมายหน่วยความจำ",
    "core": "เพดานคอร์",
    "cap": "เพดานไฟ Pearl ที่คาดไว้",
    "heat": "หยุดที่",
    "scope": "การ์ดแต่ละใบสลับแยกกันเมื่อขุด Pearl ทางการเท่านั้น",
    "confirm": "สคริปต์ตรวจเพดานของ Lium อย่าปรับวัตต์หรือออฟเซ็ต กำลังไฟจริงอาจต่างออกไป",
    "watchNote": "หยุดบริการหรือรีบูตเพื่อจบการเฝ้าดู สัญญาณอาจล่าช้า ควรดูการสลับครั้งแรกด้วยตนเอง",
    "demo": "ตัวอย่างคำสั่ง"
  },
  "hi": {
    "portal": "Lium खोलें",
    "play": "चलाएँ",
    "pause": "रोकें",
    "replay": "फिर चलाएँ",
    "previous": "पिछला चरण",
    "next": "अगला चरण",
    "seek": "समयरेखा",
    "rate": "गति",
    "full": "पूरी स्क्रीन",
    "source": "Lium दस्तावेज़",
    "steps": [
      [
        "Pearl चलने की पुष्टि करें",
        "बिना किराएदार के शुरू करें। Node Activity में Running देखें। क्लॉक, तापमान और वॉट लिख लें।"
      ],
      [
        "कोड सहेजें और जाँचें",
        "होस्ट के Linux टर्मिनल में नई निजी डायरेक्टरी में कोड सहेजें। वहीं रहें और चलाने से पहले कोड पढ़ें।"
      ],
      [
        "810 MHz को 15 मिनट तक आज़माएँ",
        "CHECK के बाद trial चलाएँ। मॉडल अपने आप पहचाना जाएगा। केवल आधिकारिक Pearl के समय कोर सीमित होगा और मेमोरी 810 MHz पर लॉक होगी।"
      ],
      [
        "बिजली और भुगतान जाँचें",
        "WAIT का अर्थ प्रतीक्षा है। ECO पर clocks.mem और power.draw देखें। प्रति खाली GPU घंटे का तय Idle pay जाँचें। उत्पादन, भुगतान या स्थिरता घटे तो रोकें।"
      ],
      [
        "रोककर रीसेट जाँचें",
        "लॉग में DEFAULT और लोड पर सामान्य क्लॉक जाँचें। .armed फ़ाइल बची हो तो उसे न हटाएँ और जाँच करें।"
      ],
      [
        "हर GPU का स्वचालित बदलाव",
        "सफल रीसेट के बाद watch चलाकर YES लिखें। किराए का संकेत मिलने पर उस कार्ड के दोनों लॉक हटाने का प्रयास होगा। Pearl की पुष्टि के बाद ही दोबारा लॉक होगा।"
      ]
    ],
    "experiment": "प्रयोगात्मक",
    "update": "अपडेट, 18 दिसंबर 2026: स्क्रिप्ट 1.1 के बाद Lium ने अपना executor और Pearl माइनर अपडेट किया है। नए संस्करण वाले होस्ट पर 1.1 लॉक नहीं करता और क्लॉक जैसी हैं वैसी छोड़ देता है: सुरक्षित, पर बचत नहीं। संस्करण 1.2 एक असली खाली कार्ड पर जाँचा जा रहा है और यहीं प्रकाशित होगा।",
    "warning": "सिर्फ अनुभवी Linux उपयोगकर्ताओं के लिए। root और Docker पहुँच ज़रूरी है। असली किरायेदार को सौंपते समय परीक्षण नहीं हुआ है। ड्राइवर विफल हो सकता है या भुगतान और प्रदर्शन घट सकते हैं। दूसरे क्लॉक टूल साथ न चलाएँ।",
    "read": "सोर्स पढ़ें",
    "save": "pearl_guard.py के रूप में सहेजें",
    "inspect": "कोड जाँचें और पूरे हैश का मिलान करें। मिलान सुरक्षा की गारंटी नहीं है। केवल पढ़ने वाली जाँच चलाएँ। CHECK न दिखे तो रुकें।",
    "try": "सभी GPU खाली हों और आधिकारिक Pearl चल रहा हो तभी संदेश पढ़कर YES लिखें। अधिकतम 15 मिनट। कनेक्शन बंद करने से परीक्षण नहीं रुकता।",
    "stop": "अभी रोकें",
    "failure": "क्लॉक बहाल न हो तो नए किराये रोकें और व्यवस्थापक से संपर्क करें। किरायेदार रहते रीबूट न करें।",
    "sample": "30 दिन की बचत का उदाहरण",
    "calc": "बचत का अनुमान लगाएँ",
    "before": "पहले (W)",
    "after": "बाद में (W)",
    "hours": "रोज़ खाली घंटे",
    "price": "USD प्रति kWh",
    "note": "एक जैसी खाली अवधि में पूरी मशीन की बिजली मापें। भुगतान घटे तो उसे बचत में से घटाएँ। आय की गारंटी नहीं है।",
    "share": "लिंक कॉपी करें",
    "copied": "कॉपी हो गया",
    "estimate": "30 दिन का अनुमान",
    "setup": "810 MHz सेट करें",
    "copyCmd": "कॉपी करें",
    "vram": "मेमोरी लक्ष्य",
    "core": "कोर सीमा",
    "cap": "अपेक्षित Pearl सीमा",
    "heat": "यहाँ रोकें",
    "scope": "केवल आधिकारिक Pearl चलाने वाला हर GPU अलग से बदलता है।",
    "confirm": "स्क्रिप्ट Lium की सीमा जाँचती है। वॉट या ऑफसेट न बदलें। वास्तविक खपत अलग हो सकती है।",
    "watchNote": "बंद करने या रीबूट पर निगरानी समाप्त होगी। संकेत देर से आ सकता है। पहला बदलाव खुद देखें।",
    "demo": "कमांड का उदाहरण"
  },
  "ar": {
    "portal": "افتح Lium",
    "play": "تشغيل",
    "pause": "إيقاف مؤقت",
    "replay": "إعادة العرض",
    "previous": "السابق",
    "next": "التالي",
    "seek": "شريط الوقت",
    "rate": "سرعة العرض",
    "full": "تبديل ملء الشاشة",
    "source": "وثائق Lium",
    "steps": [
      [
        "تأكد من تشغيل Pearl",
        "ابدأ دون مستأجرين. ابحث عن Running في Node Activity وسجل الترددات والحرارة والواط."
      ],
      [
        "احفظ الكود وافحصه",
        "من طرفية Linux على المضيف احفظ الكود في مجلد خاص جديد وابق فيه. راجعه قبل التشغيل."
      ],
      [
        "جرّب 810 MHz حتى 15 دقيقة",
        "بعد CHECK شغّل trial. يتعرف البرنامج على الطراز ويحد النواة ويثبت الذاكرة على 810 MHz أثناء تعدين Pearl الرسمي فقط."
      ],
      [
        "راجع الطاقة والمكافأة",
        "تعني WAIT الانتظار. عند ECO افحص clocks.mem وpower.draw. قارن Idle pay المسدد لكل ساعة خمول للبطاقة. أوقف التجربة إذا انخفض الإنتاج أو الدفع أو الاستقرار."
      ],
      [
        "أوقف وتحقق من فك القفل",
        "تحقق من DEFAULT في السجل والترددات تحت الحمل وعدم بقاء ملفات .armed. إن بقيت فلا تحذفها وافحص السبب."
      ],
      [
        "تبديل تلقائي لكل بطاقة",
        "بعد نجاح الاستعادة شغّل watch واكتب YES. عند رصد الإيجار يحاول فك القفلين للبطاقة المعنية ولا يعيدهما إلا بعد تأكيد عودة Pearl."
      ]
    ],
    "experiment": "تجريبي",
    "update": "تحديث 18 ديسمبر 2026: بعد السكربت 1.1 حدّثت Lium برنامج executor ومُعدِّن Pearl. على المضيفات التي تعمل بالإصدارات الجديدة يمتنع 1.1 عن القفل ويترك الترددات كما هي: آمن، لكن دون توفير. الإصدار 1.2 قيد الاختبار على بطاقة خاملة حقيقية وسيُنشر هنا.",
    "warning": "لخبراء Linux فقط. يتطلب صلاحيات root وDocker. لم يُختبر عند التسليم لمستأجر فعلي. قد يتعطل برنامج التشغيل أو تقل المكافآت أو الأداء. لا تستخدم أدوات ضبط التردد الأخرى معه.",
    "read": "اقرأ المصدر",
    "save": "احفظ باسم pearl_guard.py",
    "inspect": "راجع الكود وقارن قيمة التجزئة كاملة. التطابق لا يضمن السلامة. شغّل فحص القراءة فقط وتوقف إن لم تظهر CHECK.",
    "try": "فقط عندما تكون كل البطاقات غير مؤجرة وتعمل عليها مهمة Pearl الرسمية، اقرأ الرسالة ثم اكتب YES. المدة القصوى 15 دقيقة وقطع الاتصال لا يوقف التجربة.",
    "stop": "إيقاف فوري",
    "failure": "إذا تعذرت استعادة الترددات فأوقف التأجير الجديد مؤقتًا واتصل بالمسؤول. لا تعد التشغيل مع وجود مستأجر.",
    "sample": "مثال للتوفير في 30 يومًا",
    "calc": "احسب التوفير",
    "before": "قبل (واط)",
    "after": "بعد (واط)",
    "hours": "ساعات الخمول يوميًا",
    "price": "دولار لكل كيلوواط ساعة",
    "note": "قِس استهلاك الجهاز بالكامل خلال فترات خمول متشابهة. اطرح أي نقص في المكافأة من التوفير. الدخل غير مضمون.",
    "share": "نسخ الرابط",
    "copied": "تم النسخ",
    "estimate": "تقديرك لمدة 30 يومًا",
    "setup": "إعداد 810 MHz",
    "copyCmd": "نسخ",
    "vram": "تردد الذاكرة",
    "core": "حد النواة",
    "cap": "حد طاقة Pearl المتوقع",
    "heat": "التوقف عند",
    "scope": "تتبدل كل بطاقة على حدة عند تشغيل Pearl الرسمي فقط.",
    "confirm": "يفحص البرنامج حد Lium. اترك الواط والإزاحات كما هي. قد يختلف الاستهلاك الفعلي.",
    "watchNote": "تنتهي المراقبة بالإيقاف أو إعادة التشغيل. قد تتأخر الإشارة. راقب أول انتقال بنفسك.",
    "demo": "مثال للأوامر"
  }
}
