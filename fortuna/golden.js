// «Золотой мяч»: карточки обладателей награды в лучшем сезоне. Одна на команду, обычная версия того же игрока при этом занята.
(function (root) {
  // имя|фамилия|рейтинг|позиция|доп. позиции|страна|год|сколько всего|6 статов карточки|голова, выносливость, агрессия, штрафные
  const DATA = `
Stanley Matthews|Matthews|96|RW|RM|England|1956|1|95 85 94 98 45 70|62 92 50 84
Alfredo Di Stéfano|Di Stéfano|98|ST|CAM,CM|Spain|1957|2|92 97 94 95 74 87|91 97 78 86
Raymond Kopa|Kopa|96|RW|CAM,RM|France|1958|1|91 88 93 97 44 68|64 88 60 84
Luis Suárez Miramontes|Suárez|96|CM|CAM|Spain|1960|1|80 90 98 94 68 77|72 90 66 90
Omar Sívori|Sívori|96|ST|CAM|Italy|1961|1|88 94 91 98 38 70|68 84 80 90
Josef Masopust|Masopust|96|CM|CDM,LM|Czechia|1962|1|83 84 96 94 86 84|72 96 74 82
Lev Yashin|Yashin|98|GK||Russia|1963|1|98 96 84 99 66 98|40 60 45 30
Denis Law|Law|96|ST||Scotland|1964|1|90 97 82 91 48 84|95 88 86 78
Eusébio|Eusébio|98|ST|RW|Portugal|1965|1|97 98 84 95 44 88|87 93 72 93
Bobby Charlton|Charlton|97|CAM|CM,LW|England|1966|1|86 97 95 92 60 82|82 95 58 90
Flórián Albert|Albert|96|ST|CAM|Hungary|1967|1|88 94 90 95 42 78|86 85 60 82
George Best|Best|98|RW|LW,CAM|Northern Ireland|1968|1|97 93 91 99 55 77|76 90 74 86
Gianni Rivera|Rivera|96|CAM|CM|Italy|1969|1|80 90 98 95 48 66|66 84 50 92
Gerd Müller|Müller|98|ST||Germany|1970|1|89 99 82 92 42 89|96 86 74 80
Johan Cruyff|Cruyff|99|ST|LW,CAM|Holland|1974|3|96 95 97 99 52 79|84 92 72 88
Oleg Blokhin|Blokhin|96|LW|ST|Ukraine|1975|1|99 93 85 94 42 80|80 92 66 84
Franz Beckenbauer|Beckenbauer|98|CB|CDM|Germany|1976|2|86 80 95 93 98 88|89 93 74 84
Allan Simonsen|Simonsen|96|RW|ST,LW|Denmark|1977|1|95 91 89 96 42 66|66 88 58 86
Kevin Keegan|Keegan|96|ST|RW,CAM|England|1979|2|91 93 88 92 56 84|90 97 80 78
Karl-Heinz Rummenigge|Rummenigge|97|ST|RW|Germany|1981|2|93 96 86 94 46 88|91 92 74 82
Paolo Rossi|Rossi|96|ST||Italy|1982|1|90 97 80 92 40 74|88 84 58 76
Michel Platini|Platini|98|CAM|CM|France|1984|3|82 96 98 95 56 78|86 90 60 98
Igor Belanov|Belanov|96|ST|RW|Ukraine|1986|1|98 94 82 91 44 81|78 91 72 84
Ruud Gullit|Gullit|98|CAM|ST,CM,CB|Holland|1987|1|91 94 93 95 86 95|94 95 78 88
Lothar Matthäus|Matthäus|98|CM|CDM,CB|Germany|1990|1|92 93 95 91 95 92|84 98 88 92
Jean-Pierre Papin|Papin|96|ST||France|1991|1|91 97 80 89 42 82|89 87 70 85
Marco van Basten|van Basten|98|ST||Holland|1992|3|89 99 87 94 46 87|95 86 72 86
Roberto Baggio|Baggio|98|ST|CAM|Italy|1993|1|90 96 96 98 44 68|74 85 50 97
Hristo Stoichkov|Stoichkov|97|LW|ST|Bulgaria|1994|1|94 96 91 94 48 84|74 88 94 97
George Weah|Weah|97|ST|RW|Liberia|1995|1|97 95 83 95 44 92|89 90 70 76
Matthias Sammer|Sammer|96|CB|CDM|Germany|1996|1|85 82 90 88 96 91|89 95 88 74
Ronaldo Nazário|Ronaldo|99|ST||Brazil|1997|2|99 99 86 99 48 84|79 88 60 84
Zinédine Zidane|Zidane|99|CAM|CM|France|1998|1|85 93 99 99 76 88|88 90 74 94
Rivaldo|Rivaldo|97|LW|CAM,ST|Brazil|1999|1|91 95 92 96 44 79|84 87 60 96
Luís Figo|Figo|97|RW|RM,CAM|Portugal|2000|1|92 90 96 98 46 78|70 92 64 90
Michael Owen|Owen|96|ST||England|2001|1|98 96 78 92 40 70|80 84 56 74
Pavel Nedvěd|Nedvěd|97|LM|CAM,LW|Czechia|2003|1|92 94 93 93 70 88|76 99 80 90
Andriy Shevchenko|Shevchenko|97|ST||Ukraine|2004|1|95 98 84 93 44 84|91 90 62 84
Ronaldinho|Ronaldinho|99|LW|CAM|Brazil|2005|1|96 94 98 99 40 84|72 88 56 98
Fabio Cannavaro|Cannavaro|97|CB||Italy|2006|1|87 50 74 80 99 90|95 93 86 52
Kaká|Kaká|98|CAM|CM|Brazil|2007|1|96 94 94 97 50 80|78 90 50 88
Lionel Messi|Messi|99|ST|RW,CAM|Argentina|2012|8|94 98 97 99 40 70|72 88 50 97
Cristiano Ronaldo|C. Ronaldo|99|LW|ST,RW|Portugal|2014|5|97 99 87 96 40 88|96 94 66 93
Luka Modrić|Modrić|97|CM|CDM,CAM|Croatia|2018|1|82 86 98 97 82 74|64 96 68 86
Karim Benzema|Benzema|97|ST|CAM|France|2022|1|86 98 92 95 44 84|93 86 64 80
Rodri|Rodri|97|CDM|CM|Spain|2024|1|74 86 95 90 96 92|85 97 86 74
Ousmane Dembélé|Dembélé|97|ST|RW,LW|France|2025|1|97 95 90 98 60 75|66 92 72 82
Harry Kane|Kane|97|ST|CAM|England|2026|1|76 99 92 88 54 89|96 90 72 84`;
  const L = 99, up = v => Math.max(12, Math.min(L, v));
  // строка того же вида, что в players.json
  const rows = DATA.trim().split('\n').map((l, i) => {
    const [name, short, ovr, pos, alt, nation, y, n, face, ex] = l.split('|'), f = face.split(' ').map(Number), [hea, sta, agg, fka] = ex.split(' ').map(Number), wide = /[LR][WM]/.test(pos + alt), gk = pos === 'GK';
    const sk = gk ? [60, 78, 50, 50, 84, 82, 30, 30, 30, hea, sta, agg, 96, 40, fka, +ovr] : [f[0], f[2], f[3], f[4], f[5], up(f[2] - 1), f[1], up(f[1] - 2), up(f[2] - (wide ? 1 : 7)), hea, sta, agg, 97, up(f[1] - 1), fka, 12];
    return { gold: { y, n: +n }, row: [910001 + i, name, short, +ovr, pos, alt ? alt.split(',') : [], '', 'Золотой мяч ' + y, 'Золотой мяч', nation, f, sk] };
  });
  const api = { rows }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Golden = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
