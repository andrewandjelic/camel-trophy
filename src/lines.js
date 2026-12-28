/* What the crews say to each other on the radio. They are friends: they joke, moan, cheer and tease each other, every nation in its own way, and nobody means any harm. Only the words are in here; who speaks when is in shouts.js, how it sounds in voices/radio.js. The voices are read by a program (tools/make_radio.mjs), so this is never shouted at anybody: it only ever comes out of a loudspeaker.
 * One line: [id, team, who, when, where, mood, what is said, the same in English (left out where it is English), the line that answers it].
 *   team    as in TEAMS (caravan.js). USA: the support trucks and her own team mates. URS speaks with the voice of RUS, BEL with two voices that cannot agree on a language
 *   who     whose voice it is: one person for each name, who always speaks the same way (tools/make_radio.mjs describes them all)
 *   when    hi: she comes to a place where they wait. first: they let her go first. wait, mud, cold, dust, food: small talk while they stand about. tease: at another team, which answers. stuck, strain, free, thru: a truck of theirs on a course: it does not move, they push, it moves, it is through. comfort: she herself is stuck or on her side. well: she has done it. poor: she has done it, and badly. side: the Dutch, before she reaches them. home: the end of the day. re: only as an answer. cue: only when the story calls for it (C.radio(id) in climb.js, calls.js); shouts.js never picks one of those by itself
 *   where   the chapters it fits, by letters: s Sabah, p the plain, r the road to Burundi, a the Andes, g Australia. '': all of them
 * A sentence stands here once, in the spelling of its own language. Whoever speaks one of them well may put it right. */
