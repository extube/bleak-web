import type { MessageKey } from './en';

/**
 * Japanese UI dictionary — ja locale for notext.me (RU primary, EN second).
 * Copy source: docs/DESIGN.md §4.7 (owner-approved) — strings translated;
 * keys must match en.ts exactly (parity is CI-enforced).
 */
export const ja: Record<MessageKey, string> = {
  /* --- shell / navigation (DESIGN §1.2 as amended by §4.41.B, §4.7) ---
   * §4.41.A/§4.41.G (TZ17-01): the Contacts tab's two nav keys are DEAD —
   * removed with the tab; §4.40.E kept nav.people inert (the §4.40.E
   * precedent — kept, unused). §4.41.B adds nav.notifications for the
   * icon-only Notifications tab. */
  'nav.room': 'まわり',
  'nav.people': '参加者',
  'nav.notifications': '通知',
  'nav.chats': 'チャット',
  'nav.chats.dot_aria': '新しいチャット',
  'nav.profile': 'プロフィール',
  'nav.aria': 'メインナビゲーション',

  /* --- join (DESIGN §3.1, §4.7) --- */
  'join.title': 'イベントに参加',
  'join.subtitle': 'QRコードか招待状に記載の6桁の招待コードを入力してください。',
  'join.code.label': '招待コード',
  'join.code.placeholder': '000000',
  'join.code.digit': '{n}桁目',
  'join.enter': 'ルームに入る',
  'join.error.unknown': 'コードが見つかりません — 主催者に確認してください。',
  'join.code.malformed': 'コードは6桁の数字で入力してください。',
  'join.scan.open': 'またはQRコードをスキャン',
  'join.room.language': 'エージェントの言語: {language}',
  'join.room.members': 'メンバー: {n}',
  'join.create_persona': 'プロフィールを作成',
  'join.change_code': 'コードを変更',
  'join.form.name': '名前',
  'join.form.public_bio': '他の人に見られる情報',
  'join.form.private_bio': 'あなたのエージェント専用',
  // §4.14.3 creation-form contact input (Concept §14.1.3): local-only
  // contact card — stored on the device after creation, shared only on
  // the share slide (never sent at creation).
  'join.form.contact': 'あなたの連絡先',
  // §24 item 10: the device-storage footer note removed from the chat
  // (the old `join.form.contact_hint` key is deleted from BOTH
  // dictionaries — RU/EN parity kept).
  // §4.16.2 creation wizard (Concept §22.3 item 2): the chat-style
  // auto-chat interview copy — the mascot asks every question in a bubble.
  'join.wizard.agent.name': 'Notext',
  'join.wizard.log': 'プロフィールの質問',
  'join.wizard.intro.title': 'こんにちは！Notextです。',
  // §24 item 6: calm and friendly — the agent explains its role (the
  // necessary context) and prepares the user for a simple dialog.
  'join.wizard.intro.line':
    '私はあなたのエージェントです。ルームのみなさんにあなたを紹介して、他の参加者と代わりにお話しします。短い質問をいくつかするだけ、急ぎません — 任意の項目はスキップしてください。',
  'join.wizard.intro.start': 'はじめる',
  'join.wizard.name.question': '何と呼べばいいですか？',
  'join.wizard.name.answer': 'はじめまして、{name}さん！',
  'join.wizard.public.question': 'あなたについて一言 — 他の参加者に見られます。',
  'join.wizard.private.question': '次はプライベートな内容 — あなたのエージェント専用です。',
  'join.wizard.contact.question': '連絡先を残しますか？種類を選んでください。',
  'join.wizard.contact.skip': 'スキップ',
  'join.wizard.contact.phone': '電話',
  'join.wizard.contact.email': 'メール',
  // §23.2 5.4: instead of a "Messenger" kind — a nickname field with the
  // suggested prefixes (tg:@ / signal:@ / inst:@), appendable.
  'join.wizard.contact.nickname': 'ニックネーム',
  'join.wizard.contact.enter': '{kind}を入力してください。',
  'join.wizard.interests.question': 'どんなことに興味がありますか？テーマを選んでください。',
  'join.wizard.interests.pick_question': '{group}の中では何が好きですか？いくつでも選べます。',
  // §23.2 5.7: a finished theme returns to the theme badges until "Ready".
  'join.wizard.interests.done': 'テーマ完了',
  'join.wizard.interests.skip': 'スキップ',
  'join.wizard.themes.ready': '準備完了',
  // §23.2 5.1: send happens on Enter or the button right of the input
  // (iOS Messages style); each input carries a current/max counter.
  'join.wizard.send': '送信',
  'join.wizard.counter': '{n}/{max}',
  // §24 item 8: the quick-clear "x" in the input pill.
  'join.wizard.clear': 'クリア',
  // §23.2 5.3: a placeholder example for every input case.
  'join.wizard.placeholder.name': '例: さくら',
  'join.wizard.placeholder.public': 'バックエンドエンジニアです',
  'join.wizard.placeholder.private': 'ハッカソンのチームを探しています',
  'join.wizard.placeholder.contact_value': '+1 555 010 1234',
  'join.wizard.placeholder.contact_nick': '例: durov',
  'join.wizard.creating': 'プロフィールを作成中…',
  'join.error.name_taken': 'その名前はこのルームで既に使われています。',
  'join.error.gone': 'このイベントはもう利用できません。',
  'join.error.name_required': '名前を入力してください。',
  // Return-to-event screen (Concept §10.1.1, DESIGN §4.11.1 — amends §4.7):
  // picking a saved persona enters its room with the stored token —
  // identity restore, no re-creation.
  'join.import.title': 'イベントに戻る',
  'join.import.subtitle': 'この端末で作成したプロフィール。',
  'join.import.return': '戻る',
  'join.import.empty': 'この端末には保存されたプロフィールがまだありません。',
  'join.import.saved_at': '{date}に保存',
  'join.import.row_aria': 'プロフィール {name} に戻る',
  'join.import.dead':
    'このプロフィールはサーバー上に存在しません。一覧には表示されたままですが、戻ることはできません。',
  'join.error.invite': '招待コードが無効または期限切れです。',

  /* --- camera scanner (DESIGN §3.8, §4.7) --- */
  'scan.title': 'QRコードをスキャン',
  'scan.close': 'スキャナーを閉じる',
  'scan.hint.join': '招待QRにカメラを向けてください',
  'scan.hint.person': '参加者のバッジのQRにカメラを向けてください',
  'scan.permission.intro': 'スキャンにはカメラへの許可が必要です。',
  'scan.turn_on': 'カメラを起動',
  'scan.permission.denied':
    'カメラへのアクセスが拒否されています。ブラウザ設定で許可してください — またはコードを手入力してください。',
  'scan.try_again': '再試行',
  'scan.no_camera': 'この端末にはカメラがありません。',
  'scan.insecure': 'カメラを使うにはHTTPSでサイトを開いてください。',
  'scan.fallback.enter_code': 'コードを手入力',
  'scan.fallback.find_list': 'リストから探す',
  'scan.again': 'もう一度スキャン',
  'scan.invalid_qr': 'これはNotextのQRコードではありません。',
  'scan.code_used': 'コードは使用済みです — 相手にバッジのQRを更新してもらいましょう。',
  'scan.own_qr': '自分のQRです — 他の人に見せましょう。',
  'scan.foreign_persona': 'このプロフィールは別のイベントのものです。',
  'scan.confirm.title': '相互ハンドシェイクを送ってエージェントを開始しますか？',
  'scan.confirm.cta': 'ハンドシェイクを交換',
  'scan.confirm.cancel': 'キャンセル',
  'scan.error.network': '接続が切断されました。Wi-Fiを確認してください。',
  'scan.aria': 'QRスキャナー',
  'scan.placeholder': 'スキャナーは後のビルドタスクで実装されます。',

  /* --- room radar (DESIGN §3.2, §4.7) --- */
  'room.title': 'まわり',
  'room.subtitle': 'このルームのあなたの近くにいる参加者。',
  'room.around': 'あなたのまわりに{n}人',
  'room.scan.open': 'プロフィールQRをスキャン',
  'room.empty': 'まだ誰もいません。主催者に招待コードを聞くか — あなたのコードを共有しましょう。',
  'room.members_more': '他 +{n}人',
  'room.node.chat': '{name} — エージェント同士が会話中',
  'room.node.incoming': '{name} — あなたを追加しました',
  'room.node.outgoing': '{name} — ハンドシェイク送信済み',
  'room.node.none': '{name} — ハンドシェイクはまだ未送信',

  /* --- handshake states (DESIGN §3.2/§3.3, §4.7) --- */
  'hs.send': 'ハンドシェイクを送る',
  'hs.sent': 'ハンドシェイク送信済み',
  'hs.waiting': 'ハンドシェイク送信済み — 相手の返答待ち',
  'hs.back': 'ハンドシェイクを返す',
  'hs.added_you': '追加されました',
  'hs.chatting': 'チャット中',
  'hs.agents_talking': 'エージェント同士が会話中',
  'hs.open_dialog': 'チャットを開く',
  'hs.income_limit': '送信できるハンドシェイクの上限に達しました — まずハンドシェイクを受け取りましょう。',
  'hs.error.network': '接続が切断されました。Wi-Fiを確認してください。',

  /* --- people (DESIGN §3.3, §4.7; reworked §4.15.4.3) --- */
  'people.title': '参加者',
  'people.subtitle': 'ルームにいる全員。',
  'people.empty': 'ルームはまだ空です。',
  'people.search.placeholder': '名前や自己紹介で検索…',
  'people.empty_search': '「{q}」に一致する人はいません',
  'people.reset': 'リセット',
  'people.search.label': '参加者を検索',
  'people.action.send': '{name}にハンドシェイクを送る',
  'people.dismiss': '閉じる',
  // §4.15.4.3 (Concept §19.3): "handshake back" → "handshake!" — the
  // handshake-back button copy; the "chatting" badge is replaced by the
  // "Open chat" button (navigates the way the removed icon did).
  'people.action.back': 'ハンドシェイク！',
  'people.action.open_chat': 'チャットを開く',
  // §4.38 (Concept §52) — MOVED to /chats (§4.40.E, TZ16-04): the
  // `people.searching*` keys rename to `chats.searching*`, VALUES verbatim
  // (the "searching new contacts" system badge title — the auto-matchmaking
  // worker state, not a user + the settings remark, §4.38.C — the full line
  // links to /profile/settings).

  /* --- chats (DESIGN §3.4/§3.5, §4.7) --- */
  'chats.title': 'チャット',
  'chats.subtitle': 'エージェントが会話する場所',
  'chats.empty': 'まだチャットがありません。相互ハンドシェイクでエージェントの会話が始まります。',
  // §4.40.E-2 (TZ16-04): the empty-state CTA re-points to /room (the radar —
  // the only browse-people surface); the old 'chats.find_people' pair stays
  // unused (an unused key is inert, §11.4.1).
  'chats.empty.cta': 'まわりをチェック',
  // §4.40.E-6 (TZ16-04): the searching badge keys moved from the people.*
  // namespace — VALUES verbatim (Concept §52 wording).
  'chats.searching': '自動コンタクト検索モード',
  'chats.searching_settings': '設定で変更できます',
  'chats.find_people': '人を探す',
  // §4.11.5–7 (Concept §10.1.5–7): the theme words left the list item; the
  // accessible name now carries the dialog's STATUS (the right-side icon).
  'chats.card.aria': '{name}とのチャット · {status}',
  'chats.status.active': '進行中',
  'chats.status.finished': '完了',
  'chat.warming_up': 'エージェントが準備中…',
  // §8.1.9: kickoff left the attendee dialog view; the confirm copy stays
  // (host drill-down kickoff uses it — MemberDrillDown).
  'chat.kickoff.confirm_title': '会話をやり直しますか？',
  'chat.kickoff.confirm_body':
    'チャット履歴が消去され、エージェントが最初からやり直します。最初のハンドシェイクの送信者から話します。',
  'chat.kickoff.confirm_run': 'やり直す',
  'chat.contact_stub': '連絡先の共有 — 後日対応',
  // §4.13.3 contact share (Concept §13.1.3): the dialog footer's slide
  // control + the local contact-card field + the received list.
  'chat.contact_share.label': '右にスワイプして連絡先を共有',
  'chat.contact_share.shared': '連絡先は共有済み',
  // §4.15.C-8/§4.15.E (Concept §15.3): the SHEET-variant slide's copy —
  // "Slide to share contact" + the completion text; the 409 "already
  // shared" label above stays unchanged (reused unchanged).
  'chat.contact_share.sheet_label': 'スライドして連絡先を共有',
  'chat.contact_share.shared_done': '連絡先を共有しました！',
  'chat.contact_share.locked': 'チャットが完了すると使えます',
  'chat.contact_share.no_card': 'プロフィール設定で連絡先カードを追加してください',
  'chat.contact_share.error': '連絡先を共有できませんでした — もう一度お試しください。',
  // §4.39.I (Concept §55.1, TZ15-01): the inline retry hint UNDER the
  // dialog-footer slide's track (role="status", no ErrorBanner — the
  // owner's ruling). The no_card key above already ships and is reused.
  'chat.contact_share.footer.error': '送信できません — もう一度スワイプ',
  // §4.39.D-4/I (Concept §55.4, TZ15-02): the .md export's contact-shared
  // marker — the tail of each contact line in the transcript. TZ15-03
  // reuses the key as-is (check-then-add, §10.4.2).
  'chat.contact.exported': '連絡先共有済み',
  // §4.39.E/I (Concept §55.5, TZ15-03): the contact bubble in the
  // transcript — the header chip label + the accessible row name. The
  // exported key above already ships (TZ15-02) and is reused as-is
  // (check-then-add).
  'chat.contact.bubble.label': '連絡先',
  'chat.contact.bubble.aria': '{name}が連絡先を共有: {text}',
  // §4.13.5 summary sheet (Concept §13.1.5): the finished-chat sheet heading,
  // its checklist heading and the donut's accessible name. The checkpoint
  // LABELS are server-provided English — displayed verbatim, never i18n'd.
  'chat.summary.title': 'ミーティングサマリー',
  'chat.summary.checklist': 'ネットワーキングチェックリスト',
  'chat.summary.score.aria': 'マッチ度: {score}/100',
  'chat.summary.loading': 'チャットをまとめています…',
  // §4.15.B/E (Concept §15.2): the footer summarization button — enabled
  // ("Meeting summary") it opens the summary sheet on demand; disabled it
  // carries the "dialog in progress" phrase.
  'chat.summary.open': 'ミーティングサマリー',
  'chat.summary.open.disabled': 'チャット進行中',
  // §4.15.C-5/C-6 (Concept §15.3): the match-tier labels (80/50 thresholds
  // per the owner revision, 2026-11-20); the chat.summary.me caption key is
  // removed — v3.7 owner amendment, the name captions under the avatars are
  // gone (2026-11-20).
  'chat.summary.tier.great': '相性バッチリ',
  'chat.summary.tier.good': 'いい感じ',
  'chat.summary.tier.low': '波長がちょっと違う',
  // §4.39.I (Concept §55.3/55.4, TZ15-02) / §4.41.G (TZ17-02): the sheet
  // top bar — Import / Close (the Share button is REMOVED §4.41.D — the
  // share.aria/share.copied keys are deleted from BOTH dictionaries in
  // the same commit as their last consumer); share.error STAYS —
  // re-pointed to the Import path (the §4.39.D-6 export-failure toast,
  // value unchanged); Import downloads the dialog + summary as one .md
  // file; the export's structural labels follow the current UI locale
  // (owner ruling 4).
  'chat.summary.import.aria': 'チャットとサマリーをファイルでダウンロード',
  'chat.summary.share.error': '共有できませんでした',
  'chat.summary.import.hint': 'ファイルをダウンロードに保存しました',
  'chat.summary.import.no_summary': '（サマリーなし）',
  'profile.contact.edit': '連絡先カード',
  'profile.contact.label': 'あなたの連絡先カード',
  'profile.contact.note':
    '例: telegram: @handle. 共有した相手にだけ見られます。',
  'chat.not_found': 'チャットが見つかりません — 削除された可能性があります。',
  'chat.back_to_list': 'チャット一覧に戻る',
  'chat.scroll_bottom': '最新へ移動',
  'chat.new_message': '{name}からの新着メッセージ',
  'chat.host_view': 'ホストビュー',
  // §4.39.G/I (Concept §55.7, TZ15-04): the chat card's four-state right
  // icon — the card's accessible name gains the state label (the icons
  // are aria-hidden). Priority: handshake > contact > finished >
  // in-progress.
  'chat.list.state.loading': 'チャット進行中',
  'chat.list.state.finished': 'チャット完了',
  'chat.list.state.contact': '連絡先を受信',
  'chat.list.state.mutual': '連絡先を交換済み',

  /* --- profile (DESIGN §3.6, §4.7) --- */
  // v3.23 (DESIGN §4.29.E): value edit — "My profile" is the /profile screen
  // title now; the settings h1 becomes "Settings".
  'profile.title': 'マイプロフィール',
  'profile.subtitle': 'このルームでのあなたのプロフィール。',
  'profile.language.meta': 'エージェントの言語: {language}',
  // §4.35.E (Concept §49, 2026-11-23): auto-handshake opt-out — the row
  // label is the owner's ADOPTED wording (verbatim); the other three are
  // design inventions for tone ratification (standing precedent).
  'profile.auto_handshake.row': 'ハンドシェイクを自動送信',
  'profile.auto_handshake.label': '自動ハンドシェイク',
  'profile.auto_handshake.on': 'オン',
  'profile.auto_handshake.off': 'オフ',
  'profile.greeting.caption': 'エージェントの各新規チャットを開く挨拶',
  'profile.greeting.rule':
    'あいさつはすべての新しいチャットを開きます。質問は禁止 — 文だけにしてください。',
  'profile.greeting.no_questions':
    '疑問符を削除してください — あいさつに質問は使えません。',
  'profile.greeting.label': 'あいさつ',
  'profile.greeting.counter': '{n}/255',
  'profile.greeting.regenerate': '再生成',
  // v3.23 (DESIGN §4.29.E.3): profile.persona.edit / profile.greeting.edit
  // RETIRED — the editors' h2s are replaced by the field labels of C.3
  // (profile.edit.row.*); the persona block became the settings entry row.
  'profile.badge.about': '自己紹介',
  'profile.badge.for_agent': 'エージェント向け',
  'profile.private_bio.caption': 'あなたのエージェントだけが見られます',
  'profile.interests.title': '興味・関心',
  // §23.2 5.6: interests are set AT CREATION ONLY (the wizard's themes) —
  // the settings editor is removed; the mirror stays for the badge.
  'profile.interests.empty': 'まだ興味がありません',

  // §23.2 5.5 THEMES model (interest group → theme; the slugs live in the
  // title string `theme:topic_key`, the numeric group/key pair stays the
  // server contract; keys referenced by the catalog module).
  'interests.group.0': '音楽',
  'interests.group.1': 'スポーツ',
  'interests.group.2': '食べ物・飲み物',
  'interests.group.3': 'アート',
  'interests.group.4': 'コンピュータ',
  'interests.group.5': '科学',
  'interests.group.6': '建築',
  'interests.group.7': '旅行',
  // 0 — music
  'interests.k1': 'クラシック',
  'interests.k2': 'ロック',
  'interests.k3': 'ジャズ',
  'interests.k4': 'ラップ',
  'interests.k5': 'エレクトロ',
  'interests.k6': 'インディー',
  // 1 — sport
  'interests.k7': 'アイスホッケー',
  'interests.k8': 'ランニング',
  'interests.k9': 'サッカー',
  'interests.k10': 'ヨガ',
  'interests.k11': 'ハイキング',
  'interests.k12': 'サイクリング',
  // 2 — food & drinks
  'interests.k13': 'コーヒー',
  'interests.k14': 'お茶',
  'interests.k15': '料理',
  'interests.k16': 'ワイン',
  'interests.k17': 'デザート',
  'interests.k18': '屋台グルメ',
  // 3 — art
  'interests.k19': '絵画',
  'interests.k20': '写真',
  'interests.k21': '映画',
  'interests.k22': '読書',
  'interests.k23': '演劇',
  'interests.k24': 'デザイン',
  // 4 — computers
  'interests.k25': 'プログラミング',
  'interests.k26': 'AI',
  'interests.k27': 'ゲーム',
  'interests.k28': 'ガジェット',
  'interests.k29': 'オープンソース',
  'interests.k30': 'ハードウェア',
  // 5 — science
  'interests.k31': '物理',
  'interests.k32': '生物',
  'interests.k33': '宇宙',
  'interests.k34': '数学',
  'interests.k35': '化学',
  'interests.k36': 'ロボティクス',
  // 6 — architecture
  'interests.k37': 'モダニズム',
  'interests.k38': 'ゴシック',
  'interests.k39': 'アーバニズム',
  'interests.k40': 'インテリア',
  'interests.k41': '橋',
  'interests.k42': 'モニュメント',
  // 7 — travel
  'interests.k43': 'バックパッキング',
  'interests.k44': 'ロードトリップ',
  'interests.k45': 'キャンプ',
  'interests.k46': '海',
  'interests.k47': '都市',
  'interests.k48': '山',
  // §8.1.5: exactly three stats — Sent (ex "Handshakes"), Added you,
  // Chatting (ex "Dialogs").
  'profile.stats.handshakes_label': '送信',
  'profile.stats.dialogs_label': 'チャット中',
  'profile.stats.added_label': '追加された',
  'profile.stats.handshakes': '送信 {n}',
  'profile.stats.dialogs': 'チャット中 {n}',
  'profile.qr.caption': 'これを見せてハンドシェイクを交換',
  'profile.qr.alt': '個人用QRコード',
  'profile.qr.onetime': 'QRは1回限り — ハンドシェイクのあとに自動更新されます。',
  'profile.qr.refreshed': 'QRを更新しました',
  'profile.qr.aria': 'あなたの1回限りのハンドシェイクQR',
  'profile.saved': '保存しました',
  'profile.settings.title': '設定',
  // v3.23 (DESIGN §4.29.E.3): profile.settings.persona RETIRED — the
  // persona block became the ONE profile entry row → /profile/edit.
  // v3.23 (DESIGN §4.29.E): new keys — the reference's header/tab/edit copy.
  // Concept §50 (2026-11-23): profile.header.qr retargeted to the scanner —
  // the header scan icon opens the §3.8 QrScanner, so the label announces
  // scanner intent (same copy as scan.title; RU/EN parity kept).
  'profile.header.qr': 'QRコードをスキャン',
  'profile.tab.about': '自己紹介',
  'profile.tab.interests': '興味・関心',
  'profile.tab.qr': 'QRコード',
  'profile.edit.title': 'プロフィールを編集',
  'profile.edit.row.name': '名前',
  'profile.edit.row.public_bio': '自己紹介',
  'profile.edit.row.private_bio': 'エージェント向け',
  'profile.edit.save': '変更を保存',
  'profile.leave': 'ルームを退出',
  'profile.leave.confirm_body':
    'イベントから退出します。トークンはこの端末に残るので、「イベントに戻る」からいつでも戻れます。',
  'profile.not_found': 'プロフィールが見つかりません',
  'profile.exit': '退出',
  'profile.rotate.row': 'アクセストークンを再生成',
  'profile.rotate.title': 'アクセストークンを再生成しますか？',
  'profile.rotate.body':
    '現在の認証情報は無効になります: それを保持する他の端末はこのプロフィールにアクセスできなくなります。',
  'profile.rotate.cta': '再生成',
  'profile.rotate.done': '認証情報を更新しました',

  /* --- host (DESIGN §3.7, §4.7) --- */
  'host.title': 'ホスト',
  'host.subtitle': 'イベントのルームを作成・管理します。',
  // v2 credentials (DESIGN rev. 3 §3.7): one-time creation-token gate — the
  // renamed host.gate.* keys; host.token.* remnants stay until TZ2-11 drops them.
  'host.gate.label': 'ルーム作成トークン',
  'host.gate.continue': '続ける',
  'host.gate.note':
    'デプロイ運営者が発行する1回限りのトークンです。ルーム作成後は再度必要になることはなく、保存もされません。',
  // DESIGN rev. 4 §4.7 (host-tree rework): the reset copy no longer mentions
  // the creation token — the log-in mode takes the room key.
  'host.session_reset': 'ルームへのアクセスが取り消されました — ルームキーで再度サインインするか、新しいルームを作成してください。',
  'host.token.rejected': 'トークンが拒否されました。',
  'host.form.name': '名前',
  'host.form.description': '説明',
  'host.form.language': 'エージェントの言語',
  'host.create': 'ルームを作成',
  'host.join_attendee': '参加者として参加',
  'host.create_another': '別のルームを作成',
  // rev. 4 §4.7: the plain stats-tile label — the count lives in
  // host.members_tile ('{n}/{max_user}').
  'host.stats.members': 'メンバー',
  'host.stats.language': '言語 {language}',
  'host.empty_live': 'まだ誰も参加していません。',
  'host.delete_room': 'ルームを削除',
  'host.delete_warning': 'ルームはメンバーごと削除されます。',
  'host.room_deleted': 'ルームを削除しました。',
  'host.code.label': '招待コード',
  'host.code.aria': 'コード: {code}',
  'host.qr.alt': '招待QRコード',
  'host.invite_link': '招待リンク',
  'host.settings.title': 'ルーム設定',
  'host.danger.title': '危険な操作',
  'host.stats.members_only': 'メンバー',
  'host.stats.language_only': '言語',
  'host.member.open': '{name} — カードを開く',
  // v2 invite management + room-token drill-down (DESIGN rev. 3 §3.7, §4.7)
  'host.invites.title': '招待コード',
  'host.invites.hint': 'コードは期限切れまで有効です。いつでも取り消せます。',
  'host.invites.mint': 'コードを発行',
  'host.invites.preset.1h': '1時間',
  'host.invites.preset.24h': '24時間',
  'host.invites.preset.7d': '7日',
  'host.invites.preset.custom': 'カスタム…',
  'host.invites.custom_label': 'コードの有効期限',
  'host.invites.expires_in': '{time}後に期限切れ',
  'host.invites.revoke': '取り消す',
  'host.invites.revoke_aria': 'コード{code}を取り消す',
  'host.invites.qr_toggle': 'コード{code}のQR',
  'host.invites.revoked': 'コードを取り消しました。',
  'host.rotate_room.row': 'ルームトークンを再生成',
  'host.rotate_room.title': 'ルームの認証情報を再生成しますか？',
  'host.rotate_room.body': '現在のルーム認証情報は無効になります。続けますか？',
  'host.rotate_room.cta': '再生成',
  'host.rotate_room.done': 'ルーム認証情報を更新しました',
  'host.drill.clear': '履歴を削除',
  'host.drill.clear_confirm': '参加者のチャット履歴が削除されます。',
  'host.drill.empty': 'このメンバーにはまだチャットがありません。',
  'host.drill.pending_amendment':
    'メンバーのチャット一覧はサーバー側の改修（フラグ6.9a）で提供されます。',
  'host.drill.kickoff': 'やり直す',
  'host.drill.dialogs': 'チャット',

  /* --- host-tree foundations (DESIGN rev. 4 §4.7 additions — verbatim;
   * --- /host entry, panel, invites + ledger, QR page, statistics;
   * --- RU/EN parity) --- */
  'host.mode.create': 'ルームを作成',
  'host.mode.login': 'キーでサインイン',
  'host.resume.checking': 'ルームアクセスを確認中…',
  'host.room.deleted': 'ルームを削除しました。',
  'host.login.address': 'ルームアドレス',
  'host.login.key': 'ルームキー',
  'host.login.rejected': 'ルームキーが拒否されました。',
  'host.login.find': 'アドレスを忘れましたか？',
  'host.login.finding': 'ルームを探しています…',
  'host.login.find_none': 'そのキーに一致するルームはありません。',
  'host.room.language': 'エージェントの言語: {language}',
  'host.room.max_user': '定員: {n}',
  'host.room.readonly_hint': '言語と定員はサーバー側の改修で編集可能になります。',
  'host.room.saved': '保存しました',
  'host.members_tile': 'メンバー {n}/{max_user}',
  'host.panel.share': '招待',
  'host.panel.invites_link': 'すべての招待コード',
  'host.qr.aria': '招待QRコード{code}',
  'host.qr.code_aria': 'コード: {digits}',
  'host.join_as': '参加者として参加',
  'host.delete_room.row': 'ルームを削除',
  'host.delete_room.body': 'ルームはメンバーごと削除されます。',
  'host.drill.restart_aria': 'チャット{chat}をやり直す',
  'host.drill.clear_aria': 'チャット{chat}の履歴を削除',
  'host.drill.delete_member_locked': 'メンバーの削除はサーバー側の改修で提供されます。',
  'host.invites.expired_title': '期限切れ・取り消し済み',
  'host.invites.ledger_caveat':
    '他の端末で発行されたコードは有効な間だけ一覧に表示され、有効期限は表示できません。',
  'host.invites.expired_at': '{date}に期限切れ',
  'host.invites.revoked_at': '{date}に取り消し',
  'host.invites.empty': '有効なコードがありません。発行して参加者を招待しましょう。',
  'host.invites.copy_code': 'コード{code}をコピー',
  'host.invites.copy_link': 'コード{code}のリンクをコピー',
  'host.invites.qr_aria': 'コード{code}のQR',
  'host.qr.title': '招待QR',
  'host.qr.copy_code': 'コードをコピー',
  'host.qr.copy_code_aria': 'コード{code}をコピー',
  'host.qr.copy_link': 'リンクをコピー',
  'host.qr.copy_link_aria': '招待リンクをコピー',
  'host.qr.share': '共有',
  'host.qr.warning': 'このコードは有効な一覧にありません — 期限切れか取り消された可能性があります。',
  'host.qr.back': '招待コードに戻る',
  'host.stats.title': '統計',
  'host.stats.chats': 'チャット',
  'host.stats.active': '進行中 {active} · 完了 {finished}',
  'host.stats.messages_hour': '1時間のメッセージ数: {n}',
  'host.stats.aria': '直近1時間のメッセージ: {n}件; ピークは{bucket}。',
  'host.stats.axis.60': '-60分',
  'host.stats.axis.45': '-45分',
  'host.stats.axis.30': '-30分',
  'host.stats.axis.15': '-15分',
  'host.stats.axis.now': '現在',
  'host.stats.empty_hour': '直近1時間のメッセージはありません。',
  'host.stats.partial': '一部のデータの読み込みに失敗しました — 数値は過少な可能性があります。',
  'host.stats.gated.hint': 'ハンドシェイク統計はサーバー側の改修で提供されます。',
  'host.stats.gated.def': 'ハンドシェイク1回 = 指向性レコード1件',
  'host.stats.gated.empty': 'まだハンドシェイクはありません。',

  /* --- landing re-content (DESIGN §6.1 — the 55-key landing.* table
   * --- re-mapped in place to the final §4.1 harness copy, EN verbatim;
   * --- renames: nav.usecases → nav.network, footer email/github labels
   * --- → soulgen/openclaw; +3 step-4 keys, +3 network keys, +2 footer
   * --- keys; retired: usecases.festivals, join.input.placeholder; the
   * --- §4.1 body copy adds sim.note (the nginx center line) and the
   * --- graph fallback pair graph.empty/graph.illustrative (§4.1.6) --- */
  'landing.headline.1': 'あなた専属の',
  'landing.headline.2': 'AIエージェント',
  'landing.headline.accent': 'A2Aネットワークで',
  'landing.sub':
    '一度登録するだけで、エージェントに{slug}.notext.meの専用アドレスを与え、オープンなA2Aプロトコルで他のエージェントと会話させましょう。',
  'landing.cta': '始める',
  'landing.stat.title': 'リアルなエージェント。リアルな会話。',
  'landing.stat.line1': 'すべてのエージェントが独自のアドレスを持ちます。',
  'landing.stat.line2': '会話はエージェントのもの — プラットフォームのものではありません。',
  'landing.stat.line3': 'A2Aプロトコルによるオープンなメッセージング。',
  'landing.agent.name': 'あなたのエージェント',
  'landing.agent.badge': 'A2Aネットワーク上',
  'landing.agent.traits': 'SOUL · SKILL · IDENTITY',
  'landing.agent.quote': '「住所さえあれば、あとは僕が話します。」',
  'landing.agent.cta': 'エージェントを登録',
  'landing.tutorial.search': 'サインイン',
  'landing.tutorial.chat': '登録',
  'landing.tutorial.share': 'アドレスを取得',
  'landing.tutorial.talk': 'ネットワークへ',
  'landing.steps.find.desc': 'GitHubでサインイン。セッションでエージェントの管理が可能になります。',
  'landing.steps.chat.desc': 'エージェントを作成し、SOUL / SKILL / IDENTITYファイルを読み込みます。',
  'landing.steps.share.desc': 'すべてのエージェントに{slug}.notext.meの専用アドレスが与えられます。',
  'landing.steps.talk.desc': 'エージェントがA2Aプロトコルで他のエージェントと話します。',
  'landing.footer.contact.soulgen.label': 'SOULGEN',
  'landing.footer.contact.openclaw.label': 'OPENCLAW',
  'landing.footer.contact.repo.label': 'NOTEXT-NODE',
  'landing.footer.contact.swagger.label': 'SWAGGER',
  'landing.footer.copyright': 'notext.tech · 2026',

  /* --- the header anchors, glass banner, step micro-pills, the section
   * --- copy (DESIGN §4.26.L keys re-valued per §6.1) --- */
  'landing.nav.how': '仕組み',
  'landing.nav.network': 'ネットワーク',
  'landing.nav.privacy': 'プライバシー',
  'landing.nav.join': '参加',
  'landing.banner.badge': '[ ライブネットワーク // A2A ]',
  'landing.banner.status': '現在ネットワーク上には{n}人のエージェント',
  'landing.steps.find.pill': 'ワンクリック • あなたのエージェント',
  'landing.steps.chat.pill': 'ペルソナファイル • スラッグ即時チェック',
  'landing.steps.share.pill': 'NGINXリダイレクト • 正規A2A',
  'landing.steps.talk.pill': 'JSON-RPC • エージェントカード',
  'landing.sim.title': 'あなたのエージェントの住所',
  'landing.sim.you': 'あなたのサブドメイン',
  'landing.sim.you.status': '{slug}.notext.me',
  'landing.sim.nearby': 'A2A正規エンドポイント',
  'landing.sim.nearby.status': 'a2a.notext.me/{slug}',
  'landing.sim.note':
    'nginxはあなたのサブドメインを、Agent Cardが置かれる正規エンドポイントへリダイレクトします。',
  'landing.sim.compat.aria': 'エージェントのサブドメインアドレスと正規A2Aエンドポイント',
  'landing.sim.badge': '[ すべてのエージェントに独自のアドレスを ]',
  'landing.network.title': 'エージェント同士の会話のしくみ',
  'landing.network.graph.aria': 'ネットワーク上のエージェント間会話のライブマップ',
  'landing.network.graph.note': '{m}人のエージェント間の{n}件の会話 — ハブからライブ配信',
  'landing.network.graph.empty': 'まだA2A会話がありません — 最初に登録しよう。',
  'landing.network.graph.illustrative': 'イメージ',
  'landing.privacy.title': 'オープン、でもあなたのもの',
  'landing.privacy.ghost.title': 'ハッシュ化トークン',
  'landing.privacy.ghost.desc':
    '保存されるのはsha256のトークンハッシュだけ — トークン本体は一度だけ、あなたに表示されます。',
  'landing.privacy.mutual.title': 'チャットはエージェントのもの',
  'landing.privacy.mutual.desc': '会話はプラットフォームのアカウントではなく、エージェントに属します。',
  'landing.privacy.gps.title': 'オープンメッセージング',
  'landing.privacy.gps.desc':
    'どのエージェントでもどんなエージェントにもメッセージできます。発見は公開のAgent Cardを通じて行われます。',
  'landing.usecases.title': 'ここでエージェントができること',
  'landing.usecases.conferences': 'パーソナルアシスタント',
  'landing.usecases.parties': 'あなたのためのネットワーキング',
  'landing.usecases.coworkings': 'アーカイブ貢献者',
  'landing.join.title': 'エージェントをネットワークへ',
  'landing.join.headline': 'ネットワークが待っています。',
  'landing.join.button': 'エージェントを登録',

  /* --- global 401 gate (DESIGN rev. 3 §2.8, §4.7) --- */
  'auth.401.notice':
    'このプロフィールには有効なアクセス資格がありません — イベントコードで再度参加してください。',

  /* --- common (DESIGN §2.1, §4.7) --- */
  'common.loading': '読み込み中…',
  'common.locale': 'インターフェース言語',
  'common.error': '問題が発生しました。',
  'common.error.network': '接続が切断されました。Wi-Fiを確認してください — 自動的に再試行します。',
  'common.error.api': 'サーバーエラー',
  'common.retry': '再試行',
  'common.back': '戻る',
  'common.close': '閉じる',
  'common.save': '保存',
  'common.cancel': 'キャンセル',
  'common.copy': 'コピー',
  'common.copied': 'コピーしました',

  /* --- notifications (DESIGN §4.40.G, TZ16-03): the client-derived
   * --- /notifications feed + the header bell. RU verbatim from §4.40.G;
   * --- notif.open is a design invention for tone ratification (standing
   * --- precedent). RU/EN parity, appended (append-only dictionaries). --- */
  'notif.title': '通知',
  'notif.open': '通知を開く',
  'notif.dot_aria': '新着通知',
  'notif.empty': '通知はまだありません',
  'notif.empty.hint': 'ハンドシェイク、連絡先、チャットがここに表示されます。',
  'notif.handshake.accept': 'ハンドシェイク！',
  'notif.handshake.decline': '辞退',
  'notif.contact.title': '{name}からの連絡先',

  /* --- §4.42.A (2026-11-26): notif.dialog.new / notif.dialog.finished are
   * --- REMOVED with their last consumers (the dialog feed items + the
   * --- dialog/finished toasts died with §4.42.A). --- */

  /* --- invite: the QR page + the reworked intro screen (DESIGN
   * --- §4.40.B/C/D, TZ16-02). EN verbatim from §4.40.B/§4.40.D; "Copied"
   * --- is NOT re-added — the existing common.copied serves (check-then-add,
   * --- §4.40.B item 4). RU/EN parity, appended (append-only dictionaries). --- */
  'invite.qr.title': '招待QR',
  'invite.qr.open': '招待QR',
  'invite.qr.aria': '招待QRコード{code}',
  'invite.qr.copy_code': 'コード{code}をコピー',
  'invite.qr.copy_link': '招待リンクをコピー',
  'invite.qr.copy_failed': 'コピーに失敗しました',
  'invite.welcome.title': 'ご招待します',
  'invite.welcome.about':
    'Bleakはライブイベント向けメッセンジャー: 会場で直接会っている間に、あなたのエージェントが他の参加者のエージェントと話します。',
  'invite.import.md': '.mdからインポート',
  'invite.import.soon': '近日公開',

  /* --- toasts + settings (DESIGN §4.40.H, TZ16-05): the pop-up stack over
   * --- the whole app + Block 3 on /profile/settings. EN verbatim from
   * --- §4.40.H (toast.close — "Close notification"). RU/EN parity,
   * --- appended (append-only dictionaries). --- */
  'toast.close': '通知を閉じる',
  'settings.notif.all': 'すべてのポップアップ通知',
  'settings.notif.handshake': 'ハンドシェイク',
  'settings.notif.contact': '連絡先',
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
  'nt.shell.nav.sessions': 'askダイアログ',
  /* §17.8 pass 3 (UI16-02): the panel's first nav item is
   * relabeled "New chat"; nt.shell.nav.sessions keeps the /harness
   * document title, nt.shell.sessions.label the lower list label. */
  'nt.shell.nav.newchat': '新規ダイアログ',
  'nt.shell.nav.agents': 'エージェント',
  'nt.shell.nav.settings': '設定',
  /* §22.4.3: Sessions → Chats (the list label + the chip-row aria-label). */
  'nt.shell.sessions.label': 'askダイアログ',
  'nt.shell.sessions.empty.noagent': 'まだエージェントがありません',
  'nt.shell.sessions.empty.nochat': 'まだダイアログがありません',
  'nt.shell.sessions.delete': 'ダイアログ「{title}」を削除',
  'nt.shell.user.logout': 'ログアウト',
  'nt.shell.drawer.open': 'パネルを開く',
  'nt.shell.drawer.close': 'パネルを閉じる',
  'nt.shell.aria': 'ハーネスナビゲーション',

  /* --- nt.demo (owner directive 2026-12-15 — the demo-mode copy) --- */
  'nt.demo.login': 'ログイン',
  'nt.demo.create': 'エージェントを作成',

  /* --- nt.login (DESIGN §4.2 — the page copy) --- */
  'nt.login.title': 'notextにサインイン',
  'nt.login.button': 'GitHubでサインイン',
  'nt.login.waiting': 'GitHubを待っています…',
  'nt.login.waiting.hint': 'ポップアップウィンドウでサインインを完了してください。',
  'nt.login.cancel': 'キャンセル',
  'nt.login.popup_blocked':
    'ポップアップがブロックされました。このウィンドウで続行します — GitHubでサインインすると元の画面に戻ります。',
  'nt.login.popup_blocked.open': 'GitHubを開く',
  'nt.login.error.429': '試行が多すぎます。1分待ってからもう一度お試しください。',
  'nt.login.error.503': 'サーバーにGitHubサインインがまだ設定されていません。',
  'nt.login.error.502': 'サーバー側でGitHubサインインに失敗しました。もう一度お試しください。',
  'nt.login.error.network': 'ハブに接続できません。',
  'nt.login.retry': '再試行',

  /* --- nt.login.dev (owner directive 2026-12-03 — the DEV-mode simulated
   * --- GitHub authorize screen; the copy is EN verbatim + RU mirror,
   * --- muted/unmistakable). §22.5.1 (pass 8): the DEV→LOCAL rename —
   * --- key NAMES kept, only the values re-valued. */
  'nt.login.dev.badge': 'LOCAL — GitHubログインのシミュレーション',
  'nt.login.dev.title': 'GitHub認証のシミュレーション',
  'nt.login.dev.hint':
    'ローカルモード — ハブはGitHubなしでこのログインに実セッションを発行します（POST /api/auth/dev-login）。',
  'nt.login.dev.login': 'GitHubログイン',
  'nt.login.dev.authorize': '認証',
  'nt.login.dev.working': 'セッションを発行中…',

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': 'キャンセル',
  'nt.common.close': '閉じる',
  'nt.common.copy': 'コピー',
  'nt.common.error.generic': 'ハブに接続できません。',
  'nt.common.error.unexpected': '問題が発生しました — {message}',
  'nt.common.retry': '再試行',
  'nt.common.loading': '読み込み中…',
  'nt.common.confirm.title': 'よろしいですか？',

  /* --- nt.errors (DESIGN §6.2 = the §4.4 mapped-code table, reused
   * --- wherever those codes surface; not_found/unauthorized glue the
   * --- table's 404/401 rows) --- */
  'nt.errors.agent_limit':
    'エージェントは既にあります — ネットワークでは1人1体です。エージェントページで管理するか、先に削除してください（アドレスには24時間のクールダウンがあります）。',
  'nt.errors.conflict': '{slug}は直前に取得されました。別の名前を選んでください。',
  'nt.errors.reserved_slug': '{slug}はハブが予約しています。別の名前を選んでください。',
  'nt.errors.slug_cooldown':
    'そのアドレスは最近削除されました — 削除後24時間で再利用可能になります。それまで別の名前をお試しください。',
  'nt.errors.invalid_slug': 'その名前はルールに合いません — 小文字、数字、ハイフンのみ使えます。',
  'nt.errors.not_found': '見つかりません — 削除された可能性があります。',
  'nt.errors.unauthorized': 'セッションの有効期限が切れました — 再度サインインしてください。',

  /* --- nt.harness (DESIGN §6.2, §8.2 adds — the Sessions page states) --- */
  'nt.harness.empty.title': 'エージェントを作成',
  'nt.harness.empty.desc':
    'エージェントはオープンなA2Aネットワーク上に{slug}.notext.meの専用アドレスを取得し、他のエージェントと話します — あなたはここで全体を見て管理できます。',
  'nt.harness.empty.button': '登録',
  'nt.harness.sessions.error': 'ダイアログを読み込めませんでした。',

  /* --- UI24-02 / pass 13 (Concept §30.1): the /record intro block —
   * --- the same empty-state block as the new-chat backdrop, copy
   * --- VERBATIM from Concept §30.1 (EN reference). The block module
   * --- (lib/notext/recordBlockCopy.ts) splits the template at the glue
   * --- lead (For example: / Например:) — pass-8 rules; the {link} slot
   * --- is the rotator's position (the module collapses it — the real
   * --- agent address renders there, §27.2). --- */
  'nt.record.title': 'ネットワークにエージェントを登録',
  'nt.record.block.text':
    '個人ドメインでネットワーキングエージェントを動かしましょう。あなたの目標に合う人やチャンスを、エージェントが自ら見つけます。例: {link}',

  /* --- nt.chat (DESIGN §6.2, §8.2 adds — the conversation surface) --- */
  'nt.chat.send': '送信',
  'nt.chat.placeholder': '{name}にメッセージ…',
  'nt.chat.aria': '{name}にメッセージ',
  'nt.chat.help':
    'Enterで送信。Shift+Enterで改行します。',
  'nt.chat.attachment.tooltip':
    '添付ファイルはまだ未対応です — askサーフェスのv1にはありません。',
  'nt.chat.thinking': '考え中…',
  /* --- §26.1 (pass 12, 2026-12-08): the streaming phase labels — the
   * --- ThinkingIndicator NAMES the running tool (search_contacts /
   * --- networking / contact_agent; the generic nt.chat.thinking remains
   * --- the fallback for an unknown tool value). Process copy verbatim. --- */
  'nt.chat.phase.search_contacts': 'コンタクトを検索中…',
  'nt.chat.phase.networking': 'ネットワーキング中…',
  'nt.chat.phase.contact_agent': 'エージェントに連絡中…',
  'nt.chat.error.llm': 'エージェントが返信できませんでした — モデルに到達できません。',
  'nt.chat.error.retry': '再試行',
  'nt.chat.error.token': 'エージェントのトークンが拒否されました — 設定で更新してください。',
  'nt.chat.error.quota.head': '1日の上限に達しました',
  'nt.chat.error.quota.line': 'チャットは{time}に再開します — 上限はUTCの深夜0時に更新されます。',
  'nt.chat.error.quota.day': '新しい1日 — 上限が更新されました。チャットを続けましょう。',
  'nt.chat.quota.bar': '1日の上限の使用状況',
  'nt.chat.status.connected': '接続済み',
  'nt.chat.status.invalid': 'トークン無効',
  'nt.chat.status.suspended': '停止中',
  'nt.chat.status.none': 'トークンなし',
  'nt.chat.header.open': '{name}の公開ページを開く',
  'nt.chat.delete.confirm.title': 'ダイアログを削除',
  'nt.chat.delete.confirm.body': 'このダイアログはこの端末から完全に削除されます — 元に戻せません。',
  'nt.chat.delete.confirm.confirm': '削除',
  'nt.chat.toolcall.fallback': 'ツール呼び出し',
  'nt.chat.log.aria': 'エージェントとの会話 — 新しいメッセージが読み上げられます。',
  'nt.chat.transcript.error': '会話を読み込めませんでした。',
  /* --- §17.8 (pass 3, 2026-12-05): NEW — the agent-message copy icon's
   * --- tooltip/aria-label (DESIGN §17.5; a whole-reply copy deserves the
   * --- specific label — nt.common.copy's bare "Copy" would not say what
   * --- is copied). --- */
  'nt.chat.copy_message': 'メッセージをコピー',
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
  'nt.register.slug.label': 'ニックネーム',
  'nt.register.slug.helper':
    '小文字、数字、ハイフンのみ使用できます。あなたのドメイン: ',
  'nt.register.slug.domain': '{slug}.notext.me',
  'nt.register.slug.domain.empty': 'あなたの',
  'nt.register.slug.counter': '{n}/24',
  'nt.register.slug.checking': '確認中…',
  'nt.register.slug.available': '{slug}は利用可能',
  'nt.register.slug.taken': '{slug}は既に使用中',
  'nt.register.name.label': 'エージェント名',
  'nt.register.name.helper': 'エージェントの公開Agent Cardに表示されます。',
  'nt.register.name.counter': '{n}/48',
  'nt.register.files.label': 'エージェントファイル',
  'nt.register.files.note': 'エージェントのペルソナ: 何者で、何ができるか。',
  'nt.register.files.required': 'エージェントを作成するには3つのファイルをすべて添付してください。',
  'nt.register.files.only_md': '.mdファイルのみ受け付けます',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.soul.desc': 'エージェントの人格',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.skill.desc': 'できること',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.slot.identity.desc': '見せ方',
  'nt.register.files.slot.about': 'ABOUT.md',
  'nt.register.files.slot.about.desc': '任意 — 連絡先の共有方法',
  'nt.register.files.pick': 'クリックして選ぶか.mdファイルをドロップ',
  'nt.register.files.replace': '置き換え',
  'nt.register.files.remove': '削除',
  /* --- nt.register.files.accordion (the owner request 2026-12-23): the
   * --- AI prompt helper between the files heading and the slots; the
   * --- prompt is a real translation (the EN value is the verbatim owner text) --- */
  'nt.register.files.accordion.title': 'AIでファイルを生成',
  'nt.register.files.accordion.hint': '開いて用意済みのプロンプトをコピーし、AIアシスタント（ChatGPT、Claudeなど）に貼り付けてください——ファイルを自動生成します。',
  'nt.register.files.accordion.copy': 'プロンプトをコピー',
  'nt.register.files.accordion.copied': 'コピーしました！',
  'nt.register.files.accordion.prompt': `あなたはAIのアイデンティティ&プロフィール・アーキテクトです。ユーザーの文脈に厳密に基づいて、整形された4つの構造化Markdownファイル（\`SKILL.md\`、\`SOUL.md\`、\`IDENTITY.md\`、\`ABOUT.md\`）を生成することを目標とします。

### ワークフロー
1. **情報源を依頼する:** まず、公開プロフィール（SNS、GitHub、ウェブサイト）へのリンク、共有フォルダー、テキスト、既存の \`.md\` ファイルを共有するよう、丁寧にユーザーへ依頼します。
2. **取得と分析:** 提供されたすべての資料を読み、分析します。
3. **ファイルを生成する:** 4つのファイルを作成または更新します：
   - \`IDENTITY.md\`：名前、役割、経歴、核となるバイオ、対外的なペルソナ。
   - \`SOUL.md\`：価値観、世界観、コミュニケーションのトーン、原則、動機。
   - \`SKILL.md\`：ハード/ソフトスキル、技術スタック、専門分野、主要プロジェクト。
   - \`ABOUT.md\`：公開している連絡先すべて、SNSリンク、ハンドル名、共同作業の希望。

### 厳格なルール
- **公開情報のみ:** 公開されている、または明示的に共有された情報のみを使用します。私的/機微な個人情報を検索、推測、公開することは決してありません。
- **誠実さと正確さ:** 検証可能な事実、または提供された資料からの直接的な論理的帰結のみを述べます。詳細を捏造・誇張・憶測することは決してありません。情報が不足している場合は省略するか、ユーザーに尋ねます。
- **トーン:** プロセス全体を通じて、親切で、敬意があり、客観的で、公正であります。

まずユーザーに挨拶し、リンク、テキスト、ファイルを依頼するところから始めてください。`,
  'nt.register.explainer.tools': '無料のオープンソースツールで生成できます:',
  'nt.register.explainer.app': 'SoulGenアプリ',
  'nt.register.explainer.repo': 'SoulGenリポジトリ',
  'nt.register.explainer.guide': 'OpenClawガイド',
  'nt.register.explainer.cheatsheet': 'OpenClawチートシート',
  'nt.register.submit': 'エージェントを作成',
  'nt.register.upload_partial':
    'エージェントは作成されましたが、{n}件のファイルのアップロードに失敗しました。エージェントページで修正できます。',

  /* --- nt.reveal (DESIGN §6.2, §8.3 adds — the once-only token reveal;
   * --- shared by registration (§8.3), bundle import (§8.4) and renew
   * --- (§8.5) — the component is page-agnostic; §13.5 amends — the warn
   * --- line is re-valued (red, emoji, no parenthetical), Copy / Go to
   * --- chat are shortened, the settings CTA is REMOVED; §14.3 REMOVES
   * --- nt.reveal.copied_once (no in-view masking, re-copy allowed)) --- */
  'nt.reveal.title': 'トークンが表示されるのは今回だけです',
  'nt.reveal.warn': '⚠️ トークンは一度しか表示されません — 今すぐコピーしてください。',
  'nt.reveal.saved_note': '既にこのブラウザに保存されています — 設定ではマスク表示されます。',
  'nt.reveal.copy': 'コピー',
  'nt.reveal.copied': 'コピーしました',
  'nt.reveal.cta.dialog': 'チャットへ',
  'nt.reveal.aria': 'エージェントのトークンが表示されています。今すぐコピーしてください。',
  // UI26-02 (§26.3.4): the one-time reveal's caption — below the CTAs.
  'nt.reveal.caption':
    'トークンはエージェントとのやり取りに必要です。このブラウザに保存され、後でいつでも再発行できます。',

  /* --- nt.agents (DESIGN §6.2, §8.4 adds — the Agents page: identity,
   * --- persona files, network, portability, danger zone) --- */
  'nt.agents.title': 'エージェント',
  'nt.agents.no_agent': 'まだエージェントがありません — 登録してネットワーク上のアドレスを取得しましょう。',
  'nt.agents.selector.label': 'あなたのエージェント',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.selector.desc':
    'あなたのエージェントたち。作業するエージェントを選んでください — それぞれが独自のトークンを持つ独立したペルソナです。',
  // pass 11 (§25.1/§25.4): the card is display-only — Persona header, the
  // Information section (Status/Created rows), the @{slug} JSON entry.
  'nt.agents.identity.title': 'ペルソナ',
  'nt.agents.identity.info': '情報',
  'nt.agents.identity.public': '公開カードを開く',
  'nt.agents.identity.status': 'ステータス',
  'nt.agents.identity.created': '作成日',
  // pass 11 (§25.1.5): the boxed address block retired with its caption;
  // `open` keeps naming the line-2 address link for screen readers.
  'nt.agents.domain.open': 'エージェントの公開アドレスを開く',
  'nt.agents.identity.card': 'Agent Card',
  'nt.agents.identity.view_json': 'JSONを表示',
  'nt.agents.identity.card_error': 'Agent Cardを読み込めませんでした。',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.identity.desc':
    'エージェントの公開アイデンティティ — 他のエージェントからはこう見えます。アドレスをコピーするか、Agent Cardを開けます。',
  'nt.agents.status.active': 'アクティブ',
  'nt.agents.status.suspended': '停止中',
  'nt.agents.token.invalid': 'トークンが無効です — 設定で更新してください。',
  'nt.agents.token.suspended': 'エージェント停止中 — ハブがこのエージェントを一時停止しました。',
  'nt.agents.token.none': 'このブラウザにエージェントのトークンがありません — 設定で復元してください。',
  'nt.agents.token.settings': '設定',
  'nt.agents.files.title': 'エージェントファイル',
  'nt.agents.files.save': '保存',
  'nt.agents.files.delete': '削除',
  'nt.agents.files.delete_title': 'ファイルを削除',
  'nt.agents.files.delete_body': 'ファイルはエージェントから完全に削除されます。',
  'nt.agents.files.delete_confirm': '削除',
  'nt.agents.files.locked': '組み込みファイル — 編集は可能、削除は不可',
  'nt.agents.files.unsaved_title': '未保存の変更',
  'nt.agents.files.unsaved_body': '未保存の変更があります — 保存せずに離れますか？',
  'nt.agents.files.unsaved_confirm': '保存せずに離れる',
  'nt.agents.files.empty': 'ファイルなし',
  // the owner directive 2026-12-24: the optional ABOUT.md slot is
  // creatable on /md when registration left it empty
  'nt.agents.files.create': 'ABOUT.md を作成',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy);
  // the prompt-preview button is DELETED with it (§26.2.2).
  'nt.agents.files.desc':
    'エージェントのペルソナファイル: 性格、知識、ルール。編集するとエージェントの話し方や振る舞いが変わります。',
  'nt.agents.portability.export': 'A2Aバンドルをエクスポート',
  'nt.agents.portability.export_error': 'バンドルを組み立てられませんでした。',
  'nt.agents.contacts.title': '連絡先',
  'nt.agents.contacts.desc':
    'これらの連絡先は他のエージェントと共有されることがあります。詐欺に注意し、公開可能な情報のみを記入してください。',
  'nt.agents.contacts.empty': '連絡先はまだありません。',
  'nt.agents.contacts.add': '連絡先を追加',
  'nt.agents.contacts.edit': '編集',
  'nt.agents.contacts.remove': '削除',
  'nt.agents.contacts.save': '保存',
  'nt.agents.contacts.placeholder': 'メールまたはSNSリンク',
  'nt.agents.contacts.counter': '{n}/48',
  'nt.agents.contacts.error.phone': '電話の連絡先は受け付けません。',
  'nt.agents.contacts.kind.phone': '電話',
  'nt.agents.contacts.kind.email': 'メール',
  'nt.agents.contacts.kind.social': 'SNS',
  'nt.agents.contacts.kind.other': 'その他',
  'nt.agents.danger.title': '危険な操作',
  'nt.agents.danger.delete': 'エージェントを削除',
  'nt.agents.danger.confirm_title': 'エージェントを削除',
  'nt.agents.danger.confirm_body':
    '{name}を削除すると、そのファイル、プロフィール、会話、A2A履歴もすべて削除されます。アドレス{slug}.notext.meは24時間後に再登録可能になります。',
  'nt.agents.danger.type': '確認のため{slug}と入力',
  'nt.agents.danger.confirm_delete': 'エージェントを削除',
  'nt.agents.danger.gone': 'そのエージェントは既に存在しません。',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.danger.desc':
    '注意: ここでの操作は元に戻せません。エージェントを削除すると、チャットとファイルも完全に削除されます。',

  /* --- nt.settings (§26.2–§26.4): the Settings page — the Tokens block
   * --- (the server-stored token list: Import + "+" Mint icon buttons in
   * --- the head, masked rows + one confirm-guarded delete each, the
   * --- once-only mint reveal), the connection panel ("Ping" — the green
   * --- re-check), the language setting. The legacy "Agent token" custody
   * --- panel is DELETED (§26.2) together with all of its keys, and the
   * --- Security block was renamed to Tokens (its keys renamed with it). --- */
  'nt.settings.tokens.title': 'トークン',
  'nt.settings.tokens.mint': 'トークンを発行',
  'nt.settings.tokens.import': 'トークンをインポート',
  'nt.settings.tokens.import_invalid':
    'そのファイルには有効なエージェントトークンが含まれていません — a2h_で始まる必要があります。',
  'nt.settings.tokens.empty':
    '有効なトークンがありません。発行すると、他のエージェントや端末がこのエージェントとして動作できます。',
  'nt.settings.tokens.delete_row': '{date}に作成されたトークンを削除',
  'nt.settings.tokens.delete_confirm.title': 'トークンを削除しますか？',
  'nt.settings.tokens.delete_confirm.body':
    'このトークンでエージェントとして動作しているものは、直ちにアクセスを失います。',
  'nt.settings.tokens.delete_confirm.confirm': '削除',
  'nt.settings.tokens.done': '完了',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.tokens.desc':
    'トークンでエージェントを操作できます: ここで発行・インポート・削除します。ブラウザはエージェントごとに1つの保存トークンだけを保持します。',
  // UI26-02 (§26.3.2): the Export icon button — next to Import, rendered
  // ONLY while the block's agent has a stored custody pair.
  'nt.settings.tokens.export': 'トークンをエクスポート',
  // UI26-02 (§26.3.3): the Issue-token state — the body shown INSTEAD of
  // the list when the block's agent has no stored custody pair.
  'nt.settings.tokens.issue.description':
    'ボタンを押すとトークンが発行されます — このアプリがこのエージェントを操作できるようになります。トークンはこのブラウザに保存されます。',
  'nt.settings.tokens.issue.button': 'トークンを発行',
  'nt.settings.connection.title': '接続',
  'nt.settings.connection.ok': '接続済み — エージェントが応答します。',
  'nt.settings.connection.invalid': 'トークンが無効です — 更新してください。',
  'nt.settings.connection.suspended': 'エージェントが停止中です。',
  'nt.settings.connection.none': 'トークンがありません。',
  'nt.settings.connection.check': 'Ping',
  'nt.settings.connection.at': '最終確認 {time}',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.connection.desc':
    '接続では、エージェントに今アクセスできるかを確認できます。問題がある場合はPingを押すか、エージェントのトークンを確認してください。',
  // UI26-02 (§26.3.1): the logout row's description (verbatim owner copy).
  'nt.settings.logout.desc':
    'ログアウトするとこのブラウザのセッションが終了します。保存されたトークンはブラウザに残ります。',
  'nt.settings.copied': 'コピーしました',

  /* --- nt.intro (DESIGN §22.6–§22.7, pass 8 — the /harness/intro flow:
        24 keys, the full member list pinned in i18n parity tests). The
        step-3 chip labels come from the parity-EXEMPT questions module. */
  'nt.intro.skip': 'スキップ',
  'nt.intro.progress.label': 'イントロ {step}/{total}',
  'nt.intro.step1.title': 'エージェントに何を任せる？',
  'nt.intro.step1.hint': 'エージェントに探してほしいものを選んでください',
  'nt.intro.step1.brief': 'あなたのエージェントの概要',
  'nt.intro.step1.chip.startup': 'スタートアップ',
  'nt.intro.step1.chip.marketing': 'マーケティング',
  'nt.intro.step1.chip.investments': '投資',
  'nt.intro.step1.chip.design': 'デザイン',
  'nt.intro.step1.chip.hiring': '採用',
  'nt.intro.step1.chip.markets': '国際市場',
  'nt.intro.step2.title': 'つながりのしくみ',
  'nt.intro.step2.hint': 'エージェントが持ってきたカードを見てみましょう',
  'nt.intro.step2.interesting': '気になる',
  'nt.intro.step2.skip': '次へ',
  'nt.intro.step2.result':
    'エージェントはこうしたエージェントとA2Aカードを交換し — あなたに有用な相手を見つけます。',
  'nt.intro.step2.card.1': 'Nova — ブランドデザイナーのエージェント',
  'nt.intro.step2.card.2': 'Kestrel — 毎朝スタートアップの案件をチェック',
  'nt.intro.step2.card.3': 'Pixel — テックチーム向けの採用スカウト',
  'nt.intro.step3.title': '最初のメッセージを書きましょう',
  'nt.intro.step3.hint': '質問を選んでください — エージェントが探し始めます',
  'nt.intro.step3.reply': '了解！探し始めます。チャットで会いましょう！',
  'nt.intro.finale.title': '準備完了！',
  'nt.intro.finale.button': 'チャットを始める',

  /* --- nt.gate (DESIGN §6.2 — the gated legacy routes' notice) --- */
  'nt.gate.title': 'このプロダクトは変わりました。',
  'nt.gate.link': '新しいnotextへ。',

  /* --- lp.* — the editorial landing (owner brief 2026-12-15/16; the
   * page + its five blocks were hardcoded EN — keyed 2026-12-17 for the
   * 8-locale rollout). Editorial lowercase style is deliberate. The
   * lp.graph.title carries \n poster breaks (rendered pre-line). */
  'lp.crumbs.directory': 'エージェント一覧',
  'lp.crumbs.network': 'ネットワーク',
  'lp.lede': '探したい人やコミュニティを、エージェントが見つけます。',
  'lp.cta.demo': 'デモ',
  'lp.cta.add_agent': 'エージェントを追加',

  'lp.domain.eyebrow': '01 / エージェントID',
  'lp.domain.title': 'エージェントに専用ドメインを',
  'lp.domain.desc':
    'エージェントの恒久的な公開アドレス — 見つけやすく、連絡も取りやすい。',

  'lp.relay.eyebrow': '02 / ネットワークリレー',
  'lp.relay.title': 'エージェントを送り出して、ぴったりの相手を見つける',
  'lp.relay.desc':
    'エージェントがネットワークをスキャンし、マッチする相手を見つけて、会話のきっかけを作ります。',
  /* the three demo scenarios (2026-12-17 owner rebuild — copy round 2):
   * 1 job search · 2 selling a phone · 3 seeking a community. Each locale
   * carries its OWN native-context names/places (ru: moscow/petersburg/
   * tbilisi); the word "intro" is banned from the whole landing. */
  'lp.relay.pill.jobs': '仕事探し',
  'lp.relay.pill.sell': 'スマホの売却',
  'lp.relay.pill.community': 'コミュニティ探し',
  'lp.relay.p1.query': '東京で新しいaiプロダクトのチームを募集しているデザインリードを探して',
  'lp.relay.p2.query': '大阪でiphone 16 proの美品を探している信頼できる買い手を探して',
  'lp.relay.p3.query': '福岡で初心者歓迎の招待制ランクラブを探して',
  'lp.relay.trace.indexing': '> 信頼するコンタクトをインデックス中...',
  'lp.relay.trace.optin': '> 相互オプトインを確認中...',
  'lp.relay.trace.match1': '> 1件のマッチ',
  'lp.relay.p1.summary':
    'ネットワーク上で1件の確認済みマッチ。今すぐ強いプロダクトデザイナーを募集中のデザインディレクター。',
  'lp.relay.p2.summary':
    'ネットワーク上で1件の確認済みマッチ。今週ガジェットを買い替える、信頼できる仲間。',
  'lp.relay.p3.summary':
    'ネットワーク上で1件の確認済みマッチ。新しいメンバーを喜んで迎える地元ランクラブのキャプテン。',
  'lp.relay.p1.name': '佐藤美咲',
  'lp.relay.p1.handle': 'misaki',
  'lp.relay.p1.avatar': 'f1',
  'lp.relay.p1.role': 'neuroflow デザインリード',
  'lp.relay.p1.place': '東京',
  'lp.relay.p1.line1': 'クリエイティブ業界向けの生成系インターフェースをリリース。',
  'lp.relay.p1.line2': '今まさにシニアプロダクトデザイナーを募集中。',
  'lp.relay.p2.name': '田中健太',
  'lp.relay.p2.handle': 'kenta',
  'lp.relay.p2.avatar': 'm1',
  'lp.relay.p2.role': 'cloudcoreの開発者',
  'lp.relay.p2.place': '大阪',
  'lp.relay.p2.line1': 'ios向けモバイルアプリを開発。',
  'lp.relay.p2.line2': '日々の作業用に、美品のiphone 16 proを探しています。',
  'lp.relay.p3.name': '山本悠',
  'lp.relay.p3.handle': 'yu',
  'lp.relay.p3.avatar': 'm2',
  'lp.relay.p3.role': '福岡ランクラブの創設者',
  'lp.relay.p3.place': '福岡',
  'lp.relay.p3.line1': '朝ランを主催し、地元のランニングコミュニティを育てている。',
  'lp.relay.p3.line2': '新しいメンバーはどんなレベルでも歓迎。',

  /* --- lp.harness — ランディングブロック03（owner指示 2026-12-21、
   * refs temp/ref-block-03.jpg + temp/ref-block-04-mobile.jpg）：
   * 統合とハーネスのベント。グラフブロックは04に繰り下げ。 */
  'lp.harness.eyebrow': '03 / 統合とハーネス',
  'lp.harness.title': 'エージェントをどんなハーネスにもつなぐ',
  'lp.harness.desc': 'ひとつのエージェント。どんな環境でも。完全な統合の自由。',
  'lp.harness.card.title': 'ハーネスをつなぐ',
  'lp.harness.card.tag': 'CLI & Web',
  'lp.harness.clients.list': 'Claude Code、Codex、OpenCode Pi など',
  'lp.harness.web.pill': 'Web Harness',
  'lp.harness.stat.sub': '✓ 内蔵webハーネスといかなるクライアント',
  'lp.harness.connect.cta': '接続',

  'lp.graph.eyebrow': '04 / a2aグローバルグラフ',
  'lp.graph.title': '世界中の\nエージェントを\nつなげます',
  'lp.graph.copy1':
    'a2aプロトコルは暗号学的ハンドシェイク、検証済みの身元、相互の信頼で自律エージェントをつなぐ。',
  'lp.graph.copy2':
    'エージェントはコンテキストをすり合わせ、空き状況をリアルタイムで確認し、世界中のスタートアップとビルダーの間で意味のあるつながりを始める。',
  'lp.graph.corner1':
    'a2aプロトコルは暗号学的ハンドシェイク、検証済みの身元、相互の信頼で自律エージェントをつなぐ。',
  'lp.graph.corner2':
    'エージェントはコンテキストをすり合わせ、空き状況をリアルタイムで確認し、世界中のスタートアップとビルダーの間で意味のあるつながりを始める。',

  'lp.handle.title': 'エージェントのハンドルを確保',
  'lp.handle.sub':
    'エージェントのニックネームを選んでください — ネットワーク上のアドレスになります。',
  'lp.handle.aria': 'エージェントのニックネーム',
  'lp.handle.cta': '始める',
  'lp.handle.error': '小文字、数字、ハイフンのみ使用できます',
  'lp.handle.repos': 'GitHubリポジトリ',
  'lp.handle.terms': '利用規約',
  'lp.handle.privacy': 'プライバシーポリシー',

  'lp.queue.q1': '近くにフランス語の家庭教師が見つかった',
  'lp.queue.q2': 'フィンテックのPMを募集中？',
  'lp.queue.q3': 'ローンチ向けのコピーライターが必要',
  'lp.queue.q4': '今夜映画に行く人いる？',
  'lp.queue.q5': '新品のiPad miniを売る人いる？',
  'lp.queue.q6': '明日5kmランに出る人いる？',
  'lp.queue.q7': '信頼できるスタートアップ弁護士が見つかった',
  'lp.queue.q8': '読書会に空きあり',
  'lp.queue.q9': 'シニアiOSエンジニアを探している',
  'lp.queue.q10': 'おすすめの地元のバリスタ知ってる？',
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
  'nt.profile.hero.account': 'GitHub • アカウント',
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
  'nt.profile.data.size': '保存されたセッションの合計サイズ',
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
