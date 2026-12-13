// Real Lium labels stay in English so readers can find the same controls.
export const copy = {
  "en": {
    "chapters": "Chapters",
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
        "Check for rentals",
        "Open Nodes. Check Status and Count for each host. If even one GPU is rented, leave the host unchanged."
      ],
      [
        "Find the default task",
        "Open Default Jobs. Lium Default Job keeps the node eligible for idle pay. A custom job or Miner Empty Job makes it ineligible."
      ],
      [
        "Check the right row",
        "Find your GPU in the node table. Open its Default Job menu. If Lium Default Job is checked, leave it. Before switching back, make sure your own task can stop."
      ],
      [
        "Look for Pearl",
        "Scroll to Node Activity. Look for Lium PEARL default job and Running. Lium lowers the power limit for Pearl and restores it when the job ends. Other tasks are possible."
      ],
      [
        "Open earnings",
        "Open Earnings. Use the Nodes filter to isolate one host so other GPUs do not skew the comparison."
      ],
      [
        "Verify idle pay",
        "Select 7d and compare Idle pay by UTC day. Pending amounts are not settled. If pay is missing, open the day and check the node’s Incentive history."
      ]
    ],
    "guardrail": "The 810 MHz memory lock is an optional experiment. It can affect renters or reduce Pearl output enough to pause idle pay. This walkthrough uses Lium’s built-in power controls only.",
    "quick": "No rentals? Check this setting.",
    "done": "Already checked? You’re done.",
    "experiment": "Experimental",
    "memory": "Optional memory lock",
    "warning": "For experienced Linux hosts only. This needs root and Docker access. It has not been tested during a real rental handoff. Driver failure, lost rewards or slower rentals are possible. Never run alongside another clock tool.",
    "read": "Read source",
    "save": "Save as pearl_guard.py",
    "inspect": "Review the source first. Check the file hash against the full value below. A match does not prove safety. Run the read-only check. Stop unless it says CHECK.",
    "try": "Only if all GPUs are unrented and running official Pearl, enter YES after reviewing the prompt. The trial lasts up to 15 minutes. Disconnecting does not stop it.",
    "stop": "Stop now",
    "failure": "If clocks fail to reset, pause new rentals and contact an administrator. Never reboot with a tenant.",
    "details": "See details",
    "sample": "Example savings in 30 days",
    "calc": "Estimate your savings",
    "before": "Before (W)",
    "after": "After (W)",
    "hours": "Idle hours per day",
    "price": "USD per kWh",
    "note": "Use whole-host readings during comparable idle periods. Subtract any drop in idle pay from the savings. No income is guaranteed.",
    "share": "Copy link",
    "copied": "Copied",
    "estimate": "Your 30-day estimate"
  },
  "zh-CN": {
    "chapters": "教程章节",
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
        "检查出租情况",
        "打开 Nodes，逐台核对 Status（状态）和 Count（卡数）。只要有一张卡在出租，就先保持这台主机的设置不变。"
      ],
      [
        "找到默认任务",
        "打开 Default Jobs。保留 Lium Default Job 才能满足空闲奖励的任务要求。自定义任务或 Miner Empty Job 会失去这项资格。"
      ],
      [
        "核对对应显卡的选项",
        "在节点表格中找到自己的显卡，展开该行的 Default Job。已勾选 Lium Default Job 就不用改。切回前先确认自己的任务可以中断。"
      ],
      [
        "确认 Pearl 正在运行",
        "向下滚动到 Node Activity，查找 Lium PEARL default job 和 Running。平台会为 Pearl 降低功耗上限，结束时恢复。平台也可能分配其他任务。"
      ],
      [
        "查看单台主机收益",
        "打开 Earnings，用 Nodes 筛选一台主机，避免把其他显卡的收入算在一起。"
      ],
      [
        "核对空闲奖励",
        "选择 7d，按 UTC 日期对比 Idle pay。Pending 仍待结算。若奖励缺失，展开当天记录，查看节点的 Incentive history。"
      ]
    ],
    "guardrail": "显存锁到 810 MHz 属于可选实验，可能影响租客，也可能因 Pearl 产出太低而暂停奖励。本教程只用 Lium 内置的功耗管理。",
    "quick": "整机空闲？核对这一项即可。",
    "done": "已经勾选就完成了。",
    "experiment": "实验性",
    "memory": "可选显存锁频",
    "warning": "仅适合有经验的 Linux 机主。需要 root 和 Docker 权限，尚未验证真实租约交接，可能导致驱动异常、奖励损失或租客性能下降。不要与其他调频工具同时运行。",
    "read": "查看源码",
    "save": "另存为 pearl_guard.py",
    "inspect": "先审查代码，再对照完整校验值。校验相同不能证明代码安全。运行只读检查，未显示 CHECK 就停止。",
    "try": "仅在全部显卡无租客且正在运行官方 Pearl 时试用。看清提示再输入 YES。最长 15 分钟，断开连接不会停止。",
    "stop": "立即停止",
    "failure": "若频率未恢复，请暂停新接单，联系管理员。有租客时不要重启。",
    "details": "查看详情",
    "sample": "30 天电费节省示例",
    "calc": "算算你能省多少",
    "before": "调整前（瓦）",
    "after": "调整后（瓦）",
    "hours": "每日空闲小时",
    "price": "每度电价（美元）",
    "note": "使用相近空闲时段的整机实测功耗。若空闲奖励减少，还要从节省的电费中扣除差额。实际收益不保证。",
    "share": "复制链接",
    "copied": "已复制",
    "estimate": "你的 30 天估算"
  },
  "zh-TW": {
    "chapters": "教學章節",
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
        "查看出租狀態",
        "開啟 Nodes，逐台查看 Status（狀態）和 Count（卡數）。若有任何一張卡出租中，請先保留該主機的設定。"
      ],
      [
        "找到預設工作",
        "開啟 Default Jobs。保留 Lium Default Job 才符合閒置獎勵的工作條件。自訂工作或 Miner Empty Job 會失去此資格。"
      ],
      [
        "確認對應顯卡的選項",
        "在節點表中找到自己的顯卡，展開該列的 Default Job。已勾選 Lium Default Job 就不用改。切回前先確認自己的工作可中斷。"
      ],
      [
        "確認 Pearl 正在執行",
        "往下捲至 Node Activity，尋找 Lium PEARL default job 和 Running。平台會為 Pearl 降低功耗上限，結束時還原。平台也可能指派其他工作。"
      ],
      [
        "查看單台主機收益",
        "開啟 Earnings，用 Nodes 篩選單一主機，以免混入其他顯卡的收入。"
      ],
      [
        "核對閒置獎勵",
        "選擇 7d，按 UTC 日期比較 Idle pay。Pending 尚待結算。若獎勵缺漏，展開當日紀錄，查看節點的 Incentive history。"
      ]
    ],
    "guardrail": "將記憶體時脈鎖在 810 MHz 屬於額外實驗，可能影響租客，或讓 Pearl 產出過低而暫停獎勵。本教學只使用 Lium 內建的功耗管理。",
    "quick": "整機閒置？只需確認這個選項。",
    "done": "已勾選就完成了。",
    "experiment": "實驗性",
    "memory": "選用記憶體鎖頻",
    "warning": "僅適合熟悉 Linux 的機主。需要 root 和 Docker 權限，尚未驗證實際租約交接。可能造成驅動異常、獎勵損失或效能下降。請勿與其他調頻工具同時使用。",
    "read": "查看原始碼",
    "save": "另存為 pearl_guard.py",
    "inspect": "先審查程式碼，再比對完整雜湊值。相同不代表安全。執行唯讀檢查，未顯示 CHECK 就停止。",
    "try": "只在所有卡都未出租且正在執行官方 Pearl 時試用。看清提示再輸入 YES。最長 15 分鐘，中斷連線不會停止。",
    "stop": "立即停止",
    "failure": "若時脈未復原，請暫停新租約並聯絡管理員。有租客時勿重新啟動。",
    "details": "查看詳情",
    "sample": "30 天電費節省範例",
    "calc": "試算可省多少",
    "before": "調整前（瓦）",
    "after": "調整後（瓦）",
    "hours": "每天閒置時數",
    "price": "每度電價（美元）",
    "note": "請用相近閒置時段的整機實測功耗。若閒置獎勵減少，須扣除差額。實際收益沒有保證。",
    "share": "複製連結",
    "copied": "已複製",
    "estimate": "你的 30 天估算"
  },
  "ja": {
    "chapters": "チャプター",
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
        "貸出状況を確認",
        "Nodes を開き、各ホストの Status と Count を確認します。1 枚でも貸出中なら、そのホストの設定は変更しません。"
      ],
      [
        "既定のジョブを確認",
        "Default Jobs を開きます。待機報酬の対象には Lium Default Job が必要です。独自ジョブや Miner Empty Job は対象外です。"
      ],
      [
        "該当の GPU を選ぶ",
        "ノード一覧で対象の GPU の Default Job を開きます。Lium Default Job にチェックがあれば変更不要です。切り替える前に独自ジョブを停止できるか確認します。"
      ],
      [
        "Pearl の稼働を確認",
        "Node Activity で Lium PEARL default job と Running を探します。Lium は Pearl 実行時に電力上限を下げ、終了時に戻します。別のジョブが割り当てられる場合もあります。"
      ],
      [
        "ホスト別に収益を見る",
        "Earnings を開き、Nodes でホストを 1 台に絞り、他の GPU の収益を除きます。"
      ],
      [
        "待機報酬を確認",
        "7d を選び UTC 日付別に Idle pay を比較します。Pending は未精算です。報酬がなければその日を開き、ノードの Incentive history を確認します。"
      ]
    ],
    "guardrail": "メモリを 810 MHz に固定する方法は実験的です。利用者に影響したり、Pearl の処理量低下で報酬が停止したりする恐れがあります。ここでは Lium 標準の電力管理だけを使います。",
    "quick": "貸出がなければここを確認",
    "done": "チェック済みなら完了です。",
    "experiment": "実験機能",
    "memory": "メモリの固定",
    "warning": "Linux 上級者向け。root と Docker の権限が必要です。実際の貸出切替では未検証です。ドライバー障害や報酬・性能低下のおそれがあります。他の調整ツールと併用しないでください。",
    "read": "ソースを見る",
    "save": "pearl_guard.py として保存",
    "inspect": "コードを確認しハッシュ全体を照合します。一致しても安全の保証はありません。読み取り専用の確認で CHECK が出なければ中止します。",
    "try": "全 GPU が未貸出で公式 Pearl 稼働中のみ、表示を確認して YES と入力します。最長 15 分間。切断しても停止しません。",
    "stop": "今すぐ停止",
    "failure": "元に戻らない場合は新規貸出を停止し管理者に連絡してください。貸出中は再起動しないでください。",
    "details": "詳細",
    "sample": "30 日間の節約例",
    "calc": "節約額を試算",
    "before": "変更前（W）",
    "after": "変更後（W）",
    "hours": "1 日の待機時間",
    "price": "USD/kWh",
    "note": "同様の待機条件で測定したマシン全体の電力を入力してください。報酬が下がった場合は差額を引きます。収益の保証はありません。",
    "share": "リンクをコピー",
    "copied": "コピー済み",
    "estimate": "30 日間の試算"
  },
  "ko": {
    "chapters": "목차",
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
        "대여 상태 확인",
        "Nodes에서 각 호스트의 Status와 Count를 확인하세요. GPU가 한 장이라도 대여 중이면 해당 호스트의 설정을 유지하세요."
      ],
      [
        "기본 작업 찾기",
        "Default Jobs를 여세요. 유휴 보상 대상이 되려면 Lium Default Job을 유지하세요. 사용자 지정 작업이나 Miner Empty Job은 보상 대상에서 제외됩니다."
      ],
      [
        "해당 GPU 설정 확인",
        "노드 표에서 GPU를 찾아 해당 행의 Default Job을 여세요. Lium Default Job이 선택돼 있으면 그대로 두세요. 전환 전에는 기존 작업을 중단해도 되는지 확인하세요."
      ],
      [
        "Pearl 실행 확인",
        "Node Activity에서 Lium PEARL default job과 Running을 찾으세요. Lium은 Pearl 실행 중 전력 한도를 낮추고 종료 시 복원합니다. 다른 작업이 배정될 수도 있습니다."
      ],
      [
        "호스트별 수익 보기",
        "Earnings에서 Nodes 필터로 호스트 한 대를 선택해 다른 GPU의 수익을 제외하세요."
      ],
      [
        "유휴 보상 확인",
        "7d를 선택해 UTC 날짜별 Idle pay를 비교하세요. Pending은 정산 대기 상태입니다. 보상이 없으면 해당 날짜에서 노드의 Incentive history를 확인하세요."
      ]
    ],
    "guardrail": "메모리를 810 MHz로 고정하는 실험은 대여 성능에 영향을 주거나 Pearl 처리량을 낮춰 보상이 중단될 수 있습니다. 이 가이드는 Lium의 기본 전력 관리만 사용합니다.",
    "quick": "대여 중이 아니라면 이 항목을 확인하세요.",
    "done": "이미 선택했다면 완료입니다.",
    "experiment": "실험 기능",
    "memory": "선택적 메모리 고정",
    "warning": "Linux 숙련자용입니다. root 및 Docker 권한이 필요하며 실제 대여 전환 시 검증되지 않았습니다. 드라이버 오류, 보상 손실, 성능 저하가 생길 수 있습니다. 다른 클럭 도구와 함께 쓰지 마세요.",
    "read": "소스 보기",
    "save": "pearl_guard.py로 저장",
    "inspect": "코드를 검토하고 전체 해시를 대조하세요. 일치해도 안전이 보장되지는 않습니다. 읽기 전용 확인에 CHECK가 없으면 중단하세요.",
    "try": "모든 GPU가 미대여 상태로 공식 Pearl을 실행할 때만 안내를 읽고 YES를 입력하세요. 최대 15분이며 접속을 끊어도 중지되지 않습니다.",
    "stop": "즉시 중지",
    "failure": "복구 실패 시 신규 대여를 중지하고 관리자에게 연락하세요. 대여 중에는 재부팅하지 마세요.",
    "details": "자세히",
    "sample": "30일 절약 예시",
    "calc": "절약액 계산",
    "before": "변경 전(W)",
    "after": "변경 후(W)",
    "hours": "하루 대기 시간",
    "price": "kWh당 달러",
    "note": "비슷한 대기 조건에서 측정한 시스템 전체 전력을 입력하세요. 보상이 줄었다면 절약액에서 차액을 빼세요. 수익은 보장되지 않습니다.",
    "share": "링크 복사",
    "copied": "복사됨",
    "estimate": "30일 예상 절약액"
  },
  "es": {
    "chapters": "Capítulos",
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
        "Comprueba los alquileres",
        "Abre Nodes y revisa Status y Count de cada equipo. Si hay alguna GPU alquilada, deja el equipo como está."
      ],
      [
        "Busca la tarea predeterminada",
        "Abre Default Jobs. Mantén Lium Default Job para poder cobrar por inactividad. Las tareas propias y Miner Empty Job te excluyen de este pago."
      ],
      [
        "Revisa la fila de tu GPU",
        "En la tabla de nodos, abre Default Job en la fila de tu GPU. Si Lium Default Job está marcado, no lo cambies. Antes de volver a esa opción, comprueba que puedes detener tu tarea."
      ],
      [
        "Comprueba si Pearl está activo",
        "Baja a Node Activity. Busca Lium PEARL default job y Running. Lium reduce el límite de potencia para Pearl y lo restablece al terminar. También puede asignar otras tareas."
      ],
      [
        "Consulta tus ingresos",
        "Abre Earnings y filtra por un solo equipo en Nodes para excluir los ingresos de otras GPU."
      ],
      [
        "Verifica el pago por inactividad",
        "Selecciona 7d y compara Idle pay por día UTC. Pending indica importes pendientes de liquidación. Si falta un pago, abre el día y consulta Incentive history del nodo."
      ]
    ],
    "guardrail": "Fijar la memoria a 810 MHz es experimental. Puede afectar a los clientes o reducir tanto el rendimiento de Pearl que se suspendan los pagos por inactividad. Esta guía solo usa los controles de potencia de Lium.",
    "quick": "¿Sin alquileres? Revisa esta opción.",
    "done": "Si ya está marcada, listo.",
    "experiment": "Experimental",
    "memory": "Bloqueo opcional de memoria",
    "warning": "Solo para expertos en Linux. Requiere root y Docker. Sin probar al pasar a un alquiler real. Puede fallar el controlador o reducirse el pago o el rendimiento. No combines herramientas de frecuencia.",
    "read": "Ver código",
    "save": "Guardar como pearl_guard.py",
    "inspect": "Revisa el código y compara el hash completo. Una coincidencia no garantiza seguridad. Ejecuta la consulta de solo lectura y detente si no aparece CHECK.",
    "try": "Solo con todas las GPU libres y Pearl oficial activo, lee el aviso y escribe YES. Hasta 15 minutos. Desconectarte no detiene la prueba.",
    "stop": "Detener ahora",
    "failure": "Si no se restablecen las frecuencias, pausa nuevos alquileres y contacta al administrador. No reinicies con clientes activos.",
    "details": "Ver detalles",
    "sample": "Ahorro de ejemplo en 30 días",
    "calc": "Calcula tu ahorro",
    "before": "Antes (W)",
    "after": "Después (W)",
    "hours": "Horas inactivas al día",
    "price": "USD por kWh",
    "note": "Mide la máquina completa en períodos de inactividad similares. Resta al ahorro cualquier reducción del pago. No se garantizan ingresos.",
    "share": "Copiar enlace",
    "copied": "Copiado",
    "estimate": "Tu cálculo de 30 días"
  },
  "pt-BR": {
    "chapters": "Capítulos",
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
        "Confira os aluguéis",
        "Abra Nodes e confira Status e Count de cada máquina. Se alguma GPU estiver alugada, mantenha as configurações da máquina."
      ],
      [
        "Localize a tarefa padrão",
        "Abra Default Jobs. Mantenha Lium Default Job para poder receber por ociosidade. Tarefas próprias e Miner Empty Job impedem esse pagamento."
      ],
      [
        "Confira a linha da GPU",
        "Na tabela de nós, abra Default Job na linha da GPU. Se Lium Default Job estiver marcado, deixe como está. Antes de voltar a essa opção, veja se pode parar sua tarefa."
      ],
      [
        "Veja se o Pearl está ativo",
        "Em Node Activity, procure Lium PEARL default job e Running. O Lium reduz o limite de potência para o Pearl e o restaura ao terminar. Outras tarefas também podem ser atribuídas."
      ],
      [
        "Consulte os ganhos",
        "Abra Earnings e selecione uma máquina em Nodes para separar os ganhos das outras GPUs."
      ],
      [
        "Confira o pagamento",
        "Selecione 7d e compare Idle pay por dia UTC. Pending indica valores ainda não liquidados. Se faltar um pagamento, abra o dia e consulte Incentive history do nó."
      ]
    ],
    "guardrail": "Fixar a memória em 810 MHz é experimental. Pode afetar clientes ou reduzir o desempenho do Pearl a ponto de suspender o pagamento por ociosidade. Este guia só usa os controles de energia do Lium.",
    "quick": "Sem aluguéis? Confira esta opção.",
    "done": "Já está marcada? Pronto.",
    "experiment": "Experimental",
    "memory": "Trava opcional da memória",
    "warning": "Para usuários experientes em Linux. Exige root e Docker. Não foi testado na transição para aluguel real. Pode haver falha do driver, perda de pagamentos ou desempenho. Não combine com outras ferramentas de clock.",
    "read": "Ver código",
    "save": "Salvar como pearl_guard.py",
    "inspect": "Revise o código e compare o hash completo. A igualdade não garante segurança. Execute a verificação de leitura e pare se não aparecer CHECK.",
    "try": "Só com todas as GPUs livres e o Pearl oficial ativo, leia o aviso e digite YES. Até 15 minutos. Desconectar não encerra o teste.",
    "stop": "Parar agora",
    "failure": "Se os clocks não voltarem, pause novos aluguéis e procure um administrador. Não reinicie durante aluguéis.",
    "details": "Ver detalhes",
    "sample": "Exemplo de economia em 30 dias",
    "calc": "Calcule sua economia",
    "before": "Antes (W)",
    "after": "Depois (W)",
    "hours": "Horas ociosas por dia",
    "price": "USD por kWh",
    "note": "Use medições da máquina inteira em períodos ociosos semelhantes. Desconte qualquer queda do pagamento. Não há garantia de renda.",
    "share": "Copiar link",
    "copied": "Copiado",
    "estimate": "Estimativa de 30 dias"
  },
  "fr": {
    "chapters": "Chapitres",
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
        "Vérifier les locations",
        "Dans Nodes, vérifiez Status et Count pour chaque machine. Si un seul GPU est loué, laissez cette machine en l’état."
      ],
      [
        "Trouver la tâche par défaut",
        "Ouvrez Default Jobs. Gardez Lium Default Job pour rester éligible aux revenus d’inactivité. Une tâche personnelle ou Miner Empty Job exclut cette rémunération."
      ],
      [
        "Vérifier la ligne du GPU",
        "Dans le tableau, ouvrez Default Job sur la ligne du GPU. Si Lium Default Job est coché, ne changez rien. Avant d’y revenir, vérifiez que vous pouvez arrêter votre tâche."
      ],
      [
        "Repérer Pearl",
        "Dans Node Activity, cherchez Lium PEARL default job et Running. Lium réduit la limite de puissance pour Pearl et la rétablit à la fin. D’autres tâches sont possibles."
      ],
      [
        "Ouvrir les revenus",
        "Dans Earnings, utilisez Nodes pour isoler une seule machine et exclure les revenus des autres GPU."
      ],
      [
        "Contrôler les revenus",
        "Choisissez 7d et comparez Idle pay par jour UTC. Pending indique un montant non réglé. En cas de manque, ouvrez la journée et consultez Incentive history du nœud."
      ]
    ],
    "guardrail": "Le verrouillage de la mémoire à 810 MHz est expérimental. Il peut gêner les clients ou ralentir Pearl au point de suspendre la rémunération. Ce guide utilise uniquement les réglages intégrés de Lium.",
    "quick": "Aucune location ? Vérifiez cette option.",
    "done": "Déjà cochée ? C’est terminé.",
    "experiment": "Expérimental",
    "memory": "Verrouillage mémoire facultatif",
    "warning": "Pour experts Linux uniquement. Accès root et Docker requis. Aucune validation lors du passage à une location réelle. Risques de panne du pilote et de baisse de revenus ou de performances. Évitez tout autre outil de fréquence.",
    "read": "Voir le code",
    "save": "Enregistrer sous pearl_guard.py",
    "inspect": "Lisez le code et comparez le hachage complet. Une correspondance ne garantit pas la sécurité. Lancez le contrôle en lecture seule. Arrêtez si CHECK ne s’affiche pas.",
    "try": "Uniquement si tous les GPU sont libres et Pearl officiel actif, lisez le message et saisissez YES. Durée maximale de 15 minutes, même après déconnexion.",
    "stop": "Arrêter maintenant",
    "failure": "En cas d’échec de restauration, suspendez les nouvelles locations et contactez un administrateur. Ne redémarrez pas pendant une location.",
    "details": "Voir les détails",
    "sample": "Exemple sur 30 jours",
    "calc": "Estimer les économies",
    "before": "Avant (W)",
    "after": "Après (W)",
    "hours": "Heures d’inactivité par jour",
    "price": "USD par kWh",
    "note": "Mesurez toute la machine sur des périodes d’inactivité comparables. Déduisez toute baisse de rémunération des économies. Revenus non garantis.",
    "share": "Copier le lien",
    "copied": "Copié",
    "estimate": "Estimation sur 30 jours"
  },
  "de": {
    "chapters": "Kapitel",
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
        "Vermietungen prüfen",
        "Öffne Nodes und prüfe Status und Count jedes Rechners. Ist auch nur eine GPU vermietet, ändere dort nichts."
      ],
      [
        "Standardauftrag finden",
        "Öffne Default Jobs. Behalte Lium Default Job bei, um für die Leerlaufvergütung infrage zu kommen. Eigene Aufträge und Miner Empty Job schließen sie aus."
      ],
      [
        "GPU-Zeile prüfen",
        "Öffne in der Zeile deiner GPU das Menü Default Job. Ist Lium Default Job markiert, lass es so. Prüfe vor dem Wechsel, ob dein eigener Auftrag beendet werden darf."
      ],
      [
        "Pearl überprüfen",
        "Suche unter Node Activity nach Lium PEARL default job und Running. Lium senkt für Pearl das Leistungslimit und stellt es anschließend wieder her. Andere Aufträge sind möglich."
      ],
      [
        "Einnahmen ansehen",
        "Öffne Earnings und wähle unter Nodes einen Rechner aus, damit die Einnahmen anderer GPUs den Vergleich nicht verfälschen."
      ],
      [
        "Vergütung prüfen",
        "Wähle 7d und vergleiche Idle pay pro UTC-Tag. Pending ist noch nicht abgerechnet. Fehlt ein Betrag, öffne den Tag und prüfe Incentive history des Knotens."
      ]
    ],
    "guardrail": "Die Speichersperre auf 810 MHz ist experimentell. Sie kann Mieter beeinträchtigen oder den Pearl-Durchsatz so weit senken, dass die Vergütung aussetzt. Diese Anleitung nutzt nur die Lium-Leistungssteuerung.",
    "quick": "Keine Vermietung? Diese Option prüfen.",
    "done": "Schon markiert? Fertig.",
    "experiment": "Experimentell",
    "memory": "Optionaler Speichertakt",
    "warning": "Nur für Linux-Profis mit Root- und Docker-Zugriff. Keine Tests beim Wechsel zu echten Mietern. Treiberausfall, Vergütungs- oder Leistungsverlust sind möglich. Keine weiteren Taktwerkzeuge verwenden.",
    "read": "Quelltext ansehen",
    "save": "Als pearl_guard.py speichern",
    "inspect": "Code prüfen und vollständigen Hash vergleichen. Gleichheit garantiert keine Sicherheit. Nur lesend prüfen und ohne CHECK abbrechen.",
    "try": "Nur bei komplett freiem Rechner mit offiziellem Pearl die Meldung lesen und YES eingeben. Bis zu 15 Minuten. Trennen beendet den Test nicht.",
    "stop": "Jetzt stoppen",
    "failure": "Bei fehlgeschlagener Rücksetzung neue Vermietungen pausieren und den Administrator kontaktieren. Bei laufender Vermietung nie neu starten.",
    "details": "Details",
    "sample": "Sparbeispiel für 30 Tage",
    "calc": "Ersparnis berechnen",
    "before": "Vorher (W)",
    "after": "Nachher (W)",
    "hours": "Leerlaufstunden pro Tag",
    "price": "USD pro kWh",
    "note": "Miss den ganzen Rechner bei vergleichbarem Leerlauf. Ziehe eine geringere Vergütung von der Ersparnis ab. Keine Einnahmengarantie.",
    "share": "Link kopieren",
    "copied": "Kopiert",
    "estimate": "Schätzung für 30 Tage"
  },
  "it": {
    "chapters": "Capitoli",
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
        "Controlla i noleggi",
        "Apri Nodes e verifica Status e Count di ogni macchina. Se anche una sola GPU è a noleggio, non modificare la macchina."
      ],
      [
        "Trova il lavoro predefinito",
        "Apri Default Jobs. Mantieni Lium Default Job per poter ricevere il compenso per inattività. I lavori personali e Miner Empty Job lo escludono."
      ],
      [
        "Verifica la riga della GPU",
        "Nella tabella dei nodi apri Default Job sulla riga della GPU. Se Lium Default Job è selezionato, lascialo così. Prima di tornare a questa opzione verifica di poter interrompere il tuo lavoro."
      ],
      [
        "Verifica Pearl",
        "In Node Activity cerca Lium PEARL default job e Running. Lium abbassa il limite di potenza per Pearl e lo ripristina al termine. Sono possibili altri lavori."
      ],
      [
        "Apri i guadagni",
        "Apri Earnings e filtra una sola macchina con Nodes per escludere i guadagni delle altre GPU."
      ],
      [
        "Verifica il compenso",
        "Scegli 7d e confronta Idle pay per giorno UTC. Pending indica importi da liquidare. Se manca un pagamento, apri il giorno e consulta Incentive history del nodo."
      ]
    ],
    "guardrail": "Bloccare la memoria a 810 MHz è sperimentale. Può penalizzare i clienti o rallentare Pearl fino a sospendere il compenso. Questa guida usa solo i controlli di potenza di Lium.",
    "quick": "Nessun noleggio? Verifica questa voce.",
    "done": "Già selezionata? Fatto.",
    "experiment": "Sperimentale",
    "memory": "Blocco opzionale della memoria",
    "warning": "Solo per esperti Linux con accesso root e Docker. Non testato al passaggio a un noleggio reale. Rischio di guasti del driver, perdita di compensi o prestazioni. Non usare altri strumenti di clock.",
    "read": "Leggi il codice",
    "save": "Salva come pearl_guard.py",
    "inspect": "Esamina il codice e confronta l’hash completo. La corrispondenza non garantisce sicurezza. Esegui il controllo di sola lettura e fermati se non compare CHECK.",
    "try": "Solo con tutte le GPU libere e Pearl ufficiale attivo, leggi il messaggio e digita YES. Fino a 15 minuti. La disconnessione non ferma la prova.",
    "stop": "Interrompi subito",
    "failure": "Se il ripristino fallisce, sospendi nuovi noleggi e contatta un amministratore. Non riavviare durante il noleggio.",
    "details": "Dettagli",
    "sample": "Esempio di risparmio in 30 giorni",
    "calc": "Stima il risparmio",
    "before": "Prima (W)",
    "after": "Dopo (W)",
    "hours": "Ore inattive al giorno",
    "price": "USD per kWh",
    "note": "Misura l’intera macchina in periodi di inattività simili. Sottrai dal risparmio eventuali cali del compenso. Nessun reddito garantito.",
    "share": "Copia link",
    "copied": "Copiato",
    "estimate": "Stima su 30 giorni"
  },
  "ru": {
    "chapters": "Разделы",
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
        "Проверьте аренду",
        "В Nodes проверьте Status и Count каждой машины. Если арендована хотя бы одна GPU, оставьте настройки машины без изменений."
      ],
      [
        "Найдите фоновую задачу",
        "Откройте Default Jobs. Для права на оплату простоя оставьте Lium Default Job. При своей задаче или Miner Empty Job простой не оплачивается."
      ],
      [
        "Проверьте строку GPU",
        "Откройте Default Job в строке своей GPU. Если отмечен Lium Default Job, ничего не меняйте. Перед возвратом к нему убедитесь, что свою задачу можно остановить."
      ],
      [
        "Проверьте работу Pearl",
        "В Node Activity найдите Lium PEARL default job и Running. Lium снижает лимит мощности на время работы Pearl и затем восстанавливает его. Возможны и другие задачи."
      ],
      [
        "Откройте доходы",
        "В Earnings выберите одну машину в фильтре Nodes, чтобы исключить доходы от других GPU."
      ],
      [
        "Сверьте оплату простоя",
        "Выберите 7d и сравните Idle pay по дням UTC. Pending означает, что расчёт не завершён. Если оплаты нет, откройте день и проверьте Incentive history узла."
      ]
    ],
    "guardrail": "Фиксация памяти на 810 МГц — эксперимент. Она может помешать арендаторам или так замедлить Pearl, что оплата простоя прекратится. Здесь используются только встроенные настройки Lium.",
    "quick": "Нет аренды? Проверьте эту настройку.",
    "done": "Уже отмечено? Готово.",
    "experiment": "Эксперимент",
    "memory": "Фиксация частоты памяти",
    "warning": "Только для опытных пользователей Linux с доступом root и Docker. Передача реальному арендатору не проверена. Возможны сбой драйвера и потеря выплат или скорости. Не запускайте вместе с другими средствами настройки частот.",
    "read": "Исходный код",
    "save": "Сохранить как pearl_guard.py",
    "inspect": "Изучите код и сравните весь хеш. Совпадение не гарантирует безопасность. Запустите проверку без изменений. Если нет CHECK, остановитесь.",
    "try": "Только если все GPU свободны и запущен официальный Pearl, прочтите запрос и введите YES. До 15 минут. Разрыв соединения не завершает тест.",
    "stop": "Остановить",
    "failure": "При сбое восстановления приостановите новую аренду и обратитесь к администратору. Не перезагружайте при активной аренде.",
    "details": "Подробнее",
    "sample": "Пример экономии за 30 дней",
    "calc": "Рассчитать экономию",
    "before": "До (Вт)",
    "after": "После (Вт)",
    "hours": "Часов простоя в день",
    "price": "USD за кВт·ч",
    "note": "Измерьте мощность всего компьютера при схожем простое. Вычтите из экономии снижение выплат. Доход не гарантирован.",
    "share": "Скопировать ссылку",
    "copied": "Скопировано",
    "estimate": "Ваш расчёт на 30 дней"
  },
  "tr": {
    "chapters": "Bölümler",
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
        "Kiralamaları kontrol edin",
        "Nodes bölümünde her makinenin Status ve Count alanlarına bakın. Tek bir GPU bile kiradaysa makineyi değiştirmeyin."
      ],
      [
        "Varsayılan görevi bulun",
        "Default Jobs bölümünü açın. Boşta kalma ödemesine uygun olmak için Lium Default Job seçili kalmalı. Özel görevler ve Miner Empty Job bu ödemeyi engeller."
      ],
      [
        "GPU satırını kontrol edin",
        "GPU satırında Default Job menüsünü açın. Lium Default Job işaretliyse değiştirmeyin. Geri dönmeden önce kendi görevinizi durdurabileceğinizden emin olun."
      ],
      [
        "Pearl görevini bulun",
        "Node Activity altında Lium PEARL default job ve Running ifadelerini arayın. Lium, Pearl için güç sınırını düşürür ve bitince geri yükler. Başka işler de atanabilir."
      ],
      [
        "Kazançları açın",
        "Earnings içinde Nodes filtresiyle tek makine seçerek diğer GPU gelirlerini ayırın."
      ],
      [
        "Ödemeyi doğrulayın",
        "7d seçip Idle pay tutarlarını UTC günlerine göre karşılaştırın. Pending henüz kesinleşmedi demektir. Ödeme eksikse ilgili günü açıp düğümün Incentive history kaydını kontrol edin."
      ]
    ],
    "guardrail": "Belleği 810 MHz’e sabitlemek deneyseldir. Kiracıları etkileyebilir veya Pearl verimini ödemeyi durduracak kadar düşürebilir. Bu rehber yalnızca Lium güç denetimlerini kullanır.",
    "quick": "Kiralama yoksa bu ayarı kontrol edin.",
    "done": "İşaretliyse tamamdır.",
    "experiment": "Deneysel",
    "memory": "İsteğe bağlı bellek kilidi",
    "warning": "Yalnızca deneyimli Linux kullanıcıları için. Root ve Docker erişimi gerekir. Gerçek kiralama geçişinde denenmedi. Sürücü arızası, ödeme veya performans kaybı olabilir. Başka frekans araçlarıyla çalıştırmayın.",
    "read": "Kaynağı oku",
    "save": "pearl_guard.py olarak kaydet",
    "inspect": "Kodu inceleyin ve özetin tamamını karşılaştırın. Eşleşme güvenlik garantisi sağlamaz. Salt okunur kontrolü çalıştırın. CHECK yoksa durun.",
    "try": "Tüm GPU’lar boş ve resmi Pearl çalışıyorsa istemi okuyup YES yazın. En fazla 15 dakika sürer. Bağlantıyı kesmek testi durdurmaz.",
    "stop": "Şimdi durdur",
    "failure": "Sıfırlama başarısızsa yeni kiralamaları duraklatın ve yöneticiye başvurun. Kiracı varken yeniden başlatmayın.",
    "details": "Ayrıntılar",
    "sample": "30 günlük tasarruf örneği",
    "calc": "Tasarrufu hesapla",
    "before": "Önce (W)",
    "after": "Sonra (W)",
    "hours": "Günlük boş saat",
    "price": "kWh başına USD",
    "note": "Tüm makineyi benzer boş dönemlerde ölçün. Ödemedeki azalmayı tasarruftan çıkarın. Gelir garantisi yoktur.",
    "share": "Bağlantıyı kopyala",
    "copied": "Kopyalandı",
    "estimate": "30 günlük tahmin"
  },
  "id": {
    "chapters": "Bab",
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
        "Periksa penyewaan",
        "Buka Nodes dan lihat Status serta Count tiap mesin. Jika satu GPU saja disewa, biarkan pengaturan mesin itu."
      ],
      [
        "Cari tugas bawaan",
        "Buka Default Jobs. Pertahankan Lium Default Job agar memenuhi syarat bayaran saat menganggur. Tugas sendiri atau Miner Empty Job menghilangkan kelayakan ini."
      ],
      [
        "Periksa baris GPU",
        "Buka Default Job pada baris GPU Anda. Jika Lium Default Job sudah dicentang, biarkan. Sebelum beralih kembali, pastikan tugas Anda boleh dihentikan."
      ],
      [
        "Cari Pearl",
        "Di Node Activity, cari Lium PEARL default job dan Running. Lium menurunkan batas daya untuk Pearl dan memulihkannya saat tugas berakhir. Tugas lain juga bisa diberikan."
      ],
      [
        "Buka pendapatan",
        "Buka Earnings dan gunakan filter Nodes untuk memilih satu mesin agar pendapatan GPU lain tidak tercampur."
      ],
      [
        "Periksa bayaran",
        "Pilih 7d dan bandingkan Idle pay per hari UTC. Pending berarti belum diselesaikan. Jika bayaran hilang, buka tanggal terkait dan periksa Incentive history node."
      ]
    ],
    "guardrail": "Mengunci memori pada 810 MHz bersifat eksperimental. Ini dapat mengganggu penyewa atau menurunkan kinerja Pearl hingga bayaran ditangguhkan. Panduan ini hanya menggunakan kontrol daya bawaan Lium.",
    "quick": "Tidak ada penyewa? Periksa setelan ini.",
    "done": "Sudah dicentang? Selesai.",
    "experiment": "Eksperimental",
    "memory": "Kunci memori opsional",
    "warning": "Khusus pengguna Linux berpengalaman dengan akses root dan Docker. Belum diuji saat beralih ke penyewa nyata. Driver bisa gagal, bayaran atau kinerja bisa turun. Jangan gabungkan dengan alat pengatur frekuensi lain.",
    "read": "Baca kode",
    "save": "Simpan sebagai pearl_guard.py",
    "inspect": "Tinjau kode dan cocokkan seluruh hash. Kecocokan tidak menjamin keamanan. Jalankan pemeriksaan baca saja. Berhenti jika CHECK tidak muncul.",
    "try": "Hanya jika semua GPU bebas dan Pearl resmi aktif, baca petunjuk lalu ketik YES. Maksimal 15 menit. Memutus koneksi tidak menghentikan uji coba.",
    "stop": "Hentikan sekarang",
    "failure": "Jika frekuensi gagal pulih, jeda sewa baru dan hubungi admin. Jangan mulai ulang saat ada penyewa.",
    "details": "Lihat detail",
    "sample": "Contoh penghematan 30 hari",
    "calc": "Hitung penghematan",
    "before": "Sebelum (W)",
    "after": "Sesudah (W)",
    "hours": "Jam menganggur per hari",
    "price": "USD per kWh",
    "note": "Ukur seluruh mesin dalam kondisi menganggur yang serupa. Kurangi penghematan dengan penurunan bayaran. Pendapatan tidak dijamin.",
    "share": "Salin tautan",
    "copied": "Tersalin",
    "estimate": "Estimasi 30 hari"
  },
  "vi": {
    "chapters": "Các phần",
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
        "Kiểm tra lượt thuê",
        "Mở Nodes và kiểm tra Status cùng Count của từng máy. Nếu có dù chỉ một GPU đang được thuê, hãy giữ nguyên máy đó."
      ],
      [
        "Tìm tác vụ mặc định",
        "Mở Default Jobs. Giữ Lium Default Job để đủ điều kiện nhận tiền chờ. Tác vụ riêng hoặc Miner Empty Job sẽ khiến máy mất quyền lợi này."
      ],
      [
        "Kiểm tra đúng dòng GPU",
        "Mở Default Job tại dòng GPU của bạn. Nếu Lium Default Job đã được chọn, hãy giữ nguyên. Trước khi chuyển lại, hãy chắc rằng có thể dừng tác vụ riêng."
      ],
      [
        "Kiểm tra Pearl",
        "Cuộn đến Node Activity và tìm Lium PEARL default job cùng Running. Lium giảm giới hạn công suất khi chạy Pearl rồi khôi phục khi kết thúc. Máy cũng có thể được giao tác vụ khác."
      ],
      [
        "Xem thu nhập",
        "Trong Earnings, dùng bộ lọc Nodes để chọn một máy và tách thu nhập từ các GPU khác."
      ],
      [
        "Đối chiếu tiền chờ",
        "Chọn 7d và so sánh Idle pay theo ngày UTC. Pending là khoản chưa quyết toán. Nếu thiếu tiền, mở ngày đó và kiểm tra Incentive history của máy."
      ]
    ],
    "guardrail": "Khóa bộ nhớ ở 810 MHz là thử nghiệm tùy chọn. Nó có thể ảnh hưởng người thuê hoặc giảm hiệu suất Pearl đến mức tạm ngừng tiền chờ. Hướng dẫn này chỉ dùng tính năng quản lý điện của Lium.",
    "quick": "Chưa có người thuê? Kiểm tra mục này.",
    "done": "Đã đánh dấu là xong.",
    "experiment": "Thử nghiệm",
    "memory": "Tùy chọn khóa bộ nhớ",
    "warning": "Chỉ dành cho người thạo Linux có quyền root và Docker. Chưa thử khi bàn giao cho khách thuê thật. Có thể lỗi trình điều khiển, mất thưởng hoặc giảm hiệu năng. Không dùng cùng công cụ chỉnh xung khác.",
    "read": "Xem mã nguồn",
    "save": "Lưu thành pearl_guard.py",
    "inspect": "Đọc mã và đối chiếu toàn bộ giá trị băm. Trùng khớp không đảm bảo an toàn. Chạy kiểm tra chỉ đọc. Dừng nếu không thấy CHECK.",
    "try": "Chỉ khi tất cả GPU chưa cho thuê và chạy Pearl chính thức, đọc lời nhắc rồi nhập YES. Tối đa 15 phút. Ngắt kết nối không dừng thử nghiệm.",
    "stop": "Dừng ngay",
    "failure": "Nếu không khôi phục được, tạm dừng nhận thuê mới và liên hệ quản trị viên. Không khởi động lại khi có khách thuê.",
    "details": "Xem chi tiết",
    "sample": "Ví dụ tiết kiệm trong 30 ngày",
    "calc": "Tính tiền tiết kiệm",
    "before": "Trước (W)",
    "after": "Sau (W)",
    "hours": "Giờ chờ mỗi ngày",
    "price": "USD mỗi kWh",
    "note": "Đo toàn bộ máy trong các khoảng chờ tương tự. Trừ phần thưởng bị giảm khỏi tiền tiết kiệm. Không đảm bảo thu nhập.",
    "share": "Sao chép liên kết",
    "copied": "Đã sao chép",
    "estimate": "Ước tính 30 ngày"
  },
  "th": {
    "chapters": "บทเรียน",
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
        "ตรวจสอบการเช่า",
        "เปิด Nodes แล้วดู Status และ Count ของแต่ละเครื่อง หากมี GPU ให้เช่าอยู่แม้แต่ใบเดียว อย่าเปลี่ยนการตั้งค่าของเครื่องนั้น"
      ],
      [
        "หางานเริ่มต้น",
        "เปิด Default Jobs คงค่า Lium Default Job เพื่อให้มีสิทธิ์รับค่าตอบแทนช่วงว่าง การใช้งานของคุณเองหรือ Miner Empty Job จะทำให้หมดสิทธิ์"
      ],
      [
        "ตรวจสอบแถวของ GPU",
        "เปิด Default Job ในแถว GPU ของคุณ หากเลือก Lium Default Job แล้วให้คงไว้ ก่อนเปลี่ยนกลับ ตรวจสอบว่าหยุดงานของคุณได้"
      ],
      [
        "ตรวจสอบ Pearl",
        "เลื่อนไปที่ Node Activity แล้วหา Lium PEARL default job และ Running ระบบจะลดเพดานพลังงานขณะรัน Pearl แล้วคืนค่าเมื่อจบ อาจได้รับงานอื่นด้วย"
      ],
      [
        "เปิดรายได้",
        "เปิด Earnings ใช้ตัวกรอง Nodes เลือกเครื่องเดียวเพื่อแยกรายได้จาก GPU อื่น"
      ],
      [
        "ตรวจสอบค่าตอบแทน",
        "เลือก 7d แล้วเปรียบเทียบ Idle pay ตามวัน UTC ยอด Pending ยังไม่สรุป หากขาดยอด ให้เปิดวันนั้นแล้วดู Incentive history ของโหนด"
      ]
    ],
    "guardrail": "การล็อกหน่วยความจำที่ 810 MHz เป็นการทดลอง อาจกระทบผู้เช่าหรือทำให้ Pearl ช้าจนหยุดจ่ายค่าตอบแทน คู่มือนี้ใช้การจัดการพลังงานของ Lium เท่านั้น",
    "quick": "ไม่มีผู้เช่าใช่ไหม ตรวจสอบตัวเลือกนี้",
    "done": "ถ้าเลือกไว้แล้วก็เสร็จเลย",
    "experiment": "ทดลอง",
    "memory": "ล็อกหน่วยความจำเพิ่มเติม",
    "warning": "สำหรับผู้ใช้ Linux ที่มีประสบการณ์และสิทธิ์ root กับ Docker เท่านั้น ยังไม่ได้ทดสอบขณะส่งต่อให้ผู้เช่าจริง อาจเกิดปัญหาไดรเวอร์ เสียรายได้หรือประสิทธิภาพลดลง ห้ามใช้ร่วมกับเครื่องมือปรับความถี่อื่น",
    "read": "ดูโค้ด",
    "save": "บันทึกเป็น pearl_guard.py",
    "inspect": "ตรวจโค้ดและเทียบค่าแฮชทั้งหมด ค่าตรงกันไม่ได้รับรองความปลอดภัย ใช้การตรวจสอบแบบอ่านอย่างเดียว หากไม่พบ CHECK ให้หยุด",
    "try": "เมื่อทุกการ์ดว่างและรัน Pearl ทางการเท่านั้น ให้อ่านข้อความแล้วพิมพ์ YES ทดลองไม่เกิน 15 นาที ตัดการเชื่อมต่อแล้วการทดลองยังดำเนินต่อ",
    "stop": "หยุดทันที",
    "failure": "หากคืนค่าไม่ได้ ให้พักรับงานใหม่และติดต่อผู้ดูแล ห้ามรีสตาร์ตเมื่อมีผู้เช่า",
    "details": "ดูรายละเอียด",
    "sample": "ตัวอย่างการประหยัดใน 30 วัน",
    "calc": "คำนวณเงินที่ประหยัด",
    "before": "ก่อน (W)",
    "after": "หลัง (W)",
    "hours": "ชั่วโมงว่างต่อวัน",
    "price": "USD ต่อ kWh",
    "note": "วัดไฟทั้งเครื่องในช่วงว่างที่ใกล้เคียงกัน หักค่าตอบแทนที่ลดลงจากเงินที่ประหยัดได้ ไม่รับประกันรายได้",
    "share": "คัดลอกลิงก์",
    "copied": "คัดลอกแล้ว",
    "estimate": "ประมาณการ 30 วัน"
  },
  "hi": {
    "chapters": "अध्याय",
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
        "किराये की स्थिति जाँचें",
        "Nodes खोलकर हर मशीन के Status और Count देखें। एक भी GPU किराये पर हो तो उस मशीन में बदलाव न करें।"
      ],
      [
        "डिफ़ॉल्ट काम खोजें",
        "Default Jobs खोलें। खाली समय के भुगतान की पात्रता के लिए Lium Default Job रखें। अपना काम या Miner Empty Job चुनने पर यह पात्रता नहीं रहती।"
      ],
      [
        "GPU की पंक्ति जाँचें",
        "अपनी GPU पंक्ति में Default Job खोलें। Lium Default Job पहले से चुना है तो छोड़ दें। वापस बदलने से पहले सुनिश्चित करें कि अपना काम रोक सकते हैं।"
      ],
      [
        "Pearl की जाँच करें",
        "Node Activity में Lium PEARL default job और Running देखें। Lium, Pearl के लिए बिजली की सीमा घटाता है और काम खत्म होने पर बहाल करता है। दूसरे काम भी मिल सकते हैं।"
      ],
      [
        "कमाई देखें",
        "Earnings खोलें और Nodes से एक मशीन चुनें ताकि दूसरी GPU की कमाई शामिल न हो।"
      ],
      [
        "भुगतान जाँचें",
        "7d चुनकर UTC दिन के अनुसार Idle pay की तुलना करें। Pending का हिसाब बाकी है। भुगतान न दिखे तो उस दिन को खोलकर नोड की Incentive history देखें।"
      ]
    ],
    "guardrail": "मेमोरी को 810 MHz पर लॉक करना प्रयोग है। इससे किरायेदारों को परेशानी हो सकती है या Pearl का काम इतना धीमा हो सकता है कि भुगतान रुक जाए। यह गाइड केवल Lium के पावर नियंत्रण इस्तेमाल करती है।",
    "quick": "कोई किरायेदार नहीं? यह सेटिंग देखें।",
    "done": "पहले से चुना है तो काम पूरा है।",
    "experiment": "प्रयोगात्मक",
    "memory": "वैकल्पिक मेमोरी लॉक",
    "warning": "सिर्फ अनुभवी Linux उपयोगकर्ताओं के लिए। root और Docker पहुँच ज़रूरी है। असली किरायेदार को सौंपते समय परीक्षण नहीं हुआ है। ड्राइवर विफल हो सकता है या भुगतान और प्रदर्शन घट सकते हैं। दूसरे क्लॉक टूल साथ न चलाएँ।",
    "read": "सोर्स पढ़ें",
    "save": "pearl_guard.py के रूप में सहेजें",
    "inspect": "कोड जाँचें और पूरे हैश का मिलान करें। मिलान सुरक्षा की गारंटी नहीं है। केवल पढ़ने वाली जाँच चलाएँ। CHECK न दिखे तो रुकें।",
    "try": "सभी GPU खाली हों और आधिकारिक Pearl चल रहा हो तभी संदेश पढ़कर YES लिखें। अधिकतम 15 मिनट। कनेक्शन बंद करने से परीक्षण नहीं रुकता।",
    "stop": "अभी रोकें",
    "failure": "क्लॉक बहाल न हो तो नए किराये रोकें और व्यवस्थापक से संपर्क करें। किरायेदार रहते रीबूट न करें।",
    "details": "विवरण",
    "sample": "30 दिन की बचत का उदाहरण",
    "calc": "बचत का अनुमान लगाएँ",
    "before": "पहले (W)",
    "after": "बाद में (W)",
    "hours": "रोज़ खाली घंटे",
    "price": "USD प्रति kWh",
    "note": "एक जैसी खाली अवधि में पूरी मशीन की बिजली मापें। भुगतान घटे तो उसे बचत में से घटाएँ। आय की गारंटी नहीं है।",
    "share": "लिंक कॉपी करें",
    "copied": "कॉपी हो गया",
    "estimate": "30 दिन का अनुमान"
  },
  "ar": {
    "chapters": "الفصول",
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
        "تحقّق من التأجير",
        "افتح Nodes وراجع Status وCount لكل جهاز. إذا كانت أي بطاقة مؤجرة، فاترك إعدادات ذلك الجهاز كما هي."
      ],
      [
        "اعثر على المهمة الافتراضية",
        "افتح Default Jobs وأبقِ الخيار Lium Default Job للحفاظ على أهلية مكافأة الخمول. عند اختيار مهمة خاصة أو Miner Empty Job تفقد هذه الأهلية."
      ],
      [
        "راجع صف البطاقة",
        "افتح Default Job في صف بطاقتك. إذا كان Lium Default Job محددًا فاتركه كذلك. قبل العودة إليه تأكد من إمكانية إيقاف مهمتك."
      ],
      [
        "تحقّق من تشغيل Pearl",
        "انتقل إلى Node Activity وابحث عن Lium PEARL default job وحالة Running. يخفض Lium حد الطاقة لمهمة Pearl ويعيده بعد انتهائها. قد تُسند مهام أخرى."
      ],
      [
        "اعرض الأرباح",
        "افتح Earnings واختر جهازًا واحدًا من Nodes لعزل أرباحه عن أرباح البطاقات الأخرى."
      ],
      [
        "راجع مكافأة الخمول",
        "اختر 7d وقارن Idle pay لكل يوم بتوقيت UTC. مبالغ Pending لم تُسوَّ بعد. إذا غابت مكافأة فافتح اليوم وراجع Incentive history للعقدة."
      ]
    ],
    "guardrail": "تثبيت تردد الذاكرة على 810 MHz تجربة اختيارية قد تؤثر في المستأجرين أو تخفض أداء Pearl لدرجة توقف المكافأة. يستخدم هذا الدليل أدوات الطاقة المدمجة في Lium فقط.",
    "quick": "لا توجد إيجارات؟ راجع هذا الإعداد.",
    "done": "إذا كان محددًا فقد انتهيت.",
    "experiment": "تجريبي",
    "memory": "تثبيت اختياري لتردد الذاكرة",
    "warning": "لخبراء Linux فقط. يتطلب صلاحيات root وDocker. لم يُختبر عند التسليم لمستأجر فعلي. قد يتعطل برنامج التشغيل أو تقل المكافآت أو الأداء. لا تستخدم أدوات ضبط التردد الأخرى معه.",
    "read": "اقرأ المصدر",
    "save": "احفظ باسم pearl_guard.py",
    "inspect": "راجع الكود وقارن قيمة التجزئة كاملة. التطابق لا يضمن السلامة. شغّل فحص القراءة فقط وتوقف إن لم تظهر CHECK.",
    "try": "فقط عندما تكون كل البطاقات غير مؤجرة وتعمل عليها مهمة Pearl الرسمية، اقرأ الرسالة ثم اكتب YES. المدة القصوى 15 دقيقة وقطع الاتصال لا يوقف التجربة.",
    "stop": "إيقاف فوري",
    "failure": "إذا تعذرت استعادة الترددات فأوقف التأجير الجديد مؤقتًا واتصل بالمسؤول. لا تعد التشغيل مع وجود مستأجر.",
    "details": "التفاصيل",
    "sample": "مثال للتوفير في 30 يومًا",
    "calc": "احسب التوفير",
    "before": "قبل (واط)",
    "after": "بعد (واط)",
    "hours": "ساعات الخمول يوميًا",
    "price": "دولار لكل كيلوواط ساعة",
    "note": "قِس استهلاك الجهاز بالكامل خلال فترات خمول متشابهة. اطرح أي نقص في المكافأة من التوفير. الدخل غير مضمون.",
    "share": "نسخ الرابط",
    "copied": "تم النسخ",
    "estimate": "تقديرك لمدة 30 يومًا"
  }
}