export const LINES = [
  // ---------- USA: a Texan, a New Yorker and a surfer from California
  ['tex-hi', 'USA', 'tex', 'hi', '', 'warm', "Well, howdy, y'all! Look what the cat dragged in!"],
  ['tex-wait', 'USA', 'tex', 'wait', '', 'bored', "I been sittin' here so long, my boots took root."],
  ['tex-mud', 'USA', 'tex', 'mud', 's', 'dry', "Back home we'd call this a puddle. Then we'd call a tow truck."],
  ['tex-stuck', 'USA', 'tex', 'stuck', '', 'furious', "Aw, dang it! She's sunk to the belly like a hog in July!"],
  ['tex-thru', 'USA', 'tex', 'thru', '', 'overjoyed', "Whoo-ee! We made it, y'all! Somebody ring the dinner bell!"],
  ['tex-comfort', 'USA', 'tex', 'comfort', '', 'comforting', "Don't you fret none, partner. We'll have you outta there before supper."],
  ['tex-well', 'USA', 'tex', 'well', '', 'proud', "Now that, my friends, is how you drive a truck! Yeehaw!"],
  ['tex-cold', 'USA', 'tex', 'cold', 'a', 'moaning', "It's colder up here than a polar bear's toenails!"],
  ['tex-home', 'USA', 'tex', 'home', '', 'cosy', "Boots off, fire on, belly full. Life's good, y'all."],
  ['nyc-hi', 'USA', 'nyc', 'hi', '', 'warm', "Ayyy, there they are! What took ya so long? Traffic?"],
  ['nyc-first', 'USA', 'nyc', 'first', '', 'teasing', "You go first, pal. I wanna see how deep it is. I'm kiddin'! Go, go!"],
  ['nyc-wait', 'USA', 'nyc', 'wait', 'sr', 'moaning', "Three hours in line! It's like the Holland Tunnel, but with monkeys!"],
  ['nyc-mud', 'USA', 'nyc', 'mud', 's', 'moaning', "Who puts a swamp in the middle of a road? Who does that?"],
  ['nyc-stuck', 'USA', 'nyc', 'stuck', '', 'furious', "Are you kiddin' me? Are you KIDDIN' me right now? We're stuck again!"],
  ['nyc-strain', 'USA', 'nyc', 'strain', '', 'straining', "Push! Push! What are ya, takin' pictures? Push!"],
  ['nyc-thru', 'USA', 'nyc', 'thru', '', 'overjoyed', "Ohhh! Did you see that? Beautiful! Somebody call my mother!"],
  ['nyc-comfort', 'USA', 'nyc', 'comfort', '', 'comforting', "Hey, it happens to the best of us. Happened to me twice before lunch."],
  ['nyc-well', 'USA', 'nyc', 'well', '', 'proud', "Now that was beautiful! I got goosebumps over here!"],
  ['nyc-park', 'USA', 'nyc', 'tease', '', 'teasing', "Hey, Italy! You call that parking? My grandma parks better!", '', 'ita-park'],
  ['nyc-home', 'USA', 'nyc', 'home', '', 'cosy', "Best day of my life! Nobody tell my wife I said that."],
  ['cal-hi', 'USA', 'cal', 'hi', '', 'warm', "Duuude! You made it! That's, like, so awesome!"],
  ['cal-first', 'USA', 'cal', 'first', '', 'warm', "You go first, bro. Just, like, feel the flow, man."],
  ['cal-mud', 'USA', 'cal', 'mud', 's', 'stoked', "This mud is unreal, bro! It's like surfing, but, like, super slow."],
  ['cal-stuck', 'USA', 'cal', 'stuck', '', 'moaning', "Aw, bummer! We're, like, totally stuck. Little help, dudes?"],
  ['cal-free', 'USA', 'cal', 'free', '', 'overjoyed', "She's moving! She's moving! Oh man, I love you guys!"],
  ['cal-thru', 'USA', 'cal', 'thru', '', 'overjoyed', "Wooo! Did you guys see that? That was gnarly! Again, again!"],
  ['cal-comfort', 'USA', 'cal', 'comfort', '', 'comforting', "Don't sweat it, bro. Wipeouts make the best stories."],
  ['cal-well', 'USA', 'cal', 'well', '', 'proud', "Dude! That was, like, the smoothest line ever!"],
  ['cal-wash', 'USA', 'cal', 'tease', '', 'teasing', "Hey, Germany! Dude, did you just wash your truck?", '', 'ger-wash'],
  ['cal-dust', 'USA', 'cal', 'dust', 'prg', 'moaning', "So much dust, bro! I just sneezed a whole beach!"],
  ['cal-home', 'USA', 'cal', 'home', 'rag', 'cosy', "Look at those stars, man. Whoa. No, seriously: whoa."],
  // ---------- Italy
  ['ita-hi', 'ITA', 'ita', 'hi', '', 'warm', 'Ciao, ragazzi! Eccoli, finalmente! Che bello vedervi!', 'Hello, everybody! There they are at last! So good to see you!'],
  ['ita-first', 'ITA', 'ita', 'first', '', 'warm', 'Prego, prego, prima voi! Noi finiamo il caffè.', 'Please, please, you first! We are just finishing our coffee.'],
  ['ita-mud', 'ITA', 'ita', 'mud', 's', 'moaning', 'Mamma mia, che fango! Le mie scarpe! Erano nuove!', 'Mamma mia, what mud! My shoes! They were new!'],
  ['ita-stuck', 'ITA', 'ita', 'stuck', '', 'furious', 'No, no, no! Mamma mia! Siamo dentro fino al collo!', 'No, no, no! Mamma mia! We are in it up to our necks!'],
  ['ita-strain', 'ITA', 'ita', 'strain', '', 'straining', 'Dai, dai, dai! Spingete! Con il cuore!', 'Come on, come on! Push! With your heart!'],
  ['ita-thru', 'ITA', 'ita', 'thru', '', 'overjoyed', 'Siamo passati! Siamo passati! Mamma, guardami!', 'We are through! We are through! Mamma, look at me!'],
  ['ita-park', 'ITA', 'ita', 're', '', 'teasing', 'Tua nonna? La mia guida il trattore, amico mio!', 'Your grandma? Mine drives the tractor, my friend!'],
  ['ita-food', 'ITA', 'ita', 'food', '', 'warm', "Stasera spaghetti per tutti! Chi ha l'aglio?", 'Spaghetti for everybody tonight! Who has the garlic?'],
  ['ita-well', 'ITA', 'ita', 'well', '', 'overjoyed', 'Bravissimi! Che eleganza! Che poesia!', 'Bravissimi! What elegance! What poetry!'],
  // ---------- France
  ['fra-hi', 'FRA', 'fra', 'hi', '', 'warm', 'Ah, les voilà ! Salut, les amis ! On vous a gardé du fromage !', 'Ah, there they are! Hello, friends! We have kept you some cheese!'],
  ['fra-wait', 'FRA', 'fra', 'wait', '', 'bored', "Trois heures qu'on attend ! Heureusement, le camembert n'est pas pressé.", 'Three hours of waiting! Luckily the camembert is in no hurry.'],
  ['fra-stuck', 'FRA', 'fra', 'stuck', '', 'furious', "Oh là là là là ! C'est pas vrai ! On est plantés jusqu'aux portes !", 'Oh la la! It cannot be true! We are stuck up to the doors!'],
  ['fra-thru', 'FRA', 'fra', 'thru', '', 'overjoyed', "Ça passe ! Ça passe ! Oh, c'est magnifique !", 'She is through! She is through! Oh, it is magnificent!'],
  ['fra-comfort', 'FRA', 'fra', 'comfort', '', 'comforting', 'Courage, mes amis ! On arrive avec la corde. Et le fromage.', 'Courage, my friends! We are coming with the rope. And the cheese.'],
  ['fra-tease', 'FRA', 'fra', 'tease', '', 'teasing', "Allô, l'Angleterre ? Notre fromage est au sec. Et votre thé, il nage ?", 'Hello, England? Our cheese is dry. And your tea, is it swimming?', 'gbr-tea'],
  ['fra-cheese', 'FRA', 'fra', 're', '', 'teasing', "Du fromage, ça ? Messieurs, il faut qu'on parle.", 'You call that cheese? Gentlemen, we need to talk.'],
  // ---------- Germany
  ['ger-hi', 'GER', 'ger', 'hi', '', 'dry', 'Hallo zusammen! Pünktlich auf die Minute. Respekt!', 'Hello, everybody! On time to the minute. Respect!'],
  ['ger-first', 'GER', 'ger', 'first', '', 'dry', 'Bitte sehr, nach Ihnen! Wir messen solange die Tiefe.', 'After you, please! Meanwhile we will measure how deep it is.'],
  ['ger-wait', 'GER', 'ger', 'wait', '', 'dry', 'Laut Plan wären wir seit drei Stunden da. Schöner Plan.', 'By the plan we would have been there three hours ago. A lovely plan.'],
  ['ger-mud', 'GER', 'ger', 'mud', 's', 'dry', 'Das ist kein Schlamm. Das ist Straße mit Soße.', 'That is not mud. That is road with gravy.'],
  ['ger-stuck', 'GER', 'ger', 'stuck', '', 'moaning', 'Ach, du meine Güte! Wir stecken fest. Aber richtig gründlich.', 'Oh, my goodness! We are stuck. And very thoroughly, too.'],
  ['ger-free', 'GER', 'ger', 'free', '', 'straining', 'Er kommt! Er kommt! Weiter, weiter, nicht aufhören! Jawoll!', 'She is coming! She is coming! Go on, go on, do not stop! Yes!'],
  ['ger-thru', 'GER', 'ger', 'thru', '', 'overjoyed', 'Geschafft! Ich habe gelacht! Das bleibt bitte unter uns.', 'Done it! I laughed! Please keep that to yourselves.'],
  ['ger-wash', 'GER', 'ger', 're', '', 'dry', 'Natürlich! Er war fünf Minuten sauber. Das war so schön!', 'Of course! She was clean for five minutes. It was so beautiful!'],
  ['ger-comfort', 'GER', 'ger', 'comfort', '', 'comforting', 'Keine Sorge! Wir haben drei Seile, vier Schaufeln und Kartoffelsalat.', 'Do not worry! We have three ropes, four shovels and potato salad.'],
  ['ger-home', 'GER', 'ger', 'home', '', 'cosy', 'Feierabend! Wer noch arbeitet, spült ab.', 'That is it for today! Whoever is still working does the dishes.'],
  // ---------- the Netherlands
  ['ned-side', 'NED', 'ned', 'side', '', 'dry', 'Ja, hallo. We liggen weer op onze kant. Nee, niet lachen!', 'Yes, hello. We are lying on our side again. No, do not laugh!'],
  ['ned-hi', 'NED', 'ned', 'hi', '', 'dry', 'Hoi! Met Nederland. We staan nog overeind. Voorlopig.', 'Hi! The Netherlands here. We are still upright. For now.'],
  ['ned-mud', 'NED', 'ned', 'mud', 's', 'dry', 'Modder? Bij ons heet dat gewoon een weiland.', 'Mud? Where we come from that is just a meadow.'],
  ['ned-blunt', 'NED', 'ned', 'poor', '', 'teasing', 'Eerlijk? Dat was de slechtste lijn van vandaag. Op die van ons na.', 'Honestly? That was the worst line of the day. Except for ours.'],
  ['ned-thru', 'NED', 'ned', 'thru', '', 'overjoyed', 'Kijk nou! We zijn erdoor! En rechtop! Rechtop!', 'Look at that! We are through! And upright! Upright!'],
  ['ned-food', 'NED', 'ned', 'food', '', 'warm', 'Wie wil er een boterham met kaas? Gewoon kaas. Goeie kaas.', 'Who wants a cheese sandwich? Just cheese. Good cheese.', 'fra-cheese'],
  ['ned-home', 'NED', 'ned', 'home', '', 'cosy', 'Vandaag maar één keer omgevallen. Topdag!', 'Only fell over once today. A great day!'],
  // ---------- Great Britain
  ['gbr-hi', 'GBR', 'gbr', 'hi', '', 'warm', 'I say, hello there! How awfully kind of you to join us.'],
  ['gbr-first', 'GBR', 'gbr', 'first', '', 'warm', "After you. No, no, I insist. We've only just put the kettle on."],
  ['gbr-wait', 'GBR', 'gbr', 'wait', '', 'dry', "Lovely queue, this. One of the finest I've ever stood in."],
  ['gbr-stuck', 'GBR', 'gbr', 'stuck', '', 'dry', 'Oh, bother. We appear to be ever so slightly submerged.'],
  ['gbr-strain', 'GBR', 'gbr', 'strain', '', 'straining', 'Come along, old thing, come along... oh, do come ALONG!'],
  ['gbr-thru', 'GBR', 'gbr', 'thru', '', 'overjoyed', "We're through! Good Lord, we're actually through! Oh, jolly good!"],
  ['gbr-tea', 'GBR', 'gbr', 're', '', 'dry', 'The tea is perfectly safe, thank you. The teapot is steering.'],
  ['gbr-comfort', 'GBR', 'gbr', 'comfort', '', 'comforting', "Chin up! There's nothing a nice cup of tea can't mend."],
  ['gbr-well', 'GBR', 'gbr', 'well', '', 'proud', 'Oh, well driven! Very well driven indeed!'],
  ['gbr-home', 'GBR', 'gbr', 'home', '', 'cosy', 'What a perfectly dreadful road. Same again tomorrow?'],
  // ---------- Japan
  ['jpn-hi', 'JPN', 'jpn', 'hi', '', 'warm', 'おはようございます!日本チームです。お待ちしておりました!', 'Good morning! This is Team Japan. We have been looking forward to seeing you!'],
  ['jpn-first', 'JPN', 'jpn', 'first', '', 'warm', 'どうぞ、どうぞ、お先に!いえいえ、本当に、お先にどうぞ!', 'Please, please, after you! No, no, really, after you!'],
  ['jpn-stuck', 'JPN', 'jpn', 'stuck', '', 'moaning', 'あっ、すみません!はまりました!本当に、すみません!', 'Oh, excuse us! We are stuck! We are so very sorry!'],
  ['jpn-strain', 'JPN', 'jpn', 'strain', '', 'straining', 'せーの!もう一回!せーの!いける、いける!', 'And heave! Once more! And heave! She is coming!'],
  ['jpn-thru', 'JPN', 'jpn', 'thru', '', 'overjoyed', 'それでは、失礼いたします。やったあ!やった、やった!最高だあ!', 'If you will kindly excuse us... YES! We did it! We did it! Fantastic!'],
  ['jpn-well', 'JPN', 'jpn', 'well', '', 'overjoyed', 'お見事です!すごい!本当に、すごい!', 'Masterly! Wow! Really, wow!'],
  ['jpn-home', 'JPN', 'jpn', 'home', '', 'cosy', '今日も一日、お疲れさまでした!カレーができましたよ!', 'Well done today, everybody! The curry is ready!'],
  // ---------- Greece
  ['gre-hi', 'GRE', 'gre', 'hi', '', 'warm', 'Έλα, παιδιά, καλώς τους! Καθίστε, πού τρέχετε;', 'Come, friends, welcome! Sit down, where are you running to?'],
  ['gre-wait', 'GRE', 'gre', 'wait', '', 'bored', 'Τι βιαζόμαστε; Ο δρόμος δεν φεύγει.', 'What is the hurry? The road is not going anywhere.'],
  ['gre-stuck', 'GRE', 'gre', 'stuck', '', 'moaning', 'Ωχ, ωχ, ωχ! Κολλήσαμε. Δεν πειράζει. Καφέ;', 'Oh dear, oh dear! We are stuck. Never mind. Coffee?'],
  ['gre-thru', 'GRE', 'gre', 'thru', '', 'overjoyed', 'Περάσαμε! Όπα! Όπα, παιδιά!', 'We are through! Opa! Opa, friends!'],
  ['gre-home', 'GRE', 'gre', 'home', '', 'cosy', 'Σιγά σιγά. Τώρα αρχίζει η μέρα.', 'Slowly, slowly. The day is only beginning now.'],
  // ---------- Turkey
  ['tur-hi', 'TUR', 'tur', 'hi', '', 'warm', 'Hoş geldiniz, arkadaşlar! Çay hazır, buyurun!', 'Welcome, friends! The tea is ready, help yourselves!'],
  ['tur-wait', 'TUR', 'tur', 'wait', 's', 'bored', 'Acele yok. Önce bir çay, sonra çamur.', 'No hurry. First a tea, then the mud.'],
  ['tur-stuck', 'TUR', 'tur', 'stuck', '', 'furious', 'Eyvah! Battık! Dur, dur! Çayı dökme!', 'Oh no! We are stuck! Stop, stop! Do not spill the tea!'],
  ['tur-thru', 'TUR', 'tur', 'thru', '', 'overjoyed', 'Geçtik! Geçtik! Helal olsun! Herkese çay!', 'We are through! We are through! Well done! Tea for everybody!'],
  ['tur-home', 'TUR', 'tur', 'home', '', 'cosy', 'Ateş güzel, çay güzel, yıldızlar güzel. Daha ne olsun?', 'The fire is good, the tea is good, the stars are good. What more could one want?'],
  // ---------- Poland
  ['pol-hi', 'POL', 'pol', 'hi', '', 'dry', 'Cześć, chłopaki! Stoimy tu od wczoraj. Albo od zawsze.', 'Hello, lads! We have been standing here since yesterday. Or since forever.'],
  ['pol-mud', 'POL', 'pol', 'mud', 's', 'dry', 'Dobre błoto. Prawie jak na działce u teścia.', "Good mud. Nearly as good as in my father-in-law's garden."],
  ['pol-wait', 'POL', 'pol', 'wait', '', 'dry', 'Nie jest źle. Mogło być gorzej. Jutro będzie.', 'Not bad. It could be worse. Tomorrow it will be.'],
  ['pol-stuck', 'POL', 'pol', 'stuck', '', 'dry', 'No i pięknie! Utknęliśmy. Ale widok mamy ładny.', 'Oh, lovely! We are stuck. But we do have a nice view.'],
  ['pol-thru', 'POL', 'pol', 'thru', '', 'overjoyed', 'Przejechaliśmy! Nie wierzę! Kto prowadził? Ja prowadziłem!', "We got through! I don't believe it! Who was driving? I was driving!"],
  // ---------- Spain, and the Canary Islands with a team of their own
  ['esp-hi', 'ESP', 'esp', 'hi', '', 'warm', '¡Hombre, por fin! ¡Venid, venid, que hay sitio!', 'Well, at last! Come on, come on, there is room!'],
  ['esp-stuck', 'ESP', 'esp', 'stuck', '', 'furious', '¡No, no, no! ¡Ay, madre mía! ¡Otra vez atascados!', 'No, no, no! Oh, my! Stuck again!'],
  ['esp-strain', 'ESP', 'esp', 'strain', '', 'straining', '¡Empuja, empuja! ¡Venga, que sale, que sale, que sale!', 'Push, push! Come on, here she comes, here she comes!'],
  ['esp-thru', 'ESP', 'esp', 'thru', '', 'overjoyed', '¡Olé! ¡Olé! ¡Hemos pasado! ¡Qué locura!', 'Olé! Olé! We are through! What madness!'],
  ['esp-well', 'ESP', 'esp', 'well', '', 'overjoyed', '¡Pero qué maravilla! ¡Así se conduce, sí señor!', 'But that was a marvel! That is how to drive, yes sir!'],
  ['esp-home', 'ESP', 'esp', 'home', '', 'cosy', '¿Las diez? ¡Pero si es temprano! ¡Ahora se cena!', 'Ten o\'clock? But that is early! Now we have dinner!'],
  ['can-hi', 'CAN', 'can', 'hi', '', 'warm', "¡Chacho, qué alegría! ¡Vénganse p'acá!", 'Man, it is good to see you! Come over here!'],
  ['can-wait', 'CAN', 'can', 'wait', '', 'dry', 'A esta hora, en casa, estamos en la playa. ¡Qué aburrido!', 'At this hour, at home, we would be on the beach. How boring!'],
  // ---------- the Soviet Union, and from 1992 on Russia
  ['rus-mud', 'RUS', 'rus', 'mud', 's', 'dry', 'Это не грязь. Вот у нас, да. Грязь.', 'This is no mud. Where we come from, yes. Mud.'],
  ['rus-stuck', 'RUS', 'rus', 'stuck', '', 'dry', 'Сели. Ничего. Лопата есть.', 'Stuck. Never mind. There is a shovel.'],
  ['rus-thru', 'RUS', 'rus', 'thru', '', 'overjoyed', 'Проехали. Нормально... Ура-а!', 'Through. Not bad... Hurrah!'],
  ['rus-comfort', 'RUS', 'rus', 'comfort', '', 'comforting', 'Спокойно. Вытащим.', 'Easy. We will pull you out.'],
  ['rus-food', 'RUS', 'rus', 'food', '', 'warm', 'Чай. Сахар. Садись.', 'Tea. Sugar. Sit down.'],
  // ---------- Switzerland and Austria
  ['sui-hi', 'SUI', 'sui', 'hi', '', 'dry', 'Grüezi mitenand! Mir sind scho da. Sit em Morge am sächsi.', 'Good day, everybody! We are here already. Since six in the morning.'],
  ['sui-wait', 'SUI', 'sui', 'wait', '', 'dry', 'Kein Problem, wir haben Zeit. Genau siebzehn Minuten.', 'No problem, we have time. Exactly seventeen minutes.'],
  ['sui-food', 'SUI', 'sui', 'food', '', 'warm', 'Wer Fondue will: Käse haben wir. Vierzig Kilo.', 'Whoever wants fondue: we have cheese. Forty kilos.'],
  ['aut-hi', 'AUT', 'aut', 'hi', '', 'warm', 'Servus, Burschen! Kommts her, es gibt Strudel!', 'Hello, lads! Come over, there is strudel!'],
  ['aut-thru', 'AUT', 'aut', 'thru', 's', 'overjoyed', 'Juhu! Des war wie Skifahren, nur in Braun!', 'Yoo-hoo! That was like skiing, only in brown!'],
  // ---------- Belgium, in two languages
  ['fle-hi', 'BEL', 'fle', 'hi', '', 'warm', 'Dag allemaal, hier België! Alles goed?', 'Hello, everybody, Belgium here! All well?', 'wal-hi'],
  ['wal-hi', 'BEL', 'wal', 're', '', 'teasing', "Mais non ! Aujourd'hui, c'est en français ! Bonjour, ici la Belgique !", 'No, no! Today it is in French! Hello, Belgium here!', 'fle-lang'],
  ['fle-lang', 'BEL', 'fle', 're', '', 'moaning', 'Gisteren was het ook al Frans!', 'It was French yesterday as well!'],
  ['wal-food', 'BEL', 'wal', 'food', '', 'warm', "On a des frites ! Là-dessus, au moins, on est d'accord.", 'We have fries! On that, at least, we agree.', 'fle-mayo'],
  ['fle-mayo', 'BEL', 'fle', 're', '', 'dry', 'Met mayonaise.', 'With mayonnaise.'],
  // ---------- Yugoslavia
  ['yug-hi', 'YUG', 'yug', 'hi', '', 'warm', 'Ej, ljudi, dobro došli! Nema problema, ima mjesta!', 'Hey, people, welcome! No problem, there is room!'],
  ['yug-stuck', 'YUG', 'yug', 'stuck', '', 'dry', 'Zapeli smo do krova. Ali nema problema!', 'We are stuck up to the roof. But no problem!'],
  ['yug-thru', 'YUG', 'yug', 'thru', '', 'overjoyed', 'Prošli smo! Jesam li rekao? Nema problema!', 'We are through! What did I say? No problem!'],
  // ---------- 1986: Australia, Brazil, Malaysia
  ['aus-hi', 'AUS', 'aus', 'hi', '', 'warm', "G'day, mate! Welcome to our backyard!"],
  ['aus-first', 'AUS', 'aus', 'first', '', 'teasing', "You go first, mate. Mind the crocs. Nah, just kiddin'. Sort of."],
  ['aus-stuck', 'AUS', 'aus', 'stuck', '', 'moaning', "Ah, strewth! She's bogged to the eyeballs!"],
  ['aus-thru', 'AUS', 'aus', 'thru', '', 'overjoyed', "You little ripper! We're through! Beauty!"],
  ['aus-well', 'AUS', 'aus', 'well', '', 'dry', "Not bad, mate. That's Australian for brilliant."],
  ['bra-hi', 'BRA', 'bra', 'hi', '', 'warm', 'Oi, gente! Chegaram! Que alegria!', 'Hi, folks! You are here! What joy!'],
  ['bra-stuck', 'BRA', 'bra', 'stuck', '', 'moaning', 'Ih, atolou! Calma, calma, que vai dar certo!', 'Oh no, bogged! Easy, easy, it will work out!'],
  ['bra-thru', 'BRA', 'bra', 'thru', '', 'overjoyed', 'Passou! Passou! É gol! É gol do Brasil!', 'She is through! It is a goal! A goal for Brazil!'],
  ['mas-hi', 'MAS', 'mas', 'hi', '', 'warm', 'Selamat datang, kawan-kawan! Dah makan?', 'Welcome, friends! Have you eaten yet?'],
  ['mas-thru', 'MAS', 'mas', 'thru', '', 'overjoyed', 'Boleh! Boleh! Kan saya dah kata, boleh!', 'We can! We can! Did I not say so? We can!'],
  // ---------- 1994: Argentina, Portugal, South Africa
  ['arg-hi', 'ARG', 'arg', 'hi', '', 'warm', '¡Che, bienvenidos! ¿Un mate? Está calentito.', 'Hey, welcome! Some mate? It is nice and hot.'],
  ['arg-stuck', 'ARG', 'arg', 'stuck', '', 'furious', '¡Uy, no! ¡Nos quedamos! ¡Agarrá el mate, agarrá el mate!', 'Oh no! We are stuck! Hold the mate, hold the mate!'],
  ['arg-thru', 'ARG', 'arg', 'thru', '', 'overjoyed', '¡Gooool! ¡Pasamos, che! ¡Qué grande!', 'Gooool! We are through! How great is that!'],
  ['por-hi', 'POR', 'por', 'hi', 'a', 'warm', 'Bom dia, malta! Frio? Qual frio? Temos café!', 'Good morning, folks! Cold? What cold? We have coffee!'],
  ['rsa-hi', 'RSA', 'rsa', 'hi', '', 'warm', 'Howzit, guys! Lekker day for it, hey?'],
  ['rsa-thru', 'RSA', 'rsa', 'thru', '', 'overjoyed', 'Ja, no, that was lekker! Did you see that, hey?'],
  // ---------- what the story of 1994 needs ('cue'): the shove, the lamps and the push (ned94.js)
  ['ned-nearly', 'NED', 'ned', 'cue', 'a', 'straining', 'Bijna! Bijna!', 'Nearly! Nearly!'],
  ['ned-runs', 'NED', 'ned', 'cue', 'a', 'overjoyed', 'Hij loopt! Hij loopt!', 'She runs! She runs!'],
  ['ned-rolls', 'NED', 'ned', 'cue', 'a', 'dry', 'Wij rijden.', 'We are rolling.'],
  ['ned-come', 'NED', 'ned', 'cue', 'a', 'warm', 'Kom maar.', 'Come on, then.'],
  ['ned-morning', 'NED', 'ned', 'cue', 'a', 'dry', 'Goedemorgen.', 'Good morning.'],
  ['ned-sauce', 'NED', 'ned', 'cue', 'a', 'dry', 'Dat was de saus.', 'That was the sauce.'],
  ['ned-all', 'NED', 'ned', 'cue', 'a', 'moaning', 'Alles.', 'All of it.'],
  ['ger-28', 'GER', 'ger', 'cue', 'a', 'dry', 'Achtundzwanzig.', 'Twenty-eight.'],
  ['fra-29', 'FRA', 'fra', 'cue', 'a', 'warm', 'Vingt-neuf.', 'Twenty-nine.'],
  ['ned-30', 'NED', 'ned', 'cue', 'a', 'proud', 'Dertig.', 'Thirty.'],

  // ---------- on the long one (chain94.js)
  ['ned-hang', 'NED', 'ned', 'cue', 'a', 'dry', 'Niet schrikken. We hangen.', 'Do not be alarmed. We are hanging.'],
  ['fra-hold', 'FRA', 'fra', 'cue', 'a', 'warm', 'On vous tient !', 'We have got you!'],
  ['usa-rope', 'USA', 'tex', 'cue', 'a', 'warm', 'Room for one more on that rope?'],
  ['ned-right', 'NED', 'ned', 'cue', 'a', 'dry', 'Zo. Waar waren we?', 'Right. Where were we?'],

  // ---------- the last dune and the sea (leap94.js)
  ['ned-way', 'NED', 'ned', 'cue', 'a', 'dry', 'Volg ons maar. Wij weten de weg.', 'Just follow us. We know the way.'],
  ['ned-bye', 'NED', 'ned', 'cue', 'a', 'overjoyed', 'Daaaag!', 'Byeeee!'],
  ['ned-wet', 'NED', 'ned', 'cue', 'a', 'dry', 'Nat. Heel nat. Kom erin!', 'Wet. Very wet. Come on in!'],

  // ---------- (end of the story of 1994)
];
/** The names that stand over the captions. USA is she herself, in every chapter: whoever else speaks with an American voice sits in one of the support trucks, and to read 'USA, on the radio' one would think that somebody in one's own car had said it. */
export const NAMES = { USA: 'Support crew', NED: 'Netherlands', FRA: 'France', ITA: 'Italy', CAN: 'Canary Islands', SUI: 'Switzerland', JPN: 'Japan', AUS: 'Australia', GBR: 'Great Britain', ESP: 'Spain', GER: 'Germany', BRA: 'Brazil', MAS: 'Malaysia', BEL: 'Belgium', TUR: 'Turkey', GRE: 'Greece', AUT: 'Austria', YUG: 'Yugoslavia', POL: 'Poland', URS: 'Soviet Union', RUS: 'Russia', RSA: 'South Africa', ARG: 'Argentina', POR: 'Portugal' };
/** The same as objects. voice: whose recordings it is in. */
export const PLAY = LINES.map(([id, team, who, when, where, mood, text, en = '', then = '']) => ({ id, team, who, when, where, mood, text, en, then })), BY = Object.fromEntries(PLAY.map((q) => [q.id, q]));
/** Those that team speaks: the Soviet Union of 1991 has the voice of Russia. */
export const speaks = (team) => (team === 'URS' ? 'RUS' : team === 'SUPPORT' ? 'USA' : team);
