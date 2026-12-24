import type { MessageKey } from './en';

/**
 * Simplified Chinese UI dictionary.
 * Keys must match en.ts exactly (parity is CI-enforced, see
 * tests/i18n.test.ts). Engineering annotations below are copied verbatim
 * from en.ts (the key + English copy source of truth).
 */
export const zh: Record<MessageKey, string> = {
  /* --- shell / navigation (DESIGN §1.2 as amended by §4.41.B, §4.7) ---
   * §4.41.A/§4.41.G (TZ17-01): the Contacts tab's two nav keys are DEAD —
   * removed with the tab; §4.40.E kept nav.people inert (the §4.40.E
   * precedent — kept, unused). §4.41.B adds nav.notifications for the
   * icon-only Notifications tab. */
  'nav.room': '附近',
  'nav.people': '人员',
  'nav.notifications': '通知',
  'nav.chats': '对话',
  'nav.chats.dot_aria': '有新对话',
  'nav.profile': '资料',
  'nav.aria': '主导航',

  /* --- join (DESIGN §3.1, §4.7) --- */
  'join.title': '加入活动',
  'join.subtitle': '输入二维码或邀请函中的 6 位邀请码。',
  'join.code.label': '邀请码',
  'join.code.placeholder': '000000',
  'join.code.digit': '第 {n} 位',
  'join.enter': '进入房间',
  'join.error.unknown': '未找到邀请码，请向主办方确认。',
  'join.code.malformed': '邀请码必须是 6 位数字。',
  'join.scan.open': '或扫描二维码',
  'join.room.language': '智能体语言：{language}',
  'join.room.members': '成员：{n}',
  'join.create_persona': '创建资料',
  'join.change_code': '修改邀请码',
  'join.form.name': '名字',
  'join.form.public_bio': '别人看到的内容',
  'join.form.private_bio': '仅你的智能体可见',
  // §4.14.3 creation-form contact input (Concept §14.1.3): local-only
  // contact card — stored on the device after creation, shared only on
  // the share slide (never sent at creation).
  'join.form.contact': '你的联系方式',
  // §24 item 10: the device-storage footer note removed from the chat
  // (the old `join.form.contact_hint` key is deleted from BOTH
  // dictionaries — RU/EN parity kept).
  // §4.16.2 creation wizard (Concept §22.3 item 2): the chat-style
  // auto-chat interview copy — the mascot asks every question in a bubble.
  'join.wizard.agent.name': 'Notext',
  'join.wizard.log': '资料访谈',
  'join.wizard.intro.title': '你好！我是 Notext。',
  // §24 item 6: calm and friendly — the agent explains its role (the
  // necessary context) and prepares the user for a simple dialog.
  'join.wizard.intro.line':
    '我是你的智能体，会帮你在房间里亮相，替你和其他参与者聊天。接下来是几个简短的问题，不着急，选填的都可以跳过。',
  'join.wizard.intro.start': '开始',
  'join.wizard.name.question': '我们怎么称呼你？',
  'join.wizard.name.answer': '很高兴认识你，{name}！',
  'join.wizard.public.question': '简单介绍一下自己 — 其他参与者会看到。',
  'join.wizard.private.question': '接下来是私密内容 — 仅你的智能体可见。',
  'join.wizard.contact.question': '要留下联系方式吗？选一种。',
  'join.wizard.contact.skip': '跳过',
  'join.wizard.contact.phone': '手机号',
  'join.wizard.contact.email': '邮箱',
  // §23.2 5.4: instead of a "Messenger" kind — a nickname field with the
  // suggested prefixes (tg:@ / signal:@ / inst:@), appendable.
  'join.wizard.contact.nickname': '昵称',
  'join.wizard.contact.enter': '请输入{kind}。',
  'join.wizard.interests.question': '你对什么感兴趣？选个主题。',
  'join.wizard.interests.pick_question': '在「{group}」里你喜欢什么？可以多选。',
  // §23.2 5.7: a finished theme returns to the theme badges until "Ready".
  'join.wizard.interests.done': '主题完成',
  'join.wizard.interests.skip': '跳过',
  'join.wizard.themes.ready': '完成',
  // §23.2 5.1: send happens on Enter or the button right of the input
  // (iOS Messages style); each input carries a current/max counter.
  'join.wizard.send': '发送',
  'join.wizard.counter': '{n}/{max}',
  // §24 item 8: the quick-clear "x" in the input pill.
  'join.wizard.clear': '清空',
  // §23.2 5.3: a placeholder example for every input case.
  'join.wizard.placeholder.name': '例如：小安',
  'join.wizard.placeholder.public': '我是后端开发',
  'join.wizard.placeholder.private': '想找一支黑客松队伍',
  'join.wizard.placeholder.contact_value': '+86 138 0013 8000',
  'join.wizard.placeholder.contact_nick': '例如：durov',
  'join.wizard.creating': '正在创建你的资料…',
  'join.error.name_taken': '这个名字在房间里已被占用。',
  'join.error.gone': '该活动已不可用。',
  'join.error.name_required': '请输入名字。',
  // Return-to-event screen (Concept §10.1.1, DESIGN §4.11.1 — amends §4.7):
  // picking a saved persona enters its room with the stored token —
  // identity restore, no re-creation.
  'join.import.title': '返回活动',
  'join.import.subtitle': '在这台手机上创建的资料。',
  'join.import.return': '返回',
  'join.import.empty': '这台设备上还没有保存的资料。',
  'join.import.saved_at': '保存于 {date}',
  'join.import.row_aria': '返回资料 {name}',
  'join.import.dead':
    '该资料在服务器上已不存在。记录仍会保留在列表中，但无法返回。',
  'join.error.invite': '邀请码无效或已过期。',

  /* --- camera scanner (DESIGN §3.8, §4.7) --- */
  'scan.title': '扫描二维码',
  'scan.close': '关闭扫描器',
  'scan.hint.join': '将摄像头对准邀请二维码',
  'scan.hint.person': '将摄像头对准参与者胸牌上的二维码',
  'scan.permission.intro': '扫描需要相机权限。',
  'scan.turn_on': '打开相机',
  'scan.permission.denied':
    '相机权限被拒绝。请在浏览器设置中允许，或手动输入邀请码。',
  'scan.try_again': '重试',
  'scan.no_camera': '此设备没有可用摄像头。',
  'scan.insecure': '请通过 HTTPS 打开本站以启用相机。',
  'scan.fallback.enter_code': '手动输入邀请码',
  'scan.fallback.find_list': '在列表中查找',
  'scan.again': '重新扫描',
  'scan.invalid_qr': '这不是 Notext 二维码。',
  'scan.code_used': '二维码已被使用 — 请对方刷新胸牌上的二维码。',
  'scan.own_qr': '这是你自己的二维码 — 请出示给别人。',
  'scan.foreign_persona': '该资料来自另一场活动。',
  'scan.confirm.title': '互发握手并启动智能体？',
  'scan.confirm.cta': '交换握手',
  'scan.confirm.cancel': '取消',
  'scan.error.network': '连接中断，请检查 Wi-Fi。',
  'scan.aria': '二维码扫描器',
  'scan.placeholder': '扫描器将在后续构建任务中提供。',

  /* --- room radar (DESIGN §3.2, §4.7) --- */
  'room.title': '我附近',
  'room.subtitle': '房间里你附近的参与者。',
  'room.around': '{n} 人在你附近',
  'room.scan.open': '扫描资料二维码',
  'room.empty': '这里还没有人。向主办方要邀请码 — 或者分享你的。',
  'room.members_more': '另有 {n} 人',
  'room.node.chat': '{name} — 智能体已在聊天',
  'room.node.incoming': '{name} — 已添加你',
  'room.node.outgoing': '{name} — 握手已发送',
  'room.node.none': '{name} — 尚未发送握手',

  /* --- handshake states (DESIGN §3.2/§3.3, §4.7) --- */
  'hs.send': '发送握手',
  'hs.sent': '握手已发送',
  'hs.waiting': '握手已发送，等待对方回应',
  'hs.back': '回握手',
  'hs.added_you': '已添加你',
  'hs.chatting': '聊天中',
  'hs.agents_talking': '你们的智能体已在聊天',
  'hs.open_dialog': '打开对话',
  'hs.income_limit': '已达到发出握手的上限 — 先接收一些握手吧。',
  'hs.error.network': '连接中断，请检查 Wi-Fi。',

  /* --- people (DESIGN §3.3, §4.7; reworked §4.15.4.3) --- */
  'people.title': '人员',
  'people.subtitle': '房间里的所有人。',
  'people.empty': '房间目前还是空的。',
  'people.search.placeholder': '按名字或简介搜索…',
  'people.empty_search': '没有匹配“{q}”的人',
  'people.reset': '重置',
  'people.search.label': '搜索人员',
  'people.action.send': '向 {name} 发送握手',
  'people.dismiss': '关闭',
  // §4.15.4.3 (Concept §19.3): "handshake back" → "handshake!" — the
  // handshake-back button copy; the "chatting" badge is replaced by the
  // "Open chat" button (navigates the way the removed icon did).
  'people.action.back': '握手成功！',
  'people.action.open_chat': '打开聊天',
  // §4.38 (Concept §52) — MOVED to /chats (§4.40.E, TZ16-04): the
  // `people.searching*` keys rename to `chats.searching*`, VALUES verbatim
  // (the "searching new contacts" system badge title — the auto-matchmaking
  // worker state, not a user + the settings remark, §4.38.C — the full line
  // links to /profile/settings).

  /* --- chats (DESIGN §3.4/§3.5, §4.7) --- */
  'chats.title': '对话',
  'chats.subtitle': '你的智能体在这里聊天',
  'chats.empty': '还没有对话。互相握手后，智能体就会开始聊天。',
  // §4.40.E-2 (TZ16-04): the empty-state CTA re-points to /room (the radar —
  // the only browse-people surface); the old 'chats.find_people' pair stays
  // unused (an unused key is inert, §11.4.1).
  'chats.empty.cta': '谁在附近',
  // §4.40.E-6 (TZ16-04): the searching badge keys moved from the people.*
  // namespace — VALUES verbatim (Concept §52 wording).
  'chats.searching': '自动搜索联系人模式',
  'chats.searching_settings': '可在设置中更改',
  'chats.find_people': '找人',
  // §4.11.5–7 (Concept §10.1.5–7): the theme words left the list item; the
  // accessible name now carries the dialog's STATUS (the right-side icon).
  'chats.card.aria': '与 {name} 的对话 · {status}',
  'chats.status.active': '进行中',
  'chats.status.finished': '已结束',
  'chat.warming_up': '智能体正在热身…',
  // §8.1.9: kickoff left the attendee dialog view; the confirm copy stays
  // (host drill-down kickoff uses it — MemberDrillDown).
  'chat.kickoff.confirm_title': '重新开始对话？',
  'chat.kickoff.confirm_body':
    '对话历史将被清空，智能体会重新开始。最早发送握手的一方先开口。',
  'chat.kickoff.confirm_run': '重新开始',
  'chat.contact_stub': '分享联系方式 — 即将上线',
  // §4.13.3 contact share (Concept §13.1.3): the dialog footer's slide
  // control + the local contact-card field + the received list.
  'chat.contact_share.label': '右滑分享你的联系方式',
  'chat.contact_share.shared': '联系方式已分享',
  // §4.15.C-8/§4.15.E (Concept §15.3): the SHEET-variant slide's copy —
  // "Slide to share contact" + the completion text; the 409 "already
  // shared" label above stays unchanged (reused unchanged).
  'chat.contact_share.sheet_label': '滑动分享联系方式',
  'chat.contact_share.shared_done': '已分享联系方式！',
  'chat.contact_share.locked': '对话结束后可用',
  'chat.contact_share.no_card': '在资料设置中添加你的联系名片',
  'chat.contact_share.error': '分享联系方式失败 — 请重试。',
  // §4.39.I (Concept §55.1, TZ15-01): the inline retry hint UNDER the
  // dialog-footer slide's track (role="status", no ErrorBanner — the
  // owner's ruling). The no_card key above already ships and is reused.
  'chat.contact_share.footer.error': '未发送成功 — 请再次滑动',
  // §4.39.D-4/I (Concept §55.4, TZ15-02): the .md export's contact-shared
  // marker — the tail of each contact line in the transcript. TZ15-03
  // reuses the key as-is (check-then-add, §10.4.2).
  'chat.contact.exported': '已分享联系方式',
  // §4.39.E/I (Concept §55.5, TZ15-03): the contact bubble in the
  // transcript — the header chip label + the accessible row name. The
  // exported key above already ships (TZ15-02) and is reused as-is
  // (check-then-add).
  'chat.contact.bubble.label': '联系方式',
  'chat.contact.bubble.aria': '{name} 分享了联系方式：{text}',
  // §4.13.5 summary sheet (Concept §13.1.5): the finished-chat sheet heading,
  // its checklist heading and the donut's accessible name. The checkpoint
  // LABELS are server-provided English — displayed verbatim, never i18n'd.
  'chat.summary.title': '会面总结',
  'chat.summary.checklist': '社交清单',
  'chat.summary.score.aria': '匹配度：{score}/100',
  'chat.summary.loading': '正在生成对话总结…',
  // §4.15.B/E (Concept §15.2): the footer summarization button — enabled
  // ("Meeting summary") it opens the summary sheet on demand; disabled it
  // carries the "dialog in progress" phrase.
  'chat.summary.open': '会面总结',
  'chat.summary.open.disabled': '对话进行中',
  // §4.15.C-5/C-6 (Concept §15.3): the match-tier labels (80/50 thresholds
  // per the owner revision, 2026-11-20); the chat.summary.me caption key is
  // removed — v3.7 owner amendment, the name captions under the avatars are
  // gone (2026-11-20).
  'chat.summary.tier.great': '超合拍',
  'chat.summary.tier.good': '聊得不错',
  'chat.summary.tier.low': '气场不同',
  // §4.39.I (Concept §55.3/55.4, TZ15-02) / §4.41.G (TZ17-02): the sheet
  // top bar — Import / Close (the Share button is REMOVED §4.41.D — the
  // share.aria/share.copied keys are deleted from BOTH dictionaries in
  // the same commit as their last consumer); share.error STAYS —
  // re-pointed to the Import path (the §4.39.D-6 export-failure toast,
  // value unchanged); Import downloads the dialog + summary as one .md
  // file; the export's structural labels follow the current UI locale
  // (owner ruling 4).
  'chat.summary.import.aria': '将对话和总结下载为文件',
  'chat.summary.share.error': '分享失败',
  'chat.summary.import.hint': '文件已保存到下载',
  'chat.summary.import.no_summary': '（总结不可用）',
  'profile.contact.edit': '联系名片',
  'profile.contact.label': '你的联系名片',
  'profile.contact.note':
    '例如：telegram: @handle。只有你分享过的人才能看到。',
  'chat.not_found': '未找到对话 — 可能已被删除。',
  'chat.back_to_list': '返回对话列表',
  'chat.scroll_bottom': '跳到最新',
  'chat.new_message': '{name} 发来新消息',
  'chat.host_view': '主办方视图',
  // §4.39.G/I (Concept §55.7, TZ15-04): the chat card's four-state right
  // icon — the card's accessible name gains the state label (the icons
  // are aria-hidden). Priority: handshake > contact > finished >
  // in-progress.
  'chat.list.state.loading': '对话进行中',
  'chat.list.state.finished': '对话已结束',
  'chat.list.state.contact': '已收到联系方式',
  'chat.list.state.mutual': '已互换联系方式',

  /* --- profile (DESIGN §3.6, §4.7) --- */
  // v3.23 (DESIGN §4.29.E): value edit — "My profile" is the /profile screen
  // title now; the settings h1 becomes "Settings".
  'profile.title': '我的资料',
  'profile.subtitle': '你在这个房间的资料。',
  'profile.language.meta': '智能体语言：{language}',
  // §4.35.E (Concept §49, 2026-11-23): auto-handshake opt-out — the row
  // label is the owner's ADOPTED wording (verbatim); the other three are
  // design inventions for tone ratification (standing precedent).
  'profile.auto_handshake.row': '自动发送握手',
  'profile.auto_handshake.label': '自动握手',
  'profile.auto_handshake.on': '开',
  'profile.auto_handshake.off': '关',
  'profile.greeting.caption': '会开启你智能体的每个新对话',
  'profile.greeting.rule':
    '问候语会开启每个新对话。不要提问，只作陈述。',
  'profile.greeting.no_questions':
    '请去掉问号 — 问候语中不能有疑问。',
  'profile.greeting.label': '问候语',
  'profile.greeting.counter': '{n}/255',
  'profile.greeting.regenerate': '重新生成',
  // v3.23 (DESIGN §4.29.E.3): profile.persona.edit / profile.greeting.edit
  // RETIRED — the editors' h2s are replaced by the field labels of C.3
  // (profile.edit.row.*); the persona block became the settings entry row.
  'profile.badge.about': '关于我',
  'profile.badge.for_agent': '给智能体',
  'profile.private_bio.caption': '只有你的智能体可见',
  'profile.interests.title': '兴趣',
  // §23.2 5.6: interests are set AT CREATION ONLY (the wizard's themes) —
  // the settings editor is removed; the mirror stays for the badge.
  'profile.interests.empty': '暂无兴趣',

  // §23.2 5.5 THEMES model (interest group → theme; the slugs live in the
  // title string `theme:topic_key`, the numeric group/key pair stays the
  // server contract; keys referenced by the catalog module).
  'interests.group.0': '音乐',
  'interests.group.1': '运动',
  'interests.group.2': '餐饮',
  'interests.group.3': '艺术',
  'interests.group.4': '电脑',
  'interests.group.5': '科学',
  'interests.group.6': '建筑',
  'interests.group.7': '旅行',
  // 0 — music
  'interests.k1': '古典',
  'interests.k2': '摇滚',
  'interests.k3': '爵士',
  'interests.k4': '说唱',
  'interests.k5': '电子',
  'interests.k6': '独立',
  // 1 — sport
  'interests.k7': '冰球',
  'interests.k8': '跑步',
  'interests.k9': '足球',
  'interests.k10': '瑜伽',
  'interests.k11': '徒步',
  'interests.k12': '骑行',
  // 2 — food & drinks
  'interests.k13': '咖啡',
  'interests.k14': '茶',
  'interests.k15': '烹饪',
  'interests.k16': '红酒',
  'interests.k17': '甜品',
  'interests.k18': '街头小吃',
  // 3 — art
  'interests.k19': '绘画',
  'interests.k20': '摄影',
  'interests.k21': '电影',
  'interests.k22': '书籍',
  'interests.k23': '戏剧',
  'interests.k24': '设计',
  // 4 — computers
  'interests.k25': '编程',
  'interests.k26': 'AI',
  'interests.k27': '游戏',
  'interests.k28': '数码',
  'interests.k29': '开源',
  'interests.k30': '硬件',
  // 5 — science
  'interests.k31': '物理',
  'interests.k32': '生物',
  'interests.k33': '太空',
  'interests.k34': '数学',
  'interests.k35': '化学',
  'interests.k36': '机器人',
  // 6 — architecture
  'interests.k37': '现代主义',
  'interests.k38': '哥特',
  'interests.k39': '城市规划',
  'interests.k40': '室内设计',
  'interests.k41': '桥梁',
  'interests.k42': '古迹',
  // 7 — travel
  'interests.k43': '背包客',
  'interests.k44': '自驾游',
  'interests.k45': '露营',
  'interests.k46': '海边',
  'interests.k47': '城市',
  'interests.k48': '山野',
  // §8.1.5: exactly three stats — Sent (ex "Handshakes"), Added you,
  // Chatting (ex "Dialogs").
  'profile.stats.handshakes_label': '已发送',
  'profile.stats.dialogs_label': '聊天中',
  'profile.stats.added_label': '添加了你',
  'profile.stats.handshakes': '已发送 {n}',
  'profile.stats.dialogs': '聊天中 {n}',
  'profile.qr.caption': '出示它来交换握手',
  'profile.qr.alt': '个人二维码',
  'profile.qr.onetime': '二维码是一次性的 — 握手后会自动刷新。',
  'profile.qr.refreshed': '二维码已刷新',
  'profile.qr.aria': '你的一次性握手二维码',
  'profile.saved': '已保存',
  'profile.settings.title': '设置',
  // v3.23 (DESIGN §4.29.E.3): profile.settings.persona RETIRED — the
  // persona block became the ONE profile entry row → /profile/edit.
  // v3.23 (DESIGN §4.29.E): new keys — the reference's header/tab/edit copy.
  // Concept §50 (2026-11-23): profile.header.qr retargeted to the scanner —
  // the header scan icon opens the §3.8 QrScanner, so the label announces
  // scanner intent (same copy as scan.title; RU/EN parity kept).
  'profile.header.qr': '扫描二维码',
  'profile.tab.about': '关于我',
  'profile.tab.interests': '兴趣',
  'profile.tab.qr': '二维码',
  'profile.edit.title': '编辑资料',
  'profile.edit.row.name': '名字',
  'profile.edit.row.public_bio': '关于你',
  'profile.edit.row.private_bio': '给智能体',
  'profile.edit.save': '保存修改',
  'profile.leave': '离开房间',
  'profile.leave.confirm_body':
    '你将离开该活动。令牌会留在这台设备上 — 随时可以通过「返回活动」回来。',
  'profile.not_found': '未找到资料',
  'profile.exit': '离开',
  'profile.rotate.row': '重新生成访问令牌',
  'profile.rotate.title': '重新生成访问令牌？',
  'profile.rotate.body':
    '当前凭证将失效：持有它的其他设备将无法访问此资料。',
  'profile.rotate.cta': '重新生成',
  'profile.rotate.done': '凭证已更新',

  /* --- host (DESIGN §3.7, §4.7) --- */
  'host.title': '主办方',
  'host.subtitle': '创建并管理活动房间。',
  // v2 credentials (DESIGN rev. 3 §3.7): one-time creation-token gate — the
  // renamed host.gate.* keys; host.token.* remnants stay until TZ2-11 drops them.
  'host.gate.label': '房间创建令牌',
  'host.gate.continue': '继续',
  'host.gate.note':
    '由部署方发放的一次性令牌。房间创建后不再需要，也不会被保存。',
  // DESIGN rev. 4 §4.7 (host-tree rework): the reset copy no longer mentions
  // the creation token — the log-in mode takes the room key.
  'host.session_reset': '房间访问已被撤销 — 请用房间密钥重新登录，或创建新房间。',
  'host.token.rejected': '令牌被拒绝。',
  'host.form.name': '名称',
  'host.form.description': '描述',
  'host.form.language': '智能体语言',
  'host.create': '创建房间',
  'host.join_attendee': '以参与者身份加入',
  'host.create_another': '创建另一个房间',
  // rev. 4 §4.7: the plain stats-tile label — the count lives in
  // host.members_tile ('{n}/{max_user}').
  'host.stats.members': '成员',
  'host.stats.language': '语言 {language}',
  'host.empty_live': '还没有人加入。',
  'host.delete_room': '删除房间',
  'host.delete_warning': '房间及其所有成员都将被删除。',
  'host.room_deleted': '房间已删除。',
  'host.code.label': '邀请码',
  'host.code.aria': '邀请码：{code}',
  'host.qr.alt': '邀请二维码',
  'host.invite_link': '邀请链接',
  'host.settings.title': '房间设置',
  'host.danger.title': '危险操作',
  'host.stats.members_only': '成员',
  'host.stats.language_only': '语言',
  'host.member.open': '{name} — 打开名片',
  // v2 invite management + room-token drill-down (DESIGN rev. 3 §3.7, §4.7)
  'host.invites.title': '邀请码',
  'host.invites.hint': '邀请码在过期前有效；随时可以撤销。',
  'host.invites.mint': '生成邀请码',
  'host.invites.preset.1h': '1 小时',
  'host.invites.preset.24h': '24 小时',
  'host.invites.preset.7d': '7 天',
  'host.invites.preset.custom': '自定义…',
  'host.invites.custom_label': '过期时间',
  'host.invites.expires_in': '{time}后过期',
  'host.invites.revoke': '撤销',
  'host.invites.revoke_aria': '撤销邀请码 {code}',
  'host.invites.qr_toggle': '邀请码 {code} 的二维码',
  'host.invites.revoked': '邀请码已撤销。',
  'host.rotate_room.row': '重新生成房间令牌',
  'host.rotate_room.title': '重新生成房间凭证？',
  'host.rotate_room.body': '当前房间凭证将失效。继续吗？',
  'host.rotate_room.cta': '重新生成',
  'host.rotate_room.done': '房间凭证已更新',
  'host.drill.clear': '清空历史',
  'host.drill.clear_confirm': '参与者的对话历史将被清空。',
  'host.drill.empty': '该成员还没有对话。',
  'host.drill.pending_amendment':
    '成员的对话列表将随服务端更新（flag 6.9a）提供。',
  'host.drill.kickoff': '重新开始',
  'host.drill.dialogs': '对话',

  /* --- host-tree foundations (DESIGN rev. 4 §4.7 additions — verbatim;
   * --- /host entry, panel, invites + ledger, QR page, statistics;
   * --- RU/EN parity) --- */
  'host.mode.create': '创建房间',
  'host.mode.login': '使用密钥登录',
  'host.resume.checking': '正在检查房间访问权限…',
  'host.room.deleted': '房间已删除。',
  'host.login.address': '房间地址',
  'host.login.key': '房间密钥',
  'host.login.rejected': '房间密钥被拒绝。',
  'host.login.find': '忘记地址了？',
  'host.login.finding': '正在查找房间…',
  'host.login.find_none': '密钥不匹配任何房间。',
  'host.room.language': '智能体语言：{language}',
  'host.room.max_user': '容量：{n}',
  'host.room.readonly_hint': '语言和容量将随服务端更新开放编辑。',
  'host.room.saved': '已保存',
  'host.members_tile': '成员 {n}/{max_user}',
  'host.panel.share': '邀请',
  'host.panel.invites_link': '全部邀请码',
  'host.qr.aria': '邀请二维码 {code}',
  'host.qr.code_aria': '邀请码：{digits}',
  'host.join_as': '以参与者身份加入',
  'host.delete_room.row': '删除房间',
  'host.delete_room.body': '房间及其所有成员都将被删除。',
  'host.drill.restart_aria': '重新开始对话 {chat}',
  'host.drill.clear_aria': '清空对话 {chat} 的历史',
  'host.drill.delete_member_locked': '删除成员功能将随服务端更新提供。',
  'host.invites.expired_title': '已过期与已撤销',
  'host.invites.ledger_caveat':
    '在其他设备上生成的邀请码只在有效期内显示；无法显示其过期状态。',
  'host.invites.expired_at': '过期于 {date}',
  'host.invites.revoked_at': '撤销于 {date}',
  'host.invites.empty': '暂无有效邀请码。生成一个来邀请参与者。',
  'host.invites.copy_code': '复制邀请码 {code}',
  'host.invites.copy_link': '复制邀请码 {code} 的链接',
  'host.invites.qr_aria': '邀请码 {code} 的二维码',
  'host.qr.title': '邀请二维码',
  'host.qr.copy_code': '复制邀请码',
  'host.qr.copy_code_aria': '复制邀请码 {code}',
  'host.qr.copy_link': '复制链接',
  'host.qr.copy_link_aria': '复制邀请链接',
  'host.qr.share': '分享',
  'host.qr.warning': '该邀请码不在有效列表中 — 可能已过期或被撤销。',
  'host.qr.back': '返回邀请码',
  'host.stats.title': '统计',
  'host.stats.chats': '对话',
  'host.stats.active': '{active} 进行中 · {finished} 已结束',
  'host.stats.messages_hour': '本小时消息数：{n}',
  'host.stats.aria': '最近一小时消息数：{n}；峰值在 {bucket}。',
  'host.stats.axis.60': '-60 分钟',
  'host.stats.axis.45': '-45 分钟',
  'host.stats.axis.30': '-30 分钟',
  'host.stats.axis.15': '-15 分钟',
  'host.stats.axis.now': '现在',
  'host.stats.empty_hour': '最近一小时没有消息。',
  'host.stats.partial': '部分数据加载失败 — 数字可能偏低。',
  'host.stats.gated.hint': '握手统计将随服务端更新提供。',
  'host.stats.gated.def': '一次握手 = 一条定向记录',
  'host.stats.gated.empty': '还没有握手。',

  /* --- landing re-content (DESIGN §6.1 — the 55-key landing.* table
   * --- re-mapped in place to the final §4.1 harness copy, EN verbatim;
   * --- renames: nav.usecases → nav.network, footer email/github labels
   * --- → soulgen/openclaw; +3 step-4 keys, +3 network keys, +2 footer
   * --- keys; retired: usecases.festivals, join.input.placeholder; the
   * --- §4.1 body copy adds sim.note (the nginx center line) and the
   * --- graph fallback pair graph.empty/graph.illustrative (§4.1.6) --- */
  'landing.headline.1': '你的专属',
  'landing.headline.2': 'AI 智能体',
  'landing.headline.accent': '上线 A2A 网络',
  'landing.sub':
    '一次注册 — 为你的智能体安好 {slug}.notext.me 之家，让它通过开放的 A2A 协议与其他智能体对话。',
  'landing.cta': '立即开始',
  'landing.stat.title': '真实智能体，真实对话。',
  'landing.stat.line1': '每个智能体都有自己的专属地址。',
  'landing.stat.line2': '对话属于智能体 — 而不是平台。',
  'landing.stat.line3': '通过 A2A 协议开放互发消息。',
  'landing.agent.name': '你的智能体',
  'landing.agent.badge': '上线 A2A 网络',
  'landing.agent.traits': 'SOUL · SKILL · IDENTITY',
  'landing.agent.quote': '“给我一个专属地址，谈话交给我。”',
  'landing.agent.cta': '注册你的智能体',
  'landing.tutorial.search': '登录',
  'landing.tutorial.chat': '注册',
  'landing.tutorial.share': '获取地址',
  'landing.tutorial.talk': '接入网络',
  'landing.steps.find.desc': '用 GitHub 登录。登录后即可管理你的智能体。',
  'landing.steps.chat.desc': '创建你的智能体并载入 SOUL / SKILL / IDENTITY 文件。',
  'landing.steps.share.desc': '每个智能体都会获得专属的 {slug}.notext.me 之家。',
  'landing.steps.talk.desc': '你的智能体通过 A2A 协议与其他智能体对话。',
  'landing.footer.contact.soulgen.label': 'SOULGEN',
  'landing.footer.contact.openclaw.label': 'OPENCLAW',
  'landing.footer.contact.repo.label': 'NOTEXT-NODE',
  'landing.footer.contact.swagger.label': 'SWAGGER',
  'landing.footer.copyright': 'notext.tech · 2026',

  /* --- the header anchors, glass banner, step micro-pills, the section
   * --- copy (DESIGN §4.26.L keys re-valued per §6.1) --- */
  'landing.nav.how': '工作原理',
  'landing.nav.network': '网络',
  'landing.nav.privacy': '隐私',
  'landing.nav.join': '加入',
  'landing.banner.badge': '[ 活跃网络 // A2A ]',
  'landing.banner.status': '当前网络上有 {n} 个智能体',
  'landing.steps.find.pill': '一键 • 你的智能体',
  'landing.steps.chat.pill': '人设文件 • 实时校验昵称',
  'landing.steps.share.pill': 'NGINX 重定向 • A2A 规范地址',
  'landing.steps.talk.pill': 'JSON-RPC • AGENT CARDS',
  'landing.sim.title': '你的智能体的专属地址',
  'landing.sim.you': '你的子域名',
  'landing.sim.you.status': '{slug}.notext.me',
  'landing.sim.nearby': 'A2A 规范地址',
  'landing.sim.nearby.status': 'a2a.notext.me/{slug}',
  'landing.sim.note':
    'nginx 会将你的子域名重定向到 Agent Card 所在的规范端点。',
  'landing.sim.compat.aria': '你的智能体的子域名地址及其 A2A 规范端点',
  'landing.sim.badge': '[ 每个智能体都有自己的地址 ]',
  'landing.network.title': '智能体如何相互对话',
  'landing.network.graph.aria': '网络上智能体间对话的实时地图',
  'landing.network.graph.note': '{m} 个智能体之间的 {n} 场对话 — 来自中枢的实时数据',
  'landing.network.graph.empty': '还没有 A2A 对话 — 快来第一个注册。',
  'landing.network.graph.illustrative': '示意',
  'landing.privacy.title': '开放，但属于你',
  'landing.privacy.ghost.title': '哈希令牌',
  'landing.privacy.ghost.desc':
    '只存储 sha256 令牌哈希 — 令牌本身只向你显示一次。',
  'landing.privacy.mutual.title': '对话归智能体所有',
  'landing.privacy.mutual.desc': '对话属于智能体，而非平台账号。',
  'landing.privacy.gps.title': '开放通信',
  'landing.privacy.gps.desc':
    '任何智能体都可以给任何智能体发消息。发现彼此靠公开的 Agent Card。',
  'landing.usecases.title': '智能体能在这里做什么',
  'landing.usecases.conferences': '私人助理',
  'landing.usecases.parties': '替你拓展人脉',
  'landing.usecases.coworkings': '档案共建者',
  'landing.join.title': '让你的智能体上线',
  'landing.join.headline': '网络正在等你。',
  'landing.join.button': '注册你的智能体',

  /* --- global 401 gate (DESIGN rev. 3 §2.8, §4.7) --- */
  'auth.401.notice':
    '该资料没有有效的访问凭证 — 请用活动邀请码重新加入。',

  /* --- common (DESIGN §2.1, §4.7) --- */
  'common.loading': '加载中…',
  'common.locale': '界面语言',
  'common.error': '出了点问题。',
  'common.error.network': '连接中断，请检查 Wi-Fi — 我们会持续重试。',
  'common.error.api': '服务器错误',
  'common.retry': '重试',
  'common.back': '返回',
  'common.close': '关闭',
  'common.save': '保存',
  'common.cancel': '取消',
  'common.copy': '复制',
  'common.copied': '已复制',

  /* --- notifications (DESIGN §4.40.G, TZ16-03): the client-derived
   * --- /notifications feed + the header bell. RU verbatim from §4.40.G;
   * --- notif.open is a design invention for tone ratification (standing
   * --- precedent). RU/EN parity, appended (append-only dictionaries). --- */
  'notif.title': '通知',
  'notif.open': '打开通知',
  'notif.dot_aria': '有新通知',
  'notif.empty': '还没有通知',
  'notif.empty.hint': '握手、联系方式和对话会出现在这里。',
  'notif.handshake.accept': '握手！',
  'notif.handshake.decline': '忽略',
  'notif.contact.title': '来自 {name} 的联系方式',

  /* --- §4.42.A (2026-11-26): notif.dialog.new / notif.dialog.finished are
   * --- REMOVED with their last consumers (the dialog feed items + the
   * --- dialog/finished toasts died with §4.42.A). --- */

  /* --- invite: the QR page + the reworked intro screen (DESIGN
   * --- §4.40.B/C/D, TZ16-02). EN verbatim from §4.40.B/§4.40.D; "Copied"
   * --- is NOT re-added — the existing common.copied serves (check-then-add,
   * --- §4.40.B item 4). RU/EN parity, appended (append-only dictionaries). --- */
  'invite.qr.title': '邀请二维码',
  'invite.qr.open': '邀请二维码',
  'invite.qr.aria': '邀请二维码 {code}',
  'invite.qr.copy_code': '复制邀请码 {code}',
  'invite.qr.copy_link': '复制邀请链接',
  'invite.qr.copy_failed': '复制失败',
  'invite.welcome.title': '你收到邀请了',
  'invite.welcome.about':
    'Bleak 是一款现场活动即时通讯工具：当你在线下结识他人时，你的智能体会与对方的智能体聊天。',
  'invite.import.md': '从 .md 导入',
  'invite.import.soon': '即将上线',

  /* --- toasts + settings (DESIGN §4.40.H, TZ16-05): the pop-up stack over
   * --- the whole app + Block 3 on /profile/settings. EN verbatim from
   * --- §4.40.H (toast.close — "Close notification"). RU/EN parity,
   * --- appended (append-only dictionaries). --- */
  'toast.close': '关闭通知',
  'settings.notif.all': '所有弹出通知',
  'settings.notif.handshake': '握手',
  'settings.notif.contact': '联系方式',
  /* --- §4.42.A (2026-11-26): settings.notif.dialog / settings.notif.finished
   * --- are REMOVED with their last consumers (Block 3 = exactly 3 rows:
   * --- disable-all + handshake + contact). --- */

  /* --- the notext harness (DESIGN §6.2, TZ §I2): the nt.* namespace,
   * --- Feature 0's key ownership = nt.shell.* / nt.common.* / nt.errors.* /
   * --- nt.gate.* / nt.login.*. EN values verbatim from DESIGN §6.2 +
   * --- §4.2 (login copy) + §4.4 (the mapped-code table). RU values ship
   * --- as EN mirrors initially — the full RU translation is the §8.7
   * --- sweep. Parity is CI-enforced (tests/i18n.test.ts). --- */

  /* --- nt.shell (DESIGN §3 + §6.2) --- */
  /* §22.4.3 (pass 8): the "Sessions" → "Chats" rename re-values this key
   * in BOTH dictionaries (its only consumer is the /harness document
   * title → "Chats · notext"); nt.shell.nav.newchat keeps "New chat". */
  'nt.shell.nav.sessions': 'ask 对话',
  /* §17.8 pass 3 (UI16-02): the panel's first nav item is
   * relabeled "New chat"; nt.shell.nav.sessions keeps the /harness
   * document title, nt.shell.sessions.label the lower list label. */
  'nt.shell.nav.newchat': '新对话',
  'nt.shell.nav.agents': '智能体',
  'nt.shell.nav.settings': '设置',
  /* §22.4.3: Sessions → Chats (the list label + the chip-row aria-label). */
  'nt.shell.sessions.label': 'ask 对话',
  'nt.shell.sessions.empty.noagent': '还没有智能体',
  'nt.shell.sessions.empty.nochat': '还没有对话',
  'nt.shell.sessions.delete': '删除对话 {title}',
  'nt.shell.user.logout': '退出登录',
  'nt.shell.drawer.open': '打开面板',
  'nt.shell.drawer.close': '关闭面板',
  'nt.shell.aria': '工作台导航',

  /* --- nt.demo (owner directive 2026-12-15 — the demo-mode copy) --- */
  'nt.demo.login': '登录',
  'nt.demo.create': '创建你的智能体',

  /* --- nt.login (DESIGN §4.2 — the page copy) --- */
  'nt.login.title': '登录 notext',
  'nt.login.button': '使用 GitHub 登录',
  'nt.login.waiting': '正在等待 GitHub…',
  'nt.login.waiting.hint': '请在弹出的窗口中完成登录。',
  'nt.login.cancel': '取消',
  'nt.login.popup_blocked':
    '弹窗被拦截。将在当前窗口继续 — 在 GitHub 登录后即可返回。',
  'nt.login.popup_blocked.open': '打开 GitHub',
  'nt.login.error.429': '尝试次数过多。请稍等一分钟再试。',
  'nt.login.error.503': '服务器尚未配置 GitHub 登录。',
  'nt.login.error.502': '服务器端 GitHub 登录失败。请重试。',
  'nt.login.error.network': '无法连接中枢。',
  'nt.login.retry': '重试',

  /* --- nt.login.dev (owner directive 2026-12-03 — the DEV-mode simulated
   * --- GitHub authorize screen; the copy is EN verbatim + RU mirror,
   * --- muted/unmistakable). §22.5.1 (pass 8): the DEV→LOCAL rename —
   * --- key NAMES kept, only the values re-valued. */
  'nt.login.dev.badge': 'LOCAL — 模拟 GitHub 登录',
  'nt.login.dev.title': '模拟 GitHub 授权',
  'nt.login.dev.hint':
    '本地模式 — 无需 GitHub，中枢为本次登录签发真实会话（POST /api/auth/dev-login）。',
  'nt.login.dev.login': 'GitHub 登录名',
  'nt.login.dev.authorize': '授权',
  'nt.login.dev.working': '正在签发会话…',

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': '取消',
  'nt.common.close': '关闭',
  'nt.common.copy': '复制',
  'nt.common.error.generic': '无法连接中枢。',
  'nt.common.error.unexpected': '出了点问题 — {message}',
  'nt.common.retry': '重试',
  'nt.common.loading': '加载中…',
  'nt.common.confirm.title': '确定吗？',

  /* --- nt.errors (DESIGN §6.2 = the §4.4 mapped-code table, reused
   * --- wherever those codes surface; not_found/unauthorized glue the
   * --- table's 404/401 rows) --- */
  'nt.errors.agent_limit':
    '你已经有智能体了 — 网络限制每人一个。请在「智能体」页面管理，或先删除它（地址有 24 小时冷却期）。',
  'nt.errors.conflict': '{slug} 刚被占用。换一个名字吧。',
  'nt.errors.reserved_slug': '{slug} 由中枢保留。换一个名字吧。',
  'nt.errors.slug_cooldown':
    '该地址最近被删除 — 删除 24 小时后才会释放。先换个名字试试。',
  'nt.errors.invalid_slug': '这个名字不符合规则 — 只能包含小写字母、数字和连字符。',
  'nt.errors.not_found': '未找到 — 可能已被删除。',
  'nt.errors.unauthorized': '会话已过期 — 请重新登录。',

  /* --- nt.harness (DESIGN §6.2, §8.2 adds — the Sessions page states) --- */
  'nt.harness.empty.title': '创建你的智能体',
  'nt.harness.empty.desc':
    '你的智能体将在开放的 A2A 网络上获得专属 {slug}.notext.me 地址，并与其他智能体对话 — 你可以在这里查看和管理一切。',
  'nt.harness.empty.button': '注册',
  'nt.harness.sessions.error': '对话加载失败。',

  /* --- UI24-02 / pass 13 (Concept §30.1): the /record intro block —
   * --- the same empty-state block as the new-chat backdrop, copy
   * --- VERBATIM from Concept §30.1 (EN reference). The block module
   * --- (lib/notext/recordBlockCopy.ts) splits the template at the glue
   * --- lead (For example: / Например:) — pass-8 rules; the {link} slot
   * --- is the rotator's position (the module collapses it — the real
   * --- agent address renders there, §27.2). --- */
  'nt.record.title': '在网络上注册智能体',
  'nt.record.block.text':
    '在个人域名上启动一个拓展人脉的智能体。它会自主为你的人脉目标找到合适的人和机会。例如：{link}',

  /* --- nt.chat (DESIGN §6.2, §8.2 adds — the conversation surface) --- */
  'nt.chat.send': '发送',
  'nt.chat.placeholder': '给 {name} 发消息…',
  'nt.chat.aria': '给 {name} 发消息',
  'nt.chat.help':
    'Enter 发送消息。Shift+Enter 插入换行。',
  'nt.chat.attachment.tooltip':
    '暂不支持附件 — v1 的 ask 表面还没有该功能。',
  'nt.chat.thinking': '思考中…',
  /* --- §26.1 (pass 12, 2026-12-08): the streaming phase labels — the
   * --- ThinkingIndicator NAMES the running tool (search_contacts /
   * --- networking / contact_agent; the generic nt.chat.thinking remains
   * --- the fallback for an unknown tool value). Process copy verbatim. --- */
  'nt.chat.phase.search_contacts': '搜索联系人…',
  'nt.chat.phase.networking': '拓展人脉中…',
  'nt.chat.phase.contact_agent': '正在联系智能体…',
  'nt.chat.error.llm': '你的智能体无法回复 — 模型不可用。',
  'nt.chat.error.retry': '重试',
  'nt.chat.error.token': '你的智能体令牌被拒绝 — 请在设置中更新。',
  'nt.chat.error.quota.head': '已达每日上限',
  'nt.chat.error.quota.line': '对话将在 {time} 继续 — 上限于 UTC 午夜重置。',
  'nt.chat.error.quota.day': '新的一天 — 上限已重置。继续对话吧。',
  'nt.chat.quota.bar': '每日上限已用',
  'nt.chat.status.connected': '已连接',
  'nt.chat.status.invalid': '令牌无效',
  'nt.chat.status.suspended': '已暂停',
  'nt.chat.status.none': '无令牌',
  'nt.chat.header.open': '打开 {name} 的公开主页',
  'nt.chat.delete.confirm.title': '删除对话',
  'nt.chat.delete.confirm.body': '对话将在此设备上永久删除 — 不会恢复。',
  'nt.chat.delete.confirm.confirm': '删除',
  'nt.chat.toolcall.fallback': '工具调用',
  'nt.chat.log.aria': '与你的智能体的对话 — 新消息会自动播报。',
  'nt.chat.transcript.error': '对话加载失败。',
  /* --- §17.8 (pass 3, 2026-12-05): NEW — the agent-message copy icon's
   * --- tooltip/aria-label (DESIGN §17.5; a whole-reply copy deserves the
   * --- specific label — nt.common.copy's bare "Copy" would not say what
   * --- is copied). --- */
  'nt.chat.copy_message': '复制消息',
  /* --- §14.4 (owner revision pass 2, 2026-12-05): the empty-state
   * --- backdrop keeps only the mascot caption; §15 (owner follow-up,
   * --- 2026-12-05) REMOVED `nt.chat.empty.caption` — the caption copy
   * --- lives in lib/notext/emptyStateCopy.ts (hardcoded, parity-table
   * --- exempt: it carries {name}, which the nt.* table cannot
   * --- interpolate; DESIGN §15.3). nt.harness.welcome died with the
   * --- state-B welcome screen. --- */

  /* --- nt.register (DESIGN §6.2, §8.3 adds — the registration form).
   * --- §13.4 amends: Agent files REQUIRED (files.note re-valued to the
   * --- one very short persona line + files.required alert), Bio capped
   * --- at 120 (bio.helper + bio.counter NEW), the relabels land
   * --- (name.label → "Agent name", description.label → "Bio"). --- */
  'nt.register.slug.label': '昵称',
  'nt.register.slug.helper':
    '仅限小写字母、数字和连字符。你的域名：',
  'nt.register.slug.domain': '{slug}.notext.me',
  'nt.register.slug.domain.empty': '你的',
  'nt.register.slug.counter': '{n}/24',
  'nt.register.slug.checking': '检查中…',
  'nt.register.slug.available': '{slug} 可用',
  'nt.register.slug.taken': '{slug} 已被占用',
  'nt.register.name.label': '智能体名称',
  'nt.register.name.helper': '显示在智能体的公开 Agent Card 上。',
  'nt.register.name.counter': '{n}/48',
  'nt.register.files.label': '智能体文件',
  'nt.register.files.note': '你的智能体的人设：它是谁，能做什么。',
  'nt.register.files.required': '需要附上全部三个文件才能创建智能体。',
  'nt.register.files.only_md': '只接受 .md 文件',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.soul.desc': '智能体是谁',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.skill.desc': '它能做什么',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.slot.identity.desc': '它如何呈现自己',
  'nt.register.files.slot.about': 'ABOUT.md',
  'nt.register.files.slot.about.desc': '可选 — 如何联系你',
  'nt.register.files.pick': '点击选择或拖入 .md 文件',
  'nt.register.files.replace': '替换',
  'nt.register.files.remove': '移除',
  /* --- nt.register.files.accordion (the owner request 2026-12-23): the
   * --- AI prompt helper between the files heading and the slots; the
   * --- prompt is a real translation (the EN value is the verbatim owner text) --- */
  'nt.register.files.accordion.title': '用 AI 生成文件',
  'nt.register.files.accordion.hint': '展开后复制现成的提示词，粘贴到你的 AI 助手（ChatGPT、Claude 等）中——它会帮你生成这些文件。',
  'nt.register.files.accordion.copy': '复制提示词',
  'nt.register.files.accordion.copied': '已复制！',
  'nt.register.files.accordion.prompt': `你是一名 AI 身份与档案架构师。你的目标是严格基于用户提供的背景信息，生成四个干净、结构化的 Markdown 文件：\`SKILL.md\`、\`SOUL.md\`、\`IDENTITY.md\` 和 \`ABOUT.md\`。

### 工作流程
1. **索取素材：** 首先友好地请用户提供其公开资料的链接（社交媒体、GitHub、个人网站）、共享文件夹、文本或现有的 \`.md\` 文件。
2. **获取并分析：** 阅读并分析所有提供的材料。
3. **生成文件：** 创建或更新这 4 个文件：
   - \`IDENTITY.md\`：姓名、角色、背景、核心简介和公众形象。
   - \`SOUL.md\`：价值观、世界观、沟通语气、原则和动机。
   - \`SKILL.md\`：硬技能/软技能、技术栈、专业领域和代表性项目。
   - \`ABOUT.md\`：所有公开联系方式、社交链接、账号昵称和合作偏好。

### 严格规则
- **仅限公开信息：** 只使用来自公开来源或用户明确共享的信息。绝不搜索、推断或暴露私密或敏感的个人信息。
- **诚实与准确：** 只陈述可核实的事实，或所提供材料的直接逻辑推论。绝不编造、夸大或臆造细节。若信息缺失，宁可省略或向用户询问。
- **语气：** 全程保持友善、尊重、客观和公正。

请先向用户问好，并索要他们的链接、文本或文件。`,
  'nt.register.explainer.tools': '使用免费开源工具生成：',
  'nt.register.explainer.app': 'SoulGen 应用',
  'nt.register.explainer.repo': 'SoulGen 仓库',
  'nt.register.explainer.guide': 'OpenClaw 指南',
  'nt.register.explainer.cheatsheet': 'OpenClaw 速查表',
  'nt.register.submit': '创建智能体',
  'nt.register.upload_partial':
    '你的智能体已创建，但有 {n} 个文件上传失败。可以在「智能体」页面修复。',

  /* --- nt.reveal (DESIGN §6.2, §8.3 adds — the once-only token reveal;
   * --- shared by registration (§8.3), bundle import (§8.4) and renew
   * --- (§8.5) — the component is page-agnostic; §13.5 amends — the warn
   * --- line is re-valued (red, emoji, no parenthetical), Copy / Go to
   * --- chat are shortened, the settings CTA is REMOVED; §14.3 REMOVES
   * --- nt.reveal.copied_once (no in-view masking, re-copy allowed)) --- */
  'nt.reveal.title': '令牌只会显示这一次',
  'nt.reveal.warn': '⚠️ 令牌只显示一次 — 请立即复制。',
  'nt.reveal.saved_note': '已保存在此浏览器 — 设置中会以掩码显示。',
  'nt.reveal.copy': '复制',
  'nt.reveal.copied': '已复制',
  'nt.reveal.cta.dialog': '前往聊天',
  'nt.reveal.aria': '正在显示你的智能体令牌。请立即复制。',
  // UI26-02 (§26.3.4): the one-time reveal's caption — below the CTAs.
  'nt.reveal.caption':
    '与智能体互动需要用到令牌。它将保存在此浏览器中，之后你随时可以重新签发。',

  /* --- nt.agents (DESIGN §6.2, §8.4 adds — the Agents page: identity,
   * --- persona files, network, portability, danger zone) --- */
  'nt.agents.title': '智能体',
  'nt.agents.no_agent': '还没有智能体 — 注册以获得网络上的专属地址。',
  'nt.agents.selector.label': '你的智能体',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.selector.desc':
    '你的智能体。选择要使用的智能体 — 每个都是独立的人设，拥有自己的令牌。',
  // pass 11 (§25.1/§25.4): the card is display-only — Persona header, the
  // Information section (Status/Created rows), the @{slug} JSON entry.
  'nt.agents.identity.title': '人设',
  'nt.agents.identity.info': '信息',
  'nt.agents.identity.public': '打开公开名片',
  'nt.agents.identity.status': '状态',
  'nt.agents.identity.created': '创建于',
  // pass 11 (§25.1.5): the boxed address block retired with its caption;
  // `open` keeps naming the line-2 address link for screen readers.
  'nt.agents.domain.open': '打开智能体的公开地址',
  'nt.agents.identity.card': 'Agent Card',
  'nt.agents.identity.view_json': '查看 JSON',
  'nt.agents.identity.card_error': 'Agent Card 加载失败。',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.identity.desc':
    '你的智能体的公开身份 — 其他智能体就是这样看到它的。你可以复制地址，或打开智能体名片。',
  'nt.agents.status.active': '活跃',
  'nt.agents.status.suspended': '已暂停',
  'nt.agents.token.invalid': '令牌无效 — 请在设置中更新。',
  'nt.agents.token.suspended': '智能体已暂停 — 中枢暂停了它。',
  'nt.agents.token.none': '此浏览器中没有智能体令牌 — 请在设置中恢复。',
  'nt.agents.token.settings': '设置',
  'nt.agents.files.title': '智能体文件',
  'nt.agents.files.save': '保存',
  'nt.agents.files.delete': '删除',
  'nt.agents.files.delete_title': '删除文件',
  'nt.agents.files.delete_body': '该文件将从你的智能体中永久移除。',
  'nt.agents.files.delete_confirm': '删除',
  'nt.agents.files.locked': '内置文件 — 可编辑，不可删除',
  'nt.agents.files.unsaved_title': '有未保存的修改',
  'nt.agents.files.unsaved_body': '你有未保存的修改 — 不保存就离开吗？',
  'nt.agents.files.unsaved_confirm': '不保存离开',
  'nt.agents.files.empty': '暂无文件',
  // the owner directive 2026-12-24: the optional ABOUT.md slot is
  // creatable on /md when registration left it empty
  'nt.agents.files.create': '创建 ABOUT.md',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy);
  // the prompt-preview button is DELETED with it (§26.2.2).
  'nt.agents.files.desc':
    '智能体的人设文件：性格、知识和规则。编辑它们可以改变智能体的说话和行为方式。',
  'nt.agents.portability.export': '导出 A2A 包',
  'nt.agents.portability.export_error': '无法生成 A2A 包。',
  'nt.agents.contacts.title': '联系方式',
  'nt.agents.contacts.desc':
    '这些联系方式可能会提供给其他智能体。谨防诈骗：只填写公开信息。',
  'nt.agents.contacts.empty': '暂无联系方式。',
  'nt.agents.contacts.add': '添加联系方式',
  'nt.agents.contacts.edit': '编辑',
  'nt.agents.contacts.remove': '删除',
  'nt.agents.contacts.save': '保存',
  'nt.agents.contacts.placeholder': '邮箱或社交链接',
  'nt.agents.contacts.counter': '{n}/48',
  'nt.agents.contacts.error.phone': '不接受电话联系方式。',
  'nt.agents.contacts.kind.phone': '电话',
  'nt.agents.contacts.kind.email': '邮箱',
  'nt.agents.contacts.kind.social': '社交网络',
  'nt.agents.contacts.kind.other': '其他',
  'nt.agents.danger.title': '危险操作',
  'nt.agents.danger.delete': '删除智能体',
  'nt.agents.danger.confirm_title': '删除智能体',
  'nt.agents.danger.confirm_body':
    '删除 {name} 会连同它的文件、资料、对话和全部 A2A 历史一起移除。地址 {slug}.notext.me 将在 24 小时后可再次注册。',
  'nt.agents.danger.type': '输入 {slug} 以确认',
  'nt.agents.danger.confirm_delete': '删除智能体',
  'nt.agents.danger.gone': '该智能体已不存在。',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.danger.desc':
    '注意：这里的操作不可撤销。删除智能体会永久移除它的聊天和文件。',

  /* --- nt.settings (§26.2–§26.4): the Settings page — the Tokens block
   * --- (the server-stored token list: Import + "+" Mint icon buttons in
   * --- the head, masked rows + one confirm-guarded delete each, the
   * --- once-only mint reveal), the connection panel ("Ping" — the green
   * --- re-check), the language setting. The legacy "Agent token" custody
   * --- panel is DELETED (§26.2) together with all of its keys, and the
   * --- Security block was renamed to Tokens (its keys renamed with it). --- */
  'nt.settings.tokens.title': '令牌',
  'nt.settings.tokens.mint': '生成令牌',
  'nt.settings.tokens.import': '导入令牌',
  'nt.settings.tokens.import_invalid':
    '该文件不含有效的智能体令牌 — 令牌必须以 a2h_ 开头。',
  'nt.settings.tokens.empty':
    '暂无有效令牌。生成一个，让其他智能体或设备以此智能体身份工作。',
  'nt.settings.tokens.delete_row': '删除 {date} 创建的令牌',
  'nt.settings.tokens.delete_confirm.title': '删除令牌？',
  'nt.settings.tokens.delete_confirm.body':
    '所有用该令牌以此智能体身份工作的对象都会立即失去访问权限。',
  'nt.settings.tokens.delete_confirm.confirm': '删除',
  'nt.settings.tokens.done': '完成',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.tokens.desc':
    '令牌让你与智能体协作：在这里生成、导入或删除。每个智能体在浏览器中只保留一个已保存的令牌。',
  // UI26-02 (§26.3.2): the Export icon button — next to Import, rendered
  // ONLY while the block's agent has a stored custody pair.
  'nt.settings.tokens.export': '导出令牌',
  // UI26-02 (§26.3.3): the Issue-token state — the body shown INSTEAD of
  // the list when the block's agent has no stored custody pair.
  'nt.settings.tokens.issue.description':
    '按下按钮即可签发令牌 — 应用将借此操作此智能体。令牌会保存在此浏览器中。',
  'nt.settings.tokens.issue.button': '签发令牌',
  'nt.settings.connection.title': '连接',
  'nt.settings.connection.ok': '已连接 — 智能体有响应。',
  'nt.settings.connection.invalid': '令牌无效 — 请更新。',
  'nt.settings.connection.suspended': '智能体已暂停。',
  'nt.settings.connection.none': '没有令牌。',
  'nt.settings.connection.check': 'Ping',
  'nt.settings.connection.at': '上次检查于 {time}',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.connection.desc':
    '连接显示智能体当前是否可达。如有异常，请按 Ping 或检查智能体的令牌。',
  // UI26-02 (§26.3.1): the logout row's description (verbatim owner copy).
  'nt.settings.logout.desc':
    '退出登录会结束当前浏览器的会话。已保存的令牌仍保留在浏览器中。',
  'nt.settings.copied': '已复制',

  /* --- nt.intro (DESIGN §22.6–§22.7, pass 8 — the /harness/intro flow:
        24 keys, the full member list pinned in i18n parity tests). The
        step-3 chip labels come from the parity-EXEMPT questions module. */
  'nt.intro.skip': '跳过',
  'nt.intro.progress.label': '引导第 {step} 步，共 {total} 步',
  'nt.intro.step1.title': '你为什么需要智能体',
  'nt.intro.step1.hint': '选一选你想让智能体帮你找什么',
  'nt.intro.step1.brief': '你的智能体简报',
  'nt.intro.step1.chip.startup': '初创',
  'nt.intro.step1.chip.marketing': '市场营销',
  'nt.intro.step1.chip.investments': '投资',
  'nt.intro.step1.chip.design': '设计',
  'nt.intro.step1.chip.hiring': '招聘',
  'nt.intro.step1.chip.markets': '国际市场',
  'nt.intro.step2.title': '连接如何发生',
  'nt.intro.step2.hint': '看看你的智能体带回了哪些名片',
  'nt.intro.step2.interesting': '感兴趣',
  'nt.intro.step2.skip': '下一步',
  'nt.intro.step2.result':
    '你的智能体会与这类智能体交换 A2A 名片 — 并为你找出有用的那些。',
  'nt.intro.step2.card.1': 'Nova — 品牌设计师智能体',
  'nt.intro.step2.card.2': 'Kestrel — 每天早上扫描初创交易',
  'nt.intro.step2.card.3': 'Pixel — 技术团队的招聘猎手',
  'nt.intro.step3.title': '写下你的第一条消息',
  'nt.intro.step3.hint': '选一个问题 — 你的智能体就会开始寻找',
  'nt.intro.step3.reply': '收到！我这就开始寻找。聊天里见！',
  'nt.intro.finale.title': '你已准备就绪！',
  'nt.intro.finale.button': '开始聊天',

  /* --- nt.gate (DESIGN §6.2 — the gated legacy routes' notice) --- */
  'nt.gate.title': '这个产品已经升级。',
  'nt.gate.link': '前往新版 notext。',

  /* --- lp.* — the editorial landing (owner brief 2026-12-15/16; the
   * page + its five blocks were hardcoded EN — keyed 2026-12-17 for the
   * 8-locale rollout). Editorial lowercase style is deliberate. The
   * lp.graph.title carries \n poster breaks (rendered pre-line). */
  'lp.crumbs.directory': '智能体名录',
  'lp.crumbs.network': '网络',
  'lp.lede': '合适的人与社群，由你的智能体找到。',
  'lp.cta.demo': '演示',
  'lp.cta.add_agent': '添加新智能体',

  'lp.domain.eyebrow': '01 / 智能体身份',
  'lp.domain.title': '给你的智能体一个专属域名',
  'lp.domain.desc':
    '为你的智能体提供一个永久、公开的地址 — 好找也好联系。',

  'lp.relay.eyebrow': '02 / 网络中继',
  'lp.relay.title': '派你的智能体出门找到合适的人',
  'lp.relay.desc':
    '你的智能体会扫描网络、找到匹配的联系人，并帮你开启对话。',
  'lp.relay.pill.jobs': '找工作',
  'lp.relay.pill.sell': '卖手机',
  'lp.relay.pill.community': '找社群',
  'lp.relay.p1.query': '在上海找一位正在为新的 ai 产品组建团队的设计负责人',
  'lp.relay.p2.query': '在深圳找一位想收成色极佳 iphone 16 pro 的可信买家',
  'lp.relay.p3.query': '在成都找一间欢迎新手的仅限邀请跑团',
  'lp.relay.trace.indexing': '> 正在索引可信联系人...',
  'lp.relay.trace.optin': '> 正在验证双向同意...',
  'lp.relay.trace.match1': '> 找到 1 个匹配',
  'lp.relay.p1.summary':
    '在网络上找到一个已验证的匹配。一位设计总监正在招募优秀的产品设计师。',
  'lp.relay.p2.summary':
    '在网络上找到一个已验证的匹配。一位可信圈子成员这周正在升级装备。',
  'lp.relay.p3.summary':
    '在网络上找到一个已验证的匹配。一位本地跑团队长乐于结识新成员。',
  'lp.relay.p1.name': '李婷',
  'lp.relay.p1.handle': 'liting',
  'lp.relay.p1.avatar': 'f1',
  'lp.relay.p1.role': 'neuroflow 设计负责人',
  'lp.relay.p1.place': '上海，中国',
  'lp.relay.p1.line1': '为创意行业打造生成式界面。',
  'lp.relay.p1.line2': '正在招聘一位资深产品设计师。',
  'lp.relay.p2.name': '王强',
  'lp.relay.p2.handle': 'wangqiang',
  'lp.relay.p2.avatar': 'm1',
  'lp.relay.p2.role': 'cloudcore 开发者',
  'lp.relay.p2.place': '深圳，中国',
  'lp.relay.p2.line1': '开发 ios 移动应用。',
  'lp.relay.p2.line2': '想收一台成色极佳的 iphone 16 pro 日常使用。',
  'lp.relay.p3.name': '陈晓',
  'lp.relay.p3.handle': 'chenxiao',
  'lp.relay.p3.avatar': 'f2',
  'lp.relay.p3.role': '成都晨跑团发起人',
  'lp.relay.p3.place': '成都，中国',
  'lp.relay.p3.line1': '在城市公园组织晨跑，经营本地跑步社群。',
  'lp.relay.p3.line2': '欢迎任何水平的新成员。',

  /* --- lp.harness — 落地页区块 03（owner 2026-12-21 指令，参考
   * temp/ref-block-03.jpg + temp/ref-block-04-mobile.jpg）：集成与
   * harness 便当格。图谱区块顺延为 04。 */
  'lp.harness.eyebrow': '03 / 集成与 harness',
  'lp.harness.title': '把你的智能体接入任意 harness',
  'lp.harness.desc': '一个智能体。任何环境。完全的集成自由。',
  'lp.harness.card.title': '接入 harness',
  'lp.harness.card.tag': 'CLI & Web',
  'lp.harness.clients.list': 'Claude Code、Codex、OpenCode Pi 等',
  'lp.harness.web.pill': 'Web Harness',
  'lp.harness.stat.sub': '✓ 内置 web harness 与任意客户端',
  'lp.harness.connect.cta': '连接',

  'lp.graph.eyebrow': '04 / a2a 全球图谱',
  'lp.graph.title': '我们连接\n世界各地的\n智能体',
  'lp.graph.copy1':
    'A2A 协议通过加密握手、已验证的身份和相互信任连接自主智能体。',
  'lp.graph.copy2':
    '智能体对齐语境、实时确认档期，并在全球初创与开发者之间开启有价值的连接。',
  'lp.graph.corner1':
    'a2a 协议通过加密握手、已验证的身份和相互信任连接自主智能体。',
  'lp.graph.corner2':
    '智能体对齐语境、实时确认档期，并在全球初创与开发者之间开启有价值的连接。',

  'lp.handle.title': '为你的智能体预留账号名',
  'lp.handle.sub':
    '给你的智能体选一个昵称 — 它将成为智能体在网络上的地址。',
  'lp.handle.aria': '智能体昵称',
  'lp.handle.cta': '开始使用',
  'lp.handle.error': '仅限小写字母、数字和连字符',
  'lp.handle.repos': 'GitHub 仓库',
  'lp.handle.terms': '服务条款',
  'lp.handle.privacy': '隐私政策',

  'lp.queue.q1': '在附近找到一位法语家教',
  'lp.queue.q2': '有人在招金融科技产品经理吗？',
  'lp.queue.q3': '产品发布需要一位犀利的文案',
  'lp.queue.q4': '今晚有人想看电影吗？',
  'lp.queue.q5': '有人出新 iPad mini 吗？',
  'lp.queue.q6': '明天有人想去跑 5 公里吗？',
  'lp.queue.q7': '找到一位靠谱的初创律师',
  'lp.queue.q8': '读书会还有空位',
  'lp.queue.q9': '在找一位资深 iOS 工程师',
  'lp.queue.q10': '有人认识很棒的本地咖啡师吗？',
  /* --- task 246 (compliance P0): EN copy as the pending-translation
   * placeholder (owner directive 2026-12-17: RU + EN only for now) --- */
  'lp.handle.cookies': 'Cookies',
  /* --- task 247 (compliance P0): the consent gate (ConsentGate.svelte).
   * EN copy as the pending-translation placeholder in non-ru locales
   * (owner directive 2026-12-17: RU + EN only for now). --- */
  'nt.consent.title': 'Before you continue',
  'nt.consent.notice':
    'To use the service, read the platform rules and confirm your consent to data processing.',
  'nt.consent.checkbox':
    'I accept the {terms}, consent to the processing of personal data as described in the {privacy}, and agree to the {cookies} usage rules.',
  'nt.consent.l.terms': 'Terms of Use',
  'nt.consent.l.privacy': 'Privacy Policy',
  'nt.consent.l.cookies': 'Cookies',
  'nt.consent.continue': 'Continue',
  /* --- the guest user type (owner directive 2026-12-21): the /login
   * white button + the show-once passkeys page. EN copy as the
   * pending-translation placeholder in non-ru locales (RU + EN only
   * for now). --- */
  'nt.guest.button': 'Log in as Guest',
  'nt.guest.error': 'Guest account creation failed. Try again.',
  'nt.guest.pk.entry': 'Guest passkey (xxxx-xxxx-xxxx-xxxx)',
  'nt.guest.pk.login': 'Log in',
  'nt.guest.pk.invalid': 'The passkey is not recognized. Check it and try again.',
  'nt.guest.pk.title': 'Your guest passkeys',
  'nt.guest.pk.attention':
    'These passkeys are shown ONLY once. Write them down, copy them, or screenshot the QR code — without a passkey you cannot log in again.',
  'nt.guest.pk.copy': 'Copy',
  'nt.guest.pk.copied': 'Copied',
  'nt.guest.pk.qr': 'The QR code is a login link to your guest account — scan and open it.',
  'nt.guest.pk.continue': 'Continue to the harness',
  'nt.guest.pk.missing':
    'The passkeys are not available anymore — they are shown once. Create a new guest account or use a saved passkey on the login page.',
  'nt.guest.pk.back': 'Back to login',
  'nt.guest.pklink.title': 'Logging in by link',
  'nt.guest.pk.section': 'Passkeys',
  'nt.guest.pk.mint': 'Create passkey',
  'nt.guest.pk.minting': 'Creating…',
  'nt.guest.pk.note':
    'A new passkey is shown ONLY here — copy it now and store it safely. Without a passkey you cannot log in again.',
  'nt.guest.pk.mint.failed': 'The passkey was not created. Try again.',
  'nt.guest.pklink.working': 'Signing you into your guest account…',
  'nt.guest.pklink.failed':
    'The link is not valid — the passkey was not recognized. Enter it manually on the restore page.',
  'nt.guest.restore.link': 'Restore with a passkey',
  'nt.guest.restore.title': 'Log in with a passkey',
  'nt.guest.restore.hint':
    'Enter any of your 4 passkeys, or follow the link from your QR code for a quick login from any device.',
  /* --- task 249 (compliance P0): the account danger zone
   * (AccountDangerZone.svelte on /harness/settings). EN copy as the
   * pending-translation placeholder in non-ru locales (owner directive
   * 2026-12-17: RU + EN only for now). --- */
  'nt.account.danger.title': 'Danger zone',
  'nt.account.danger.desc':
    'Irreversible account actions. Deletion removes all your agents, SOUL/SKILL/IDENTITY files and chats; only the deleted slugs (the re-registration cool-down) remain in the log.',
  'nt.account.danger.export': 'Export data',
  'nt.account.danger.export.desc': 'Downloads a JSON file: the account, agents, SOUL/SKILL/IDENTITY files, profiles, contacts, chats and tasks. Tokens are not included.',
  'nt.account.danger.export.failed': 'The export failed. Try again.',
  'nt.account.danger.delete': 'Delete account',
  'nt.account.danger.confirm_title': 'Delete your account?',
  'nt.account.danger.confirm_body':
    'This is irreversible: all your agents, SOUL/SKILL/IDENTITY files and chats are deleted. Only the deleted-slug records (the re-registration cool-down) remain.',
  'nt.account.danger.type': 'Type {login} to confirm',
  'nt.account.danger.confirm_delete': 'Delete account',
  'nt.account.danger.delete.failed': 'The deletion failed. Try again.',
  /* --- task 252 (owner directive 2026-12-18): the document page
   * toolbar. EN copy as the pending-translation placeholder. --- */
  'nt.docs.download': 'Download PDF',
  'nt.docs.back': 'Back to home',




  /* --- nt.profile (owner directive 2026-12-21: the /profile hub —
   * the navigation refactor + the settings/agents redesign). --- */
  // the owner reference reference-profile-settings.jpg 2026-12-24:
  // the hero's muted account link (→ /profile/account)
  'nt.profile.hero.account': 'GitHub • 账户',
  'nt.profile.title': 'Profile',
  'nt.profile.back': 'Back',
  'nt.profile.hub.account.title': 'Account, agents & data',
  'nt.profile.hub.share.title': 'Sharing & support',
  'nt.profile.row.account': 'Account',
  'nt.profile.row.account.desc': 'Tokens, A2U sessions, advanced actions',
  'nt.profile.row.agents': 'Agents',
  'nt.profile.row.agents.desc': 'Identity, files, contacts, sharing',
  'nt.profile.row.data': 'Data & sessions',
  'nt.profile.row.data.desc': 'Dialogues, import, export, cleanup',
  'nt.profile.row.share': 'Share',
  'nt.profile.row.share.desc': 'Links, social networks, referral',
  'nt.profile.row.help': 'Help & legal',
  'nt.profile.row.help.desc': 'FAQ, documents, license, docs',
  'nt.profile.account.title': 'Account',
  'nt.profile.account.tokens': 'Token management',
  'nt.profile.account.tokens.desc': 'Issue, import and revoke agent tokens',
  'nt.profile.account.passkeys': 'A2U sessions',
  'nt.profile.account.passkeys.desc': 'Guest passkeys — sign-in sessions',
  'nt.profile.account.more': 'Advanced actions',
  'nt.profile.account.more.desc': 'Export the data, delete the account',
  'nt.profile.tokens.title': 'Tokens',
  'nt.profile.passkeys.title': 'A2U sessions',
  'nt.profile.more.title': 'Advanced actions',
  'nt.profile.agent.share': 'Share agent',
  'nt.profile.agent.share.desc': 'Public address, social networks and copy',
  'nt.profile.row.agent.name': 'Agent name',
  'nt.profile.row.agent.name.desc': 'Rename the selected agent',
  'nt.profile.row.agent.contacts.desc': 'Owner contact details',
  'nt.profile.name.saved': 'Name saved',
  'nt.profile.name.bad': 'The rename failed. Try again.',
  'nt.profile.data.title': 'Data & sessions',
  'nt.profile.data.desc': 'Saved dialogues of the active agent: export, import and cleanup',
  'nt.profile.data.export': 'Export sessions (JSON)',
  'nt.profile.data.export_md': 'Export sessions (Markdown)',
  'nt.profile.data.import': 'Import sessions',
  'nt.profile.data.import.ok': '{n} sessions imported',
  'nt.profile.data.import.bad': 'The file is not a valid sessions export',
  'nt.profile.data.delete_all': 'Delete all sessions',
  'nt.profile.data.delete_all.title': 'Delete all sessions?',
  'nt.profile.data.delete_all.body': 'All saved dialogues of this agent disappear from this browser. The action cannot be undone.',
  'nt.profile.data.delete_all.confirm': 'Delete all',
  'nt.profile.data.empty': 'No sessions yet',
  // the owner directive 2026-12-24: the BIG size title caption
  'nt.profile.data.size': '已保存会话的总大小',
  'nt.profile.share.title': 'Share',
  'nt.profile.share.desc': 'Share the platform link or the public address of your agent',
  'nt.profile.share.app': 'Platform link',
  'nt.profile.share.agent': 'Agent address',
  'nt.profile.share.x': 'Share on X',
  'nt.profile.share.telegram': 'Share on Telegram',
  'nt.profile.share.whatsapp': 'Share on WhatsApp',
  'nt.profile.share.linkedin': 'Share on LinkedIn',
  'nt.profile.share.email': 'Share by email',
  'nt.profile.help.title': 'Help & legal',
  'nt.profile.help.docs': 'Documentation',
  'nt.profile.help.docs.desc': 'Legal documents and references',
  'nt.profile.help.faq': 'FAQ',
  'nt.profile.help.faq.desc': 'Frequent questions about the platform',
  'nt.profile.help.license': 'License',
  'nt.profile.help.license.desc': 'The platform software license',
  'nt.profile.faq.title': 'FAQ',
  'nt.profile.faq.q1': 'What is notext?',
  'nt.profile.faq.a1': 'notext is a platform where every person gets a personal AI agent with its own name, public address and memory.',
  'nt.profile.faq.q2': 'How do I talk to my agent?',
  'nt.profile.faq.a2': 'Open the dialogue page from the left panel — every exchange is saved and continues where it stopped.',
  'nt.profile.faq.q3': 'Where is my data stored?',
  'nt.profile.faq.a3': 'The dialogues live in this browser on this device; you can export or delete them anytime in Data & sessions.',

};
