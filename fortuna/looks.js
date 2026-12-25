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
  // те же люди в 2014 году и герои того сезона; «15:» — внешность только для FIFA 15
  const OLD = `
2 b side 0:15:Lionel Messi,15:Mario Götze
2 k quiff 0:15:Cristiano Ronaldo,Claudio Marchisio,James Rodríguez,15:Isco
1 r side 0:15:Kevin De Bruyne
2 l quiff 0:15:Antoine Griezmann
4 k buzz 1:15:Karim Benzema,Dani Alves,Miranda
6 k buzz 0:Seydou Doumbia,Emmanuel Adebayor,Vincent Enyeama,Demba Ba,Mamadou Sakho,Dame N'Doye,Chinenye Emenike,Aurélien Chedjou,Rio Mavuba,Kwadwo Asamoah,Nicolas Nkoulou,Eliaquim Mangala,Jonathan Biabiany,Yaya Touré,Sol Campbell
6 k fade 1:Wilfried Bony,Jackson Martínez,Christian Benteke,Steve Mandanda,Blaise Matuidi
6 k bald 0:Marcel Desailly,Lilian Thuram
6 k braids 1:Gervinho,Clarence Seedorf
6 k mohawk 0:Mario Balotelli
5 k mohawk 0:Paul Pogba
5 k fade 0:Daniel Sturridge,Raheem Sterling,Loïc Rémy,Alexandre Song,Ramires,Alex Sandro,Douglas Costa,Joleon Lescott,Ashley Williams,Lassana Diarra,Salomón Rondón,Alexandre Lacazette
5 k buzz 0:Jermain Defoe,Paulinho
5 k bald 0:Maicon,Naldo
5 l braids 1:Bacary Sagna
5 k dreads 0:Juan Cuadrado,Edgar Davids
4 k fade 0:Thiago Silva,Theo Walcott,Aaron Lennon,Fernandinho,Luiz Gustavo,David Alaba,Nani,Antonio Valencia,Mousa Dembélé,Jefferson Farfán,Hernanes,Roberto Firmino,Younès Kaboul,Luisão,Fernando,Romário
4 k fade 2:Jérôme Boateng,Leandro Castán
4 k bald 0:Pepe,Gaël Clichy,Felipe Melo
4 k bald 2:Tim Howard
4 k buzz 0:Nigel de Jong
4 k afro 1:Marouane Fellaini,Axel Witsel,Dante
4 k mohawk 2:Kevin-Prince Boateng
3 k mohawk 0:Neymar,Stephan El Shaarawy,Quaresma
3 k mohawk 1:Arturo Vidal
3 l mohawk 2:Radja Nainggolan
3 k long 1:Falcao,Carlos Tévez,Ezequiel Lavezzi
3 k quiff 1:Sergio Agüero,Alexis Sánchez,Samir Nasri,Fredy Guarín
3 k short 1:Diego Costa,Medhi Benatia,Carlos Vela,Thiago,Mbark Boussoufa,Sofiane Feghouli,David Trezeguet,Juninho Pernambucano
3 k short 2:Hulk,Sokratis,Carlos Bacca
3 k buzz 1:Javier Mascherano
3 k curtain 0:Sami Khedira,Adel Taarabt
3 b bigcurls 1:David Luiz
3 k curly 0:Deco,Hugo Sánchez,Giovani dos Santos
3 l bigcurls 4:Carlos Valderrama
2 b quiff 2:Sergio Ramos
2 k quiff 2:Olivier Giroud,Leonardo Bonucci,Arda Turan
2 k side 0:David Silva,Hugo Lloris,Jesús Navas,João Moutinho,Oscar,Coutinho,Shinji Kagawa,Juan Román Riquelme,Laurent Blanc
2 k curly 2:Mats Hummels
2 k curly 0:Stevan Jovetić
2 k long 1 band:Edinson Cavani
2 k long 0:Hernán Crespo
2 b side 2:Juan Mata,Xabi Alonso,Santi Cazorla
2 b short 2:Daniele De Rossi,Gonzalo Higuaín,Diego Godín
2 k short 1:Javi Martínez,Andrea Barzagli,Negredo,Mario Mandžukić,Mario Gomez,Christian Vieri,Eric Cantona
2 k short 2:İlkay Gündoğan,Filipe Luís,Miralem Pjanić
2 d quiff 1:Cesc Fàbregas,Koke,Nicolás Gaitán,Dimitar Berbatov,Soldado
2 k buzz 1:Rodrigo Palacio
2 k mohawk 1:Marek Hamšik
2 k bald 0:Thiago Motta
2 b bald 2:Pepe Reina
2 b wavy 2:Leighton Baines
2 b quiff 0:De Gea,Marco Verratti,Aaron Ramsey
2 l side 0:Honda
2 k wavy 0:Michael Ballack
2 k curtain 0:Rui Costa,Filippo Inzaghi
2 k curtain 3:Robert Pirès
2 d curtain 0:Gianfranco Zola,Gheorghe Hagi
2 k short 0:Fernando Hierro,Bixente Lizarazu
1 l quiff 0:Marco Reus,Marc-André ter Stegen,André Schürrle
1 l side 0:Klaas-Jan Huntelaar,Christian Eriksen,Fernando Torres,Asmir Begović,Ronald Koeman
1 l side 1:Ivan Rakitić
1 l short 0:Per Mertesacker,Pablo Zabaleta,Jan Vertonghen,Alan Shearer
1 l long 0:Stefan Kießling
1 l long 2:Fernando Llorente
1 b short 0:Joe Hart,Roman Weidenfeller,Paul Gascoigne,Gary Cahill,Jakub Błaszczykowski,Dries Mertens
1 k short 1:Roy Keane,Daniel Agger,Jack Wilshere
1 b side 0:Michael Laudrup
1 b bald 0:Martin Škrtel,Jaap Stam
1 l curly 0:Jean-Marie Pfaff
1 k tail 4:David Seaman
2 k quiff 0:18:Cristiano Ronaldo
3 l quiff 1:18:Neymar
3 k fade 1:21:Neymar,24:Neymar
2 b wavy 1:18:Antoine Griezmann
1 b side 0:18:Kevin De Bruyne
6 k fade 0:Idrissa Gueye,Joël Matip,Joel Matip,Eric Bailly,Wilfred Ndidi,Victor Wanyama,Jean Seri,Tiémoué Bakayoko,Tiemoué Bakayoko,Seko Fofana,Boulaye Dia,Serge Aurier,Carlos Kameni,Salomon Kalou,Moussa Marega,Vincent Aboubakar,Dakonam Djené,Asamoah Gyan,Victor Moses,Moussa Sissoko,Yves Bissouma,Ibrahim Sangaré,Joseph Aidoo,Hamari Traoré,Tanguy Ndombele,Cédric Bakambu,Salif Sané,Naby Keïta,Kurt Zouma,Randal Kolo Muani
6 k buzz 1:Franck Yannick Kessié,Chancel Mbemba,Geoffrey Kondogbia,Bafétimbi Gomis,André Onana
6 k twists 0:Samuel Chukwueze,Adama Traoré,Leon Bailey
5 k fade 0:Thomas Partey,Samuel Umtiti,Danny Rose,Nathaniel Clyne,Anthony Martial,Keita Baldé,Quincy Promes,Thomas Lemar,Aaron Wan-Bissaka,Bruma,Wilfried Zaha,Benjamin Mendy,Moussa Dembélé,Presnel Kimpembe,Gelson Martins,Michail Antonio,Josuha Guilavogui,Michy Batshuayi,Jemerson,Willy-Arnaud Boly,Tammy Abraham,Callum Wilson,Jonathan Ikoné,Dan-Axel Zagadou,Kevin Mbabu,Djibril Sidibé,Paul-Georges Ntep,André Ayew,William Vainqueur,Francis Coquelin,Angelo Ogbonna,Jason Denayer,Axel Disasi,Jean-Clair Todibo,Sacha Boey,Lutsharel Geertruida,Etienne Capoue,Brice Samba,Jeremain Lens,Ibrahima Traoré,Jeffrey Bruma,Bruno Martins Indi,Yann M'Vila,Frank Fabra,Pervis Estupiñán,Steven Bergwijn,Arnaut Danjuma,Tyrone Mings,Ethan Pinnock,Marcus Edwards,Adrián Ramos,Layvin Kurzawa,Alassane Pléa,Alassane Plea
5 k highcurl 0:Steven N'Zonzi,Steven Nzonzi,Nélson Semedo
5 k short 1:William Carvalho,Sébastien Haller,Atiba Hutchinson
5 k braids 0:Allan Saint-Maximin,Georginio Wijnaldum
4 k fade 0:Jadon Sancho,Kyle Walker,João Mário,Alli,Alex Oxlade-Chamberlain,Ricardo Pereira,Alphonse Areola,Ryan Bertrand,John Brooks,Josef Martínez,Jeison Murillo,Diego Carlos,Lucas Moura,Douglas Luiz,Everton,Malcom,Richarlison,Lucas Paquetá,Taison,Willian José,Luis Muriel,Santiago Arias,Edson Álvarez,Karim Bellarabi,Corentin Tolisso,Kalvin Phillips,Alex Teixeira,Wendel,Jonathas
4 k mohawk 2:Memphis Depay
4 k short 2:Dimitri Payet
3 k fade 1:Wissam Ben Yedder,Nabil Fekir,Riyad Mahrez,Hatem Ben Arfa,Hakim Ziyech,Ismaël Bennacer,Faouzi Ghoulam,Sofiane Boufal,Sofyan Amrabat,Noureddine Amrabat,Islam Slimani,Yacine Brahimi,Houssem Aouar,Renan Lodi,Felipe Anderson,Miguel Almirón,Gonzalo Montiel,Arthur,Ryad Boudebouz,Younès Belhanda
3 k short 2:Adil Rami
3 k curly 0:Ronald Araujo
3 k long 1 band:Darwin Núñez
2 k mohawk 1:Marek Hamšík,Ivan Perišić,Milan Škriniar,Marcelo Brozović
2 k quiff 1:Morata,Lorenzo Insigne,Ciro Immobile,Saúl,Dušan Vlahović,Marco Asensio
2 d quiff 2:Mauro Icardi,Kevin Trapp,Alejandro Gómez
2 d curtain 0:Federico Chiesa
2 k tail 2:Marko Arnautović
2 k short 2:Carvajal,Raúl Jiménez,Mehdi Taremi
2 k short 1:Azpilicueta,Edin Džeko,Giovanni Di Lorenzo
2 b short 2:Iago Aspas
2 d crop 0:Mason Mount,Ben Chilwell
1 b spiky 1:Jamie Vardy
1 b quiff 0:Timo Werner,Leon Goretzka,Aaron Ramsdale
1 l side 0:Emil Forsberg,Niklas Süle,Oleksandr Zinchenko,Kasper Schmeichel,Gylfi Sigurðsson,Luuk de Jong,Max Kruse
1 l short 0:Wout Weghorst,Andreas Granqvist
1 l long 0:Loris Karius
1 b short 1:Victor Lindelöf,Simon Kjær,Jordan Henderson,James Milner`;
  const L = {}, put = (n, o) => { L[n] = Object.assign(L[n] || {}, o); };
  for (const k in SKIN) for (const n of SKIN[k].split(',')) put(n, { s: +k }); for (const k in HAIR) for (const n of HAIR[k].split(',')) put(n, { c: k });
  for (const l of STYLE.trim().split('\n')) { const i = l.indexOf(':'), [h, b, x] = l.slice(0, i).split(' '); for (const n of l.slice(i + 1).split(',')) put(n, { h, b: +b, x: x || '' }); }
  for (const l of (GOLD.trim() + '\n' + OLD.trim()).split('\n')) { const i = l.indexOf(':'), [s, c, h, b, x] = l.slice(0, i).split(' '); for (const n of l.slice(i + 1).split(',')) put(n, { s: +s, c, h, b: +b, x: x || '' }); }
  // причёски, которые подходят типу волос
  const BY = { a: ['side', 'crop', 'quiff', 'short', 'curtain', 'side', 'crop', 'wavy', 'quiff', 'short'], b: ['crop', 'fade', 'curly', 'quiff', 'short', 'side', 'fade'], c: ['fade', 'buzz', 'twists', 'fade', 'buzz', 'highcurl', 'braids', 'fade', 'dreads'] };
  let own = {}, dist = null; try { own = JSON.parse(localStorage.getItem('fortuna-looks')) || {}; } catch (e) { }
  // кто не описан вручную, получает оттенок наугад из описанных игроков той же страны
  function learn(pool) { dist = {}; for (const p of pool) if (L[p.name] && L[p.name].s || p.ovr >= 79) (dist[p.nation] = dist[p.nation] || []).push((L[p.name] || {}).s || 2); }
  const cache = new Map();
  function look(p) {
    if (p.look) return p.look;
    if (cache.has(p.id)) return cache.get(p.id); let q = Math.imul(p.pid || p.id, 2654435761) >>> 0; q = (q ^ q >>> 13) >>> 0; const at = (n, k) => (q >>> k) % n, k = p.gold && L['*' + p.name] || p.era && !p.gold && L[p.era + ':' + p.name] || L[p.name] || {}, d = dist && dist[p.nation]; const s = k.s || (p.ovr >= 79 ? 2 : d && d.length ? d[at(d.length, 3)] : 2), t = s <= 2 ? BY.a : s <= 3 ? BY.b : BY.c;
    const o = { s, h: k.h || t[at(t.length, 5)], b: k.b != null ? k.b : [0, 1, 0, 1, 2, 0, 1, 3][at(8, 9)], x: k.x || '', c: k.c || (s >= 4 ? 'k' : s === 3 ? ['k', 'd'][at(2, 12)] : s === 1 ? ['b', 'l', 'd', 'b'][at(4, 12)] : ['d', 'd', 'b', 'k'][at(4, 12)]), f: at(3, 15), e: s <= 2 && at(3, 18) === 0 ? 1 : 0 };
    Object.assign(o, own[p.pid || p.id] || {}); cache.set(p.id, o); return o;
  }
  function edit(p, o) { own[p.pid || p.id] = Object.assign(own[p.pid || p.id] || {}, o); cache.delete(p.id); try { localStorage.setItem('fortuna-looks', JSON.stringify(own)); } catch (e) { } }
  root.Looks = { look, learn, fresh: () => cache.clear(), edit, HAIRS: ['buzz', 'fade', 'short', 'crop', 'side', 'quiff', 'curtain', 'wavy', 'curly', 'highcurl', 'bigcurls', 'afro', 'twists', 'dreads', 'braids', 'long', 'tail', 'bun', 'mohawk', 'spiky', 'bald'], COLORS: ['k', 'd', 'b', 'l', 'r', 'g', 'w'], known: L };
})(typeof globalThis !== 'undefined' ? globalThis : this);
