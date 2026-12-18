/**
 * «Политика в отношении обработки персональных данных» (task 252):
 * the OWNER'S VERBATIM (2026-12-18) — the full Roskomnadzor-style
 * 152-FZ policy; operator = notext.me; contact me@notext.me. Applied
 * as-is (placeholders replaced with notext.me). EN variant = faithful
 * translation.
 */
import type { LegalDoc } from './types';

export const privacyRu: LegalDoc = {
  title: 'Политика в отношении обработки персональных данных',
  effective: 'Редакция от 18 декабря 2026 г.',
  blocks: [
    { kind: 'h2', text: '1. Общие положения' },
    {
      kind: 'p',
      text:
        'Настоящая политика обработки персональных данных составлена в соответствии ' +
        'с требованиями Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных» ' +
        '(далее — Закон о персональных данных) и определяет порядок обработки персональных ' +
        'данных и меры по обеспечению безопасности персональных данных, предпринимаемые ' +
        'notext.me (далее — Оператор).'
    },
    {
      kind: 'p',
      text:
        '1.1. Оператор ставит своей важнейшей целью и условием осуществления своей ' +
        'деятельности соблюдение прав и свобод человека и гражданина при обработке его ' +
        'персональных данных, в том числе защиты прав на неприкосновенность частной жизни, ' +
        'личную и семейную тайну.'
    },
    {
      kind: 'p',
      text:
        '1.2. Настоящая политика Оператора в отношении обработки персональных данных ' +
        '(далее — Политика) применяется ко всей информации, которую Оператор может получить ' +
        'о посетителях веб-сайта https://notext.me.'
    },
    { kind: 'h2', text: '2. Основные понятия, используемые в Политике' },
    {
      kind: 'p',
      text:
        '2.1. Автоматизированная обработка персональных данных — обработка персональных ' +
        'данных с помощью средств вычислительной техники.'
    },
    {
      kind: 'p',
      text:
        '2.2. Блокирование персональных данных — временное прекращение обработки ' +
        'персональных данных (за исключением случаев, если обработка необходима для ' +
        'уточнения персональных данных).'
    },
    {
      kind: 'p',
      text:
        '2.3. Веб-сайт — совокупность графических и информационных материалов, а также ' +
        'программ для ЭВМ и баз данных, обеспечивающих их доступность в сети интернет ' +
        'по сетевому адресу https://notext.me.'
    },
    {
      kind: 'p',
      text:
        '2.4. Информационная система персональных данных — совокупность содержащихся ' +
        'в базах данных персональных данных и обеспечивающих их обработку информационных ' +
        'технологий и технических средств.'
    },
    {
      kind: 'p',
      text:
        '2.5. Обезличивание персональных данных — действия, в результате которых ' +
        'невозможно определить без использования дополнительной информации принадлежность ' +
        'персональных данных конкретному Пользователю или иному субъекту персональных данных.'
    },
    {
      kind: 'p',
      text:
        '2.6. Обработка персональных данных — любое действие (операция) или совокупность ' +
        'действий (операций), совершаемых с использованием средств автоматизации или без ' +
        'использования таких средств с персональными данными, включая сбор, запись, ' +
        'систематизацию, накопление, хранение, уточнение (обновление, изменение), извлечение, ' +
        'использование, передачу (распространение, предоставление, доступ), обезличивание, ' +
        'блокирование, удаление, уничтожение персональных данных.'
    },
    {
      kind: 'p',
      text:
        '2.7. Оператор — государственный орган, муниципальный орган, юридическое или ' +
        'физическое лицо, самостоятельно или совместно с другими лицами организующие и/или ' +
        'осуществляющие обработку персональных данных, а также определяющие цели обработки ' +
        'персональных данных, состав персональных данных, подлежащих обработке, действия ' +
        '(операции), совершаемые с персональными данными.'
    },
    {
      kind: 'p',
      text:
        '2.8. Персональные данные — любая информация, относящаяся прямо или косвенно ' +
        'к определенному или определяемому Пользователю веб-сайта https://notext.me.'
    },
    {
      kind: 'p',
      text:
        '2.9. Персональные данные, разрешенные субъектом персональных данных для ' +
        'распространения, — персональные данные, доступ неограниченного круга лиц к которым ' +
        'предоставлен субъектом персональных данных путем дачи согласия на обработку ' +
        'персональных данных, разрешенных субъектом персональных данных для распространения ' +
        'в порядке, предусмотренном Законом о персональных данных (далее — персональные ' +
        'данные, разрешенные для распространения).'
    },
    {
      kind: 'p',
      text: '2.10. Пользователь — любой посетитель веб-сайта https://notext.me.'
    },
    {
      kind: 'p',
      text:
        '2.11. Предоставление персональных данных — действия, направленные на раскрытие ' +
        'персональных данных определенному лицу или определенному кругу лиц.'
    },
    {
      kind: 'p',
      text:
        '2.12. Распространение персональных данных — любые действия, направленные на ' +
        'раскрытие персональных данных неопределенному кругу лиц (передача персональных ' +
        'данных) или на ознакомление с персональными данными неограниченного круга лиц, ' +
        'в том числе обнародование персональных данных в средствах массовой информации, ' +
        'размещение в информационно-телекоммуникационных сетях или предоставление доступа ' +
        'к персональным данным каким-либо иным способом.'
    },
    {
      kind: 'p',
      text:
        '2.13. Трансграничная передача персональных данных — передача персональных данных ' +
        'на территорию иностранного государства органу власти иностранного государства, ' +
        'иностранному физическому или иностранному юридическому лицу.'
    },
    {
      kind: 'p',
      text:
        '2.14. Уничтожение персональных данных — любые действия, в результате которых ' +
        'персональные данные уничтожаются безвозвратно с невозможностью дальнейшего ' +
        'восстановления содержания персональных данных в информационной системе ' +
        'персональных данных и/или уничтожаются материальные носители персональных данных.'
    },
    { kind: 'h2', text: '3. Основные права и обязанности Оператора' },
    { kind: 'p', text: '3.1. Оператор имеет право:' },
    {
      kind: 'list',
      items: [
        'получать от субъекта персональных данных достоверные информацию и/или документы, содержащие персональные данные;',
        'в случае отзыва субъектом персональных данных согласия на обработку персональных данных, а также направления обращения с требованием о прекращении обработки персональных данных, Оператор вправе продолжить обработку персональных данных без согласия субъекта персональных данных при наличии оснований, указанных в Законе о персональных данных;',
        'самостоятельно определять состав и перечень мер, необходимых и достаточных для обеспечения выполнения обязанностей, предусмотренных Законом о персональных данных и принятыми в соответствии с ним нормативными правовыми актами, если иное не предусмотрено Законом о персональных данных или другими федеральными законами.'
      ]
    },
    { kind: 'p', text: '3.2. Оператор обязан:' },
    {
      kind: 'list',
      items: [
        'предоставлять субъекту персональных данных по его просьбе информацию, касающуюся обработки его персональных данных;',
        'организовывать обработку персональных данных в порядке, установленном действующим законодательством РФ;',
        'отвечать на обращения и запросы субъектов персональных данных и их законных представителей в соответствии с требованиями Закона о персональных данных;',
        'сообщать в уполномоченный орган по защите прав субъектов персональных данных по запросу этого органа необходимую информацию в течение 10 дней с даты получения такого запроса;',
        'публиковать или иным образом обеспечивать неограниченный доступ к настоящей Политике в отношении обработки персональных данных;',
        'принимать правовые, организационные и технические меры для защиты персональных данных от неправомерного или случайного доступа к ним, уничтожения, изменения, блокирования, копирования, предоставления, распространения персональных данных, а также от иных неправомерных действий в отношении персональных данных;',
        'прекратить передачу (распространение, предоставление, доступ) персональных данных, прекратить обработку и уничтожить персональные данные в порядке и случаях, предусмотренных Законом о персональных данных;',
        'исполнять иные обязанности, предусмотренные Законом о персональных данных.'
      ]
    },
    { kind: 'h2', text: '4. Основные права и обязанности субъектов персональных данных' },
    { kind: 'p', text: '4.1. Субъекты персональных данных имеют право:' },
    {
      kind: 'list',
      items: [
        'получать информацию, касающуюся обработки его персональных данных, за исключением случаев, предусмотренных федеральными законами. Сведения предоставляются субъекту персональных данных Оператором в доступной форме, и в них не должны содержаться персональные данные, относящиеся к другим субъектам персональных данных, за исключением случаев, когда имеются законные основания для раскрытия таких персональных данных. Перечень информации и порядок ее получения установлен Законом о персональных данных;',
        'требовать от оператора уточнения его персональных данных, их блокирования или уничтожения в случае, если персональные данные являются неполными, устаревшими, неточными, незаконно полученными или не являются необходимыми для заявленной цели обработки, а также принимать предусмотренные законом меры по защите своих прав;',
        'выдвигать условие предварительного согласия при обработке персональных данных в целях продвижения на рынке товаров, работ и услуг;',
        'на отзыв согласия на обработку персональных данных, а также на направление требования о прекращении обработки персональных данных;',
        'обжаловать в уполномоченный орган по защите прав субъектов персональных данных или в судебном порядке неправомерные действия или бездействие Оператора при обработке его персональных данных;',
        'на осуществление иных прав, предусмотренных законодательством РФ.'
      ]
    },
    { kind: 'p', text: '4.2. Субъекты персональных данных обязаны:' },
    {
      kind: 'list',
      items: [
        'предоставлять Оператору достоверные данные о себе;',
        'сообщать Оператору об уточнении (обновлении, изменении) своих персональных данных.'
      ]
    },
    {
      kind: 'p',
      text:
        '4.3. Лица, передавшие Оператору недостоверные сведения о себе, либо сведения ' +
        'о другом субъекте персональных данных без согласия последнего, несут ' +
        'ответственность в соответствии с законодательством РФ.'
    },
    { kind: 'h2', text: '5. Принципы обработки персональных данных' },
    { kind: 'p', text: '5.1. Обработка персональных данных осуществляется на законной и справедливой основе.' },
    {
      kind: 'p',
      text:
        '5.2. Обработка персональных данных ограничивается достижением конкретных, ' +
        'заранее определенных и законных целей. Не допускается обработка персональных ' +
        'данных, несовместимая с целями сбора персональных данных.'
    },
    {
      kind: 'p',
      text:
        '5.3. Не допускается объединение баз данных, содержащих персональные данные, ' +
        'обработка которых осуществляется в целях, несовместимых между собой.'
    },
    { kind: 'p', text: '5.4. Обработке подлежат только персональные данные, которые отвечают целям их обработки.' },
    {
      kind: 'p',
      text:
        '5.5. Содержание и объем обрабатываемых персональных данных соответствуют ' +
        'заявленным целям обработки. Не допускается избыточность обрабатываемых ' +
        'персональных данных по отношению к заявленным целям их обработки.'
    },
    {
      kind: 'p',
      text:
        '5.6. При обработке персональных данных обеспечивается точность персональных ' +
        'данных, их достаточность, а в необходимых случаях и актуальность по отношению ' +
        'к целям обработки персональных данных. Оператор принимает необходимые меры ' +
        'и/или обеспечивает их принятие по удалению или уточнению неполных или неточных данных.'
    },
    {
      kind: 'p',
      text:
        '5.7. Хранение персональных данных осуществляется в форме, позволяющей определить ' +
        'субъекта персональных данных, не дольше, чем этого требуют цели обработки ' +
        'персональных данных, если срок хранения персональных данных не установлен ' +
        'федеральным законом, договором, стороной которого, выгодоприобретателем или ' +
        'поручителем по которому является субъект персональных данных. Обрабатываемые ' +
        'персональные данные уничтожаются либо обезличиваются по достижении целей ' +
        'обработки или в случае утраты необходимости в достижении этих целей, если иное ' +
        'не предусмотрено федеральным законом.'
    },
    { kind: 'h2', text: '6. Цели обработки персональных данных' },
    {
      kind: 'list',
      items: [
        'Цель обработки — предоставление доступа Пользователю к сервисам, информации и/или материалам, содержащимся на веб-сайте.',
        'Персональные данные: фамилия, имя, отчество; электронный адрес; номера телефонов; год, месяц, дата и место рождения; фотографии; сведения об образовании, профессии, специальности и квалификации, реквизиты документов об образовании.',
        'Правовые основания — Федеральный закон «Об информации, информационных технологиях и о защите информации» от 27.07.2006 № 149-ФЗ.',
        'Виды обработки персональных данных — сбор, запись, систематизация, накопление, хранение, уничтожение и обезличивание персональных данных.'
      ]
    },
    { kind: 'h2', text: '7. Условия обработки персональных данных' },
    {
      kind: 'p',
      text: '7.1. Обработка персональных данных осуществляется с согласия субъекта персональных данных на обработку его персональных данных.'
    },
    {
      kind: 'p',
      text:
        '7.2. Обработка персональных данных необходима для достижения целей, ' +
        'предусмотренных международным договором Российской Федерации или законом, ' +
        'для осуществления возложенных законодательством Российской Федерации на ' +
        'оператора функций, полномочий и обязанностей.'
    },
    {
      kind: 'p',
      text:
        '7.3. Обработка персональных данных необходима для осуществления правосудия, ' +
        'исполнения судебного акта, акта другого органа или должностного лица, подлежащих ' +
        'исполнению в соответствии с законодательством Российской Федерации об ' +
        'исполнительном производстве.'
    },
    {
      kind: 'p',
      text:
        '7.4. Обработка персональных данных необходима для исполнения договора, стороной ' +
        'которого либо выгодоприобретателем или поручителем по которому является субъект ' +
        'персональных данных, а также для заключения договора по инициативе субъекта ' +
        'персональных данных или договора, по которому субъект персональных данных будет ' +
        'являться выгодоприобретателем или поручителем.'
    },
    {
      kind: 'p',
      text:
        '7.5. Обработка персональных данных необходима для осуществления прав и законных ' +
        'интересов оператора или третьих лиц либо для достижения общественно значимых ' +
        'целей при условии, что при этом не нарушаются права и свободы субъекта ' +
        'персональных данных.'
    },
    {
      kind: 'p',
      text:
        '7.6. Осуществляется обработка персональных данных, доступ неограниченного круга ' +
        'лиц к которым предоставлен субъектом персональных данных либо по его просьбе ' +
        '(далее — общедоступные персональные данные).'
    },
    {
      kind: 'p',
      text:
        '7.7. Осуществляется обработка персональных данных, подлежащих опубликованию ' +
        'или обязательному раскрытию в соответствии с федеральным законом.'
    },
    {
      kind: 'h2',
      text: '8. Порядок сбора, хранения, передачи и других видов обработки персональных данных'
    },
    {
      kind: 'p',
      text:
        'Безопасность персональных данных, которые обрабатываются Оператором, ' +
        'обеспечивается путем реализации правовых, организационных и технических мер, ' +
        'необходимых для выполнения в полном объеме требований действующего ' +
        'законодательства в области защиты персональных данных.'
    },
    {
      kind: 'p',
      text:
        '8.1. Оператор обеспечивает сохранность персональных данных и принимает все ' +
        'возможные меры, исключающие доступ к персональным данным неуполномоченных лиц.'
    },
    {
      kind: 'p',
      text:
        '8.2. Персональные данные Пользователя никогда, ни при каких условиях не будут ' +
        'переданы третьим лицам, за исключением случаев, связанных с исполнением ' +
        'действующего законодательства либо в случае, если субъектом персональных данных ' +
        'дано согласие Оператору на передачу данных третьему лицу для исполнения ' +
        'обязательств по гражданско-правовому договору.'
    },
    {
      kind: 'p',
      text:
        '8.3. В случае выявления неточностей в персональных данных, Пользователь может ' +
        'актуализировать их самостоятельно, путем направления Оператору уведомления ' +
        'на адрес электронной почты Оператора me@notext.me с пометкой «Актуализация ' +
        'персональных данных».'
    },
    {
      kind: 'p',
      text:
        '8.4. Срок обработки персональных данных определяется достижением целей, для ' +
        'которых были собраны персональные данные, если иной срок не предусмотрен ' +
        'договором или действующим законодательством.'
    },
    {
      kind: 'p',
      text:
        'Пользователь может в любой момент отозвать свое согласие на обработку ' +
        'персональных данных, направив Оператору уведомление посредством электронной ' +
        'почты на электронный адрес Оператора me@notext.me с пометкой «Отзыв согласия ' +
        'на обработку персональных данных».'
    },
    {
      kind: 'p',
      text:
        '8.5. Вся информация, которая собирается сторонними сервисами, в том числе ' +
        'платежными системами, средствами связи и другими поставщиками услуг, хранится ' +
        'и обрабатывается указанными лицами (Операторами) в соответствии с их ' +
        'Пользовательским соглашением и Политикой конфиденциальности. Субъект ' +
        'персональных данных и/или с указанными документами. Оператор не несет ' +
        'ответственность за действия третьих лиц, в том числе указанных в настоящем ' +
        'пункте поставщиков услуг.'
    },
    {
      kind: 'p',
      text:
        '8.6. Установленные субъектом персональных данных запреты на передачу (кроме ' +
        'предоставления доступа), а также на обработку или условия обработки (кроме ' +
        'получения доступа) персональных данных, разрешенных для распространения, ' +
        'не действуют в случаях обработки персональных данных в государственных, ' +
        'общественных и иных публичных интересах, определенных законодательством РФ.'
    },
    {
      kind: 'p',
      text: '8.7. Оператор при обработке персональных данных обеспечивает конфиденциальность персональных данных.'
    },
    {
      kind: 'p',
      text:
        '8.8. Оператор осуществляет хранение персональных данных в форме, позволяющей ' +
        'определить субъекта персональных данных, не дольше, чем этого требуют цели ' +
        'обработки персональных данных, если срок хранения персональных данных не ' +
        'установлен федеральным законом, договором, стороной которого, выгодоприобретателем ' +
        'или поручителем по которому является субъект персональных данных.'
    },
    {
      kind: 'p',
      text:
        '8.9. Условием прекращения обработки персональных данных может являться достижение ' +
        'целей обработки персональных данных, истечение срока действия согласия субъекта ' +
        'персональных данных, отзыв согласия субъектом персональных данных или требование ' +
        'о прекращении обработки персональных данных, а также выявление неправомерной ' +
        'обработки персональных данных.'
    },
    {
      kind: 'h2',
      text: '9. Перечень действий, производимых Оператором с полученными персональными данными'
    },
    {
      kind: 'p',
      text:
        '9.1. Оператор осуществляет сбор, запись, систематизацию, накопление, хранение, ' +
        'уточнение (обновление, изменение), извлечение, использование, передачу ' +
        '(распространение, предоставление, доступ), обезличивание, блокирование, удаление ' +
        'и уничтожение персональных данных.'
    },
    {
      kind: 'p',
      text:
        '9.2. Оператор осуществляет автоматизированную обработку персональных данных ' +
        'с получением и/или передачей полученной информации по ' +
        'информационно-телекоммуникационным сетям или без таковой.'
    },
    { kind: 'h2', text: '10. Трансграничная передача персональных данных' },
    {
      kind: 'p',
      text:
        '10.1. Оператор до начала осуществления деятельности по трансграничной передаче ' +
        'персональных данных обязан уведомить уполномоченный орган по защите прав ' +
        'субъектов персональных данных о своем намерении осуществлять трансграничную ' +
        'передачу персональных данных (такое уведомление направляется отдельно от ' +
        'уведомления о намерении осуществлять обработку персональных данных).'
    },
    {
      kind: 'p',
      text:
        '10.2. Оператор до подачи вышеуказанного уведомления обязан получить от органов ' +
        'власти иностранного государства, иностранных физических лиц, иностранных ' +
        'юридических лиц, которым планируется трансграничная передача персональных данных, ' +
        'соответствующие сведения.'
    },
    { kind: 'h2', text: '11. Конфиденциальность персональных данных' },
    {
      kind: 'p',
      text:
        'Оператор и иные лица, получившие доступ к персональным данным, обязаны не ' +
        'раскрывать третьим лицам и не распространять персональные данные без согласия ' +
        'субъекта персональных данных, если иное не предусмотрено федеральным законом.'
    },
    { kind: 'h2', text: '12. Заключительные положения' },
    {
      kind: 'p',
      text:
        '12.1. Пользователь может получить любые разъяснения по интересующим вопросам, ' +
        'касающимся обработки его персональных данных, обратившись к Оператору с помощью ' +
        'электронной почты me@notext.me.'
    },
    {
      kind: 'p',
      text:
        '12.2. В данном документе будут отражены любые изменения политики обработки ' +
        'персональных данных Оператором. Политика действует бессрочно до замены ее ' +
        'новой версией.'
    },
    {
      kind: 'p',
      text:
        '12.3. Актуальная версия Политики в свободном доступе расположена в сети ' +
        'Интернет по адресу https://notext.me.'
    }
  ]
};

