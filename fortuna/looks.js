// Внешность: оттенок кожи 1–6, цвет волос, причёска, борода. Это рисунки по общим приметам, не фото.
(function (root) {
  const SKIN = {
    1: 'Erling Haaland,Kevin De Bruyne,Martin Ødegaard,Harry Kane,Florian Wirtz,Elliot Anderson,Frenkie de Jong,Nico Schlotterbeck,Jordan Pickford,Maximilian Mittelstädt,Alexander Sørloth,Oliver Baumann,Waldemar Anton,Matthias Ginter,John McGinn,Morten Hjulmand,Harry Maguire,Jack Grealish,James Maddison,Julian Brandt,Anthony Gordon,Adam Wharton,James Garner,Jonathan Burkardt,Victor Froholdt,Manuel Neuer,Chris Wood,Harry Wilson,Kiernan Dewsbury-Hall,Maximilian Beier,Sven Botman,Micky van de Ven,Jan Paul van Hecke,Alex Scott,Tim Kleindienst,Pierre-Emile Højbjerg,Andrew Robertson,James Tarkowski,Mathias Jensen,Harvey Barnes,Jerdy Schouten,Mikkel Damsgaard,Nick Woltemade,Anton Stach,Andreas Schjelderup,Bernd Leno,Dan Burn,Luke Shaw,Jacob Murphy,Christian Nørgaard,Pascal Groß,Lukáš Hrádecký,Joachim Andersen,Jens Stage,Sander Berge,Robin Koch,Jarrad Branthwaite,Nathan Collins,Mats Wieffer,James Trafford,Tom Bischof,Conor Bradley,Caoimhín Kelleher,Oliver Kahn,Peter Schmeichel,Dennis Bergkamp,Wayne Rooney,Paul Scholes,Edwin van der Sar,Fredrik Aursnes,Marten de Roon,Philipp Lienhart,Dean Henderson,Stefan de Vrij,Viktor Gyökeres,Toni Kroos,Christopher Trimmel,Pavel Nedvěd,Ryan Giggs,Steven Gerrard,Thomas Müller',
    3: 'Raphinha,Mohamed Salah,Rayan Cherki,Matheus Cunha,Tijjani Reijnders,Hakan Çalhanoğlu,Paulo Dybala,Rodrigo De Paul,João Cancelo,Ismael Saibari,Karim Benzema,Ángel Di María,Yannick Carrasco,Yassine Bounou,Ederson,Palhinha,Pedro Gonçalves,Lisandro Martínez,Omar Marmoush,Orkun Kökçü,Abdukodir Khusanov,Brahim,Mattéo Guendouzi,David Neres,Pedro Neto,Omar Alderete,Dejan Kulusevski,Maximiliano Araújo,Nico González,Abde,Maghnes Akliouche,Bento,Keylor Navas,Guedes,Nadiem Amiri,Emiliano Buendía,Robert Sánchez,Ferdi Kadıoğlu,Ethan Ampadu,Noussair Mazraoui,Amine Gouiri,Neco Williams,Ayoub El Kaabi,Gabriel Martinelli,Carlos Augusto,Johnny Cardoso,Alan Varela,Gabriel Sara,Ibrahim Maza,Ayyoub Bouaddi,Dominic Calvert-Lewin,Rodrigo Bentancur,Yasin Ayari,Yeremy Pino,Lucas Beraldo,Cole Palmer,Lautaro Martínez,Theo Hernández,Trincão,Arda Güler,Kenan Yıldız,Zinédine Zidane,Diego Maradona,Kaká,Mesut Özil,Alessandro Nesta,Fabio Cannavaro,Zlatan Ibrahimović,Leandro Paredes,Exequiel Palacios,Cristian Romero,Merih Demiral,Uğurcan Çakır,Barış Alper Yılmaz,Zeki Çelik,Salem Al Dawsari,Giovani Lo Celso,Joaquín Panichelli,Matías Soulé,Marcos Senesi,Kaku,Facundo Medina,Mario Hermoso,Isco,Juan Musso,Bruno Guimarães,Alisson,Enzo Fernández,Emiliano Martínez,Khvicha Kvaratskhelia,Giorgi Mamardashvili,Amir Rrahmani,Deniz Undav,Marco Asensio,Rodrigo Zalazar,Lucas Torreira,José María Giménez,Federico Valverde,Berke Özer,Georges Mikautadze,Achraf Hakimi,Nayef Aguerd',
    4: 'Kylian Mbappé,Michael Olise,Jude Bellingham,Lamine Yamal,Gabriel,Luis Díaz,Marquinhos,Jamal Musiala,Felix Nmecha,Trent Alexander-Arnold,Reece James,Éder Militão,Rodrygo,Piero Hincapié,Morgan Rogers,Casemiro,Serge Gnabry,Manuel Akanji,Donyell Malen,Morgan Gibbs-White,Mason Greenwood,Ibañez,João Pedro,Matheus Nunes,Nico O\'Reilly,Fabinho,Daniel Muñoz,Cody Gakpo,Karim Adeyemi,Éderson,Luis Javier Suárez,Anderson Talisca,Rayan Aït-Nouri,Xavi Simons,Antony,Tino Livramento,Nathaniel Brown,Wesley,Nathan Aké,Otávio,Leroy Sané,Joelinton,Antonee Robinson,Youssef En-Nesyri,Weston McKennie,Curtis Jones,Loïs Openda,Chris Richards,Savinho,Eli Junior Kroupi,Rayan,Aïssa Mandi,Ramy Bensebaini,Dominic Solanke,Gabriel Jesus,Danilho Doekhi,Tyler Adams,Justin Kluivert,Cucho Hernández,Marcus Tavernier,Noa Lang,Ian Maatsen,Evanilson,Malik Tillman,Malo Gusto,Diego Moreira,Igor Paixão,Natan,Ronaldo Nazário,Ronaldinho,Cafu,Garrincha,Roberto Carlos,Frank Rijkaard,Rio Ferdinand,Vincent Kompany,Ashley Cole,Marcelo,Raphaël Varane,Rivaldo,Ezri Konsa,Ollie Watkins,Edmond Tapsoba,Franck Ribéry',
    5: 'Vini Jr.,Ousmane Dembélé,Nuno Mendes,Willian Pacho,William Saliba,Jonathan Tah,Mike Maignan,Dayot Upamecano,Bukayo Saka,Alexander Isak,Bremer,Désiré Doué,Marcus Thuram,Marc Guéhi,Antoine Semenyo,Jules Koundé,Ryan Gravenberch,Hugo Ekitiké,Bradley Barcola,Julián Quiñones,Eberechi Eze,Boubacar Kamara,Aurélien Tchouaméni,Bryan Mbeumo,Jérémy Doku,Jurriën Timber,Nico Williams,Antonio Rüdiger,Ivan Toney,Kingsley Coman,Ademola Lookman,Denzel Dumfries,Rafael Leão,Warren Zaïre-Emery,Danilo Pereira,Marcus Rashford,Alphonso Davies,Moussa Diaby,Mohamed Simakan,Maxence Lacroix,Iliman Ndiaye,Balde,Igor Thiago,Murillo,Moise Kean,Nordi Mukiele,Denis Zakaria,Jean-Philippe Mateta,Galeno,Khéphren Thuram,Kouadio Manu Koné,Jeremie Frimpong,Pierre Kalulu,Malick Thiaw,Castello Lukeba,Kobbie Mainoo,Michael Kayode,Estêvão,Danny Welbeck,Alex Iwobi,Davinson Sánchez,Ferland Mendy,Trevoh Chalobah,Dodi Lukébakio,Christopher Nkunku,Fikayo Tomori,Armand Laurienté,Jonathan David,Djed Spence,Folarin Balogun,Noni Madueke,Noah Sadiki,Andrey Santos,Johan Manzambi,Samu,Senny Mayulu,Pierre-Emerick Aubameyang,Ruben Loftus-Cheek,Ola Aina,Joe Gomez,Kevin Danso,Ridle Baku,Tyrick Mitchell,Bafodé Diakité,Wesley Fofana,Quinten Timber,Amad,Anthony Elanga,Enzo Boyomo,Destiny Udogie,Isak Hien,Kevin Schade,Endrick,Thierry Henry,Pelé',
    6: 'Moisés Caicedo,Victor Osimhen,Serhou Guirassy,Yan Diomande,Ibrahima Konaté,N\'Golo Kanté,Evan Ndicka,Romelu Lukaku,Kalidou Koulibaly,Sadio Mané,André-Franck Zambo Anguissa,Moussa Niakhaté,Nicolas Pépé,Édouard Mendy,Ismaïla Sarr,Mohammed Kudus,Eduardo Camavinga,Amadou Onana,Mamadou Sangaré,Ousmane Diomande,Iñaki Williams,Yoane Wissa,Reinildo,Pape Gueye,Youssouf Fofana,Yankuba Minteh,Carlos Baleba,Lamine Camara,Duván Zapata,Odilon Kossounou,Nicolas Jackson,Pape Matar Sarr,Dango Ouattara,Patrick Vieira,Samuel Eto\'o,Claude Makélélé,Didier Drogba,Patrice Evra' };
  const HAIR = {
    l: 'Erling Haaland,Kevin De Bruyne,Frenkie de Jong,Nico Schlotterbeck,Alexander Sørloth,Morten Hjulmand,Anthony Gordon,Micky van de Ven,Harvey Barnes,Mikkel Damsgaard,Andreas Schjelderup,Dan Burn,Jacob Murphy,Christian Nørgaard,Jens Stage,Maximilian Beier,Tim Kleindienst,Pavel Nedvěd,Oliver Kahn,Peter Schmeichel,Dennis Bergkamp,David Beckham,Edwin van der Sar,Elliot Anderson,Alex Scott,Toni Kroos,Tom Bischof,Mats Wieffer,Marten de Roon,Joachim Andersen,Matthijs de Ligt,Jarrad Branthwaite,Jan Paul van Hecke,Charles De Ketelaere,Jack Grealish,Victor Froholdt,Hans Vanaken,Marco van Basten,Matz Sels',
    b: 'Martin Ødegaard,Florian Wirtz,Konrad Laimer,Cole Palmer,Leandro Trossard,Julian Brandt,James Maddison,Angelo Stiller,Aleksandar Pavlović,Viktor Gyökeres,Thibaut Courtois,Cucurella,Joshua Kimmich,Patrik Schick,Kiernan Dewsbury-Hall,Nick Woltemade,Anton Stach,Luke Shaw,Harry Maguire,Scott McTominay,Johan Cruyff,Franz Beckenbauer,Andriy Shevchenko,Bastian Schweinsteiger,Philipp Lahm,Miroslav Klose,Wayne Rooney,Paolo Maldini,George Best,Antoine Griezmann,Jordan Pickford,Dani Olmo,Pedri,Iñigo Martínez,Christian Pulisic,Willi Orbán,Alexis Saelemaekers,Adam Wharton,John McGinn,Harry Kane,Benjamin Pavard,Declan Rice,Zubimendi,Robin Koch,Vitinha',
    r: 'Paul Scholes,Andrew Robertson,Caoimhín Kelleher,Nathan Collins,Mathias Jensen,Conor Bradley',
    g: 'Edin Džeko', w: 'Victor Osimhen,David Neres' };
  // причёска борода деталь: имена
  const STYLE = `
buzz 0:Kylian Mbappé,Willian Pacho,William Saliba,Bremer,Moisés Caicedo,Marc Guéhi,Patrick Vieira,Claude Makélélé,Samuel Eto'o,Rio Ferdinand,Cafu,Ibrahima Konaté,N'Golo Kanté,Thierry Henry,Casemiro,Serge Gnabry,Danilo Pereira
buzz 1:Dayot Upamecano,Serhou Guirassy,Ezri Konsa,Fikayo Tomori,Joelinton,Aïssa Mandi
buzz 2:Karim Benzema,Mile Svilar,Jonathan Tah,Kalidou Koulibaly,Ivan Toney,Antonio Rüdiger,Romelu Lukaku,Davinson Sánchez,Sadio Mané,Moussa Niakhaté
fade 0:Jude Bellingham,Bukayo Saka,Ousmane Dembélé,Alexander Isak,Bradley Barcola,Warren Zaïre-Emery,Kobbie Mainoo,Cody Gakpo,Marcus Rashford,Anthony Elanga,Endrick,Éder Militão,Rodrygo,Malick Thiaw,Djed Spence,Jonathan David,Noni Madueke,Morgan Rogers,Tino Livramento,Curtis Jones,Pelé,Garrincha,Raphaël Varane,Senny Mayulu,Dominic Solanke,Lewis Hall,Wesley Fofana,Kevin Schade,Donyell Malen,Mason Greenwood
fade 1:Gabriel,Mike Maignan,Luis Díaz,Marquinhos,Trent Alexander-Arnold,Reece James,Manuel Akanji,Nathan Aké,Ismaïla Sarr,Folarin Balogun,Armand Laurienté,Aurélien Tchouaméni,Ferland Mendy,Ollie Watkins,Jean-Philippe Mateta
fade 2:Vincent Kompany,Ashley Cole,Fabinho,Bryan Mbeumo,Ademola Lookman,Denis Zakaria,Boubacar Kamara,Yoane Wissa,Weston McKennie
twists 0:Vini Jr.,Désiré Doué,Kingsley Coman,Jurriën Timber,Quinten Timber,Pape Matar Sarr,Nicolas Jackson,Yankuba Minteh,Castello Lukeba,Estêvão,Yan Diomande,Amad,Mohammed Kudus,Destiny Udogie,Marcus Tavernier,Dango Ouattara
twists 1:Marcus Thuram,Moise Kean,Evan Ndicka,Igor Thiago,Kouadio Manu Koné
bald 0:Zinédine Zidane,Fabio Cannavaro
bald 2:Granit Xhaka
bald 1:Arjen Robben,Wesley Sneijder,Andrés Iniesta
bald 3:Roberto Carlos
triangle 0:Ronaldo Nazário
bun 1:Erling Haaland
bun 2:Virgil van Dijk,Zlatan Ibrahimović
bun 0:Gareth Bale
side 2:Harry Kane,Alisson,Jan Oblak,Sergej Milinković-Savić,Adrien Rabiot,Stefan de Vrij,Stanislav Lobotka
side 1:Rodri,Robert Lewandowski,Fabián Ruiz,Nicolò Barella,Toni Kroos,Xavi,Federico Valverde,Alexis Mac Allister,Mikel Merino,Hakan Çalhanoğlu,Manuel Locatelli,Bryan Cristante
side 0:Joshua Kimmich,Martin Ødegaard,Bernardo Silva,Zubimendi,Frank Lampard,Steven Gerrard,Paul Scholes,Marco van Basten,Luís Figo,Philipp Lahm,Kaká,Iker Casillas,Bastian Schweinsteiger,Franz Beckenbauer,Vitinha,Son Heung Min,Kim Min Jae,Peter Schmeichel,Edwin van der Sar,Dennis Bergkamp,Robin van Persie
crop 0:Phil Foden,Pau Cubarsí,Gavi,Arda Güler,Elliot Anderson,Lee Kang In,Takefusa Kubo,Kaoru Mitoma,Dean Huijsen,Scott McTominay,Alex Scott,Tom Bischof,Thomas Müller,Christian Pulisic,Wayne Rooney
crop 1:Pedri,Declan Rice,Lautaro Martínez,Enzo Fernández,Lisandro Martínez,Cristian Romero,John McGinn,Gianluca Mancini
curtain 0:Cole Palmer,Florian Wirtz,Aleksandar Pavlović,Angelo Stiller,Nick Woltemade,Charles De Ketelaere,Julian Brandt,Adam Wharton,Raúl,Lothar Matthäus
curtain 1:Riccardo Calafiori,James Maddison,Rafa,Joško Gvardiol
quiff 1:Thibaut Courtois,Cristiano Ronaldo,David Raya,Dani Olmo,Gerard Piqué,Raphinha,Alessandro Bastoni,Bruno Guimarães,Miroslav Klose,Leandro Trossard,Ferran Torres,Marco Asensio,Aymeric Laporte,Theo Hernández
quiff 2:Lionel Messi,Bruno Fernandes,Gianluigi Donnarumma,Rúben Dias,Emiliano Martínez,Sandro Tonali,Giorgio Chiellini,Rúben Neves,Leandro Paredes,Ederson,Rodrigo De Paul
quiff 0:Julián Alvarez,João Neves,Kevin De Bruyne,Kenan Yıldız,Federico Dimarco,David Villa,Dominik Szoboszlai,Viktor Gyökeres,João Félix,Jordi Alba,Anthony Gordon
short 0:John Terry,Nemanja Vidić,Sergio Busquets,Oliver Kahn,Javier Zanetti,Ryan Giggs,Franco Baresi,Manuel Neuer,Kai Havertz,Alexander Sørloth
mohawk 1:David Beckham
curly 0:Lamine Yamal,Diego Maradona,Rayan Cherki,Matheus Cunha,Nico Paz,Michael Olise,Achraf Hakimi,Maghnes Akliouche,Abde,Gabriel Martinelli
curly 2:Mohamed Salah,Omar Marmoush,Ismael Saibari
highcurl 0:Jamal Musiala,Hugo Ekitiké,Karim Adeyemi,Eli Junior Kroupi,Rayan Aït-Nouri,Malo Gusto,Khéphren Thuram,Nathaniel Brown,Frank Rijkaard,Morgan Gibbs-White,Amine Gouiri
bigcurls 2:Cucurella
bigcurls 0:Carles Puyol,Marcelo,Mattéo Guendouzi,Ethan Ampadu
wavy 2:Khvicha Kvaratskhelia,Andrea Pirlo,Antoine Griezmann,Eden Hazard
wavy 0:Frenkie de Jong,George Best,Johan Cruyff,Paolo Maldini,Francesco Totti,Gianluigi Buffon,Alessandro Del Piero,Rivaldo,Mesut Özil,Andriy Shevchenko,Paulo Dybala,Jack Grealish
long 0:Pavel Nedvěd,Gabriel Batistuta,Alessandro Nesta
long 0 band:Luka Modrić
long 2:Gerd Müller
tail 0 band:Ronaldinho
tail 3:Roberto Baggio
dreads 0:Nuno Mendes,Ryan Gravenberch,Eduardo Camavinga,Leroy Sané,Carlos Baleba
dreads 1:Didier Drogba,Patrice Evra,Eberechi Eze,Alphonso Davies
braids 0:Jules Koundé,Rafael Leão,Antoine Semenyo,Jérémy Doku,Nico Williams,Xavi Simons,Christopher Nkunku,Jeremie Frimpong,Denzel Dumfries
short 0 helmet:Petr Čech
short 0 cap:Lev Yashin
blond 1:Victor Osimhen
buzz 1:Franck Ribéry`;
  // обладатели «Золотого мяча»: кого не было в базе и кто в лучшем сезоне выглядел иначе (звёздочка — только для золотой карточки)
  const GOLD = `
2 k side 0:Stanley Matthews,Raymond Kopa,Luis Suárez Miramontes,Josef Masopust,Gianni Rivera
2 l bald 0:Alfredo Di Stéfano
2 k wavy 0:Omar Sívori,Michel Platini
1 l quiff 0:Denis Law
6 k buzz 0:Eusébio
1 l bald 0:Bobby Charlton
2 d side 0:Flórián Albert,Jean-Pierre Papin,Paolo Rossi
2 b wavy 0:Oleg Blokhin
1 l curtain 0:Allan Simonsen
1 k bigcurls 0:Kevin Keegan
1 l side 0:Karl-Heinz Rummenigge
1 d curtain 0:Igor Belanov
4 k dreads 4:Ruud Gullit
3 k curly 1:Hristo Stoichkov
6 k fade 0:George Weah
1 r bald 0:Matthias Sammer
1 b spiky 0:Michael Owen
2 b curtain 0:*Lionel Messi
2 k quiff 0:*Cristiano Ronaldo
4 k buzz 0:*Ronaldo Nazário`;
  const L = {}, put = (n, o) => { L[n] = Object.assign(L[n] || {}, o); };
  for (const k in SKIN) for (const n of SKIN[k].split(',')) put(n, { s: +k }); for (const k in HAIR) for (const n of HAIR[k].split(',')) put(n, { c: k });
  for (const l of STYLE.trim().split('\n')) { const i = l.indexOf(':'), [h, b, x] = l.slice(0, i).split(' '); for (const n of l.slice(i + 1).split(',')) put(n, { h, b: +b, x: x || '' }); }
  for (const l of GOLD.trim().split('\n')) { const i = l.indexOf(':'), [s, c, h, b] = l.slice(0, i).split(' '); for (const n of l.slice(i + 1).split(',')) put(n, { s: +s, c, h, b: +b, x: '' }); }
  // причёски, которые подходят типу волос
  const BY = { a: ['side', 'crop', 'quiff', 'short', 'curtain', 'side', 'crop', 'wavy', 'quiff', 'short'], b: ['crop', 'fade', 'curly', 'quiff', 'short', 'side', 'fade'], c: ['fade', 'buzz', 'twists', 'fade', 'buzz', 'highcurl', 'braids', 'fade', 'dreads'] };
  let own = {}, dist = null; try { own = JSON.parse(localStorage.getItem('fortuna-looks')) || {}; } catch (e) { }
  // кто не описан вручную, получает оттенок наугад из описанных игроков той же страны
  function learn(pool) { dist = {}; for (const p of pool) if (L[p.name] && L[p.name].s || p.ovr >= 79) (dist[p.nation] = dist[p.nation] || []).push((L[p.name] || {}).s || 2); }
  const cache = new Map();
  function look(p) {
    if (cache.has(p.id)) return cache.get(p.id); let q = Math.imul(p.id, 2654435761) >>> 0; q = (q ^ q >>> 13) >>> 0; const at = (n, k) => (q >>> k) % n, k = p.gold && L['*' + p.name] || L[p.name] || {}, d = dist && dist[p.nation]; const s = k.s || (p.ovr >= 79 ? 2 : d && d.length ? d[at(d.length, 3)] : 2), t = s <= 2 ? BY.a : s <= 3 ? BY.b : BY.c;
    const o = { s, h: k.h || t[at(t.length, 5)], b: k.b != null ? k.b : [0, 1, 0, 1, 2, 0, 1, 3][at(8, 9)], x: k.x || '', c: k.c || (s >= 4 ? 'k' : s === 3 ? ['k', 'd'][at(2, 12)] : s === 1 ? ['b', 'l', 'd', 'b'][at(4, 12)] : ['d', 'd', 'b', 'k'][at(4, 12)]), f: at(3, 15), e: s <= 2 && at(3, 18) === 0 ? 1 : 0 };
    Object.assign(o, own[p.id] || {}); cache.set(p.id, o); return o;
  }
  function edit(p, o) { own[p.id] = Object.assign(own[p.id] || {}, o); cache.delete(p.id); try { localStorage.setItem('fortuna-looks', JSON.stringify(own)); } catch (e) { } }
  root.Looks = { look, learn, edit, HAIRS: ['buzz', 'fade', 'short', 'crop', 'side', 'quiff', 'curtain', 'wavy', 'curly', 'highcurl', 'bigcurls', 'afro', 'twists', 'dreads', 'braids', 'long', 'tail', 'bun', 'mohawk', 'spiky', 'bald'], COLORS: ['k', 'd', 'b', 'l', 'r', 'g', 'w'], known: L };
})(typeof globalThis !== 'undefined' ? globalThis : this);
