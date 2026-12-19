'use strict';

(function () {
  const $ = (id) => document.getElementById(id);

  /* =============================== i18n =============================== */
  const STRINGS = {
    ar: {
      brand: 'طيف',
      title: 'طيف — كلمة من غريب، والباقي عليك',
      ageTitle: 'هل عمرك ١٨ سنة أو أكثر؟',
      ageDesc: 'طيف مخصص للبالغين فقط. أكّد عمرك عشان تدخل.',
      ageYes: 'نعم، عمري ١٨ أو أكثر',
      ageNo: 'لا، لست بالغًا',
      deniedTitle: 'نأسف، طيف للبالغين فقط',
      deniedDesc: 'ما تقدر تستخدم طيف لو عمرك أقل من ١٨ سنة. شكرًا لتفهمك.',
      back: 'رجوع',
      profileTitle: 'عرّفنا عليك',
      profileDesc: 'اسمك وجنسك وتاريخ ميلادك — علشان نتأكد إنك ١٨+ ونخلي التعارف ألطف.',
      myProfile: 'ملفي',
      editProfileTitle: 'ملفك الشخصي',
      editProfileDesc: 'عدّل اسمك أو بايو حسابك في أي وقت. الجنس وتاريخ الميلاد ثابتان بعد أول حفظ.',
      photoPick: 'اختر صورة',
      photoChange: 'تغيير الصورة',
      photoRemove: 'إزالة',
      photoHint: 'اختيارية — تظهر لمن تتحدث معه.',
      genderLocked: 'الجنس ثابت بعد أول اختيار.',
      birthLocked: 'تاريخ الميلاد ثابت بعد أول حفظ.',
      saveChanges: 'حفظ التعديلات',
      cancelEdit: 'إلغاء',
      photoError: 'مش قادر أقرأ الصورة. جرّب صورة تانية.',
      photoTooBig: 'الصورة كبيرة. اختار صورة أصغر.',
      nameLabel: 'الاسم',
      namePlaceholder: 'اكتب اسمك الصغير…',
      genderLabel: 'أنا',
      boy: 'ذكر',
      girl: 'أنثى',
      birthLabel: 'تاريخ الميلاد',
      letsGo: 'يلا، ابدأ',
      navFaq: 'الأسئلة الشائعة',
      navTerms: 'الشروط',
      navPrivacy: 'الخصوصية',
      navSupport: 'الدعم',
      pill1: 'بدون تسجيل',
      pill2: 'اسمك بس',
      pill3: 'دردشة الغرباء لا تُحفظ',
      heroLine1: 'غريب واحد.',
      heroLine2: 'وحديث واحد.',
      heroSub: 'مساحة هادئة للكلام مع شخص جديد. بدون حساب، بدون ضوضاء، ودردشة الغرباء لا تُحفظ.',
      previewLive: 'مباشر',
      previewTheirs: 'مساء الخير…',
      previewMine: 'أهلًا، كيف حالك؟',
      previewFoot: 'دردشة الغرباء لا تُحفظ',
      start: 'ابدأ الدردشة',
      onlineNow: 'متصل الآن',
      finePrint: 'للبالغين فقط (+١٨). بالبدء أنت توافق على',
      and: 'و',
      featuresTitle: 'بسيط، هادئ، ومجهول',
      featuresSub: 'كل ما تحتاجه مساحة آمنة للكلام… والباقي علينا.',
      f1Title: 'بلا حساب، بلا أثر',
      f1Desc: 'اسمك وجنسك وبس. لا تسجيل ولا حساب، ورسائل الغرباء تمر ولا تُخزَّن.',
      f2Title: 'ردود بلا كلام',
      f2Desc: 'أحد عشر إحساسًا جاهزًا، لكل واحد شكله الخاص على طيف. تقدر ترد بلمسة بدل ما تكتب.',
      f3Title: 'تخطَّ أو أضف صديق',
      f3Desc: 'مش عاجبك؟ تخطَّ. عاجبك؟ اضغط أضف صديق وقابلاه تاني في أي وقت.',
      faqTitle: 'الأسئلة الشائعة',
      q1: 'إيه هو طيف؟',
      a1: 'موقع بتتكلم فيه مع غريب واحد بس. اضغط ابدأ وهتتطابق عشوائيًا مع شخص متصل دلوقتي من أي مكان.',
      q2: 'محتاج حساب؟',
      a2: 'لأ. هتكتب اسمك وتختار جنسك بس، ومفيش تسجيل ولا كلمة سر.',
      q3: 'محادثاتي بتتسجل؟',
      a3: 'دردشة الغرباء لأ: الرسائل بتتبعت مباشرة ومش بتتخزن على السيرفر. أما الشات الخاص مع صديق فبيتحفظ عشان ترجع له في أي وقت، وبيتحذف مع حذف الحساب.',
      q4: 'عجبتني المحادثة، أقدر أرجع لها؟',
      a4: 'أيوه. اضغط «أضف صديق» ولما يوافق، هتلاقيه في قائمة الأصدقاء وتقدر تبدأ معاه دردشة خاصة في أي وقت.',
      q5: 'مين يقدر يستخدم الموقع؟',
      a5: 'البالغون فقط: لازم يكون عمرك ١٨ سنة أو أكثر.',
      footerTag: 'همسة بين غرباء. ودردشة الغرباء ما بتتخزنش.',
      footerCopy: 'للبالغين فقط (+١٨).',
      offline: 'غير متصل',
      friends: 'الأصدقاء',
      addFriend: 'أضف صديق',
      skip: 'تخطَّ',
      report: 'إبلاغ',
      typing: 'يكتب الآن…',
      readyTitle: 'جاهز للدردشة؟',
      readyText: 'اضغط الزر وهنطابقك مع شخص جديد خلال ثوانٍ.',
      cancelSearch: 'إلغاء البحث',
      msgPlaceholder: 'اكتب رسالتك هنا…',
      send: 'إرسال',
      rxTitle: 'ردّ بلمسة',
      rxDesc: 'اختر إحساسك… على طيف كل إحساس له شكله.',
      cancel: 'إغلاق',
      reportTitle: 'الإبلاغ عن هذا الشخص',
      reportDesc: 'البلاغ هيقفل المحادثة ومش هتطابقك معاه تاني.',
      reason1: 'رسائل مسيئة أو سب',
      reason2: 'محتوى جنسي',
      reason3: 'تهديد أو انتحال',
      reason4: 'إزعاج أو سبام',
      reason5: 'سبب آخر',
      sendReport: 'إرسال البلاغ',
      friendReqTitle: 'طلب صداقة',
      friendReqDesc: 'الشخص اللي بتكلمه عايز يضيفك كصديق.',
      friendReqFrom: '«{name}» عايز يضيفك كصديق. توافق؟',
      accept: 'وافق',
      hold: 'تعليق',
      decline: 'لا',
      friendCodeTitle: 'اتضافت صديق!',
      friendCodeDesc: 'كود الصداقة ده متاح للطرفين. احفظه عشان ترجعوا لبعض في أي وقت.',
      copy: 'انسخ الكود',
      copied: 'تم النسخ',
      done: 'تم',
      friendsTitle: 'أصدقاؤك',
      friendsDesc: 'اضغط على صديق عشان تبدأ معاه دردشة خاصة لما يكون متصل.',
      friendsEmpty: 'لسه مفيش أصدقاء. ضيف حد وقت الدردشة بالضغط على «أضف صديق».',
      notifTitle: 'الإشعارات',
      notifEmpty: 'مفيش إشعارات جديدة.',
      notifNew: 'وصلتك إشعارات جديدة.',
      historyTitle: 'سجل الدردشات',
      historyDesc: 'آخر الناس اللي اتكلمت معاهم خلال ٢٤ ساعة. الرسائل نفسها مش بتُحفظ.',
      historyEmpty: 'مفيش دردشات حديثة.',
      historyHint: 'دردشات الغرباء بتختفي من هنا بعد ٢٤ ساعة. محادثات الأصدقاء في قائمة الأصدقاء.',
      timeNow: 'الآن',
      timeMin: 'منذ {n} دقيقة',
      timeHour: 'منذ {n} ساعة',
      lastSeen: 'آخر ظهور {time}',
      lastSeenNever: 'آخر ظهور غير معروف',
      sending: 'جاري الإرسال…',
      elapsed: '{n} ث',
      sendFailed: 'تعذر الإرسال · اضغط للمحاولة',
      netGood: 'نت الطرف الآخر جيد',
      netWeak: 'نت الطرف الآخر ضعيف',
      netBadShort: 'نت الطرف الآخر سيئ',
      remove: 'حذف',
      themeDark: 'مظهر طيف الداكن',
      themeLight: 'مظهر فاتح',
      themeNight: 'مظهر ليلي',
      themeSand: 'مظهر رملي',
      themePick: 'اختار المظهر',
      themeOriginal: 'الأصلي',
      you: 'أنت',
      reply: 'رد',
      cancelReply: 'إلغاء الرد',
      peerOffline: 'الشخص ده مش متصل دلوقتي.',
      requestPending: 'فيه طلب صداقة معلّق بالفعل.',
      alreadyFriends: 'أنتم أصدقاء بالفعل.',
      voice: 'تسجيل صوتي',
      voiceStop: 'إيقاف التسجيل',
      voiceUnsupported: 'التسجيل الصوتي مش مدعوم على المتصفح ده.',
      micDenied: 'لازم تسمح بالميكروفون عشان تسجّل.',
      voiceTooLong: 'التسجيل طويل أوي. جرّب تسجيل أقصر.',
      voiceMsg: 'رسالة صوتية',
      voicePlay: 'تشغيل التسجيل',
      voicePause: 'إيقاف التسجيل',
      emojiSmileys: 'وجوه',
      emojiHearts: 'قلوب',
      emojiHands: 'إيدين',
      emojiAnimals: 'حيوانات وطبيعة',
      emojiFood: 'أكل وشرب',
      emojiThings: 'حاجات',
      emojiSymbols: 'رموز',
      block: 'حظر',
      blockTitle: 'حظر هذا الشخص؟',
      blockDesc: 'مش هتتطابق معاه تاني، والمحادثة هتقفل.',
      blockConfirm: 'حظر',
      blockedYou: 'حظرت هذا الشخص.',
      blockedNoticeTitle: 'تم حظرك من الشخص',
      blockedNoticeDesc: 'في حال تكرار البلوكات أو الإبلاغات عليك قد تتعرض لحظر نهائي من الموقع.',
      account: 'الحساب',
      accountTitle: 'الحساب',
      accountDesc: 'مفيش حسابات على طيف. احفظ كود الاسترجاع عشان بياناتك متضيعش لو غيّرت جهازك.',
      recoveryCode: 'كود الاسترجاع',
      restoreLabel: 'عندك كود؟ استرجع حسابك',
      restore: 'استرجاع',
      restoreInvalid: 'الكود مش صحيح.',
      restoreDone: 'تم الاسترجاع، هيتم تحديث الصفحة.',
      deleteAccount: 'حذف الحساب',
      deleteAccountDesc: 'بياناتك هتتحذف خلال ٣٠ يوم. لو رجعت قبلها بيتلغى الحذف، وبعدها بتتحذف نهائيًا.',
      deleteConfirm: 'اضغط تاني للتأكيد',
      deletedTitle: 'حسابك مجدول للحذف',
      deletedDesc: 'هيتحذف نهائيًا بعد ٣٠ يوم. لو عايز ترجع، استرجع خلال المدة دي.',
      restoreAccount: 'استرجاع الحساب',
      accountRestored: 'تم استرجاع الحساب.',
      accountPurged: 'الحساب اتحذف نهائيًا.',
      accountNone: 'مفيش حساب مجدول للحذف.',
      accountDeleted: 'تم حذف الحساب. تقدر تعمل حساب جديد عادي.',
      adminWarningMsg: 'تحذير من الإدارة: {text}',
      adminEndedMsg: 'المحادثة اتقفلت من الإدارة.',
      bannedTitle: 'تم حظرك من الموقع',
      bannedDesc: 'الحساب ده اتحظر بسبب مخالفة الشروط. لو عندك اعتراض تواصل مع الدعم.',
      usernameLabel: 'اسم المستخدم',
      usernameHint: 'حروف إنجليزية وأرقام و _ بس، وبيظهر للطرف الآخر وتقدر تبحث بيه.',
      usernameInvalid: 'اسم المستخدم لازم ٣–٢٠ حرف إنجليزي أو رقم أو _.',
      usernameTaken: 'اسم المستخدم ده محجوز، جرّب غيره.',
      usernameReserved: 'الاسم ده محجوز للموقع، اختار اسم تاني.',
      passwordRequired: 'لازم تحدد كلمة سر لحسابك.',
      passwordKeep: 'اتركها فاضية لو مش عايز تغيّرها.',
      passwordLabel: 'كلمة السر (اختياري)',
      passwordHint: '٨ حروف على الأقل — عشان تدخل من جهاز تاني باليوزر والباسورد.',
      passwordShort: 'كلمة السر',
      passwordLogin: 'تسجيل الدخول',
      passwordFailed: 'اسم المستخدم أو كلمة السر غلط.',
      orUseCode: 'أو سجّل الدخول بكود الحساب',
      passwordSet: 'تم حفظ كلمة السر.',
      weakPassword: 'كلمة السر قصيرة، ٨ حروف على الأقل.',
      badSecret: 'الجلسة قديمة، سجّل دخول تاني.',
      govLabel: 'المحافظة (اختياري)',
      govNone: 'بدون',
      bioLabel: 'البايو (اختياري)',
      bioPlaceholder: 'جملة قصيرة عنك…',
      privacyTitle: 'الخصوصية',
      showGov: 'إظهار المحافظة للطرف الآخر',
      showAge: 'إظهار السن للطرف الآخر',
      bioPrivacyLabel: 'مين يشوف البايو؟',
      bioFriends: 'الأصدقاء فقط',
      bioAll: 'الكل',
      bioNone: 'محدش',
      profileNote: 'الجنس وتاريخ الميلاد ثابتين بعد أول حفظ، والمحافظة بتتقفل بعد أول اختيار. البايو والخصوصية تعدّلهم بعدين من ملفك.',
      govLocked: 'المحافظة ثابتة بعد أول اختيار.',
      requestSent: 'تم الإرسال',
      blocksTitle: 'المحظورون',
      blocksDesc: 'تقدر تلغي حظر أي شخص من هنا.',
      noBlocked: 'مفيش حد محظور.',
      unblock: 'إلغاء الحظر',
      unblocked: 'تم إلغاء الحظر.',
      search: 'بحث',
      searchUserPh: 'اكتب @username',
      userNotFound: 'مفيش مستخدم بالاسم ده.',
      accountWarn: 'ده كود حسابك. احفظه في مكان آمن ومتشاركهوش مع حد. لو سجّلت خروج أو فقدت جهازك، الكود هو الطريقة الوحيدة لرجوع حسابك.',
      loginLabel: 'كود الحساب',
      loginFromGate: 'عندك كود حساب؟ سجّل الدخول',
      loginFailed: 'اسم المستخدم أو الكود مش صح.',
      login: 'تسجيل الدخول',
      logout: 'تسجيل الخروج',
      logoutConfirm: 'اضغط تاني للتأكيد',
      sessionKicked: 'الحساب اتفتح على جهاز تاني، الجلسة دي اتقفلت.',
      dmInbox: 'الرسائل',
      dmEmptyInbox: 'مفيش رسائل جديدة.',
      newMessages: '{n} رسالة جديدة',
      newDm: 'رسالة جديدة من {name}',
      askChat: 'اطلب دردشة',
      askSent: 'بعتنا طلب الدردشة…',
      friendAskTitle: 'طلب دردشة',
      friendAskFrom: '«{name}» عايز يكلمك في الشات الخاص.',
      friendAskOk: 'الصديق قبل الدعوة، اتفضلوا اتكلموا.',
      friendAskDeclined: 'الصديق رفض الدعوة.',
      peerBusy: 'الصديق مشغول دلوقتي.',
      dmEmpty: 'لسه مفيش رسائل هنا. ابدأ الكلام أو استنى صديقك.',
      dmFriend: 'صديقك',
      openingDm: 'بنجهز الشات الخاص مع {name}…',
      openingDmDesc: 'ثانية واحدة…',
      chatEnded: 'انتهت المحادثة',
      newChat: 'شخص جديد',
      pastChat: 'محادثة سابقة',
      historyFriends: 'الأصدقاء',
      historyStrangers: 'الغرباء',
      chatAction: 'دردشة',
      historyNoTranscript: 'مفيش تفاصيل محفوظة من المحادثة دي.',
      clearHistory: 'مسح السجل',
      searching: 'جاري البحث عن شخص جديد…',
      searchingDesc: 'استنى لحظة… هنوصلك بأول شخص متاح.',
      connectError: 'تعذّر الاتصال بالسيرفر',
      connectErrorDesc: 'اتأكد من اتصالك بالإنترنت وجرّب تاني.',
      retry: 'إعادة المحاولة',
      serverLost: 'انقطع الاتصال بالسيرفر',
      serverLostDesc: 'اضغط لإعادة المحاولة والبحث عن شخص جديد.',
      partnerSkip: 'الطرف الآخر انتقل لمحادثة أخرى',
      partnerSkipDesc: 'اضغط للبحث عن شخص جديد.',
      partnerDisconnect: 'الطرف الآخر غادر المحادثة',
      partnerDisconnectDesc: 'اضغط للبحث عن شخص جديد.',
      ended: 'انتهت المحادثة',
      endedDesc: 'اضغط لبدء محادثة جديدة مع شخص آخر.',
      matched: 'اتطابقت مع {name}. ابدأ الكلام بأهلًا.',
      searchCancelled: 'تم إلغاء البحث',
      searchCancelledDesc: 'اضغط الزر لما تحب تبدأ من جديد.',
      ageRequired: 'لازم تأكد إن عمرك ١٨ أو أكثر.',
      slowDown: 'على مهلك! استنى لحظة بين الرسائل.',
      tooLong: 'الرسالة طويلة جدًا.',
      reportedToast: 'تم إرسال البلاغ، مش هتتطابق مع الشخص ده تاني.',
      friendRequestSent: 'بعتنا طلب الصداقة…',
      friendRequestDeclined: 'الطرف الآخر رفض طلب الصداقة.',
      friendAdded: 'اتضافت صديق: {name}',
      friendWaiting: 'جاري انتظار {name} يقبل الدعوة…',
      friendWaitingDesc: 'خلي الصفحة مفتوحة. أول ما صديقك يدخل هيبدأ الاتصال.',
      friendNotFound: 'الصديق ده مش موجود أو الكود غلط.',
      genderBoy: 'ذكر',
      genderGirl: 'أنثى',
      yearsOld: '{n} سنة',
      statusOnline: 'متصل الآن',
      statusIdle: 'غير متصل',
      statusWaiting: 'نبحث لك عن شخص',
      nameRequired: 'اكتب اسمك الأول.',
      nameTooShort: 'الاسم قصير أوي.',
      nameTooLong: 'الاسم طويل أوي.',
      nameLettersOnly: 'الاسم بحروف بس (عربي أو إنجليزي).',
      nameFake: 'اكتب اسمك الحقيقي، مش كلمة عامة أو مكررة.',
      nameBad: 'الاسم ده مش مسموح.',
      birthRequired: 'اختار تاريخ ميلادك.',
      ageTooYoung: 'طيف للبالغين فقط (+١٨).',
      birthInvalid: 'تاريخ الميلاد مش صحيح.',
      react: 'رد',
      reactHint: 'اضغط على رسالة عشان ترد عليها بإحساس.',
      stranger: 'غريب',
      searchingShort: 'جاري البحث',
      friendWaitTitle: 'في انتظار صديقك',
      friendWaitStatus: 'في انتظار الاتصال',
      friend: 'صديق',
      netBad: 'النت مش حلو عند الطرف الاخر برجاء الانتظار ...',
      netYou: 'الاتصال عندك ضعيف… بنحاول نرجّع الدردشة.',
      reconnected: 'رجعنا للمحادثة تاني',
      friendMatched: 'اتطابقت مع صديقك. قول أهلًا.',
    },
    en: {
      brand: 'Tayf',
      title: 'Tayf — a whisper between strangers',
      ageTitle: 'Are you 18 or older?',
      ageDesc: 'Tayf is for adults only. Please confirm your age to continue.',
      ageYes: 'Yes, I am 18 or older',
      ageNo: 'No, I am not an adult',
      deniedTitle: 'Sorry, Tayf is for adults only',
      deniedDesc: "You can't use Tayf if you are under 18. Thanks for understanding.",
      back: 'Back',
      profileTitle: 'Get to know you',
      profileDesc: 'Your name, gender and birth date — just to confirm you are 18+ and keep things friendly.',
      myProfile: 'My profile',
      editProfileTitle: 'Your profile',
      editProfileDesc: 'Edit your name or bio any time. Gender and birth date stay fixed after your first save.',
      photoPick: 'Choose photo',
      photoChange: 'Change photo',
      photoRemove: 'Remove',
      photoHint: 'Optional — shown to the person you chat with.',
      genderLocked: 'Gender is fixed after your first choice.',
      birthLocked: 'Birth date is fixed after your first save.',
      saveChanges: 'Save changes',
      cancelEdit: 'Cancel',
      photoError: "Couldn't read that image. Try another one.",
      photoTooBig: 'That image is too large. Pick a smaller one.',
      nameLabel: 'Name',
      namePlaceholder: 'Pick a short name…',
      genderLabel: 'I am',
      boy: 'Male',
      girl: 'Female',
      birthLabel: 'Birth date',
      letsGo: "Let's go",
      navFaq: 'FAQ',
      navTerms: 'Terms',
      navPrivacy: 'Privacy',
      navSupport: 'Support',
      pill1: 'No sign-up',
      pill2: 'Just a name',
      pill3: 'Stranger chats not stored',
      heroLine1: 'One stranger.',
      heroLine2: 'One conversation.',
      heroSub: 'A quiet space to talk to someone new. No account, no noise, and stranger chats are never stored.',
      previewLive: 'Live',
      previewTheirs: 'Good evening…',
      previewMine: 'Hey, how are you?',
      previewFoot: 'Stranger chats are never stored',
      start: 'Start chatting',
      onlineNow: 'Online now',
      finePrint: 'Adults only (18+). By starting you agree to the',
      and: 'and',
      featuresTitle: 'Simple, quiet, private',
      featuresSub: 'Everything you need is a safe space to talk. We handle the rest.',
      f1Title: 'No account, no trace',
      f1Desc: 'Just your name and gender. No sign-up, no account — stranger messages pass through, never stored.',
      f2Title: 'Replies without words',
      f2Desc: 'Eleven ready feelings, each with its own look on Tayf. React with a tap instead of typing.',
      f3Title: 'Skip or add a friend',
      f3Desc: "Not a vibe? Skip. Good talk? Add friend and chat again anytime.",
      faqTitle: 'FAQ',
      q1: 'What is Tayf?',
      a1: 'A place to chat with one stranger at a time. Press start and you’re matched at random with someone online now.',
      q2: 'Do I need an account?',
      a2: 'No. Just a name and your gender. No sign-up, no password.',
      q3: 'Are my chats saved?',
      a3: 'Not for stranger chats: messages go straight between you two and are never stored on the server. A private chat with a friend is saved so you can come back to it, and it’s deleted with your account.',
      q4: 'Liked the chat — can I come back?',
      a4: 'Yes. Tap “Add friend” and once they accept, they’ll be in your friends list so you can start a private chat anytime.',
      q5: 'Who can use it?',
      a5: 'Adults only: you must be 18 or older.',
      footerTag: 'A whisper between strangers. Stranger chats are never stored.',
      footerCopy: 'Adults only (18+).',
      offline: 'Offline',
      friends: 'Friends',
      addFriend: 'Add friend',
      skip: 'Skip',
      report: 'Report',
      typing: 'typing…',
      readyTitle: 'Ready to chat?',
      readyText: 'Press the button and we’ll match you with someone new in seconds.',
      cancelSearch: 'Cancel search',
      msgPlaceholder: 'Type your message…',
      send: 'Send',
      rxTitle: 'React with a tap',
      rxDesc: 'Pick a feeling — on Tayf, every feeling has its own look.',
      cancel: 'Close',
      reportTitle: 'Report this person',
      reportDesc: 'Reporting ends this chat and you won’t be matched with them again.',
      reason1: 'Abusive or hateful messages',
      reason2: 'Sexual content',
      reason3: 'Threats or impersonation',
      reason4: 'Spam or annoyance',
      reason5: 'Something else',
      sendReport: 'Send report',
      friendReqTitle: 'Friend request',
      friendReqDesc: 'The person you’re chatting with wants to add you as a friend.',
      friendReqFrom: '“{name}” wants to add you as a friend. Accept?',
      accept: 'Accept',
      hold: 'Later',
      decline: 'No',
      friendCodeTitle: 'Friend added!',
      friendCodeDesc: 'This friend code is saved on both sides. Keep it to find each other again.',
      copy: 'Copy code',
      copied: 'Copied',
      done: 'Done',
      friendsTitle: 'Your friends',
      friendsDesc: 'Tap a friend to start a private chat when they’re online.',
      friendsEmpty: 'No friends yet. Add someone during a chat with “Add friend”.',
      notifTitle: 'Notifications',
      notifEmpty: 'No new notifications.',
      notifNew: 'You have new notifications.',
      historyTitle: 'Chat history',
      historyDesc: 'People you talked to in the last 24 hours. The messages themselves are never stored.',
      historyEmpty: 'No recent chats.',
      historyHint: 'Stranger chats disappear from here after 24 hours. Friend chats live in your friends list.',
      timeNow: 'Just now',
      timeMin: '{n} min ago',
      timeHour: '{n} h ago',
      lastSeen: 'Last seen {time}',
      lastSeenNever: 'Last seen unknown',
      sending: 'Sending…',
      elapsed: '{n}s',
      sendFailed: 'Not sent · tap to retry',
      netGood: "The other person's connection is good",
      netWeak: "The other person's connection is weak",
      netBadShort: "The other person's connection is poor",
      remove: 'Remove',
      themeDark: 'Quiet dark theme',
      themeLight: 'Light theme',
      themeNight: 'Night theme',
      themeSand: 'Sand theme',
      themePick: 'Pick a theme',
      themeOriginal: 'Original',
      you: 'You',
      reply: 'Reply',
      cancelReply: 'Cancel reply',
      peerOffline: "That person isn't online right now.",
      requestPending: 'There is already a pending friend request.',
      alreadyFriends: "You're already friends.",
      voice: 'Voice note',
      voiceStop: 'Stop recording',
      voiceUnsupported: 'Voice recording is not supported in this browser.',
      micDenied: 'Allow microphone access to record.',
      voiceTooLong: 'That recording is too long. Try a shorter one.',
      voiceMsg: 'Voice message',
      voicePlay: 'Play voice note',
      voicePause: 'Pause voice note',
      emojiSmileys: 'Smileys',
      emojiHearts: 'Hearts',
      emojiHands: 'Hands',
      emojiAnimals: 'Animals & nature',
      emojiFood: 'Food & drink',
      emojiThings: 'Things',
      emojiSymbols: 'Symbols',
      block: 'Block',
      blockTitle: 'Block this person?',
      blockDesc: "You won't be matched with them again, and this chat ends.",
      blockConfirm: 'Block',
      blockedYou: 'You blocked this person.',
      blockedNoticeTitle: 'You were blocked',
      blockedNoticeDesc: 'Repeated blocks or reports against you may lead to a permanent ban from the site.',
      account: 'Account',
      accountTitle: 'Account',
      accountDesc: 'Tayf has no accounts. Save your recovery code so your data isn’t lost when you change device.',
      recoveryCode: 'Recovery code',
      restoreLabel: 'Have a code? Restore your account',
      restore: 'Restore',
      restoreInvalid: 'That code is not valid.',
      restoreDone: 'Restored. Reloading…',
      deleteAccount: 'Delete account',
      deleteAccountDesc: 'Your data is deleted within 30 days. If you come back before that, the deletion is cancelled; after it, it’s permanent.',
      deleteConfirm: 'Tap again to confirm',
      deletedTitle: 'Your account is scheduled for deletion',
      deletedDesc: 'It will be permanently deleted after 30 days. If you want to come back, restore it within that time.',
      restoreAccount: 'Restore account',
      accountRestored: 'Account restored.',
      accountPurged: 'Account permanently deleted.',
      accountNone: 'No scheduled deletion found.',
      accountDeleted: 'Account deleted. You can create a new one normally.',
      adminWarningMsg: 'Warning from the team: {text}',
      adminEndedMsg: 'The chat was closed by the team.',
      bannedTitle: 'You are banned from the site',
      bannedDesc: 'This account was banned for breaking the terms. If you object, contact support.',
      usernameLabel: 'Username',
      usernameHint: 'English letters, numbers and _ only. It is shown to the other person and used for search.',
      usernameInvalid: 'Username must be 3–20 English letters, numbers or _.',
      usernameTaken: 'That username is taken. Try another.',
      usernameReserved: 'That name is reserved, pick another one.',
      passwordRequired: 'Please set a password for your account.',
      passwordKeep: 'Leave empty to keep it unchanged.',
      passwordLabel: 'Password (optional)',
      passwordHint: 'At least 8 characters — to log in from another device with your username and password.',
      passwordShort: 'Password',
      passwordLogin: 'Log in',
      passwordFailed: 'The username or password is not correct.',
      orUseCode: 'Or log in with your account code',
      passwordSet: 'Password saved.',
      weakPassword: 'That password is too short, use at least 8 characters.',
      badSecret: 'This session is old, please log in again.',
      govLabel: 'Governorate (optional)',
      govNone: 'None',
      bioLabel: 'Bio (optional)',
      bioPlaceholder: 'A short line about you…',
      privacyTitle: 'Privacy',
      showGov: 'Show my governorate to the other person',
      showAge: 'Show my age to the other person',
      bioPrivacyLabel: 'Who can see my bio?',
      bioFriends: 'Friends only',
      bioAll: 'Everyone',
      bioNone: 'Nobody',
      profileNote: 'Gender and birth date stay fixed after the first save, and the governorate locks after its first choice. Bio and privacy can be edited later from your profile.',
      govLocked: 'The governorate is fixed after the first choice.',
      requestSent: 'Request sent',
      blocksTitle: 'Blocked users',
      blocksDesc: 'You can unblock anyone from here.',
      noBlocked: 'Nobody is blocked.',
      unblock: 'Unblock',
      unblocked: 'Unblocked.',
      search: 'Search',
      searchUserPh: 'Type @username',
      userNotFound: 'No user with that username.',
      accountWarn: 'This is your account code. Keep it somewhere safe and never share it. If you log out or lose your device, this code is the only way back to your account.',
      loginLabel: 'Account code',
      loginFromGate: 'Have an account code? Log in',
      loginFailed: 'The username or code is not correct.',
      login: 'Log in',
      logout: 'Log out',
      logoutConfirm: 'Tap again to confirm',
      sessionKicked: 'The account was opened on another device, so this session was closed.',
      dmInbox: 'Messages',
      dmEmptyInbox: 'No new messages.',
      newMessages: '{n} new messages',
      newDm: 'New message from {name}',
      askChat: 'Ask to chat',
      askSent: 'Chat request sent…',
      friendAskTitle: 'Chat request',
      friendAskFrom: '“{name}” wants to chat with you privately.',
      friendAskOk: 'Your friend accepted. Say hi!',
      friendAskDeclined: 'Your friend declined the chat request.',
      peerBusy: 'Your friend is busy right now.',
      dmEmpty: 'No messages here yet. Start the conversation or wait for your friend.',
      dmFriend: 'Your friend',
      openingDm: 'Opening your private chat with {name}…',
      openingDmDesc: 'One moment…',
      chatEnded: 'Chat ended',
      newChat: 'New person',
      pastChat: 'Past chat',
      historyFriends: 'Friends',
      historyStrangers: 'Strangers',
      chatAction: 'Chat',
      historyNoTranscript: 'No details were saved from this chat.',
      clearHistory: 'Clear history',
      searching: 'Looking for someone new…',
      searchingDesc: 'Hang tight… we’ll connect you with the next available person.',
      connectError: "Couldn't connect",
      connectErrorDesc: 'Check your internet connection and try again.',
      retry: 'Try again',
      serverLost: 'Connection lost',
      serverLostDesc: 'Press to try again and find someone new.',
      partnerSkip: 'The other person moved on',
      partnerSkipDesc: 'Press to find someone new.',
      partnerDisconnect: 'The other person left',
      partnerDisconnectDesc: 'Press to find someone new.',
      ended: 'Chat ended',
      endedDesc: 'Press to start a new chat.',
      matched: "You're matched with {name}. Say hi.",
      searchCancelled: 'Search cancelled',
      searchCancelledDesc: 'Press the button whenever you’re ready.',
      ageRequired: 'You must confirm you are 18 or older.',
      slowDown: 'Easy there! Give it a moment between messages.',
      tooLong: 'That message is too long.',
      reportedToast: "Report sent. You won't be matched with them again.",
      friendRequestSent: 'Friend request sent…',
      friendRequestDeclined: 'The other person declined the friend request.',
      friendAdded: 'Friend added: {name}',
      friendWaiting: 'Waiting for {name} to join…',
      friendWaitingDesc: 'Keep this page open. The chat will start when your friend joins.',
      friendNotFound: 'Friend not found or code is invalid.',
      genderBoy: 'Male',
      genderGirl: 'Female',
      yearsOld: '{n} y',
      statusOnline: 'Online now',
      statusIdle: 'Offline',
      statusWaiting: 'Looking for someone',
      nameRequired: 'Please enter your name.',
      nameTooShort: 'That name is too short.',
      nameTooLong: 'That name is too long.',
      nameLettersOnly: 'Names can only contain letters (Arabic or English).',
      nameFake: 'Use your real name, not a generic or repeated word.',
      nameBad: 'That name is not allowed.',
      birthRequired: 'Please pick your birth date.',
      ageTooYoung: 'Tayf is for adults only (18+).',
      birthInvalid: 'That birth date looks invalid.',
      react: 'React',
      reactHint: 'Tap a message to react to it.',
      stranger: 'Stranger',
      searchingShort: 'Searching',
      friendWaitTitle: 'Waiting for your friend',
      friendWaitStatus: 'Waiting for connection',
      friend: 'Friend',
      netBad: "The other person's internet isn't great right now. Please wait ...",
      netYou: 'Your connection is weak… trying to reconnect.',
      reconnected: 'Back in the chat',
      friendMatched: "You're matched with your friend. Say hi.",
    },
  };

  let lang = localStorage.getItem('tayf:lang') || 'ar';
  function t(key, vars) {
    let s = (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.ar[key] || key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace('{' + k + '}', v);
    return s;
  }

  function applyLang() {
    const ar = lang === 'ar';
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (STRINGS[lang][k]) el.textContent = STRINGS[lang][k];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
      const k = el.getAttribute('data-i18n-ph');
      if (STRINGS[lang][k]) el.placeholder = STRINGS[lang][k];
    });
    const label = ar ? 'EN' : 'AR';
    const langBtn = $('langBtn');
    const chatLangBtn = $('chatLangBtn');
    if (langBtn) langBtn.textContent = label;
    if (chatLangBtn) chatLangBtn.textContent = label;
    const ageGate = $('ageGate');
    if (ageGate) ageGate.setAttribute('aria-label', t('ageTitle'));
    document.title = t('title');
    populateGovernorates();
  }

  function toggleLang() {
    lang = lang === 'ar' ? 'en' : 'ar';
    localStorage.setItem('tayf:lang', lang);
    applyLang();
    renderFriends(); // refresh labels
    renderMyProfile(); // refresh profile labels
  }

  /* =============================== عناصر =============================== */
  const ageGate = $('ageGate');
  const ageDenied = $('ageDenied');
  const ageYes = $('ageYes');
  const ageNo = $('ageNo');
  const ageBack = $('ageBack');
  const profileGate = $('profileGate');
  const nameInput = $('nameInput');
  const usernameInput = $('usernameInput');
  const govInput = $('govInput');
  const bioInput = $('bioInput');
  const showGovInput = $('showGovInput');
  const showAgeInput = $('showAgeInput');
  const bioPrivacyInput = $('bioPrivacyInput');
  const govLockHint = $('govLockHint');
  const profileExtra = $('profileExtra');
  const profileLoginRow = $('profileLoginRow');
  const profileLoginBtn = $('profileLoginBtn');
  const loginUsername = $('loginUsername');
  const passwordInput = $('profilePassword');
  const birthInput = $('birthInput');
  const profileSave = $('profileSave');
  const profileError = $('profileError');
  const genderBoy = $('genderBoy');
  const genderGirl = $('genderGirl');
  const profileTitle = $('profileTitle');
  const profileDesc = $('profileDesc');
  const profileCancel = $('profileCancel');
  const genderLockHint = $('genderLockHint');
  const birthLockHint = $('birthLockHint');
  const profileBtn = $('profileBtn');
  const myAvatar = $('myAvatar');
  const myName = $('myName');
  const chatProfileBtn = $('chatProfileBtn');
  const chatMyAvatar = $('chatMyAvatar');
  const chatMyName = $('chatMyName');
  const notifBtn = $('notifBtn');
  const notifBadge = $('notifBadge');
  const chatNotifBtn = $('chatNotifBtn');
  const chatNotifBadge = $('chatNotifBadge');
  const themeMenu = $('themeMenu');
  const notifModal = $('notifModal');
  const notifList = $('notifList');
  const dmList = $('dmList');
  const closeNotif = $('closeNotif');
  const historyBtn = $('historyBtn');
  const historyBtnHome = $('historyBtnHome');
  const historyModal = $('historyModal');
  const historyList = $('historyList');
  const closeHistory = $('closeHistory');
  const clearHistory = $('clearHistory');
  const avatarModal = $('avatarModal');
  const avatarPreview = $('avatarPreview');
  const avatarModalName = $('avatarModalName');
  const avatarBio = $('avatarBio');
  const closeAvatar = $('closeAvatar');
  const blocksBtn = $('blocksBtn');
  const blocksModal = $('blocksModal');
  const blocksList = $('blocksList');
  const closeBlocks = $('closeBlocks');
  const voiceBtn = $('voiceBtn');
  const recUi = $('recUi');
  const recCancel = $('recCancel');
  const recSend = $('recSend');
  const recordingTime = $('recordingTime');
  const replyPreview = $('replyPreview');
  const replyPreviewName = $('replyPreviewName');
  const replyPreviewText = $('replyPreviewText');
  const cancelReply = $('cancelReply');
  const emojiPanel = $('emojiPanel');
  const blockBtn = $('blockBtn');
  const blockModal = $('blockModal');
  const confirmBlock = $('confirmBlock');
  const cancelBlock = $('cancelBlock');
  const blockedBar = $('blockedBar');
  const unblockBtn = $('unblockBtn');
  const endedBar = $('endedBar');
  const endedText = $('endedText');
  const newChatBtn = $('newChatBtn');

  const profileAccountRow = $('profileAccountRow');
  const accountBtn = $('accountBtn');
  const accountModal = $('accountModal');
  const accountCode = $('accountCode');
  const copyAccountCode = $('copyAccountCode');
  const closeAccount = $('closeAccount');
  const restoreInput = $('restoreInput');
  const restoreError = $('restoreError');
  const restoreBtn = $('restoreBtn');
  const loginPassword = $('loginPassword');
  const passwordLoginBtn = $('passwordLoginBtn');
  const deleteAccountBtn = $('deleteAccountBtn');
  const logoutBtn = $('logoutBtn');
  const userSearchInput = $('userSearchInput');
  const userSearchBtn = $('userSearchBtn');
  const userResult = $('userResult');

  const siteHeader = $('siteHeader');
  const landing = $('landing');
  const startBtn = $('startBtn');
  const onlineCount = $('onlineCount');
  const chatOnlineCount = $('chatOnlineCount');
  const yearEl = $('year');

  const chatScreen = $('chatScreen');
  const chatBody = $('chatBody');
  const chatForm = $('chatForm');
  const msgInput = $('msgInput');
  const skipBtn = $('skipBtn');
  const reportBtn = $('reportBtn');
  const addFriendBtn = $('addFriendBtn');
  const friendTag = $('friendTag');
  const requestTag = $('requestTag');
  const askChatBtn = $('askChatBtn');
  const friendsBtn = $('friendsBtn');
  const friendsBtnHome = $('friendsBtnHome');
  const dmBadge = $('dmBadge');
  const dmBadgeHome = $('dmBadgeHome');
  const typingRow = $('typingRow');
  const exitChatBtn = $('exitChatBtn');

  const chatOverlay = $('chatOverlay');
  const searchRing = $('searchRing');
  const overlayTitle = $('overlayTitle');
  const overlayText = $('overlayText');
  const overlayAction = $('overlayAction');
  const cancelSearchBtn = $('cancelSearchBtn');

  const peerAvatar = $('peerAvatar');
  const peerName = $('peerName');
  const peerStatus = $('peerStatus');
  const peerFlag = $('peerFlag');
  const peerGender = $('peerGender');
  const peerNet = $('peerNet');
  const peerUser = $('peerUser');
  const peerGov = $('peerGov');
  const peerBio = $('peerBio');

  const reportModal = $('reportModal');
  const confirmReport = $('confirmReport');
  const cancelReport = $('cancelReport');

  const rxPicker = $('rxPicker');
  const rxGrid = $('rxGrid');
  const rxClose = $('rxClose');
  const emojiBtn = $('emojiBtn');

  const friendReqModal = $('friendReqModal');
  const friendReqText = $('friendReqText');
  const acceptFriend = $('acceptFriend');
  const holdFriend = $('holdFriend');
  const declineFriend = $('declineFriend');
  const friendCodeModal = $('friendCodeModal');
  const friendCodeValue = $('friendCodeValue');
  const copyFriendCode = $('copyFriendCode');
  const closeFriendCode = $('closeFriendCode');
  const friendsModal = $('friendsModal');
  const friendsList = $('friendsList');
  const closeFriends = $('closeFriends');

  const netBanner = $('netBanner');
  const netBannerText = $('netBannerText');
  const toastEl = $('toast');

  /* =============================== حالة =============================== */
  const PROFILE_KEY = 'tayf:profile';
  const DEVICE_KEY = 'tayf:device';
  const SECRET_KEY = 'tayf:secret';
  const FRIENDS_KEY = 'tayf:friends';
  const HISTORY_KEY = 'tayf:history';
  const UNREAD_KEY = 'tayf:unread';
  const DMREAD_KEY = 'tayf:dmRead';
  const DMLAST_KEY = 'tayf:dmLast';
  const HISTORY_TTL = 24 * 60 * 60 * 1000;
  const THEME_KEY = 'tayf:theme';

  let ws = null;
  let state = 'idle'; // idle | waiting | chatting | friend_wait
  let typingTimer = null;
  let lastTypingSent = 0;
  let reconnectTimer = null;
  let pingTimer = null;
  let voiceSupported = false;
  let manualClose = false;
  let pendingJoin = null; // {mode:'random'} or {mode:'friend', friendId}
  let currentPartner = null; // {name,gender,country}
  let rxTargetMsgId = null;
  let myGender = 'boy';
  let genderLocked = false;
  let birthLocked = false;
  let govLocked = false;
  let profileEditing = false;
  let replyTarget = null;
  let blockedPeerId = null;
  let friendRequestPending = false;
  let blockedList = [];
  const outgoing = new Map(); // id -> حالة الرسالة الصادرة
  const seenIncoming = new Set();
  let peerRtt = -1;
  let peerNetForcedBad = false;
  let peerNetType = 'unknown';
  let dmOnline = false;
  let dmLastSeen = 0;
  let dmFriendId = null;
  let dmAsked = false;
  let activeHistoryKey = null;
  let friendsLoaded = false;

  function uid() {
    return 't' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6);
  }
  function getDeviceId() {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) { id = uid() + uid(); localStorage.setItem(DEVICE_KEY, id); }
    return id;
  }
  function getDeviceSecret() {
    let s = localStorage.getItem(SECRET_KEY);
    if (!s) { s = uid() + uid(); localStorage.setItem(SECRET_KEY, s); }
    return s;
  }
  function getProfile() {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch { return null; }
  }
  function saveProfile(p) { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); }
  function getFriends() {
    try { return JSON.parse(localStorage.getItem(FRIENDS_KEY) || '[]'); } catch { return []; }
  }
  function saveFriends(list) { localStorage.setItem(FRIENDS_KEY, JSON.stringify(list.slice(0, 100))); }

  /* =============================== أدوات =============================== */
  const AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function ar(n) { return lang === 'ar' ? String(n).replace(/\d/g, d => AR_DIGITS[Number(d)]) : String(n); }

  let toastTimer = null;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
  }

  function escapeText(s) { return String(s); }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }
  function findMsgRow(msgId) {
    return [...chatBody.children].find((el) => el.dataset && el.dataset.msgId === msgId) || null;
  }

  function flagEmoji(code) {
    if (!code || code === 'XX' || code.length !== 2) return '';
    const up = code.toUpperCase();
    // special cases: not a country
    const A = 0x1F1E6;
    return String.fromCodePoint(A + (up.charCodeAt(0) - 65), A + (up.charCodeAt(1) - 65));
  }

  function genderLabel(g) { return g === 'girl' ? t('genderGirl') : t('genderBoy'); }

  const RESERVED_NAMES = ['admin', 'administrator', 'root', 'system', 'tayf', 'support', 'moderator', 'mod', 'user', 'test', 'unknown', 'guest', 'null', 'undefined', 'anonymous', 'stranger', 'طيف', 'غريب', 'مجهول', 'ادمن', 'الادارة'];
  const BAD_NAME_PARTS = [
    'fuck', 'shit', 'bitch', 'cunt', 'pussy', 'whore', 'slut', 'nazi', 'hitler', 'rape', 'penis', 'vagina', 'dickhead', 'asshole',
    'شرموط', 'قحبة', 'قحبه', 'عاهرة', 'عاهره', 'كسم', 'طيز', 'زانية', 'زانيه', 'منيوك', 'متناك', 'خول', 'لوطي', 'سكس',
  ];
  function validateName(raw) {
    const name = String(raw || '').trim().replace(/\s+/g, ' ');
    if (name.length < 2) return t('nameTooShort');
    if (name.length > 24) return t('nameTooLong');
    if (!/^[\p{L}\p{M}][\p{L}\p{M} '\-]*$/u.test(name)) return t('nameLettersOnly');
    const compact = name.toLowerCase().replace(/[\s'\-_]/g, '');
    if (new Set(compact).size < 2) return t('nameFake');
    if (/(.)\1{3,}/u.test(compact)) return t('nameFake');
    if (RESERVED_NAMES.includes(compact)) return t('nameFake');
    if (BAD_NAME_PARTS.some((w) => compact.includes(w))) return t('nameBad');
    return '';
  }

  const RESERVED_USERNAMES = ['admin', 'administrator', 'owner', 'root', 'system', 'tayf', 'support', 'moderator', 'mod', 'staff', 'official', 'help', 'security', 'user', 'test', 'guest', 'anonymous', 'stranger', 'null', 'undefined'];
  function validateUsername(raw) {
    const u = String(raw || '').trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(u)) return t('usernameInvalid');
    if (RESERVED_USERNAMES.includes(u.toLowerCase())) return t('usernameReserved');
    return '';
  }

  const GOVERNORATES = [
    { key: 'cairo', ar: 'القاهرة', en: 'Cairo' },
    { key: 'giza', ar: 'الجيزة', en: 'Giza' },
    { key: 'alexandria', ar: 'الإسكندرية', en: 'Alexandria' },
    { key: 'dakahlia', ar: 'الدقهلية', en: 'Dakahlia' },
    { key: 'red_sea', ar: 'البحر الأحمر', en: 'Red Sea' },
    { key: 'beheira', ar: 'البحيرة', en: 'Beheira' },
    { key: 'fayoum', ar: 'الفيوم', en: 'Fayoum' },
    { key: 'gharbia', ar: 'الغربية', en: 'Gharbia' },
    { key: 'ismailia', ar: 'الإسماعيلية', en: 'Ismailia' },
    { key: 'monufia', ar: 'المنوفية', en: 'Monufia' },
    { key: 'minya', ar: 'المنيا', en: 'Minya' },
    { key: 'qalyubia', ar: 'القليوبية', en: 'Qalyubia' },
    { key: 'new_valley', ar: 'الوادي الجديد', en: 'New Valley' },
    { key: 'suez', ar: 'السويس', en: 'Suez' },
    { key: 'aswan', ar: 'أسوان', en: 'Aswan' },
    { key: 'asyut', ar: 'أسيوط', en: 'Asyut' },
    { key: 'beni_suef', ar: 'بني سويف', en: 'Beni Suef' },
    { key: 'port_said', ar: 'بورسعيد', en: 'Port Said' },
    { key: 'damietta', ar: 'دمياط', en: 'Damietta' },
    { key: 'sharqia', ar: 'الشرقية', en: 'Sharqia' },
    { key: 'south_sinai', ar: 'جنوب سيناء', en: 'South Sinai' },
    { key: 'kafr_el_sheikh', ar: 'كفر الشيخ', en: 'Kafr El Sheikh' },
    { key: 'matrouh', ar: 'مطروح', en: 'Matrouh' },
    { key: 'luxor', ar: 'الأقصر', en: 'Luxor' },
    { key: 'qena', ar: 'قنا', en: 'Qena' },
    { key: 'north_sinai', ar: 'شمال سيناء', en: 'North Sinai' },
    { key: 'sohag', ar: 'سوهاج', en: 'Sohag' },
  ];
  function govLabel(key) {
    const g = GOVERNORATES.find((x) => x.key === key);
    return g ? (lang === 'ar' ? g.ar : g.en) : '';
  }
  function populateGovernorates() {
    if (!govInput) return;
    const current = govInput.value;
    govInput.innerHTML = '';
    const none = document.createElement('option');
    none.value = '';
    none.textContent = t('govNone');
    govInput.appendChild(none);
    GOVERNORATES.forEach((g) => {
      const o = document.createElement('option');
      o.value = g.key;
      o.textContent = lang === 'ar' ? g.ar : g.en;
      govInput.appendChild(o);
    });
    govInput.value = current;
  }

  function calcAge(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return -1;
    const d = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return -1;
    const now = new Date();
    if (d > now) return -1;
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age;
  }

  /* =============================== الثيم =============================== */
  const ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg>';
  const ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 14.2A8.2 8.2 0 0 1 9.8 3.6a8.3 8.3 0 1 0 10.6 10.6Z"/></svg>';
  const THEMES = ['dark', 'light', 'night', 'sand'];
  const THEME_COLORS = { dark: '#0A100E', light: '#F4F0E6', night: '#0B1020', sand: '#F6F1E7' };
  function applyTheme(theme) {
    const name = THEMES.includes(theme) ? theme : 'dark';
    const lightish = name === 'light' || name === 'sand';
    document.documentElement.setAttribute('data-theme', name);
    const icon = lightish ? ICON_MOON : ICON_SUN;
    if ($('themeBtn')) $('themeBtn').innerHTML = icon;
    if ($('themeBtnChat')) $('themeBtnChat').innerHTML = icon;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[name]);
  }
  function toggleThemeMenu(anchor) {
    if (!themeMenu.hidden) { themeMenu.hidden = true; return; }
    themeMenu.hidden = false;
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    themeOptions.forEach(([name, btn]) => { if (btn) btn.classList.toggle('is-active', name === cur); });
    if (anchor && typeof anchor.getBoundingClientRect === 'function') {
      const r = anchor.getBoundingClientRect();
      const vw = window.innerWidth || 360;
      themeMenu.style.top = (r.bottom + 8) + 'px';
      themeMenu.style.left = Math.max(10, Math.min(r.left, vw - 210)) + 'px';
    }
  }
  applyTheme(localStorage.getItem(THEME_KEY) || 'dark');

  /* =============================== البروفايل =============================== */
  function safeAudio(a) {
    if (typeof a !== 'string') return '';
    if (a.length > 850000) return '';
    return /^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=.+-]+)*;base64,[A-Za-z0-9+/=]+$/i.test(a) ? a : '';
  }
  const AVATAR_BOY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.2" r="3.3"/><path d="M5.6 20c.5-3.4 2.9-5.2 6.4-5.2s5.9 1.8 6.4 5.2"/></svg>';
  const AVATAR_GIRL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.4 6.6c.6-2 1.9-3.1 3.6-3.1s3 1.1 3.6 3.1c.4 1.4.2 2.6-.2 3.8"/><circle cx="12" cy="8.4" r="3.1"/><path d="M5.6 20c.5-3.4 2.9-5.2 6.4-5.2s5.9 1.8 6.4 5.2"/></svg>';
  function paintAvatar(el, gender) {
    if (!el) return;
    const g = gender === 'girl' ? 'girl' : 'boy';
    el.classList.remove('avatar--boy');
    el.classList.remove('avatar--girl');
    el.classList.add('avatar--' + g);
    el.style.backgroundImage = '';
    el.innerHTML = g === 'girl' ? AVATAR_GIRL : AVATAR_BOY;
  }
  function renderMyProfile() {
    const p = getProfile() || {};
    paintAvatar(myAvatar, p.gender);
    paintAvatar(chatMyAvatar, p.gender);
    if (myName) myName.textContent = p.name || t('myProfile');
    if (chatMyName) chatMyName.textContent = p.name || '';
    const label = t('myProfile');
    [profileBtn, chatProfileBtn].forEach((btn) => {
      if (btn) { btn.title = label; btn.setAttribute('aria-label', label); }
    });
  }
  function showProfileGate() {
    const p = getProfile() || {};
    const hasGender = p.gender === 'girl' || p.gender === 'boy';
    profileEditing = !!(p.name && hasGender && p.birth);
    genderLocked = hasGender;
    birthLocked = !!p.birth;
    nameInput.value = p.name || '';
    usernameInput.value = p.username || '';
    passwordInput.value = '';
    passwordInput.placeholder = localStorage.getItem('tayf:hasPassword') === '1' ? t('passwordKeep') : '';
    govInput.value = p.gov || '';
    bioInput.value = p.bio || '';
    showGovInput.checked = p.showGov !== false;
    showAgeInput.checked = p.showAge !== false;
    bioPrivacyInput.value = p.bioPrivacy || 'all';
    govLocked = !!p.gov;
    govInput.disabled = govLocked;
    govLockHint.hidden = !govLocked;
    profileExtra.hidden = !profileEditing;
    profileLoginRow.hidden = profileEditing;
    birthInput.value = p.birth || '';
    setGender(hasGender ? p.gender : 'boy');
    genderBoy.disabled = genderLocked;
    genderGirl.disabled = genderLocked;
    genderLockHint.hidden = !genderLocked;
    birthInput.disabled = birthLocked;
    birthLockHint.hidden = !birthLocked;
    profileTitle.setAttribute('data-i18n', profileEditing ? 'editProfileTitle' : 'profileTitle');
    profileDesc.setAttribute('data-i18n', profileEditing ? 'editProfileDesc' : 'profileDesc');
    profileSave.setAttribute('data-i18n', profileEditing ? 'saveChanges' : 'letsGo');
    profileCancel.hidden = !profileEditing;
    profileAccountRow.hidden = !profileEditing;
    applyLang();
    profileError.textContent = '';
    profileGate.hidden = false;
  }
  function hideProfileGate() { profileGate.hidden = true; }

  function setGender(g) {
    myGender = g === 'girl' ? 'girl' : 'boy';
    genderBoy.classList.toggle('is-active', myGender === 'boy');
    genderGirl.classList.toggle('is-active', myGender === 'girl');
    genderBoy.setAttribute('aria-checked', String(myGender === 'boy'));
    genderGirl.setAttribute('aria-checked', String(myGender === 'girl'));
  }

  genderBoy.addEventListener('click', () => { if (!genderLocked) setGender('boy'); });
  genderGirl.addEventListener('click', () => { if (!genderLocked) setGender('girl'); });

  let pendingProfile = null;
  function finishProfileSave(data) {
    saveProfile(data);
    const pass = passwordInput.value;
    passwordInput.value = '';
    if (pass) {
      ensureSocket()
        .then(() => send({ type: 'set_password', deviceId: getDeviceId(), secret: getDeviceSecret(), password: pass }))
        .catch(() => {});
    }
    profileError.textContent = '';
    hideProfileGate();
    renderMyProfile();
    if (state !== 'idle') send({ type: 'profile_update', name: data.name, username: data.username, gov: data.gov, bio: data.bio, bioPrivacy: data.bioPrivacy, showGov: data.showGov, showAge: data.showAge });
    if (pendingJoin && state === 'idle') { const j = pendingJoin; pendingJoin = null; startJoin(j); }
    if (!localStorage.getItem('tayf:codeShown')) {
      localStorage.setItem('tayf:codeShown', '1');
      openAccount();
    }
  }
  profileSave.addEventListener('click', () => {
    const name = nameInput.value.trim().slice(0, 24);
    const username = usernameInput.value.trim().replace(/^@/, '');
    const existing = getProfile() || {};
    const birth = birthLocked && existing.birth ? existing.birth : birthInput.value;
    if (!name) { profileError.textContent = t('nameRequired'); nameInput.focus(); return; }
    const nameError = validateName(name);
    if (nameError) { profileError.textContent = nameError; nameInput.focus(); return; }
    if (!birth) { profileError.textContent = t('birthRequired'); birthInput.focus(); return; }
    const age = calcAge(birth);
    if (age < 0) { profileError.textContent = t('birthInvalid'); birthInput.focus(); return; }
    if (age < 18) { profileError.textContent = t('ageTooYoung'); return; }
    if (age > 120) { profileError.textContent = t('birthInvalid'); return; }
    const usernameError = validateUsername(username);
    if (usernameError) { profileError.textContent = usernameError; usernameInput.focus(); return; }
    const pass = passwordInput.value;
    const hasPassword = localStorage.getItem('tayf:hasPassword') === '1';
    if (!hasPassword && !pass) { profileError.textContent = t('passwordRequired'); passwordInput.focus(); return; }
    if (pass && pass.length < 8) { profileError.textContent = t('weakPassword'); passwordInput.focus(); return; }
    const gender = genderLocked && (existing.gender === 'girl' || existing.gender === 'boy') ? existing.gender : myGender;
    const data = { name, username, gender, birth, gov: govInput.value || '', bio: bioInput.value.trim().slice(0, 120), bioPrivacy: bioPrivacyInput.value || 'all', showGov: showGovInput.checked, showAge: showAgeInput.checked };
    if (existing.username && existing.username.toLowerCase() === username.toLowerCase()) {
      finishProfileSave(data);
      return;
    }
    pendingProfile = data;
    profileSave.disabled = true;
    ensureSocket()
      .then(() => send({ type: 'check_username', username, deviceId: getDeviceId() }))
      .catch(() => {
        profileSave.disabled = false;
        pendingProfile = null;
        profileError.textContent = t('connectError');
      });
  });
  profileCancel.addEventListener('click', () => {
    hideProfileGate();
    if (state === 'idle') pendingJoin = null;
  });
  function openProfileEditor() {
    if (localStorage.getItem('tayf:age') !== 'yes') { ageGate.hidden = false; return; }
    showProfileGate();
  }
  profileBtn.addEventListener('click', openProfileEditor);
  chatProfileBtn.addEventListener('click', openProfileEditor);

  /* =============================== بوابة السن =============================== */
  ageYes.addEventListener('click', () => {
    localStorage.setItem('tayf:age', 'yes');
    ageGate.hidden = true;
    ageDenied.hidden = true;
    showProfileGate();
  });
  ageNo.addEventListener('click', () => { ageGate.hidden = true; ageDenied.hidden = false; });
  ageBack.addEventListener('click', () => { ageDenied.hidden = true; ageGate.hidden = false; });

  function ensureReady() {
    if (localStorage.getItem('tayf:age') !== 'yes') { ageGate.hidden = false; return false; }
    const p = getProfile();
    if (!p || !p.name || !p.birth || !p.username) { showProfileGate(); return false; }
    const age = calcAge(p.birth);
    if (age < 18 || age > 120) { showProfileGate(); return false; }
    return true;
  }

  /* =============================== WebSocket =============================== */
  function wsUrl() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return proto + '//' + location.host + '/ws';
  }

  function connectSocket() {
    return new Promise((resolve, reject) => {
      if (ws && ws.readyState === WebSocket.OPEN) return resolve(ws);
      try {
        const socket = new WebSocket(wsUrl());
        ws = socket;
        socket.addEventListener('open', () => {
          hideNetBanner();
          friendsLoaded = false;
          if (!localStorage.getItem('tayf:deletedAt')) send({ type: 'friend_sync', deviceId: getDeviceId(), secret: getDeviceSecret() });
          send({ type: 'ping', at: Date.now() });
          if (!pingTimer) {
            pingTimer = setInterval(() => {
              if (ws && ws.readyState === WebSocket.OPEN) send({ type: 'ping', at: Date.now() });
            }, 15000);
          }
          if (pendingJoin && (state === 'waiting' || state === 'friend_wait' || state === 'chatting' || state === 'dm')) {
            // resend join after reconnect (also used for resume)
            sendJoin(pendingJoin);
          }
          resolve(socket);
        });
        socket.addEventListener('error', () => reject(new Error('connect')));
        socket.addEventListener('message', (e) => handleServerMessage(e.data));
        socket.addEventListener('close', () => {
          if (ws === socket) ws = null;
          if (manualClose) { manualClose = false; return; }
          if (state === 'chatting' || state === 'waiting' || state === 'friend_wait' || state === 'dm') {
            showNetBanner(t('netBad'));
            scheduleReconnect();
          }
        });
      } catch (err) { reject(err); }
    });
  }

  function ensureSocket() { return connectSocket(); }

  function scheduleReconnect() {
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(async () => {
      if (ws && ws.readyState === WebSocket.OPEN) return;
      if (state === 'idle') return;
      try {
        await connectSocket();
      } catch {
        showNetBanner(t('netBad'));
        scheduleReconnect();
      }
    }, 2000);
  }

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
  }

  function sendJoin(join) {
    const p = getProfile() || {};
    const age = calcAge(p.birth);
    const username = p.username || '';
    const gov = p.gov || '';
    const bio = p.bio || '';
    const bioPrivacy = p.bioPrivacy || 'friends';
    const showGov = p.showGov !== false;
    const showAge = p.showAge !== false;
    if (join.mode === 'friend') {
      send({ type: 'friend_join', friendId: join.friendId, peerId: join.peerId || '', deviceId: getDeviceId(), secret: getDeviceSecret(), name: p.name || '', gender: p.gender || 'boy', age, username, gov, bio, bioPrivacy, showGov, showAge });
    } else {
      const takeover = localStorage.getItem('tayf:takeover') === '1';
      if (takeover) localStorage.removeItem('tayf:takeover');
      send({ type: 'join', ageOk: true, birthOk: true, name: p.name || '', gender: p.gender || 'boy', age, username, gov, bio, bioPrivacy, showGov, showAge, deviceId: getDeviceId(), secret: getDeviceSecret(), ...(takeover ? { takeover: true } : {}) });
    }
  }

  /* =============================== شاشة الدردشة =============================== */
  function openChatScreen() {
    chatScreen.hidden = false;
    landing.hidden = true;
    siteHeader.style.display = 'none';
    document.body.classList.add('chat-open');
    window.scrollTo(0, 0);
  }
  function closeChatScreen() {
    chatScreen.hidden = true;
    chatScreen.style.height = '';
    landing.hidden = false;
    siteHeader.style.display = '';
    document.body.classList.remove('chat-open');
    hideNetBanner();
  }

  function clearChat() {
    chatBody.innerHTML = '';
    typingRow.hidden = true;
    clearTimeout(typingTimer);
    clearReply();
    seenIncoming.clear();
    outgoing.clear();
  }

  function showNetBanner(msg) {
    netBannerText.textContent = msg || t('netBad');
    netBanner.hidden = false;
  }
  function hideNetBanner() { netBanner.hidden = true; }

  function setPeer(kind, partner) {
    peerFlag.hidden = true;
    peerFlag.textContent = '';
    peerGender.hidden = true;
    peerGender.textContent = '';
    peerUser.hidden = true;
    peerUser.textContent = '';
    peerGov.hidden = true;
    peerGov.textContent = '';
    peerBio.hidden = true;
    peerBio.textContent = '';
    if (kind !== 'chatting' && kind !== 'dm') setPeerNet('unknown');
    if ((kind === 'chatting' || kind === 'dm') && partner) {
      currentPartner = partner;
      const name = partner.name || t('stranger');
      peerAvatar.className = 'avatar avatar--chatting';
      paintAvatar(peerAvatar, partner.gender);
      peerName.textContent = name;
      if (partner.username) { peerUser.textContent = '@' + partner.username; peerUser.hidden = false; }
      if (partner.gov) { peerGov.textContent = govLabel(partner.gov); peerGov.hidden = false; }
      if (partner.bio) { peerBio.textContent = partner.bio; peerBio.hidden = false; }
      const flag = flagEmoji(partner.country);
      if (flag) { peerFlag.textContent = flag; peerFlag.hidden = false; peerFlag.title = partner.country; }
      peerGender.textContent = genderLabel(partner.gender) + (partner.age ? ' · ' + t('yearsOld', { n: ar(partner.age) }) : '');
      peerGender.hidden = false;
      if (kind === 'dm') renderDmStatus();
      else peerStatus.innerHTML = '<span class="dot"></span> ' + escapeHtml(t('statusOnline'));
    } else if (kind === 'history' && partner) {
      currentPartner = null;
      const name = partner.name || t('stranger');
      peerAvatar.className = 'avatar';
      paintAvatar(peerAvatar, partner.gender);
      peerName.textContent = name;
      if (partner.username) { peerUser.textContent = '@' + partner.username; peerUser.hidden = false; }
      if (partner.gov) { peerGov.textContent = govLabel(partner.gov); peerGov.hidden = false; }
      if (partner.bio) { peerBio.textContent = partner.bio; peerBio.hidden = false; }
      const flag = flagEmoji(partner.country);
      if (flag) { peerFlag.textContent = flag; peerFlag.hidden = false; peerFlag.title = partner.country; }
      peerGender.textContent = genderLabel(partner.gender) + (partner.age ? ' · ' + t('yearsOld', { n: ar(partner.age) }) : '');
      peerGender.hidden = false;
      peerStatus.innerHTML = '<span class="dot dot--idle"></span> ' + escapeHtml(t('pastChat'));
    } else if (kind === 'waiting') {
      currentPartner = null;
      peerAvatar.className = 'avatar avatar--waiting';
      peerAvatar.textContent = '…';
      peerName.textContent = t('searchingShort');
      peerStatus.innerHTML = '<span class="dot dot--waiting"></span> ' + escapeHtml(t('statusWaiting'));
    } else if (kind === 'friend_wait') {
      currentPartner = null;
      peerAvatar.className = 'avatar avatar--waiting';
      peerAvatar.textContent = '…';
      peerName.textContent = t('friendWaitTitle');
      peerStatus.innerHTML = '<span class="dot dot--waiting"></span> ' + escapeHtml(t('friendWaitStatus'));
    } else {
      currentPartner = null;
      peerAvatar.className = 'avatar';
      peerAvatar.textContent = '؟';
      peerName.textContent = t('stranger');
      peerStatus.innerHTML = '<span class="dot dot--idle"></span> ' + escapeHtml(t('statusIdle'));
    }
  }

  function renderDmStatus() {
    if (state !== 'dm') return;
    if (dmOnline) {
      peerStatus.innerHTML = '<span class="dot"></span> ' + escapeHtml(t('statusOnline'));
    } else {
      const time = dmLastSeen ? t('lastSeen', { time: timeAgo(dmLastSeen) }) : t('statusIdle');
      peerStatus.innerHTML = '<span class="dot dot--idle"></span> ' + escapeHtml(time);
    }
  }

  function isCurrentPeerFriend() {
    if (pendingJoin && pendingJoin.mode === 'friend') return true;
    if (currentPartner && currentPartner.isFriend) return true;
    const peerId = currentPartner && currentPartner.deviceId;
    if (!peerId) return false;
    return getFriends().some((f) => f.peerId === peerId);
  }
  function updateFriendAction() {
    const chatting = state === 'chatting';
    const isFriend = chatting && isCurrentPeerFriend();
    addFriendBtn.hidden = !chatting || isFriend || friendRequestPending;
    friendTag.hidden = !(chatting && isFriend);
    requestTag.hidden = !(chatting && friendRequestPending && !isFriend);
    addFriendBtn.disabled = friendRequestPending;
  }

  function inChatView() { return state === 'chatting' || state === 'dm'; }

  function updateHeadForState() {
    const chatting = state === 'chatting';
    const inChat = inChatView();
    chatForm.hidden = !inChat;
    chatBody.hidden = !(inChat || state === 'ended' || state === 'blocked');
    endedBar.hidden = state !== 'ended';
    voiceBtn.hidden = !voiceSupported || state !== 'dm';
    skipBtn.hidden = state !== 'chatting';
    reportBtn.hidden = !chatting;
    blockBtn.hidden = !chatting;
    updateFriendAction();
    askChatBtn.hidden = state !== 'dm';
    askChatBtn.disabled = !dmOnline || dmAsked;
    friendsBtn.hidden = inChat;
  }

  function setOverlay(mode, opts) {
    if (mode === 'chatting') { chatOverlay.hidden = true; return; }
    chatOverlay.hidden = false;
    if (mode === 'waiting') {
      searchRing.hidden = false;
      overlayTitle.textContent = (opts && opts.title) || t('searching');
      overlayText.textContent = (opts && opts.text) || t('searchingDesc');
      overlayAction.hidden = true;
      cancelSearchBtn.hidden = false;
    } else if (mode === 'loading') {
      searchRing.hidden = true;
      overlayTitle.textContent = (opts && opts.title) || t('searching');
      overlayText.textContent = (opts && opts.text) || '';
      overlayAction.hidden = true;
      cancelSearchBtn.hidden = true;
    } else {
      searchRing.hidden = true;
      overlayTitle.textContent = (opts && opts.title) || t('readyTitle');
      overlayText.textContent = (opts && opts.text) || t('readyText');
      overlayAction.textContent = (opts && opts.action) || t('start');
      overlayAction.hidden = false;
      cancelSearchBtn.hidden = true;
    }
  }

  function goIdle(opts) {
    cancelRecording();
    blockedBar.hidden = true;
    blockedPeerId = null;
    friendRequestPending = false;
    dmFriendId = null;
    dmOnline = false;
    dmLastSeen = 0;
    dmAsked = false;
    activeHistoryKey = null;
    endedBar.hidden = true;
    state = 'idle';
    pendingJoin = null;
    clearChat();
    setOverlay('idle', opts);
    setPeer('idle');
    updateHeadForState();
  }
  function goWaiting() {
    state = 'waiting';
    activeHistoryKey = null;
    endedBar.hidden = true;
    clearChat();
    setOverlay('waiting');
    setPeer('waiting');
    updateHeadForState();
  }
  function goEnded(reasonText) {
    if (!chatBody.children.length) {
      goIdle({ title: reasonText || t('chatEnded'), text: t('endedDesc') });
      return;
    }
    state = 'ended';
    typingRow.hidden = true;
    peerStatus.innerHTML = '<span class="dot dot--idle"></span> ' + escapeHtml(t('statusIdle'));
    endedText.textContent = reasonText || t('chatEnded');
    endedBar.hidden = false;
    updateHeadForState();
  }
  function goFriendWait(friendName) {
    state = 'friend_wait';
    clearChat();
    setOverlay('waiting', { title: t('friendWaiting', { name: friendName || t('friend') }), text: t('friendWaitingDesc') });
    setPeer('friend_wait');
    updateHeadForState();
  }
  function goDmLoading(friendName) {
    state = 'friend_wait';
    activeHistoryKey = null;
    clearChat();
    setOverlay('loading', { title: t('openingDm', { name: friendName || t('friend') }), text: t('openingDmDesc') });
    setPeer('friend_wait');
    updateHeadForState();
  }
  function goDmView(join) {
    state = 'dm';
    dmFriendId = join.friendId || null;
    dmOnline = false;
    dmLastSeen = 0;
    dmAsked = false;
    activeHistoryKey = null;
    clearChat();
    setOverlay('chatting');
    const friend = getFriends().find((f) => f.friendId === join.friendId) || {};
    setPeer('dm', {
      name: join.name || friend.name || t('dmFriend'),
      gender: friend.gender === 'girl' ? 'girl' : 'boy',
      country: friend.country || 'XX',
      age: friend.age || 0,
      username: friend.username || '',
      deviceId: friend.peerId || '',
    });
    updateHeadForState();
  }
  function goChatting(partner, resumed) {
    state = 'chatting';
    friendRequestPending = false;
    peerRtt = -1;
    peerNetForcedBad = false;
    peerNetType = 'unknown';
    if (!resumed) clearChat();
    setOverlay('chatting');
    setPeer('chatting', partner || { name: t('stranger'), gender: 'boy', country: 'XX' });
    updatePeerNet();
    updateHeadForState();
    hideNetBanner();
    if (!resumed) {
      const isFriend = pendingJoin && pendingJoin.mode === 'friend';
      addBubble('system', isFriend ? t('friendMatched') : t('matched', { name: (partner && partner.name) || t('stranger') }));
    } else addBubble('system', t('reconnected'));
    setTimeout(() => { if (state === 'chatting') msgInput.focus(); }, 80);
  }

  /* =============================== الرسائل والريأكت =============================== */
  const STICKER_MAP = {
    '❤️': 'sticker--heart',
    '😍': 'sticker--love',
    '😔': 'sticker--sad',
    '😂': 'sticker--laugh',
    '🙂': 'sticker--boy',
    '🫣': 'sticker--shy',
    '🥲': 'sticker--tear',
    '🙈': 'sticker--monkey',
    '🤍': 'sticker--white',
    '👍': 'sticker--ok',
    '👌': 'sticker--cool',
  };

  const EMOJI_GROUPS = [
    { key: 'emojiSmileys', list: ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤨','🧐','🤓','😎','🥳','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','🤯','😳','🥵','🥶','😱','😨','😰','😥','😓','🤗','🤔','🤭','🤫','🤥','😶','😐','😑','😬','🙄','😯','😦','😧','😮','😲','🥱','😴','🤤','😪','😵','🤐','🥴','🤢','🤮','🤧','😷','🤒','🤕'] },
    { key: 'emojiHearts', list: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','♥️','💌','🌹','🌸','🌺','🌷','🌼'] },
    { key: 'emojiHands', list: ['👍','👎','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','✋','🤚','🖐️','🖖','👋','🤝','🙏','✍️','💅','🤳','💪','🫶','👏','🙌','👐','🤲','🫰','🫱','🫲','🫳','🫴'] },
    { key: 'emojiAnimals', list: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🙈','🙉','🙊','🐔','🐧','🐦','🐤','🦄','🐝','🦋','🐢','🐬','🐳','🌙','⭐','✨','🔥','💧','🌈','☀️','🌤️'] },
    { key: 'emojiFood', list: ['🍎','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🥑','🥦','🌽','🍞','🧀','🍔','🍟','🍕','🌮','🍣','🍜','🍩','🍪','🎂','🍰','🍫','🍬','☕','🍵','🥤','🍹'] },
    { key: 'emojiThings', list: ['⚽','🏀','🎮','🎧','🎵','📱','💻','⌚','📷','💡','🔑','🎁','🎈','🎉','🏆','🚗','✈️','🏠','📚','✏️','📌','🔔','⏰','💰','🧿'] },
    { key: 'emojiSymbols', list: ['✅','❌','⚠️','❓','❗','💯','🔴','🟠','🟡','🟢','🔵','🟣','⚫','⚪','♻️','🔞','🆗','🆕','🔝','🔒','🔓'] },
  ];

  function stickerHtml(emoji, extraClass) {
    const cls = STICKER_MAP[emoji] || 'sticker--spark';
    return '<span class="sticker ' + cls + (extraClass ? ' ' + extraClass : '') + '" role="img" aria-label="' + emoji + '" data-emoji="' + emoji + '">' + emoji + '</span>';
  }

  function addMsgExtras(wrap, msgId, kind, snippet) {
    const actions = document.createElement('div');
    actions.className = 'msg-actions';
    const replyBtn = document.createElement('button');
    replyBtn.type = 'button';
    replyBtn.className = 'rx-trigger';
    replyBtn.title = t('reply');
    replyBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6.5 4 12l5.5 5.5"/><path d="M4 12h9a6 6 0 0 1 6 6v.5"/></svg>';
    replyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setReplyTarget(msgId, kind, snippet);
    });
    actions.appendChild(replyBtn);
    const rxBtn = document.createElement('button');
    rxBtn.type = 'button';
    rxBtn.className = 'rx-trigger';
    rxBtn.title = t('react');
    rxBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M8.6 14.2c.9 1.1 2 1.7 3.4 1.7s2.5-.6 3.4-1.7"/><path d="M9 9.7h.01M15 9.7h.01"/></svg>';
    rxBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openReactionPicker(msgId, wrap);
    });
    actions.appendChild(rxBtn);
    wrap.appendChild(actions);

    const rxBar = document.createElement('div');
    rxBar.className = 'rx-bar';
    rxBar.hidden = true;
    wrap.appendChild(rxBar);
  }

  function addBubble(kind, text, msgId, replyTo, readOnly) {
    const wrap = document.createElement('div');
    wrap.className = 'msg-row msg-row--' + kind;
    if (msgId) wrap.dataset.msgId = msgId;

    const el = document.createElement('div');
    el.className = 'msg msg--' + kind;
    if (replyTo && replyTo.text) {
      const quote = document.createElement('div');
      quote.className = 'msg-quote';
      quote.textContent = (replyTo.name ? replyTo.name + ': ' : '') + replyTo.text;
      el.appendChild(quote);
      const body = document.createElement('span');
      body.className = 'msg-text';
      body.textContent = text;
      el.appendChild(body);
    } else {
      el.textContent = text;
    }
    wrap.appendChild(el);

    if (!readOnly && (kind === 'mine' || kind === 'theirs')) addMsgExtras(wrap, msgId, kind, text);

    chatBody.appendChild(wrap);
    chatBody.scrollTop = chatBody.scrollHeight;
    return wrap;
  }

  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10-6.5-10-6.5Z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="5.5" width="3.6" height="13" rx="1"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1"/></svg>';
  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return ar(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
  }
  function addVoiceBubble(kind, audio, duration, msgId, replyTo, isHistory) {
    const src = safeAudio(audio);
    if (!src) return null;
    const wrap = document.createElement('div');
    wrap.className = 'msg-row msg-row--' + kind;
    if (msgId) wrap.dataset.msgId = msgId;

    const el = document.createElement('div');
    el.className = 'msg msg--' + kind + ' msg--voice';
    if (replyTo && replyTo.text) {
      const quote = document.createElement('div');
      quote.className = 'msg-quote';
      quote.textContent = (replyTo.name ? replyTo.name + ': ' : '') + replyTo.text;
      el.appendChild(quote);
    }
    const box = document.createElement('div');
    box.className = 'voice-player';
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'voice-play';
    play.setAttribute('aria-label', t('voicePlay'));
    play.innerHTML = ICON_PLAY;
    const track = document.createElement('span');
    track.className = 'voice-track';
    const fill = document.createElement('span');
    fill.className = 'voice-fill';
    track.appendChild(fill);
    const time = document.createElement('span');
    time.className = 'voice-time';
    time.textContent = fmtClock(duration);
    const player = document.createElement('audio');
    player.preload = 'metadata';
    player.src = src;
    box.appendChild(play);
    box.appendChild(track);
    box.appendChild(time);
    box.appendChild(player);
    let heardSent = false;
    const newDot = document.createElement('span');
    newDot.className = 'voice-new-dot';
    if (kind === 'theirs' && !isHistory) box.appendChild(newDot);

    play.addEventListener('click', () => {
      if (kind === 'theirs' && !heardSent && msgId && !isHistory) {
        heardSent = true;
        send({ type: 'heard', id: msgId });
        newDot.hidden = true;
      }
      if (typeof player.play !== 'function') return;
      if (player.paused) {
        player.play().catch(() => {});
        play.innerHTML = ICON_PAUSE;
        play.setAttribute('aria-label', t('voicePause'));
      } else {
        player.pause();
        play.innerHTML = ICON_PLAY;
        play.setAttribute('aria-label', t('voicePlay'));
      }
    });
    player.addEventListener('timeupdate', () => {
      const total = player.duration || Number(duration) || 0;
      if (total) fill.style.width = Math.min(100, ((player.currentTime || 0) / total) * 100) + '%';
      time.textContent = fmtClock(player.currentTime || 0);
    });
    player.addEventListener('ended', () => {
      play.innerHTML = ICON_PLAY;
      play.setAttribute('aria-label', t('voicePlay'));
      fill.style.width = '0%';
      time.textContent = fmtClock(duration);
    });

    el.appendChild(box);
    wrap.appendChild(el);
    addMsgExtras(wrap, msgId, kind, t('voiceMsg'));

    chatBody.appendChild(wrap);
    chatBody.scrollTop = chatBody.scrollHeight;
    return wrap;
  }

  function renderReactions(row) {
    const bar = row.querySelector('.rx-bar');
    if (!bar) return;
    bar.innerHTML = '';
    const mine = row._rxMine;
    const theirs = row._rxTheirs;
    const groups = new Map();
    [theirs, mine].forEach((e) => { if (e) groups.set(e, (groups.get(e) || 0) + 1); });
    for (const [emoji, count] of groups) {
      const chip = document.createElement('span');
      chip.className = 'rx-chip' + (emoji === mine ? ' rx-mine' : '') + (emoji === theirs ? ' rx-theirs' : '');
      chip.innerHTML = stickerHtml(emoji, 'sticker--tiny') + (count > 1 ? '<b class="rx-count">' + ar(count) + '</b>' : '');
      bar.appendChild(chip);
    }
    bar.hidden = groups.size === 0;
  }

  function addReactionToMessage(msgId, emoji, mine, remove) {
    if (!msgId) return;
    if (!remove && !STICKER_MAP[emoji]) return;
    const row = findMsgRow(msgId);
    if (!row) return;
    if (mine) {
      if (remove || row._rxMine === emoji) row._rxMine = undefined;
      else row._rxMine = emoji;
    } else if (remove) {
      row._rxTheirs = undefined;
    } else {
      row._rxTheirs = emoji;
    }
    renderReactions(row);
  }

  /* =============================== حالة الإرسال =============================== */
  const TICK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="tick tick1" d="M3.5 12.6l3.8 3.8 7.4-7.4"/><path class="tick tick2" d="M11 12.6l3.8 3.8 7.4-7.4"/></svg>';

  function makeStatusEl(id) {
    const el = document.createElement('span');
    el.className = 'msg-status msg-status--pending';
    el.dataset.id = id;
    const ticks = document.createElement('span');
    ticks.className = 'ticks';
    ticks.innerHTML = TICK_SVG;
    const meta = document.createElement('span');
    meta.className = 'status-meta';
    const dot = document.createElement('span');
    dot.className = 'voice-dot';
    el.appendChild(ticks);
    el.appendChild(meta);
    el.appendChild(dot);
    el.addEventListener('click', () => {
      const o = outgoing.get(id);
      if (!o || o.state !== 'failed') return;
      o.state = 'pending';
      o.at = Date.now();
      send(o.payload);
      updateStatus(id);
    });
    return { el, meta, dot };
  }

  function trackOutgoing(id, row, payload, kind) {
    if (!id || !row) return;
    const parts = makeStatusEl(id);
    row.appendChild(parts.el);
    outgoing.set(id, { ...parts, payload, kind: kind === 'voice' ? 'voice' : 'text', state: 'pending', at: Date.now() });
    updateStatus(id);
  }

  function updateStatus(id) {
    const o = outgoing.get(id);
    if (!o) return;
    o.el.className = 'msg-status msg-status--' + o.state;
    if (o.state === 'pending') {
      const secs = Math.max(0, Math.floor((Date.now() - o.at) / 1000));
      o.meta.textContent = t('sending') + ' ' + t('elapsed', { n: ar(secs) });
    } else if (o.state === 'failed') {
      o.meta.textContent = t('sendFailed');
    } else {
      o.meta.textContent = '';
    }
    o.dot.hidden = o.state !== 'voice-delivered';
  }

  setInterval(() => {
    for (const [id, o] of outgoing) {
      if (o.state !== 'pending') continue;
      if (Date.now() - o.at > 25000) o.state = 'failed';
      updateStatus(id);
    }
  }, 1000);

  /* =============================== جودة النت =============================== */
  function setPeerNet(level) {
    if (!peerNet) return;
    peerNet.hidden = !(inChatView() && level !== 'unknown');
    const typeClass = peerNetType === 'wifi' ? 'net-type--wifi' : peerNetType === 'cellular' ? 'net-type--data' : '';
    peerNet.className = 'net-ind net-ind--' + level + (typeClass ? ' ' + typeClass : '');
    const label = level === 'weak' ? t('netWeak') : level === 'bad' ? t('netBadShort') : t('netGood');
    peerNet.setAttribute('aria-label', label);
    peerNet.title = label;
  }
  function netType() {
    try {
      if (typeof navigator === 'undefined') return 'unknown';
      const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!c) return 'unknown';
      if (c.type === 'wifi' || c.type === 'ethernet') return 'wifi';
      if (c.type === 'cellular') return 'cellular';
      if (c.effectiveType) return 'cellular';
    } catch { /* تجاهل */ }
    return 'unknown';
  }
  function updatePeerNet() {
    let level = 'good';
    if (peerNetForcedBad) level = 'weak';
    else if (peerRtt >= 0) level = peerRtt < 200 ? 'good' : peerRtt < 500 ? 'weak' : 'bad';
    setPeerNet(level);
  }

  function openReactionPicker(msgId, rowEl) {
    if (!msgId) return;
    rxTargetMsgId = msgId;
    rxPicker.hidden = false;
    rxPicker.classList.add('rx-anchored');
    const card = rxPicker.querySelector('.rx-card');
    if (!card || !rowEl || typeof rowEl.getBoundingClientRect !== 'function') return;
    const rect = rowEl.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 360;
    const vh = window.innerHeight || document.documentElement.clientHeight || 640;
    const cw = Math.min(320, vw - 24);
    card.style.width = cw + 'px';
    const ch = card.offsetHeight || 132;
    let left = rect.left + (rect.width - cw) / 2;
    left = Math.max(12, Math.min(left, vw - cw - 12));
    let top = rect.top - ch - 8;
    if (top < 12) top = Math.min(rect.bottom + 8, vh - ch - 12);
    card.style.left = left + 'px';
    card.style.top = Math.max(12, top) + 'px';
  }
  function closeReactionPicker() {
    rxTargetMsgId = null;
    rxPicker.hidden = true;
    rxPicker.classList.remove('rx-anchored');
  }

  document.querySelectorAll('.rx-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!rxTargetMsgId) return;
      const emoji = btn.getAttribute('data-emoji');
      const row = findMsgRow(rxTargetMsgId);
      const already = !!(row && row._rxMine === emoji);
      send({ type: 'reaction', msgId: rxTargetMsgId, emoji, ...(already ? { remove: true } : {}) });
      addReactionToMessage(rxTargetMsgId, emoji, true, already);
      closeReactionPicker();
    });
  });
  rxClose.addEventListener('click', closeReactionPicker);
  rxPicker.addEventListener('click', (e) => { if (e.target === rxPicker) closeReactionPicker(); });

  emojiBtn.addEventListener('click', () => {
    emojiPanel.hidden = !emojiPanel.hidden;
  });

  /* =============================== إرسال =============================== */
  function setReplyTarget(msgId, kind, snippet) {
    if (!msgId) return;
    const name = kind === 'mine' ? t('you') : ((currentPartner && currentPartner.name) || t('stranger'));
    replyTarget = { id: msgId, name, text: String(snippet || '').slice(0, 120) };
    replyPreviewName.textContent = name;
    replyPreviewText.textContent = replyTarget.text;
    replyPreview.hidden = false;
    msgInput.focus();
  }
  function clearReply() {
    replyTarget = null;
    replyPreview.hidden = true;
  }
  cancelReply.addEventListener('click', clearReply);

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = msgInput.value.trim();
    if (!text || !inChatView()) return;
    const id = uid();
    const payload = { type: 'message', text, id };
    if (replyTarget) payload.replyTo = replyTarget;
      send(payload);
    const row = addBubble('mine', text, id, replyTarget);
    trackOutgoing(id, row, payload, 'text');
    appendHistoryMessage('mine', text);
    if (state === 'dm') setDmLast(dmFriendId, text, true);
    clearReply();
    msgInput.value = '';
    msgInput.focus();
  });

  /* =============================== الرسائل الصوتية =============================== */
  let recorder = null;
  let recStream = null;
  let recChunks = [];
  let recStart = 0;
  let recTimer = null;
  let recCancelled = false;

  function setRecordingUi(on) {
    recUi.hidden = !on;
    chatForm.classList.toggle('is-recording', on);
    voiceBtn.classList.toggle('is-recording', on);
    voiceBtn.setAttribute('aria-pressed', String(on));
    voiceBtn.title = on ? t('voiceStop') : t('voice');
    voiceBtn.setAttribute('aria-label', voiceBtn.title);
    msgInput.disabled = on;
    if (!on) recordingTime.textContent = ar('0:00');
  }
  function stopRecTimer() { if (recTimer) { clearInterval(recTimer); recTimer = null; } }
  function stopRecTracks() {
    if (recStream) {
      recStream.getTracks().forEach((track) => track.stop());
      recStream = null;
    }
  }
  function cancelRecording() {
    if (recorder && recorder.state === 'recording') { recCancelled = true; recorder.stop(); }
  }
  function stopRecording(sendIt) {
    if (!recorder) return;
    if (!sendIt) recCancelled = true;
    if (recorder.state === 'recording') recorder.stop();
  }
  recSend.addEventListener('click', () => stopRecording(true));
  recCancel.addEventListener('click', () => stopRecording(false));
  function updateRecTime() {
    const secs = Math.min(60, Math.floor((Date.now() - recStart) / 1000));
    recordingTime.textContent = ar(Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'));
  }
  async function toggleRecording() {
    if (recorder) {
      if (recorder.state === 'recording') recorder.stop();
      return;
    }
    if (state !== 'chatting') return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast(t('voiceUnsupported'));
      return;
    }
    try {
      recStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, sampleRate: 48000, channelCount: 1 },
      });
    } catch {
      toast(t('micDenied'));
      return;
    }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
      .find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
    try {
      const recOpts = { audioBitsPerSecond: 64000 };
      if (mime) recOpts.mimeType = mime;
      recorder = new MediaRecorder(recStream, recOpts);
    } catch {
      stopRecTracks();
      toast(t('voiceUnsupported'));
      return;
    }
    const rec = recorder;
    recChunks = [];
    recCancelled = false;
    rec.addEventListener('dataavailable', (e) => { if (e.data && e.data.size) recChunks.push(e.data); });
    rec.addEventListener('stop', () => {
      stopRecTimer();
      stopRecTracks();
      setRecordingUi(false);
      const blob = new Blob(recChunks, { type: rec.mimeType || 'audio/webm' });
      const wasCancelled = recCancelled;
      recChunks = [];
      recorder = null;
      recCancelled = false;
      if (wasCancelled || !inChatView() || !blob.size) return;
      if (blob.size > 600000) { toast(t('voiceTooLong')); return; }
      const duration = Math.min(60, Math.round((Date.now() - recStart) / 1000));
      const reader = new FileReader();
      reader.onload = () => {
        const audio = safeAudio(reader.result);
        if (!audio) { toast(t('voiceTooLong')); return; }
        const id = uid();
        const payload = { type: 'message', kind: 'voice', audio, duration, id };
        send(payload);
        const row = addVoiceBubble('mine', audio, duration, id);
        trackOutgoing(id, row, payload, 'voice');
        appendHistoryMessage('mine', t('voiceMsg'), 'voice');
        if (state === 'dm') setDmLast(dmFriendId, t('voiceMsg'), true);
      };
      reader.readAsDataURL(blob);
    });
    rec.start();
    recStart = Date.now();
    setRecordingUi(true);
    updateRecTime();
    recTimer = setInterval(updateRecTime, 500);
    setTimeout(() => { if (recorder && recorder.state === 'recording') recorder.stop(); }, 60000);
  }
  voiceBtn.addEventListener('click', toggleRecording);
  voiceSupported = !(typeof navigator === 'undefined' || !navigator.mediaDevices || typeof MediaRecorder === 'undefined');

  msgInput.addEventListener('input', () => {
    if (!inChatView() || !msgInput.value.trim()) return;
    const now = Date.now();
    if (now - lastTypingSent > 1500) { lastTypingSent = now; send({ type: 'typing' }); }
  });

  // لوحة المفاتيح على الموبايل: نخلي شاشة الدردشة على قد المساحة المرئية فعليًا
  msgInput.addEventListener('focus', () => {
    setTimeout(() => { try { msgInput.scrollIntoView({ block: 'nearest' }); } catch { /* تجاهل */ } }, 300);
  });
  if (window.visualViewport) {
    const syncViewport = () => {
      if (chatScreen.hidden) { chatScreen.style.height = ''; return; }
      chatScreen.style.height = window.visualViewport.height + 'px';
    };
    window.visualViewport.addEventListener('resize', syncViewport);
    window.visualViewport.addEventListener('scroll', syncViewport);
    const resetViewport = () => { if (chatScreen.hidden) chatScreen.style.height = ''; };
    window.addEventListener('resize', resetViewport);
  }

  /* =============================== بدء / خروج =============================== */
  async function startJoin(join) {
    if (!ensureReady()) { pendingJoin = join; return; }
    openChatScreen();
    pendingJoin = join;
    try {
      await ensureSocket();
      if (join.mode === 'friend') goDmView(join);
      else goWaiting();
      sendJoin(join);
    } catch {
      goIdle({ title: t('connectError'), text: t('connectErrorDesc'), action: t('retry') });
    }
  }

  newChatBtn.addEventListener('click', () => startJoin({ mode: 'random' }));

  startBtn.addEventListener('click', () => startJoin({ mode: 'random' }));
  overlayAction.addEventListener('click', () => { if (state === 'idle') startJoin({ mode: 'random' }); });
  cancelSearchBtn.addEventListener('click', () => {
    if (state === 'friend_wait') {
      send({ type: 'friend_cancel' });
    } else {
      send({ type: 'cancel' });
    }
    goIdle({ title: t('searchCancelled'), text: t('searchCancelledDesc') });
  });

  exitChatBtn.addEventListener('click', () => {
    if (inChatView() || state === 'waiting' || state === 'friend_wait') {
      send({ type: 'leave' });
    }
    goIdle();
    closeChatScreen();
  });

  skipBtn.addEventListener('click', () => {
    if (state !== 'chatting') return;
    send({ type: 'skip' });
    goWaiting();
  });

  /* =============================== الإبلاغ =============================== */
  reportBtn.addEventListener('click', () => { if (state === 'chatting') reportModal.hidden = false; });
  cancelReport.addEventListener('click', () => { reportModal.hidden = true; });
  reportModal.addEventListener('click', (e) => { if (e.target === reportModal) reportModal.hidden = true; });
  confirmReport.addEventListener('click', () => {
    const selected = reportModal.querySelector('input[name="reason"]:checked');
    reportModal.hidden = true;
    if (state === 'chatting') send({ type: 'report', reason: selected ? selected.value : '' });
  });

  /* =============================== الحظر =============================== */
  blockBtn.addEventListener('click', () => { if (state === 'chatting') blockModal.hidden = false; });
  cancelBlock.addEventListener('click', () => { blockModal.hidden = true; });
  blockModal.addEventListener('click', (e) => { if (e.target === blockModal) blockModal.hidden = true; });
  confirmBlock.addEventListener('click', () => {
    blockModal.hidden = true;
    if (state === 'chatting') send({ type: 'block' });
  });
  unblockBtn.addEventListener('click', () => {
    send({ type: 'unblock', toDeviceId: blockedPeerId || '' });
  });

  /* =============================== الأصدقاء =============================== */
  function addFriendLocal(entry) {
    if (!entry || !entry.friendId) return;
    const list = getFriends();
    if (entry.peerId) {
      const samePeer = list.findIndex((f) => f.peerId && f.peerId === entry.peerId && f.friendId !== entry.friendId);
      if (samePeer !== -1) list.splice(samePeer, 1);
    }
    const idx = list.findIndex((f) => f.friendId === entry.friendId);
    if (idx !== -1) list[idx] = { ...list[idx], ...entry };
    else list.unshift(entry);
    saveFriends(list);
  }
  function uniqueFriends(list) {
    const seen = new Set();
    return list.filter((f) => {
      if (!f.peerId) return true;
      if (seen.has(f.peerId)) return false;
      seen.add(f.peerId);
      return true;
    });
  }

  function openFriends() {
    renderFriends();
    requestPresence();
    friendsModal.hidden = false;
  }

  function renderFriends() {
    const list = uniqueFriends(getFriends());
    friendsList.innerHTML = '';
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'friends-empty';
      p.textContent = friendsLoaded ? t('friendsEmpty') : t('friendsLoading');
      friendsList.appendChild(p);
      return;
    }
    list.forEach((f) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'friend-row';
      const name = f.name || t('stranger');
      const g = f.gender === 'girl' ? 'girl' : 'boy';
      const av = document.createElement('span');
      av.className = 'avatar avatar--small';
      paintAvatar(av, g);
      row.appendChild(av);
      const meta = document.createElement('div');
      meta.className = 'friend-meta';
      const b = document.createElement('b');
      b.textContent = name;
      const small = document.createElement('small');
      const lastMsg = getDmLast()[f.friendId];
      small.textContent = lastMsg
        ? (lastMsg.mine ? t('you') + ': ' : '') + lastMsg.text
        : friendStatusLine(f, g);
      meta.appendChild(b);
      meta.appendChild(small);
      row.appendChild(meta);
      const chat = document.createElement('span');
      chat.className = 'friend-chat';
      chat.textContent = t('chatAction');
      row.appendChild(chat);
      if (getUnread()[f.friendId]) {
        const dot = document.createElement('span');
        dot.className = 'dm-dot';
        row.appendChild(dot);
      }
      row.addEventListener('click', () => {
        friendsModal.hidden = true;
        startJoin({ mode: 'friend', friendId: f.friendId, name, peerId: f.peerId || '' });
      });
      friendsList.appendChild(row);
    });
  }

  function friendStatusLine(f, g) {
    const base = (f.username ? '@' + f.username + ' · ' : '') + genderLabel(g);
    const pr = f.peerId ? presence.get(f.peerId) : null;
    if (!pr) return base;
    if (pr.online) return base + ' · ' + t('statusOnline');
    if (pr.lastSeen) return base + ' · ' + t('lastSeen', { time: timeAgo(pr.lastSeen) });
    return base + ' · ' + t('lastSeenNever');
  }

  function requestPresence() {
    const ids = [...new Set(getFriends().map((f) => f.peerId).filter(Boolean))];
    if (!ids.length) return;
    presence.clear();
    send({ type: 'presence', deviceIds: ids });
  }

  addFriendBtn.addEventListener('click', () => {
    if (state !== 'chatting' || friendRequestPending || addFriendBtn.hidden) return;
    send({ type: 'friend_request' });
    toast(t('friendRequestSent'));
    friendRequestPending = true;
    updateFriendAction();
  });

  friendsBtn.addEventListener('click', openFriends);
  friendsBtnHome.addEventListener('click', openFriends);
  askChatBtn.addEventListener('click', () => {
    if (state !== 'dm' || !dmFriendId || !dmOnline || dmAsked) return;
    send({ type: 'friend_ask', friendId: dmFriendId });
    dmAsked = true;
    updateHeadForState();
  });
  closeFriends.addEventListener('click', () => { friendsModal.hidden = true; });
  friendsModal.addEventListener('click', (e) => { if (e.target === friendsModal) friendsModal.hidden = true; });

  acceptFriend.addEventListener('click', () => { currentRequestFrom = null; send({ type: 'friend_response', accept: true }); friendReqModal.hidden = true; });
  holdFriend.addEventListener('click', suspendFriendRequest);
  declineFriend.addEventListener('click', () => { currentRequestFrom = null; send({ type: 'friend_response', accept: false }); friendReqModal.hidden = true; });
  friendReqModal.addEventListener('click', (e) => { if (e.target === friendReqModal) suspendFriendRequest(); });

  /* =============================== الإشعارات =============================== */
  let notifications = [];
  let currentRequestFrom = null;
  const presence = new Map(); // deviceId -> { online, lastSeen }

  function suspendFriendRequest() {
    friendReqModal.hidden = true;
    if (currentRequestFrom) {
      pushNotification(currentRequestFrom);
      currentRequestFrom = null;
    }
  }

  function renderNotifications() {
    const count = notifications.length;
    [notifBadge, chatNotifBadge].forEach((badge) => {
      if (!badge) return;
      badge.hidden = count === 0;
      badge.textContent = ar(count);
    });
    notifList.innerHTML = '';
    if (!notifications.length) {
      const p = document.createElement('p');
      p.className = 'friends-empty';
      p.textContent = t('notifEmpty');
      notifList.appendChild(p);
      return;
    }
    notifications.forEach((item, index) => {
      const from = item.from || {};
      const row = document.createElement('div');
      row.className = 'notif-row';
      const av = document.createElement('span');
      av.className = 'avatar avatar--small';
      paintAvatar(av, from.gender);
      row.appendChild(av);
      const meta = document.createElement('div');
      meta.className = 'friend-meta';
      const b = document.createElement('b');
      b.textContent = from.name || t('stranger');
      const small = document.createElement('small');
      small.textContent = item.kind === 'ask' ? t('friendAskTitle') : t('friendReqTitle');
      meta.appendChild(b);
      meta.appendChild(small);
      row.appendChild(meta);
      const actions = document.createElement('div');
      actions.className = 'notif-actions';
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'btn btn-primary';
      ok.textContent = t('accept');
      ok.addEventListener('click', () => {
        if (item.kind === 'ask') {
          send({ type: 'friend_ask_response', accept: true });
          removeNotification(index);
          const friend = getFriends().find((f) => f.friendId === item.friendId);
          notifModal.hidden = true;
          startJoin({ mode: 'friend', friendId: item.friendId, name: (friend && friend.name) || from.name || t('dmFriend') });
        } else {
          send({ type: 'friend_response', accept: true });
          removeNotification(index);
        }
      });
      const no = document.createElement('button');
      no.type = 'button';
      no.className = 'btn btn-ghost';
      no.textContent = t('decline');
      no.addEventListener('click', () => {
        if (item.kind === 'ask') send({ type: 'friend_ask_response', accept: false });
        else send({ type: 'friend_response', accept: false });
        removeNotification(index);
      });
      actions.appendChild(ok);
      actions.appendChild(no);
      row.appendChild(actions);
      notifList.appendChild(row);
    });
  }
  function removeNotification(index) {
    notifications.splice(index, 1);
    renderNotifications();
  }
  function pushNotification(from, kind = 'request', friendId = '') {
    const key = kind + ':' + (from.deviceId || from.name || '');
    notifications = notifications.filter((n) => n.kind + ':' + ((n.from && (n.from.deviceId || n.from.name)) || '') !== key);
    notifications.unshift({ kind, from, friendId });
    renderNotifications();
    toast(t('notifNew'));
  }
  function openNotifications() {
    renderNotifications();
    renderUnread();
    notifModal.hidden = false;
  }
  notifBtn.addEventListener('click', openNotifications);
  chatNotifBtn.addEventListener('click', openNotifications);
  closeNotif.addEventListener('click', () => { notifModal.hidden = true; });
  notifModal.addEventListener('click', (e) => { if (e.target === notifModal) notifModal.hidden = true; });

  /* =============================== سجل الدردشات =============================== */
  function getHistory() {
    try {
      const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  }
  function saveHistory(list) {
    const trimmed = list.slice(0, 20);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
    } catch {
      try {
        const small = trimmed.map((h) => ({
          ...h,
          messages: Array.isArray(h.messages) ? h.messages.slice(-50) : [],
        }));
        localStorage.setItem(HISTORY_KEY, JSON.stringify(small));
      } catch { /* تجاهل */ }
    }
  }
  function pruneHistory() {
    const now = Date.now();
    const list = getHistory();
    const kept = list.filter((h) => h && typeof h.at === 'number' && now - h.at < HISTORY_TTL);
    if (kept.length !== list.length) saveHistory(kept);
    return kept;
  }
  function recordHistory(partner, friendId, resumed) {
    if (!partner) return;
    const peerId = typeof partner.deviceId === 'string' ? partner.deviceId : '';
    const fresh = {
      key: uid(),
      peerId,
      username: partner.username || '',
      gov: partner.gov || '',
      name: partner.name || t('stranger'),
      gender: partner.gender === 'girl' ? 'girl' : 'boy',
      country: partner.country || 'XX',
      age: partner.age || 0,
      at: Date.now(),
      messages: [],
    };
    if (friendId) fresh.friendId = friendId;
    const list = getHistory();
    let entry = fresh;
    const idx = peerId ? list.findIndex((h) => h.peerId === peerId) : -1;
    if (idx !== -1) {
      const prev = list[idx];
      list.splice(idx, 1);
      entry = { ...prev, ...fresh, key: prev.key || fresh.key, messages: Array.isArray(prev.messages) ? prev.messages : [] };
    }
    list.unshift(entry);
    activeHistoryKey = entry.key;
    saveHistory(list);
  }
  function appendHistoryMessage(side, text, kind) {
    if (!activeHistoryKey || !text) return;
    const list = getHistory();
    const entry = list.find((h) => h.key === activeHistoryKey);
    if (!entry) return;
    entry.messages = Array.isArray(entry.messages) ? entry.messages : [];
    entry.messages.push({ side, text: String(text).slice(0, 1000), kind: kind || 'text', at: Date.now() });
    if (entry.messages.length > 200) entry.messages.splice(0, entry.messages.length - 200);
    saveHistory(list);
  }
  function timeAgo(at) {
    const mins = Math.floor((Date.now() - at) / 60000);
    if (mins < 1) return t('timeNow');
    if (mins < 60) return t('timeMin', { n: ar(mins) });
    return t('timeHour', { n: ar(Math.floor(mins / 60)) });
  }
  function historyRow(h) {
    const row = document.createElement('div');
    row.className = 'history-row';
    row.dataset.kind = h.friendId ? 'friend' : 'stranger';
    row.style.cursor = 'pointer';
    const av = document.createElement('span');
    av.className = 'avatar avatar--small';
    paintAvatar(av, h.gender);
    row.appendChild(av);
    const meta = document.createElement('div');
    meta.className = 'friend-meta';
    const b = document.createElement('b');
    b.textContent = h.name || t('stranger');
    const small = document.createElement('small');
    const bits = [timeAgo(h.at), genderLabel(h.gender)];
    if (h.age) bits.push(t('yearsOld', { n: ar(h.age) }));
    if (h.gov) bits.push(govLabel(h.gov));
    small.textContent = bits.join(' · ');
    meta.appendChild(b);
    meta.appendChild(small);
    row.appendChild(meta);
    if (!h.friendId && h.peerId) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'btn btn-soft';
      add.textContent = t('addFriend');
      add.addEventListener('click', (e) => {
        if (e.stopPropagation) e.stopPropagation();
        send({ type: 'friend_request', toDeviceId: h.peerId });
        add.disabled = true;
        toast(t('friendRequestSent'));
      });
      row.appendChild(add);
    } else if (h.friendId) {
      const tag = document.createElement('span');
      tag.className = 'history-tag';
      tag.textContent = t('friend');
      row.appendChild(tag);
    }
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'icon-btn history-del';
    del.setAttribute('aria-label', t('remove'));
    del.textContent = '×';
    del.addEventListener('click', (e) => {
      if (e.stopPropagation) e.stopPropagation();
      saveHistory(pruneHistory().filter((x) => (h.key ? x.key !== h.key : x.at !== h.at)));
      renderHistory();
    });
    row.appendChild(del);
    row.addEventListener('click', () => openHistoryEntry(h));
    return row;
  }
  function renderHistory() {
    const friendPeerIds = new Set(getFriends().map((f) => f.peerId).filter(Boolean));
    const list = pruneHistory().filter((h) => !h.friendId && !(h.peerId && friendPeerIds.has(h.peerId)));
    historyList.innerHTML = '';
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'friends-empty';
      p.textContent = t('historyEmpty');
      historyList.appendChild(p);
      return;
    }
    const section = (title, items) => {
      if (!items.length) return;
      const head = document.createElement('div');
      head.className = 'history-section';
      head.textContent = title;
      historyList.appendChild(head);
      items.forEach((h) => historyList.appendChild(historyRow(h)));
    };
    section(t('historyStrangers'), list);
  }
  function openHistoryEntry(h) {
    historyModal.hidden = true;
    if (h.friendId) {
      startJoin({ mode: 'friend', friendId: h.friendId, name: h.name, peerId: h.peerId || '' });
      return;
    }
    openChatScreen();
    clearChat();
    activeHistoryKey = null;
    state = 'ended';
    setPeer('history', h);
    const msgs = Array.isArray(h.messages) ? h.messages : [];
    msgs.forEach((m) => addBubble(m.side === 'mine' ? 'mine' : 'theirs', m.text || '', '', null, true));
    if (!msgs.length) addBubble('system', t('historyNoTranscript'));
    endedText.textContent = t('pastChat');
    endedBar.hidden = false;
    updateHeadForState();
  }
  let clearHistoryArmed = false;
  function openHistory() {
    clearHistoryArmed = false;
    clearHistory.textContent = t('clearHistory');
    renderHistory();
    historyModal.hidden = false;
  }
  historyBtn.addEventListener('click', openHistory);
  historyBtnHome.addEventListener('click', openHistory);
  closeHistory.addEventListener('click', () => { historyModal.hidden = true; });
  historyModal.addEventListener('click', (e) => { if (e.target === historyModal) historyModal.hidden = true; });
  clearHistory.addEventListener('click', () => {
    if (!clearHistoryArmed) {
      clearHistoryArmed = true;
      clearHistory.textContent = t('deleteConfirm');
      return;
    }
    clearHistoryArmed = false;
    clearHistory.textContent = t('clearHistory');
    saveHistory([]);
    renderHistory();
  });

  peerAvatar.addEventListener('click', () => {
    const partner = currentPartner || {};
    const name = partner.name || t('stranger');
    paintAvatar(avatarPreview, partner.gender);
    avatarModalName.textContent = name + (partner.username ? ' · @' + partner.username : '');
    const bio = typeof partner.bio === 'string' ? partner.bio : '';
    avatarBio.textContent = bio;
    avatarBio.hidden = !bio;
    avatarModal.hidden = false;
  });
  closeAvatar.addEventListener('click', () => { avatarModal.hidden = true; });
  avatarModal.addEventListener('click', (e) => { if (e.target === avatarModal) avatarModal.hidden = true; });

  /* =============================== الحساب =============================== */
  let deleteArmed = false;
  let logoutArmed = false;
  let pendingLogin = null;

  function formatRecoveryCode(id) {
    const clean = String(id || '').replace(/[^a-zA-Z0-9]/g, '');
    const secret = String(getDeviceSecret() || '').replace(/[^a-zA-Z0-9]/g, '');
    if (!clean || !secret) return '';
    return 'TAYF.' + clean + '.' + secret;
  }
  function parseRecoveryCode(raw) {
    const parts = String(raw || '').trim().replace(/[^a-zA-Z0-9.]/g, '').split('.');
    if (parts.length !== 3 || parts[0].toUpperCase() !== 'TAYF') return null;
    const id = parts[1].toLowerCase();
    const secret = parts[2].toLowerCase();
    if (!/^[a-z0-9]{10,80}$/.test(id) || !/^[a-z0-9]{10,100}$/.test(secret)) return null;
    return { id, secret };
  }
  function openAccount() {
    accountCode.textContent = formatRecoveryCode(getDeviceId());
    loginUsername.value = '';
    loginPassword.value = '';
    restoreInput.value = '';
    restoreError.textContent = '';
    deleteArmed = false;
    deleteAccountBtn.textContent = t('deleteAccount');
    logoutArmed = false;
    logoutBtn.textContent = t('logout');
    accountModal.hidden = false;
  }
  profileLoginBtn.addEventListener('click', openAccount);
  accountBtn.addEventListener('click', openAccount);
  closeAccount.addEventListener('click', () => { accountModal.hidden = true; });
  accountModal.addEventListener('click', (e) => { if (e.target === accountModal) accountModal.hidden = true; });
  copyAccountCode.addEventListener('click', async () => {
    const code = accountCode.textContent || '';
    if (typeof navigator === 'undefined' || !navigator.clipboard) { toast(code); return; }
    try { await navigator.clipboard.writeText(code); toast(t('copied')); }
    catch { toast(code); }
  });
  restoreBtn.addEventListener('click', () => {
    const parsed = parseRecoveryCode(restoreInput.value);
    const uname = loginUsername.value.trim().replace(/^@/, '');
    if (!parsed || !/^[a-zA-Z0-9_]{3,20}$/.test(uname)) {
      restoreError.textContent = t('loginFailed');
      return;
    }
    ensureSocket()
      .then(() => send({ type: 'account_login', deviceId: parsed.id, secret: parsed.secret, username: uname }))
      .catch(() => { restoreError.textContent = t('connectError'); });
    pendingLogin = parsed;
  });
  passwordLoginBtn.addEventListener('click', () => {
    const uname = loginUsername.value.trim().replace(/^@/, '');
    const pass = loginPassword.value;
    if (!uname || !pass) { restoreError.textContent = t('passwordFailed'); return; }
    pendingLogin = { id: null, secret: null };
    restoreError.textContent = '';
    ensureSocket()
      .then(() => send({ type: 'password_login', username: uname, password: pass }))
      .catch(() => { restoreError.textContent = t('connectError'); });
  });
  logoutBtn.addEventListener('click', () => {
    if (!logoutArmed) {
      logoutArmed = true;
      logoutBtn.textContent = t('logoutConfirm');
      return;
    }
    ['tayf:device', 'tayf:secret', 'tayf:profile', 'tayf:friends', 'tayf:history', 'tayf:age', 'tayf:unread', 'tayf:codeShown']
      .forEach((k) => localStorage.removeItem(k));
    try { if (ws) ws.close(); } catch { /* تجاهل */ }
    accountModal.hidden = true;
    if (typeof location !== 'undefined' && typeof location.reload === 'function') location.reload();
  });

  /* =============================== الرسائل غير المقروءة =============================== */
  function getUnread() {
    try {
      const o = JSON.parse(localStorage.getItem(UNREAD_KEY) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch { return {}; }
  }
  function getDmLast() {
    try {
      const o = JSON.parse(localStorage.getItem(DMLAST_KEY) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch { return {}; }
  }
  function setDmLast(friendId, text, mine, at) {
    if (!friendId || !text) return;
    const o = getDmLast();
    o[friendId] = { text: String(text).slice(0, 80), mine: !!mine, at: at || Date.now() };
    localStorage.setItem(DMLAST_KEY, JSON.stringify(o));
  }
  function getDmRead() {
    try {
      const o = JSON.parse(localStorage.getItem(DMREAD_KEY) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch { return {}; }
  }
  function setDmRead(friendId) {
    if (!friendId) return;
    const o = getDmRead();
    o[friendId] = Date.now();
    localStorage.setItem(DMREAD_KEY, JSON.stringify(o));
  }
  function saveUnread(o) { localStorage.setItem(UNREAD_KEY, JSON.stringify(o)); }
  function bumpUnread(friendId, name) {
    if (!friendId) return;
    const o = getUnread();
    o[friendId] = { count: ((o[friendId] && o[friendId].count) || 0) + 1, name: name || '', at: Date.now() };
    saveUnread(o);
    renderUnread();
  }
  function clearUnread(friendId) {
    const o = getUnread();
    if (o[friendId]) { delete o[friendId]; saveUnread(o); }
    renderUnread();
  }
  function dropUnread(friendId) {
    if (!friendId) return;
    const o = getUnread();
    if (o[friendId]) { delete o[friendId]; saveUnread(o); renderUnread(); }
  }
  function removePeerLocal(peerId) {
    if (!peerId) return;
    saveFriends(getFriends().filter((f) => f.peerId !== peerId));
    saveHistory(getHistory().filter((h) => h.peerId !== peerId));
    renderFriends();
    renderHistory();
  }
  function renderBlocks() {
    blocksList.innerHTML = '';
    if (!blockedList.length) {
      const p = document.createElement('p');
      p.className = 'friends-empty';
      p.textContent = t('noBlocked');
      blocksList.appendChild(p);
      return;
    }
    blockedList.forEach((b) => {
      const row = document.createElement('div');
      row.className = 'friend-row';
      const av = document.createElement('span');
      av.className = 'avatar avatar--small';
      av.textContent = ((b.name || '؟').trim()[0] || '؟').toUpperCase();
      row.appendChild(av);
      const meta = document.createElement('div');
      meta.className = 'friend-meta';
      const name = document.createElement('b');
      name.textContent = b.name || b.username || t('stranger');
      const small = document.createElement('small');
      small.textContent = b.username ? '@' + b.username : b.id;
      meta.appendChild(name);
      meta.appendChild(small);
      row.appendChild(meta);
      const un = document.createElement('button');
      un.type = 'button';
      un.className = 'btn btn-soft';
      un.textContent = t('unblock');
      un.addEventListener('click', () => send({ type: 'unblock', toDeviceId: b.id }));
      row.appendChild(un);
      blocksList.appendChild(row);
    });
  }
  blocksBtn.addEventListener('click', () => {
    renderBlocks();
    blocksModal.hidden = false;
    ensureSocket().then(() => send({ type: 'get_blocks', deviceId: getDeviceId(), secret: getDeviceSecret() })).catch(() => {});
  });
  closeBlocks.addEventListener('click', () => { blocksModal.hidden = true; });
  blocksModal.addEventListener('click', (e) => { if (e.target === blocksModal) blocksModal.hidden = true; });

  function renderUnread() {    const o = getUnread();
    const entries = Object.entries(o);
    const total = entries.reduce((n, [, e]) => n + ((e && e.count) || 1), 0);
    [dmBadge, dmBadgeHome].forEach((badge) => {
      if (!badge) return;
      badge.hidden = total === 0;
      badge.textContent = ar(total);
    });
    if (!dmList) return;
    dmList.innerHTML = '';
    if (!entries.length) {
      const p = document.createElement('p');
      p.className = 'friends-empty';
      p.textContent = t('dmEmptyInbox');
      dmList.appendChild(p);
      return;
    }
    entries.forEach(([friendId, e]) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'friend-row';
      const meta = document.createElement('div');
      meta.className = 'friend-meta';
      const b = document.createElement('b');
      b.textContent = (e && e.name) || t('dmFriend');
      const small = document.createElement('small');
      small.textContent = t('newMessages', { n: ar((e && e.count) || 1) });
      meta.appendChild(b);
      meta.appendChild(small);
      row.appendChild(meta);
      row.addEventListener('click', () => {
        notifModal.hidden = true;
        const friend = getFriends().find((f) => f.friendId === friendId);
        startJoin({ mode: 'friend', friendId, name: (friend && friend.name) || (e && e.name) || '', peerId: (friend && friend.peerId) || '' });
      });
      dmList.appendChild(row);
    });
  }

  /* =============================== البحث عن مستخدم =============================== */
  function renderUserResult(user) {
    if (!user) return;
    userResult.hidden = false;
    userResult.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'user-card';
    const av = document.createElement('span');
    av.className = 'avatar avatar--small';
    paintAvatar(av, user.gender);
    row.appendChild(av);
    const meta = document.createElement('div');
    meta.className = 'friend-meta';
    const b = document.createElement('b');
    b.textContent = (user.name || t('stranger')) + (user.username ? ' · @' + user.username : '');
    const small = document.createElement('small');
    const bits = [genderLabel(user.gender)];
    if (user.age) bits.push(t('yearsOld', { n: ar(user.age) }));
    if (user.gov) bits.push(govLabel(user.gov));
    if (user.online) bits.push(t('statusOnline'));
    small.textContent = bits.filter(Boolean).join(' · ');
    meta.appendChild(b);
    meta.appendChild(small);
    row.appendChild(meta);
    if (user.deviceId) {
      const localFriend = getFriends().find((f) => f.peerId === user.deviceId);
      if (localFriend) {
        const tag = document.createElement('span');
        tag.className = 'history-tag';
        tag.textContent = t('friend');
        row.appendChild(tag);
        const chat = document.createElement('button');
        chat.type = 'button';
        chat.className = 'btn btn-soft';
        chat.textContent = t('chatAction');
        chat.addEventListener('click', () => {
          friendsModal.hidden = true;
          startJoin({ mode: 'friend', friendId: localFriend.friendId, name: localFriend.name, peerId: localFriend.peerId || '' });
        });
        row.appendChild(chat);
      } else {
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'btn btn-soft';
        add.textContent = t('addFriend');
        add.addEventListener('click', () => {
          send({ type: 'friend_request', toDeviceId: user.deviceId });
          add.disabled = true;
          add.textContent = t('requestSent');
          toast(t('friendRequestSent'));
        });
        row.appendChild(add);
      }
    }
    userResult.appendChild(row);
  }
  userSearchBtn.addEventListener('click', () => {
    const u = userSearchInput.value.trim().replace(/^@/, '');
    if (!u) return;
    userResult.hidden = false;
    userResult.textContent = '…';
    send({ type: 'search_user', username: u, deviceId: getDeviceId() });
  });
  deleteAccountBtn.addEventListener('click', () => {
    if (!deleteArmed) {
      deleteArmed = true;
      deleteAccountBtn.textContent = t('deleteConfirm');
      return;
    }
    const delDevice = getDeviceId();
    const delSecret = getDeviceSecret();
    ensureSocket().then(() => send({ type: 'delete_account', deviceId: delDevice, secret: delSecret })).catch(() => {});
    ['tayf:device', 'tayf:secret', 'tayf:profile', 'tayf:friends', 'tayf:history', 'tayf:unread', 'tayf:dmRead', 'tayf:dmLast', 'tayf:age', 'tayf:hasPassword', 'tayf:takeover', 'tayf:deletedAt', 'tayf:codeShown', 'tayf:active']
      .forEach((k) => localStorage.removeItem(k));
    accountModal.hidden = true;
    profileGate.hidden = true;
    toast(t('accountDeleted'));
    if (typeof location !== 'undefined' && typeof location.reload === 'function') location.reload();
  });

  copyFriendCode.addEventListener('click', async () => {
    const code = friendCodeValue.textContent || '';
    try { await navigator.clipboard.writeText(code); toast(t('copied')); }
    catch { toast(code); }
  });
  closeFriendCode.addEventListener('click', () => { friendCodeModal.hidden = true; });
  friendCodeModal.addEventListener('click', (e) => { if (e.target === friendCodeModal) friendCodeModal.hidden = true; });

  /* =============================== رسائل السيرفر =============================== */
  function handleServerMessage(raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'online':
        if (typeof msg.count === 'number') {
          const n = Math.max(0, msg.count);
          onlineCount.textContent = ar(n);
          chatOnlineCount.textContent = ar(n);
        }
        break;
      case 'waiting':
        goWaiting();
        break;
      case 'friend_waiting':
        goDmLoading((pendingJoin && pendingJoin.name) || t('friend'));
        break;
      case 'matched': {
        const partner = msg.partner || { name: t('stranger'), gender: 'boy', country: 'XX' };
        const isFriendJoin = !!(pendingJoin && pendingJoin.mode === 'friend' && pendingJoin.friendId);
        if (isFriendJoin && partner.name) {
          addFriendLocal({
            friendId: pendingJoin.friendId,
            name: partner.name,
            gender: partner.gender || 'boy',
            peerId: partner.deviceId || '',
          });
        }
        recordHistory(partner, isFriendJoin ? pendingJoin.friendId : '', !!msg.resumed);
        goChatting(partner, !!msg.resumed);
        break;
      }
      case 'peer_profile':
        if (state === 'chatting' && msg.profile) setPeer('chatting', msg.profile);
        break;
      case 'message': {
        if (inChatView() && msg.id) {
          const mid = String(msg.id);
          const duplicate = seenIncoming.has(mid);
          seenIncoming.add(mid);
          send({ type: 'delivered', id: mid });
          if (duplicate) {
            typingRow.hidden = true;
            clearTimeout(typingTimer);
            hideNetBanner();
            break;
          }
        }
        if (inChatView() && msg.kind === 'voice') {
          const audio = safeAudio(msg.audio);
          if (audio) addVoiceBubble('theirs', audio, msg.duration, msg.id || uid(), msg.replyTo);
          appendHistoryMessage('theirs', t('voiceMsg'), 'voice');
          if (state === 'dm') setDmLast(dmFriendId, t('voiceMsg'), false);
          typingRow.hidden = true;
          clearTimeout(typingTimer);
          hideNetBanner();
        } else if (inChatView() && typeof msg.text === 'string') {
          addBubble('theirs', msg.text, msg.id || uid(), msg.replyTo);
          appendHistoryMessage('theirs', msg.text);
          if (state === 'dm') setDmLast(dmFriendId, msg.text, false);
          typingRow.hidden = true;
          clearTimeout(typingTimer);
          hideNetBanner();
        }
        break;
      }
      case 'reaction':
        if (inChatView() && msg.msgId) {
          addReactionToMessage(msg.msgId, msg.emoji, false, msg.remove === true);
        }
        break;
      case 'typing':
        if (inChatView()) {
          typingRow.hidden = false;
          clearTimeout(typingTimer);
          typingTimer = setTimeout(() => { typingRow.hidden = true; }, 2600);
        }
        break;
      case 'partner_left': {
        const reason = msg.reason;
        hideNetBanner();
        if (reason === 'skip') goEnded(t('partnerSkip'));
        else if (reason === 'disconnect') goEnded(t('partnerDisconnect'));
        else goEnded(t('ended'));
        break;
      }
      case 'peer_net':
        if (msg.status === 'bad') { peerNetForcedBad = true; showNetBanner(t('netBad')); }
        else { peerNetForcedBad = false; hideNetBanner(); }
        updatePeerNet();
        break;
      case 'ack': {
        const o = outgoing.get(msg.id);
        if (!o) break;
        if (msg.state === 'sent') o.state = 'sent';
        else if (msg.state === 'delivered') o.state = o.kind === 'voice' ? 'voice-delivered' : 'delivered';
        else if (msg.state === 'heard') o.state = 'heard';
        else if (msg.state === 'failed') o.state = 'failed';
        updateStatus(msg.id);
        break;
      }
      case 'pong': {
        const at = Number(msg.at) || 0;
        if (!at) break;
        const rtt = Math.max(0, Date.now() - at);
        if (inChatView()) send({ type: 'net_rtt', rtt, netType: netType() });
        break;
      }
      case 'net_rtt':
        peerRtt = Math.min(60000, Math.max(0, Number(msg.rtt) || 0));
        if (msg.netType === 'wifi' || msg.netType === 'cellular') peerNetType = msg.netType;
        updatePeerNet();
        break;
      case 'reported':
        toast(t('reportedToast'));
        break;
      case 'block_ack': {
        blockedPeerId = msg.peerId || (currentPartner && currentPartner.deviceId) || '';
        state = 'blocked';
        blockedBar.hidden = false;
        clearReply();
        removePeerLocal(blockedPeerId);
        dropUnread(msg.friendId);
        updateHeadForState();
        addBubble('system', t('blockedYou'));
        break;
      }
      case 'blocked':
        removePeerLocal(msg.peerId || (currentPartner && currentPartner.deviceId));
        dropUnread(msg.friendId);
        goIdle({ title: t('blockedNoticeTitle'), text: t('blockedNoticeDesc') });
        break;
      case 'admin_warning':
        addBubble('system', t('adminWarningMsg', { text: msg.text || '' }));
        toast(t('adminWarningMsg', { text: msg.text || '' }));
        break;
      case 'admin_ended':
        goEnded(t('adminEndedMsg'));
        break;
      case 'banned_notice':
        goIdle({ title: t('bannedTitle'), text: t('bannedDesc') });
        closeChatScreen();
        break;
      case 'unblocked':
        if (msg.peerId) blockedList = blockedList.filter((b) => b.id !== msg.peerId);
        renderBlocks();
        if (!blockedBar.hidden) {
          blockedBar.hidden = true;
          goIdle();
        } else {
          toast(t('unblocked'));
        }
        break;
      case 'block_list':
        blockedList = Array.isArray(msg.blocks) ? msg.blocks : [];
        renderBlocks();
        break;
      case 'presence': {
        presence.clear();
        (Array.isArray(msg.online) ? msg.online : []).forEach((id) => presence.set(id, { online: true, lastSeen: 0 }));
        Object.entries(msg.lastSeen || {}).forEach(([id, ts]) => presence.set(id, { online: false, lastSeen: Number(ts) || 0 }));
        renderFriends();
        break;
      }
      case 'friend_list':
        (Array.isArray(msg.friends) ? msg.friends : []).forEach((f) => {
          if (!f || !f.friendId) return;
          addFriendLocal({
            friendId: f.friendId,
            peerId: f.peerId || '',
            name: f.name || t('stranger'),
            gender: f.gender === 'girl' ? 'girl' : 'boy',
            username: f.username || '',
            gov: f.gov || '',
          });
          if (f.last) {
            const lastText = f.last.kind === 'voice' ? t('voiceMsg') : (f.last.text || '');
            setDmLast(f.friendId, lastText, f.last.from === getDeviceId(), f.last.at);
            if (f.last.from && f.last.from !== getDeviceId() && (f.last.at || 0) > (getDmRead()[f.friendId] || 0)) {
              const unread = getUnread();
              if (!unread[f.friendId] || (unread[f.friendId].at || 0) < f.last.at) {
                unread[f.friendId] = { count: (unread[f.friendId] && unread[f.friendId].count) || 1, name: f.name || '', at: f.last.at };
                saveUnread(unread);
              }
            }
          }
        });
        friendsLoaded = true;
        renderFriends();
        renderUnread();
        break;
      case 'username_ok':
        profileSave.disabled = false;
        if (pendingProfile) { const data = pendingProfile; pendingProfile = null; finishProfileSave(data); }
        break;
      case 'username_taken':
        profileSave.disabled = false;
        pendingProfile = null;
        profileError.textContent = t('usernameTaken');
        usernameInput.focus();
        break;
      case 'login_ok': {
        const id = msg.deviceId || (pendingLogin && pendingLogin.id);
        const secret = msg.secret || (pendingLogin && pendingLogin.secret);
        if (!id || !secret) { pendingLogin = null; break; }
        localStorage.setItem(DEVICE_KEY, id);
        localStorage.setItem(SECRET_KEY, secret);
        localStorage.setItem('tayf:takeover', '1');
        pendingLogin = null;
        accountModal.hidden = true;
        toast(t('restoreDone'));
        if (typeof location !== 'undefined' && typeof location.reload === 'function') location.reload();
        break;
      }
      case 'login_failed':
        pendingLogin = null;
        restoreError.textContent = t('loginFailed');
        break;
      case 'password_set':
        localStorage.setItem('tayf:hasPassword', '1');
        toast(t('passwordSet'));
        break;
      case 'user_found':
        renderUserResult(msg.user);
        break;
      case 'user_not_found':
        userResult.hidden = false;
        userResult.textContent = t('userNotFound');
        break;
      case 'dm_new':
        bumpUnread(msg.friendId, msg.from && msg.from.name);
        if (msg.kind === 'voice' || msg.preview) setDmLast(msg.friendId, msg.kind === 'voice' ? t('voiceMsg') : msg.preview, false, msg.at);
        renderFriends();
        toast(t('newDm', { name: (msg.from && msg.from.name) || t('dmFriend') }));
        break;
      case 'session_kicked':
        toast(t('sessionKicked'));
        goIdle();
        closeChatScreen();
        break;
      case 'account_purged':
        toast(t('accountPurged'));
        break;
      case 'account_none':
      case 'account_restored':
        localStorage.removeItem('tayf:deletedAt');
        break;
      case 'friend_history': {
        dmFriendId = msg.friendId || (pendingJoin && pendingJoin.friendId) || null;
        dmOnline = msg.online === true;
        dmLastSeen = Number(msg.lastSeen) || 0;
        dmAsked = false;
        state = 'dm';
        setDmRead(dmFriendId);
        clearUnread(dmFriendId);
        const peer = msg.peer || {};
        const partner = {
          name: peer.name || (pendingJoin && pendingJoin.name) || t('dmFriend'),
          gender: peer.gender === 'girl' ? 'girl' : 'boy',
          country: peer.country || 'XX',
          age: peer.age || 0,
          username: peer.username || '',
          gov: peer.gov || '',
          bio: peer.bio || '',
          deviceId: peer.deviceId || '',
        };
        setOverlay('chatting');
        setPeer('dm', partner);
        updateHeadForState();
        hideNetBanner();
        if (pendingJoin && pendingJoin.friendId && msg.friendId && pendingJoin.friendId !== msg.friendId) {
          saveFriends(getFriends().filter((f) => f.friendId !== pendingJoin.friendId));
          addFriendLocal({
            friendId: msg.friendId,
            peerId: peer.deviceId || pendingJoin.peerId || '',
            name: partner.name,
            gender: partner.gender,
            username: partner.username,
            gov: partner.gov,
            age: partner.age,
          });
          pendingJoin.friendId = msg.friendId;
        }
        renderFriends();
        const msgs = Array.isArray(msg.messages) ? msg.messages : [];
        const myId = getDeviceId();
        if (!outgoing.size) {
          clearChat();
          msgs.forEach((m) => {
            if (!m || !m.id) return;
            seenIncoming.add(String(m.id));
            const side = m.from === myId ? 'mine' : 'theirs';
            if (m.kind === 'voice') addVoiceBubble(side, m.audio, m.duration, m.id, m.replyTo, true);
            else addBubble(side, typeof m.text === 'string' ? m.text : '', m.id, m.replyTo);
          });
          if (!msgs.length) addBubble('system', t('dmEmpty'));
        }
        const last = msgs[msgs.length - 1];
        if (last) setDmLast(dmFriendId, last.kind === 'voice' ? t('voiceMsg') : (last.text || ''), last.from === myId);
        break;
      }
      case 'friend_presence':
        if (state !== 'dm') break;
        dmOnline = msg.online === true;
        if (Number(msg.lastSeen)) dmLastSeen = Number(msg.lastSeen);
        renderDmStatus();
        updateHeadForState();
        break;
      case 'friend_ask':
        pushNotification(msg.from || {}, 'ask', msg.friendId || '');
        break;
      case 'friend_ask_sent':
        toast(t('askSent'));
        break;
      case 'friend_ask_ok': {
        toast(t('friendAskOk'));
        dmAsked = false;
        const opening = pendingJoin && pendingJoin.mode === 'friend' && pendingJoin.friendId === msg.friendId;
        if (state !== 'dm' && !opening) {
          const friend = getFriends().find((f) => f.friendId === msg.friendId);
          if (friend) startJoin({ mode: 'friend', friendId: friend.friendId, name: friend.name });
        }
        updateHeadForState();
        break;
      }
      case 'friend_ask_declined':
        dmAsked = false;
        updateHeadForState();
        toast(t('friendAskDeclined'));
        break;
      case 'friend_request': {
        const from = msg.from || {};
        const fromCurrent = state === 'chatting' && currentPartner && from.deviceId && currentPartner.deviceId === from.deviceId;
        if (fromCurrent || !from.deviceId) {
          currentRequestFrom = from;
          friendReqText.textContent = t('friendReqFrom', { name: from.name || t('stranger') });
          friendReqModal.hidden = false;
        } else {
          pushNotification(from);
        }
        break;
      }
      case 'friend_added': {
        const f = msg.friend || {};
        addFriendLocal({ friendId: msg.friendId, name: f.name || t('stranger'), gender: f.gender || 'boy', peerId: f.deviceId || '', username: f.username || '', gov: f.gov || '' });
        if (f.deviceId) {
          notifications = notifications.filter((n) => !n.from || (n.from.deviceId || '') !== f.deviceId);
          renderNotifications();
          if (currentPartner && currentPartner.deviceId === f.deviceId) currentPartner.isFriend = true;
          updateFriendAction();
          const list = getHistory().map((h) => (h.peerId && h.peerId === f.deviceId ? { ...h, friendId: msg.friendId } : h));
          saveHistory(list);
          renderHistory();
        }
        friendCodeValue.textContent = msg.friendId || '—';
        friendCodeModal.hidden = false;
        toast(t('friendAdded', { name: f.name || t('stranger') }));
        break;
      }
      case 'friend_declined':
        toast(t('friendRequestDeclined'));
        renderHistory();
        break;
      case 'idle':
        goIdle();
        break;
      case 'error':
        if (msg.code === 'age_required') { localStorage.removeItem('tayf:age'); ageGate.hidden = false; }
        else if (msg.code === 'slow_down') toast(t('slowDown'));
        else if (msg.code === 'too_long') toast(t('tooLong'));
        else if (msg.code === 'friend_not_found') {
          toast(t('friendNotFound'));
          if (pendingJoin && pendingJoin.mode === 'friend' && pendingJoin.friendId) {
            saveFriends(getFriends().filter((f) => f.friendId !== pendingJoin.friendId));
            renderFriends();
          }
          goIdle();
        }
        else if (msg.code === 'peer_offline') toast(t('peerOffline'));
        else if (msg.code === 'request_pending') toast(t('requestPending'));
        else if (msg.code === 'already_friends') {
          friendRequestPending = false;
          if (currentPartner) currentPartner.isFriend = true;
          updateFriendAction();
          toast(t('alreadyFriends'));
        }
        else if (msg.code === 'username_taken') {
          toast(t('usernameTaken'));
          goIdle();
          showProfileGate();
        }
        else if (msg.code === 'weak_password') toast(t('weakPassword'));
        else if (msg.code === 'bad_secret') toast(t('badSecret'));
        else if (msg.code === 'banned') {
          goIdle({ title: t('bannedTitle'), text: t('bannedDesc') });
          closeChatScreen();
        }
        break;
    }
  }

  /* =============================== اللغة والثيم =============================== */
  $('langBtn').addEventListener('click', toggleLang);
  $('chatLangBtn').addEventListener('click', toggleLang);
  const themeOptions = [
    ['dark', $('themeOptDark')],
    ['light', $('themeOptLight')],
    ['night', $('themeOptNight')],
    ['sand', $('themeOptSand')],
  ];
  themeOptions.forEach(([name, btn]) => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      localStorage.setItem(THEME_KEY, name);
      applyTheme(name);
      themeMenu.hidden = true;
    });
  });
  $('themeBtn').addEventListener('click', (e) => { if (e.stopPropagation) e.stopPropagation(); toggleThemeMenu($('themeBtn')); });
  $('themeBtnChat').addEventListener('click', (e) => { if (e.stopPropagation) e.stopPropagation(); toggleThemeMenu($('themeBtnChat')); });
  document.addEventListener('click', (e) => {
    if (themeMenu.hidden) return;
    if (themeMenu.contains(e.target)) return;
    if (e.target && e.target.closest && e.target.closest('.theme-btn')) return;
    themeMenu.hidden = true;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!rxPicker.hidden) closeReactionPicker();
      else if (!reportModal.hidden) reportModal.hidden = true;
      else if (!blockModal.hidden) blockModal.hidden = true;
      else if (!friendsModal.hidden) friendsModal.hidden = true;
      else if (!notifModal.hidden) notifModal.hidden = true;
      else if (!historyModal.hidden) historyModal.hidden = true;
      else if (!accountModal.hidden) accountModal.hidden = true;
      else if (!avatarModal.hidden) avatarModal.hidden = true;
      else if (!friendCodeModal.hidden) friendCodeModal.hidden = true;
      else if (!friendReqModal.hidden) suspendFriendRequest();
    }
  });

  /* =============================== بدء التشغيل =============================== */
  EMOJI_GROUPS.forEach((group) => {
    const section = document.createElement('div');
    section.className = 'emoji-group';
    const label = document.createElement('div');
    label.className = 'emoji-group-label';
    label.textContent = t(group.key);
    section.appendChild(label);
    const grid = document.createElement('div');
    grid.className = 'emoji-grid';
    group.list.forEach((e) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'emoji-opt';
      b.textContent = e;
      b.setAttribute('aria-label', e);
      b.addEventListener('click', () => {
        msgInput.value += e;
        msgInput.focus();
      });
      grid.appendChild(b);
    });
    section.appendChild(grid);
    emojiPanel.appendChild(section);
  });
  applyLang();
  renderMyProfile();
  renderUnread();
  pruneHistory();
  renderNotifications();
  setInterval(() => {
    pruneHistory();
    if (!historyModal.hidden) renderHistory();
  }, 60000);
  yearEl.textContent = ar(new Date().getFullYear());

  if (localStorage.getItem('tayf:age') !== 'yes') {
    ageGate.hidden = false;
  } else if (!getProfile() || !getProfile().birth) {
    showProfileGate();
  }

  // عدّاد المتصلين بدون دخول للدردشة
  ensureSocket().catch(() => {});

})();