export const privacyEn: LegalDoc = {
  title: 'Personal Data Processing Policy',
  effective: 'Revision of December 18, 2026',
  blocks: [
    { kind: 'h2', text: '1. General provisions' },
    {
      kind: 'p',
      text:
        'This personal data processing policy is drafted in accordance with the ' +
        'requirements of Federal Law No. 152-FZ of 27.07.2006 "On Personal Data" (the ' +
        '"Personal Data Law") and defines the procedure for processing personal data and ' +
        'the personal-data security measures applied by notext.me (the "Operator").'
    },
    {
      kind: 'p',
      text:
        '1.1. The Operator regards the observance of human and civil rights and ' +
        'freedoms in the processing of personal data — including the protection of the ' +
        'rights to privacy, personal and family secrets — as its most important goal ' +
        'and a condition of its activity.'
    },
    {
      kind: 'p',
      text:
        '1.2. This Policy applies to all information the Operator may obtain about the ' +
        'visitors of the website https://notext.me.'
    },
    { kind: 'h2', text: '2. Terms used in the Policy' },
    { kind: 'p', text: '2.1. Automated processing of personal data — processing by means of computing equipment.' },
    {
      kind: 'p',
      text:
        '2.2. Blocking of personal data — a temporary cessation of processing (except ' +
        'where processing is necessary to rectify the personal data).'
    },
    {
      kind: 'p',
      text:
        '2.3. Website — the set of graphic and informational materials, software and ' +
        'databases making them accessible on the internet at the network address ' +
        'https://notext.me.'
    },
    {
      kind: 'p',
      text:
        '2.4. Personal data information system — the set of personal data contained in ' +
        'databases and the information technologies and technical means ensuring their ' +
        'processing.'
    },
    {
      kind: 'p',
      text:
        '2.5. Depersonalisation of personal data — actions making it impossible, without ' +
        'additional information, to attribute personal data to a particular User or ' +
        'another personal-data subject.'
    },
    {
      kind: 'p',
      text:
        '2.6. Processing of personal data — any action (operation) or set of actions ' +
        'performed with personal data with or without automation, including collection, ' +
        'recording, systematisation, accumulation, storage, rectification (updating, ' +
        'modification), retrieval, use, transfer (dissemination, provision, access), ' +
        'depersonalisation, blocking, deletion and destruction.'
    },
    {
      kind: 'p',
      text:
        '2.7. Operator — a state or municipal body, a legal or natural person that, ' +
        'alone or jointly with others, organises and/or carries out the processing of ' +
        'personal data and determines the purposes, the composition of the data to be ' +
        'processed and the actions performed with them.'
    },
    {
      kind: 'p',
      text:
        '2.8. Personal data — any information relating directly or indirectly to a ' +
        'defined or definable User of the website https://notext.me.'
    },
    {
      kind: 'p',
      text:
        '2.9. Personal data permitted for dissemination — personal data whose access ' +
        'is granted to an unlimited circle of persons by the data subject\'s consent, ' +
        'in the manner prescribed by the Personal Data Law.'
    },
    { kind: 'p', text: '2.10. User — any visitor of the website https://notext.me.' },
    {
      kind: 'p',
      text:
        '2.11. Provision of personal data — actions aimed at disclosing personal data ' +
        'to a defined person or a defined circle of persons.'
    },
    {
      kind: 'p',
      text:
        '2.12. Dissemination of personal data — any actions aimed at disclosing personal ' +
        'data to an undefined circle of persons (transfer) or at familiarising an ' +
        'unlimited circle of persons with them, including publication in the mass media, ' +
        'placement in information and telecommunications networks or any other provision ' +
        'of access.'
    },
    {
      kind: 'p',
      text:
        '2.13. Cross-border transfer of personal data — the transfer of personal data ' +
        'to the territory of a foreign state, to a foreign authority, foreign natural ' +
        'person or foreign legal entity.'
    },
    {
      kind: 'p',
      text:
        '2.14. Destruction of personal data — any actions resulting in the irrevocable ' +
        'destruction of personal data with no possibility of further restoration in the ' +
        'personal data information system and/or the destruction of the physical media.'
    },
    { kind: 'h2', text: '3. Principal rights and obligations of the Operator' },
    { kind: 'p', text: '3.1. The Operator has the right to:' },
    {
      kind: 'list',
      items: [
        'receive truthful information and/or documents containing personal data from the data subject;',
        'continue processing the personal data without the data subject\'s consent, after a consent withdrawal or a request to stop processing, where the grounds listed in the Personal Data Law exist;',
        'independently determine the composition and the list of measures necessary and sufficient to fulfil the duties under the Personal Data Law and the acts adopted under it, unless otherwise provided.'
      ]
    },
    { kind: 'p', text: '3.2. The Operator is obliged to:' },
    {
      kind: 'list',
      items: [
        'provide the data subject, at their request, with information concerning the processing of their personal data;',
        'organise the processing of personal data in the manner established by the effective legislation of the Russian Federation;',
        'respond to the requests of data subjects and their lawful representatives in accordance with the Personal Data Law;',
        'report to the authorised personal-data protection body, at its request, the necessary information within 10 days of receiving the request;',
        'publish or otherwise ensure unrestricted access to this Policy;',
        'take legal, organisational and technical measures to protect personal data against unlawful or accidental access, destruction, modification, blocking, copying, provision, dissemination and other unlawful actions;',
        'stop the transfer (dissemination, provision, access) of personal data, stop the processing and destroy the personal data in the manner and cases provided by the Personal Data Law;',
        'fulfil other duties provided by the Personal Data Law.'
      ]
    },
    { kind: 'h2', text: '4. Principal rights and obligations of data subjects' },
    { kind: 'p', text: '4.1. Data subjects have the right to:' },
    {
      kind: 'list',
      items: [
        'receive information concerning the processing of their personal data (except the cases provided by federal laws); the information is provided in an accessible form and must not contain other subjects\' personal data unless disclosure is lawful;',
        'demand rectification, blocking or destruction of their personal data if they are incomplete, outdated, inaccurate, unlawfully obtained or unnecessary for the stated purpose, and take the lawful measures to protect their rights;',
        'make consent to processing for the promotion of goods, works and services conditional;',
        'withdraw the consent to processing and file a demand to stop the processing;',
        'appeal unlawful actions or inaction of the Operator to the authorised body or a court;',
        'exercise other rights provided by the legislation of the Russian Federation.'
      ]
    },
    { kind: 'p', text: '4.2. Data subjects are obliged to:' },
    {
      kind: 'list',
      items: [
        'provide the Operator with truthful data about themselves;',
        'notify the Operator about the rectification (updating, modification) of their personal data.'
      ]
    },
    {
      kind: 'p',
      text:
        '4.3. Persons who provided the Operator with untruthful information about ' +
        'themselves, or information about another data subject without their consent, ' +
        'bear liability under the legislation of the Russian Federation.'
    },
    { kind: 'h2', text: '5. Principles of personal data processing' },
    { kind: 'p', text: '5.1. Processing is carried out on a lawful and fair basis.' },
    {
      kind: 'p',
      text:
        '5.2. Processing is limited to the achievement of specific, pre-determined and ' +
        'lawful purposes; processing incompatible with the purposes of collection is not allowed.'
    },
    {
      kind: 'p',
      text:
        '5.3. Merging databases containing personal data processed for incompatible ' +
        'purposes is not allowed.'
    },
    { kind: 'p', text: '5.4. Only personal data meeting the purposes of processing are processed.' },
    {
      kind: 'p',
      text:
        '5.5. The content and volume of the processed data correspond to the stated ' +
        'purposes; excess over them is not allowed.'
    },
    {
      kind: 'p',
      text:
        '5.6. Accuracy, sufficiency and, where necessary, relevance of the data to the ' +
        'processing purposes is ensured; the Operator takes the necessary measures to ' +
        'delete or rectify incomplete or inaccurate data.'
    },
    {
      kind: 'p',
      text:
        '5.7. Storage is in a form allowing the identification of the data subject for ' +
        'no longer than the processing purposes require, unless a federal law or a ' +
        'contract to which the subject is a party, beneficiary or guarantor sets another ' +
        'term. On achieving the purposes or on losing the need in them the data are ' +
        'destroyed or depersonalised, unless otherwise provided by federal law.'
    },
    { kind: 'h2', text: '6. Purposes of personal data processing' },
    {
      kind: 'list',
      items: [
        'Purpose — granting the User access to the services, information and/or materials contained on the website.',
        'Personal data: family name, first name, patronymic; e-mail address; telephone numbers; year, month, date and place of birth; photographs; information on education, profession, specialisation and qualification, the details of education documents.',
        'Legal grounds — Federal Law No. 149-FZ of 27.07.2006 "On Information, Information Technologies and Information Protection".',
        'Types of processing — collection, recording, systematisation, accumulation, storage, destruction and depersonalisation of personal data.'
      ]
    },
    { kind: 'h2', text: '7. Conditions of personal data processing' },
    { kind: 'p', text: '7.1. Processing is carried out with the data subject\'s consent.' },
    {
      kind: 'p',
      text:
        '7.2. Processing is necessary to achieve the purposes of an international treaty ' +
        'of the Russian Federation or a law, and to carry out the functions, powers and ' +
        'duties assigned to the Operator by the legislation of the Russian Federation.'
    },
    {
      kind: 'p',
      text:
        '7.3. Processing is necessary for the administration of justice and the ' +
        'execution of a judicial act or an act of another body or official subject to ' +
        'execution under the enforcement legislation of the Russian Federation.'
    },
    {
      kind: 'p',
      text:
        '7.4. Processing is necessary for the performance of a contract to which the ' +
        'data subject is a party, beneficiary or guarantor, and for concluding a contract ' +
        'on the subject\'s initiative or a contract under which the subject will be a ' +
        'beneficiary or guarantor.'
    },
    {
      kind: 'p',
      text:
        '7.5. Processing is necessary for the exercise of the rights and lawful ' +
        'interests of the Operator or third parties, or for socially significant aims, ' +
        'provided the rights and freedoms of the data subject are not violated.'
    },
    {
      kind: 'p',
      text:
        '7.6. Processing of personal data whose access is granted to an unlimited circle ' +
        'of persons by the data subject or at their request (publicly available data) is carried out.'
    },
    {
      kind: 'p',
      text:
        '7.7. Processing of personal data subject to publication or mandatory disclosure ' +
        'under federal law is carried out.'
    },
    {
      kind: 'h2',
      text: '8. The procedure of collection, storage, transfer and other kinds of processing'
    },
    {
      kind: 'p',
      text:
        'The security of the personal data processed by the Operator is ensured by the ' +
        'legal, organisational and technical measures necessary to fulfil in full the ' +
        'requirements of the effective personal-data protection legislation.'
    },
    {
      kind: 'p',
      text:
        '8.1. The Operator ensures the safety of the personal data and takes every ' +
        'possible measure to exclude access by unauthorised persons.'
    },
    {
      kind: 'p',
      text:
        '8.2. The User\'s personal data will never, under any circumstances, be given to ' +
        'third parties, except where required by the effective legislation or where the ' +
        'data subject has consented to the transfer for the performance of obligations ' +
        'under a civil-law contract.'
    },
    {
      kind: 'p',
      text:
        '8.3. If inaccuracies are found in the personal data, the User may update them ' +
        'by sending the Operator a notice at me@notext.me marked "Rectification of ' +
        'personal data".'
    },
    {
      kind: 'p',
      text:
        '8.4. The term of processing is determined by the achievement of the purposes ' +
        'for which the data were collected, unless a contract or the effective ' +
        'legislation sets another term.'
    },
    {
      kind: 'p',
      text:
        'The User may withdraw their consent to the processing at any time by sending ' +
        'the Operator a notice by e-mail to me@notext.me marked "Withdrawal of consent ' +
        'to the processing of personal data".'
    },
    {
      kind: 'p',
      text:
        '8.5. All information collected by third-party services, including payment ' +
        'systems, communication means and other service providers, is stored and ' +
        'processed by those persons (Operators) under their own agreements and privacy ' +
        'policies. The Operator is not liable for the actions of third parties, ' +
        'including the providers named in this clause.'
    },
    {
      kind: 'p',
      text:
        '8.6. The prohibitions on transfer (except the granting of access) and on ' +
        'processing or its conditions set by the data subject for the data permitted ' +
        'for dissemination do not apply to processing in the state, public and other ' +
        'public interests defined by the legislation of the Russian Federation.'
    },
    {
      kind: 'p',
      text: '8.7. The Operator ensures the confidentiality of personal data when processing them.'
    },
    {
      kind: 'p',
      text:
        '8.8. The Operator stores the personal data in a form allowing identification ' +
        'of the data subject for no longer than the processing purposes require, unless ' +
        'a federal law or a contract to which the subject is a party, beneficiary or ' +
        'guarantor sets another term.'
    },
    {
      kind: 'p',
      text:
        '8.9. The grounds for the cessation of processing may be the achievement of the ' +
        'processing purposes, the expiry of the consent, its withdrawal by the data ' +
        'subject, a demand to stop the processing, or the discovery of unlawful processing.'
    },
    {
      kind: 'h2',
      text: '9. The list of actions performed by the Operator with the obtained personal data'
    },
    {
      kind: 'p',
      text:
        '9.1. The Operator carries out the collection, recording, systematisation, ' +
        'accumulation, storage, rectification (updating, modification), retrieval, use, ' +
        'transfer (dissemination, provision, access), depersonalisation, blocking, ' +
        'deletion and destruction of personal data.'
    },
    {
      kind: 'p',
      text:
        '9.2. The Operator carries out automated processing of personal data with the ' +
        'receipt and/or transfer of the obtained information over information and ' +
        'telecommunications networks or without them.'
    },
    { kind: 'h2', text: '10. Cross-border transfer of personal data' },
    {
      kind: 'p',
      text:
        '10.1. Before starting cross-border transfers the Operator must notify the ' +
        'authorised personal-data protection body of its intention (this notice is sent ' +
        'separately from the processing notification).'
    },
    {
      kind: 'p',
      text:
        '10.2. Before filing the above notice the Operator must obtain from the foreign ' +
        'authorities, foreign natural persons and foreign legal entities to whom the ' +
        'cross-border transfer is planned the relevant information.'
    },
    { kind: 'h2', text: '11. Confidentiality of personal data' },
    {
      kind: 'p',
      text:
        'The Operator and other persons who obtained access to the personal data must ' +
        'not disclose to third parties or disseminate the personal data without the ' +
        'data subject\'s consent, unless otherwise provided by federal law.'
    },
    { kind: 'h2', text: '12. Final provisions' },
    {
      kind: 'p',
      text:
        '12.1. The User may obtain any clarifications concerning the processing of their ' +
        'personal data by contacting the Operator at me@notext.me.'
    },
    {
      kind: 'p',
      text:
        '12.2. This document will reflect any changes in the Operator\'s personal data ' +
        'processing policy. The Policy is effective indefinitely until replaced by a ' +
        'new version.'
    },
    {
      kind: 'p',
      text:
        '12.3. The current version of the Policy is freely available online at ' +
        'https://notext.me.'
    }
  ]
};
