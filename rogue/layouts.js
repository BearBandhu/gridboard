// Every battlefield of the roguelike, several ways over. A journey draws one layout for each board and each stretch of road.
// One character per hex. Ground: . ground  , path  ~ shallow (difficult)  ^ rubble (difficult)  L deep liquid (no entry)
// T tall cover (blocks sight)  o low cover (half cover, no entry)  H house  W wall (both block sight)  F fountain (half cover).
// Heights: each level has a letter for ground, path, tall and low.  1 ! t q   2 @ Y p   3 # - -   4 % Z z   5 $ - -   6 & - -
// A step of one level can be walked. A step of two is a cliff: nobody climbs it or sees through it from below. So a ledge is level 2 beside level 0, and the odd levels are its ramps.
// tall: a layout with ledges over ledges, drawn twice as often as the others. Each has a watched way up and a longer one that most of the foes cannot see.
// foes: [kind, row, column, party power needed, 1 if it waits until disturbed]. start: where the party stands, if not in the usual place.
(function (root) {
  const D = root.DATA, { BOARDS } = D;
  const UP = { 1: '1.', '!': '1,', t: '1T', q: '1o', 2: '2.', '@': '2,', Y: '2T', p: '2o', 3: '3.', '#': '3,', 4: '4.', '%': '4,', Z: '4T', z: '4o', 5: '5.', $: '5,', 6: '6.', '&': '6,' };
  const parse = s => s.trim().split(/\s+/).map(r => [...r].map(c => UP[c] || '0' + c));
  const PLANS = {
    hollow: [
      { text: 'A stream, one plank bridge, and archers on a ledge with a single way up.', bridge: [9, 8], chest: [1, 3], quest: [5, 10],
        map: `T..T22222T..T..T
        ..22222222..T...
        .T2222p222!.....
        ..22Y22222!,....
        ...222222.,,.T..
        .T..o....,,...T.
        T.....T.,,......
        ..T..T..,...T...
        ~~~~~~..,..~~~~~
        LL~LLLL~,~LLL~LL
        ~~~~~~..,.~~~~~~
        ..~~T..o,..T..~.
        T.......,.......
        ..T.o...,..T.o.T
        ....T..,,.......
        T.....o.,...T...
        ..T.....,....T..
        T.......,......T
        T..T....,..T..TT`,
        foes: [['goblin', 7, 7, 0], ['kobold', 5, 2, 0, 1], ['goblinbow', 3, 7, 2, 1], ['goblin', 6, 9, 3], ['wolf', 7, 10, 4], ['goblin', 6, 11, 5], ['goblinbow', 2, 4, 7]] },
      { text: 'The road squeezes between two bluffs. The ways up are on their side.', chest: [8, 12], quest: [2, 7],
        map: `T..T..,,..T...TT
        ..T..,,....T....
        T....,,..!!...T.
        ..!!.,..22222..T
        .2222.,2222222..
        22222,,222p2222.
        222p2,,.222222.T
        T2222,..T.22222.
        .2222.,....2222.
        ..222.,,T...22..
        T..22..,,.......
        .......,...o..T.
        ..T.o..,,....T..
        T...T...,..T....
        ......T.,.......
        ..o.....,..o.T..
        T....T..,.......
        ..T.....,....T..
        T..T....,..T..TT`,
        foes: [['goblin', 7, 6, 0], ['kobold', 1, 9, 0, 1], ['goblinbow', 5, 3, 2, 1], ['goblin', 4, 6, 3], ['wolf', 8, 8, 4], ['goblin', 3, 6, 5], ['goblinbow', 5, 9, 7]] },
      { tall: 1, text: 'Goblins hold a round hill, tier over tier. The front steps are watched, the back ones less so.', chest: [5, 6], quest: [3, 9],
        map: `T..T..T...T..T.T
        ....T.......T...
        .T...22!!22...T.
        ...2222222222..T
        T..22Y444442p2..
        ..222444z44222..
        ..22p4444443222.
        T.222244442222..
        ..2222222222Y2..
        ...22222!22222.T
        .T....o.,...o...
        ......T.,..T....
        T..T....,......T
        ....o...,..o....
        .T....,,...T..T.
        ......,..T......
        ..T....,,....T..
        T......,,......T
        T..T...,...T..TT`,
        foes: [['goblin', 9, 7, 0], ['kobold', 2, 5, 0, 1], ['goblinbow', 6, 8, 2, 1], ['goblin', 8, 6, 3], ['wolf', 11, 9, 4], ['goblin', 5, 12, 5], ['goblinbow', 5, 7, 7]] }],
    market: [
      { text: 'Bandits hold the market square. Every corner hides an alley.', lamps: [[4, 3], [4, 12], [8, 4], [8, 11]], chest: [0, 8], quest: [14, 7],
        map: `T..,,......,,..T
        .HHH,,HHHH,,HHH.
        .HHH,,HHHH,,HHH.
        ....,,....,,....
        HHH.,,,,,,,,.HHH
        HHH.,,.oo.,,.HHH
        HHH,,,,FF,,,,HHH
        ...,,,,FF,,,,...
        .o..,,,,,,,,..o.
        HHHH.,,,,,,.HHHH
        HHHH..,,,,..HHHH
        HHHH.o.,,.o.HHHH
        .......,,.......
        .HHH..T,,T..HHH.
        .HHH...,,...HHH.
        .HHH..,,,,..HHH.
        ......,,,,......
        T.oo...,,...oo.T
        T..T...,,...T..T`,
        foes: [['bandit', 9, 5, 0], ['bandit', 9, 10, 0], ['banditbow', 4, 6, 0], ['thug', 7, 10, 2], ['bandit', 7, 4, 4], ['banditbow', 3, 9, 4], ['thug', 8, 7, 6], ['thug', 5, 5, 9]] },
      { text: 'Crossbows on the upper terrace, two flights of steps, and a square with no cover.', lamps: [[10, 3], [10, 12], [15, 4], [15, 11]], chest: [0, 4], quest: [14, 7],
        map: `Y22222@@@@22222Y
        222p22@@@@22p222
        222222@@@@222222
        2p22Y2@@@@2Y22p2
        222222@@@@222222
        2222!!2222!!2222
        .HHH,,.oo.,,HHH.
        .HHH,,,,,,,,HHH.
        .HHH,,,FF,,,HHH.
        ....,,,FF,,,....
        ,,,,,,,,,,,,,,,,
        ..o.,,,,,,,,.o..
        HHHH..,,,,..HHHH
        HHHH.o,,,,o.HHHH
        HHHH..,,,,..HHHH
        ......,,,,......
        T.....,,,,.....T
        ..oo..,,,,..oo..
        T..T...,,...T..T`,
        foes: [['bandit', 10, 5, 0], ['bandit', 10, 10, 0], ['banditbow', 4, 6, 0], ['thug', 9, 9, 2], ['bandit', 8, 5, 4], ['banditbow', 4, 9, 4], ['thug', 11, 7, 6], ['thug', 6, 6, 9]] },
      { tall: 1, text: 'The town climbs the hill in terraces. No steps in the middle, so go round by the sides.', lamps: [[12, 2], [12, 12], [15, 4], [15, 11]], chest: [1, 13], quest: [15, 7],
        map: `444444%%444444Z4
        4z4444%%4444z444
        444Z44%%44444444
        2244443344444422
        2222p2@@@@2p2222
        Y2222@@@@@@2222Y
        2222222@@2222222
        !!22222222222!!2
        ,,..oo....oo.,,.
        ,,HHHH.,,.HHH,,.
        ,,HHHH.,,.HHH,,.
        ,,HHHH.,,.HHH,,.
        ,,,,,,,,,,,,,,,.
        ..o.,,,FF,,,.o..
        HHH.,,,FF,,,.HHH
        HHH..,,,,,,..HHH
        HHH...,,,,...HHH
        T.o...,,,,...o.T
        T..T...,,...T..T`,
        foes: [['bandit', 12, 4, 0], ['bandit', 12, 11, 0], ['banditbow', 6, 7, 0], ['thug', 10, 7, 3], ['bandit', 8, 3, 4], ['banditbow', 4, 9, 4], ['thug', 5, 6, 6], ['thug', 8, 12, 9]] }],
    crypt: [
      { text: 'A high dais with two stairs, and walls that hide what waits beside the doors.', chest: [4, 14], quest: [8, 12],
        map: `T22222222222222T
        .22p22222222p22.
        .22222222222222.
        ..!!22222222!!..
        ..,,........,,..
        ..,,.T.oo.T.,,..
        WWW,WW.,,.WW,WWW
        ...,..T,,T..,...
        .o....,,,,....o.
        ..T...,,,,...T..
        ^..o..,,,,..o..^
        WWWWWW,,,,WWWWWW
        .....^.,,.^.....
        ..T.o..,,..o.T..
        .......,,.......
        ^.T....,,....T.^
        ......,,,,......
        .o............o.
        T..T........T..T`,
        foes: [['skeleton', 10, 6, 0], ['skelbow', 3, 5, 0], ['zombie', 9, 8, 0], ['skeleton', 5, 3, 2], ['ghoul', 7, 1, 4], ['zombie', 7, 14, 7], ['skelbow', 3, 10, 6], ['ghoul', 8, 13, 8]] },
      { text: 'One long nave, side chapels in the dark, and something in each of them.', chest: [1, 14], quest: [10, 13],
        map: `WWWWWWWWWWWWWWWW
        W.....W..W.....W
        W.o...W..W...o.W
        W......,,......W
        W.T...W..W...T.W
        WWW.WWW..WWW.WWW
        W.....,,,,.....W
        W..o..T..T..o..W
        W......^.......W
        WW.WWWW..WWWW.WW
        W.....W..W.....W
        W.o.o.W,,W.o.o.W
        W......,,......W
        W.o.o.W,,W.o.o.W
        WWWWWWW,,WWWWWWW
        T..^...,,...^..T
        ...o..,,,,..o...
        T..............T
        T..T........T..T`,
        foes: [['skeleton', 12, 7, 0], ['skelbow', 8, 8, 0], ['zombie', 12, 3, 0], ['skeleton', 12, 12, 2], ['ghoul', 6, 4, 4], ['zombie', 6, 12, 7], ['skelbow', 3, 7, 6], ['ghoul', 3, 3, 8]] },
      { tall: 1, text: 'You come in on a ledge. The dead are in the pit below, and their masters across it.', chest: [1, 7], quest: [9, 12],
        map: `Z44444444444444Z
        444z44444444z444
        4444444444444444
        4444443344444444
        2p222222222222p2
        22Y2222222222Y22
        2!!2222222222!!2
        ................
        ..T..o.TT.o..T..
        .....^....^.....
        .o..T......T..o.
        ......o..o......
        2222!!2222!!2222
        22p2222222222p22
        2222Y222222Y2222
        222222p22p222222
        2222222222222222
        2p222222222222p2
        Y22Y22222222Y22Y`,
        foes: [['skeleton', 9, 7, 0], ['skelbow', 5, 5, 0], ['zombie', 10, 8, 0], ['skeleton', 8, 3, 2], ['ghoul', 7, 1, 4], ['zombie', 7, 14, 7], ['skelbow', 5, 10, 6], ['ghoul', 4, 8, 8]] }],
    pass: [
      { text: 'A switchback up two cliffs, with orcs on every ledge.', chest: [1, 12], quest: [9, 14],
        map: `444444444444444Z
        4Z44444z44444444
        4444444444444444
        444z44444444433Y
        2222222222222222
        22222Y2222p22222
        222p2222222222Y2
        T11222p22222122Y
        ....T....o....T.
        .......T........
        ..o...~~~....o..
        T....~~~~~..T...
        ......~~~.......
        ..T.......o...T.
        .....o..........
        T.......T....o..
        ..o............T
        ............o...
        T..T........T..T`,
        foes: [['orc', 6, 6, 0], ['orc', 6, 9, 0], ['wolf', 8, 6, 0], ['wolf', 8, 10, 4], ['orc', 4, 3, 6], ['orc', 3, 10, 9], ['wolf', 5, 13, 12], ['orc', 2, 6, 13]] },
      { text: 'A bridge of rock over the frozen gorge, watched from both sides.', chest: [0, 7], quest: [13, 14],
        map: `T..222....222..T
        ..2222.,,.2222..
        .2222p.,,.p2222.
        .22222.,,.22222.
        ..2222.,,.2222..
        ..!!...,,...!!..
        T......,,......T
        ....T..,,..T....
        ~~~~...,,...~~~~
        ~~LLLL.,,.LLLL~~
        ~~LLLLL,,LLLLL~~
        ~~LLL~.,,.~LLL~~
        ~~~~...,,...~~~~
        ..T..o....o..T..
        T..222.,,.222..T
        ...!!..,,..!!...
        ..o....,,....o..
        T......,,......T
        T..T........T..T`,
        foes: [['orc', 8, 7, 0], ['orc', 6, 9, 0], ['wolf', 7, 5, 0], ['wolf', 7, 10, 4], ['orc', 3, 4, 6], ['orc', 3, 11, 9], ['wolf', 6, 3, 12], ['orc', 2, 8, 13]] },
      { tall: 1, text: 'Three shelves up to the eyrie. The wide steps lie east, a gully behind the trees lies west.', chest: [0, 6], quest: [12, 14],
        map: `Z444666666664444
        4444666666664z44
        44Z4666666664444
        4444466655444444
        444444444444Z444
        4z44444444444444
        2334444444444422
        2222222222222222
        22Y222p222222Y22
        222222222222p222
        !.22222222222!!.
        ..T.T.....T.....
        T....o..........
        ..o....~~~..o.T.
        .......~~~......
        .T..o.......T...
        ..............o.
        T...........T..T
        T..T........T..T`,
        foes: [['orc', 9, 6, 0], ['orc', 9, 10, 0], ['wolf', 11, 7, 0], ['wolf', 11, 11, 4], ['orc', 7, 4, 6], ['orc', 5, 8, 9], ['wolf', 7, 10, 12], ['orc', 2, 6, 13]] }],
    marsh: [
      { text: 'Two fords, one causeway, and deep water everywhere else.', chest: [3, 13],
        map: `T..~~~.T..~~~..T
        ..~~LL~..~LL~~..
        .~~LLLL~~LLLL~~.
        .T.~LL~..~LL~.T.
        .....~.,,.~.....
        ~~.T..,,,,..T.~~
        LL~~..,,,,..~~LL
        LLLL~~.,,.~~LLLL
        LLLLLL~,,~LLLLLL
        ~LL.T.~,,~.T.LL~
        ~~....~,,~....~~
        LLL~.o~..~o.~LLL
        LLLL~~LLLL~~LLLL
        LLL~~..LL..~~LLL
        ~~...T.~~.T...~~
        T......,,......T
        ..o....,,....o..
        T..............T
        T..T........T..T`,
        foes: [['lizard', 10, 7, 0], ['spider', 5, 7, 0], ['lizard', 10, 4, 3], ['lizard', 10, 11, 5], ['spider', 9, 3, 7], ['lizard', 6, 8, 9], ['spider', 3, 7, 13], ['lizard', 6, 5, 14]] },
      { text: 'A dry ridge cuts the marsh in two. Climb it, or wade round in the open.', chest: [0, 2],
        map: `T.....~~~~.....T
        ..T..~~LL~~..T..
        ....~~LLLL~~....
        .o...~~LL~~.....
        ...2!!.~~...T...
        ~.22222.....o..~
        ~~22p2222.T...~~
        ~~222222222..~~L
        ~~.222p222222.~~
        ~~..222222222222
        L~~.T..22222p222
        LL~~.....2222222
        ~LL~~.T....!!22Y
        ~~LL~~..........
        T.~~~...o...T...
        ....T..........T
        ..o.......o.....
        T..............T
        T..T........T..T`,
        foes: [['lizard', 8, 7, 0], ['spider', 9, 10, 0], ['lizard', 12, 9, 3], ['lizard', 11, 8, 5], ['spider', 6, 7, 7], ['lizard', 5, 9, 9], ['spider', 3, 11, 13], ['lizard', 7, 9, 14]] },
      { tall: 1, text: 'A mound of roots and mud above the water. Two ways up in front, one more if you wade round the west.', chest: [1, 7],
        map: `T.~~LLLLLLL~~..T
        ..~LL22222LL~.T.
        .~LL2224222LL~..
        .~L2244444p22L~.
        ~LL2244Z443222L~
        ~L2p22444422p2L~
        ~L122224442222L~
        ~~~2222222222LL~
        .~~L22!22!22LL~.
        ..~L~~.~~.~~L~..
        T.~L~~.~~.~~L~.T
        ..~~~~~..~~~~~..
        .T..~~~..~~~..T.
        ......~..~......
        ..o....,,....o..
        ....T..,,..T....
        ..o....,,....o..
        T......,,......T
        T..T........T..T`,
        foes: [['lizard', 8, 5, 0], ['spider', 5, 7, 0], ['lizard', 7, 9, 3], ['lizard', 11, 8, 5], ['spider', 3, 4, 7], ['lizard', 2, 9, 9], ['spider', 3, 7, 13], ['lizard', 5, 5, 14]] }],
    warrens: [
      { text: 'Tight doors, flooded cells, and a minotaur that knows the way.', chest: [1, 13], quest: [9, 1],
        map: `WWWWWWWWWWWWWWWW
        W......W...o...W
        W.o....W.......W
        W......,.......W
        W...o..W...o...W
        WWW.WWWW.......W
        W......WWWW.WWWW
        W......,.......W
        W.LL...W..^..o.W
        W.LL...W.......W
        W......W..LLL..W
        W.^....W..LLL..W
        WWWW.WWWWWWW.WWW
        W......o.......W
        W.o.........o..W
        W......^.......W
        W...o.......o..W
        W..............W
        WWWWWWWWWWWWWWWW`,
        foes: [['minotaur', 7, 10, 0], ['skeleton', 10, 5, 0], ['skelbow', 7, 3, 0], ['ghoul', 8, 5, 3], ['ghoul', 7, 13, 6], ['skeleton', 13, 4, 8], ['ogre', 3, 10, 10], ['skeleton', 11, 13, 12], ['ghoul', 13, 11, 14], ['skelbow', 10, 2, 16]] },
      { text: 'A flooded shaft, one bridge across it, and archers on the old winding platforms.', chest: [2, 1], quest: [2, 13], start: [[16, 10], [17, 9], [17, 11], [17, 10]],
        map: `WWWWWWWWWWWWWWWW
        W.....W..W.....W
        W..o........o..W
        W.....W..W.....W
        WW.WWWW..WWWW.WW
        W.....,,,,.....W
        W..222.,,.222..W
        W..2p2.,,.2p2..W
        W..!!..,,..!!..W
        W.~LLL.,,.LLL~.W
        W.LLLLL,,LLLLL.W
        W.~LLL.,,.LLL~.W
        W......,,......W
        WWW.WWWWWWWW.WWW
        W..o...W...o...W
        W......,.......W
        W..o...W.......W
        W......W.....o.W
        WWWWWWWWWWWWWWWW`,
        foes: [['minotaur', 6, 8, 0], ['skeleton', 12, 10, 0], ['skelbow', 7, 3, 0], ['ghoul', 9, 1, 3], ['ghoul', 9, 14, 6], ['skeleton', 12, 4, 8], ['ogre', 5, 7, 10], ['skeleton', 15, 3, 12], ['ghoul', 2, 4, 14], ['skelbow', 6, 12, 16]] },
      { tall: 1, text: 'The deep hall goes up in galleries, and the bones up there can see over the walls.', chest: [1, 1], quest: [2, 12],
        map: `WWWWWWWWWWWWWWWW
        W22222222222222W
        W2p2222222222p2W
        W22224444442222W
        W2222444444p222W
        W22!24433442!22W
        W...22222222...W
        W.o..222222..o.W
        W...,......,...W
        WWW.WWW..WWW.WWW
        W.....W..W.....W
        W.LLL.W..W.LLL.W
        W.LLL......LLL.W
        W......^^......W
        WWWW.WWWWWW.WWWW
        W.....o..o.....W
        W..o........o..W
        W..............W
        WWWWWWWWWWWWWWWW`,
        foes: [['minotaur', 7, 7, 0], ['skeleton', 12, 7, 0], ['skelbow', 4, 7, 0], ['ghoul', 10, 3, 3], ['ghoul', 10, 12, 6], ['skeleton', 13, 4, 8], ['ogre', 8, 8, 10], ['skeleton', 13, 11, 12], ['ghoul', 6, 2, 14], ['skelbow', 4, 10, 16]] }],
    forge: [
      { text: 'One neck of rock between the slag rivers, then the smiths on their platform.', chest: [1, 14],
        map: `Y22222222222222Y
        22p222pp222p2222
        2222222222222222
        22Y2222222222Y22
        2!!2222222222!!2
        .,,....oo....,,.
        ..,,..T..T..,,..
        LLL,,,,,,,,,,LLL
        LLLLL.,,,,.LLLLL
        LLLLLLL,,LLLLLLL
        LLLLLL.,,.LLLLLL
        LLLLL..oo..LLLLL
        LLL...T..T...LLL
        .......,,.......
        ..T..o....o..T..
        ................
        T....o....o....T
        ................
        T..T........T..T`,
        foes: [['ogre', 7, 7, 0], ['magmin', 8, 6, 0], ['magmin', 8, 9, 4], ['ogre', 6, 10, 6], ['magmin', 10, 7, 9], ['magmin', 9, 8, 12], ['ogre', 3, 7, 18], ['magmin', 5, 4, 15], ['ogre', 4, 10, 20]] },
      { text: 'Three lanes between the slag channels. You cannot watch them all.', chest: [1, 1],
        map: `WWWWWWWWWWWWWWWW
        W......22......W
        W.o...2222...o.W
        W....!2222!....W
        W......22......W
        WWW.WW....WW.WWW
        ....LL.,,.LL....
        .o..LL.,,.LL..o.
        ....LL.,,.LL....
        ..T.LL.oo.LL.T..
        ....LL.,,.LL....
        .......,,.......
        ....LL.,,.LL....
        .T..LL.,,.LL..T.
        ....LLL..LLL....
        ..o....,,....o..
        T......,,......T
        ................
        T..T........T..T`,
        foes: [['ogre', 8, 7, 0], ['magmin', 9, 6, 0], ['magmin', 8, 2, 4], ['ogre', 8, 13, 6], ['magmin', 11, 5, 9], ['magmin', 11, 10, 12], ['ogre', 4, 4, 18], ['magmin', 6, 8, 15], ['ogre', 4, 11, 20]] },
      { tall: 1, text: 'The works stand over the slag. A stair in the middle, two more behind the channels.', chest: [0, 8],
        map: `4444444444444444
        4z44444444444z44
        44Z4444zz4444Z44
        4444444444444444
        2233444444443322
        2222L222222L2222
        2222LL2222LL2222
        Y22LLL2222LLL22Y
        222LLLL22LLLL222
        222LLLL22LLLL222
        22LLLL2222LLLL22
        2!2LL222222LL2!2
        ....L.2!!2.L....
        ..T..........T..
        .....o....o.....
        ..T..........T..
        T....o....o....T
        ................
        T..T........T..T`,
        foes: [['ogre', 10, 7, 0], ['magmin', 9, 7, 0], ['magmin', 11, 9, 4], ['ogre', 6, 8, 6], ['magmin', 11, 6, 9], ['magmin', 9, 1, 12], ['ogre', 3, 6, 18], ['magmin', 9, 14, 15], ['ogre', 3, 10, 20]] }],
    castle: [
      { text: 'Cross the drawbridge, break two gates, and take the stairs to the throne.', chest: [1, 7],
        map: `WWWWWWWWWWWWWWWW
        W22@@@@@@@@@@22W
        W22@@@@@@@@@@22W
        W2Y2@@@@@@@@2Y2W
        W!!2222222222!!W
        W......,,......W
        W.oT...,,...To.W
        WWW.WW.,,.WW.WWW
        W......,,......W
        W.oT...,,...To.W
        W......,,......W
        WWWWWWW,,WWWWWWW
        LLLLLLL,,LLLLLLL
        LLLLLLL,,LLLLLLL
        ~~~~~~.,,.~~~~~~
        ....o..,,..o....
        .T.....,,.....T.
        .......,,.......
        T...o..,,..o...T`,
        foes: [['knight', 6, 7, 0], ['guard', 8, 5, 0], ['guard', 8, 10, 0], ['guard', 10, 7, 5], ['knight', 6, 8, 8], ['guard', 10, 8, 10], ['guard', 5, 12, 12], ['knight', 3, 6, 14], ['thug', 8, 2, 16], ['thug', 8, 13, 16], ['knight', 3, 9, 18], ['thug', 2, 4, 19], ['knight', 2, 10, 20]] },
      { text: 'Ramparts look down on the gate. There is a breach in the wall, if you do not mind the moat.', chest: [1, 7],
        map: `WWWWWWWWWWWWWWWW
        W...W@@@@@@W...W
        W.o.W@@@@@@W.o.W
        W...W@@@@@@W...W
        W.....!!!!.....W
        W.T....,,....T.W
        W......,,......W
        W222...,,...222W
        W2p2!..,,..!2p2W
        W222...,,...222W
        W..o...,,...o..W
        WW..WWW,,WWWWWWW
        LL~~LLL,,LLLLLLL
        LL~~LLL,,LLLLLLL
        ~~~~~~.,,.~~~~~~
        ..T.o..,,..o.T..
        .......,,.......
        T......,,......T
        T...o..,,..o...T`,
        foes: [['knight', 6, 7, 0], ['guard', 7, 2, 0], ['guard', 9, 13, 0], ['guard', 10, 7, 5], ['knight', 6, 8, 8], ['guard', 10, 8, 10], ['guard', 10, 2, 12], ['knight', 3, 6, 14], ['thug', 8, 6, 16], ['thug', 8, 9, 16], ['knight', 3, 9, 18], ['thug', 2, 1, 19], ['knight', 4, 3, 20]] },
      { tall: 1, text: 'The keep stands three storeys over the gate. A hole in the west wall leads in unseen.', chest: [1, 7],
        map: `WWWWWWWWWWWWWWWW
        W22444%%%%44422W
        W22444%%%%44422W
        W2p244%%%%442p2W
        W22224433442222W
        W22222@@@@22222W
        W!!2p22@@22p2!!W
        W......,,......W
        W.T.o..,,..o.T.W
        W222...,,...222W
        W2p2!..,,..!2p2W
        WWWW.WW,,WWWWWWW
        LLL~~LL,,LLLLLLL
        LLL~~LL,,LLLLLLL
        ~~~~~~.,,.~~~~~~
        ..T.o..,,..o.T..
        .......,,.......
        T......,,......T
        T...o..,,..o...T`,
        foes: [['knight', 7, 7, 0], ['guard', 9, 2, 0], ['guard', 9, 13, 0], ['guard', 10, 7, 5], ['knight', 5, 8, 8], ['guard', 10, 8, 10], ['guard', 7, 12, 12], ['knight', 2, 6, 14], ['thug', 7, 3, 16], ['thug', 8, 9, 16], ['knight', 2, 9, 18], ['thug', 5, 4, 19], ['knight', 5, 11, 20]] }],
    roost: [
      { text: 'The wyrmling sleeps on its gold at the top of the stair. Its kobolds do not.', chest: [0, 7],
        map: `T.2222@@@@2222.T
        ..2222@@@@2222..
        T.2222@@@@2222.T
        ..2p22@@@@22p2..
        ..2222!!!!2222..
        .^....,,,,....^.
        .o..T..,,..T..o.
        ..22...,,...22..
        .2222..,,..2222.
        .2222!.,,.!2222.
        ..2p2..,,..2p2..
        ...o........o...
        T.....T..T.....T
        .^............^.
        ..o..o....o..o..
        ...T........T...
        ................
        .o............o.
        T..T........T..T`,
        foes: [['dragon', 3, 7, 0], ['kobold', 8, 3, 0], ['kobold', 8, 12, 0], ['kobold', 7, 6, 6], ['kobold', 7, 9, 8], ['dragon', 1, 11, 14, 1], ['kobold', 10, 5, 14], ['kobold', 10, 10, 14], ['kobold', 6, 6, 18], ['kobold', 6, 9, 18]] },
      { text: 'An old crater with one gap in its rim, and slings all along the top.', chest: [0, 7],
        map: `T222222@@222222T
        2222222@@2222222
        2p2222@@@@2222p2
        222..!!!!!!..222
        222..........222
        22....o..o....22
        22.T........T.22
        22.....^^.....22
        2p2..T.,,.T..2p2
        222....,,....222
        2222!..,,..!2222
        222222.,,.222222
        .22222.,,.22222.
        T.o....,,....o.T
        ....T......T....
        ..^....oo....^..
        ................
        .o............o.
        T..T........T..T`,
        foes: [['dragon', 4, 7, 0], ['kobold', 11, 7, 0], ['kobold', 11, 8, 0], ['kobold', 12, 4, 6], ['kobold', 12, 11, 8], ['dragon', 1, 11, 14, 1], ['kobold', 9, 9, 14], ['kobold', 6, 8, 14], ['kobold', 5, 3, 18], ['kobold', 5, 12, 18]] },
      { tall: 1, text: 'The nest is at the top of the spire. Two stairs lead up from each shelf.', chest: [0, 7],
        map: `Z444666&&666444Z
        4444666666664444
        4z446666666644z4
        4444466556644444
        4444444444444444
        Z44z44444444z44Z
        2233444444443322
        2222222222222222
        22Y2222..2222Y22
        2p22222..22222p2
        22222!....!22222
        .2222......2222.
        ..o....TT....o..
        .^............^.
        ...T..o..o..T...
        ..^..........^..
        ................
        .o............o.
        T..T........T..T`,
        foes: [['dragon', 4, 7, 0], ['kobold', 9, 3, 0], ['kobold', 9, 12, 0], ['kobold', 9, 7, 6], ['kobold', 8, 8, 8], ['dragon', 1, 11, 14, 1], ['kobold', 7, 5, 14], ['kobold', 7, 10, 14], ['kobold', 6, 6, 18], ['kobold', 6, 9, 18]] }],
    // The road. The party stands near the last row; the far edge is row 0.
    track: [
      { map: `Y22.,..22Y2
        222.,..2222
        2Y2..,.22p2
        22!.,,..222
        22..,...2Y2
        2Y...,.!222
        222.,,..22Y
        Y22..,..222
        22...,...22
        ..T.,,..T..
        .....,.....
        T...,,....T
        .T...,..T.T` },
      { map: `TT.,..T.TTT
        T..,.TT...T
        T.,,.TTT..T
        ..,.oTTT..T
        T.,..TT..,.
        T.,,......T
        TT.,.o.TT.T
        T..TT,..T..
        ..TTT.,..,T
        T..T..,,..T
        T....,,...T
        .T..,,.,..T
        TT.T.,.T.TT` },
      { map: `T.T..,..T.T
        ..T..,....T
        T.....,..T.
        ooooo.,oo.T
        T...,,....T
        ..T.,..T...
        T.,,ooooooo
        ..,,....T.T
        T..,,..T...
        oo.T.,oooo.
        .....,.....
        T...,,....T
        TT...,..T.T` },
      { tall: 1, map: `Z4444%4444Z
        4444%%4z444
        4Z44%444Z44
        44433444444
        2222@222222
        Y22p@@22Y22
        222222@2p22
        2!222222!!2
        ..T...T.,..
        T..T..,,..T
        .....,,.T..
        T...,,....T
        .T.T,..T.TT` },
      { tall: 1, map: `T..T.,.T..T
        .T...,....T
        T..o.,.T...
        ....,,....T
        1222.,.2221
        ..222,222..
        T..2Y,Y2..T
        .o...,...o.
        ..T..,..T..
        T...,,...T.
        .....,.....
        T...,,....T
        TT.T.,.T.TT` }],
    ford: [
      { map: `T....,...TT
        ..T..,..o..
        222..,.....
        2p2!.,..T..
        222..,..o..
        ~~...,...~~
        LL~~.,~~LLL
        LLLL~,~LLL~
        LLL~~,~~LL~
        ~~..o,o..~~
        .....,.....
        ..T..,..T..
        T....,....T` },
      { map: `T..T.,..T.T
        .....,.....
        ..o..,..T..
        ~~~..,..~~~
        LLLL~,~LLLL
        L~~..,..~~L
        ~.222.,..T~
        ~.222!,..o~
        LL~~..,~~LL
        LLLL~.,LLLL
        ~~~..,..~~~
        ..T..,..T..
        T....,....T` },
      { map: `Y222.,.222Y
        2222.,.2222
        22p2.,.2p22
        2222!,!2222
        222..,..222
        ..o..,..o..
        ~~~~.,.~~~~
        LLL~~,~~LLL
        ~LLL~,~LLL~
        ~~~..,..~~~
        .....,.....
        .T.o.,.o.T.
        T....,....T` },
      { tall: 1, map: `444%%44444Z
        4z4%%444444
        444%%444z44
        2243342222Y
        2222@222p22
        2p222@22222
        222!2222!22
        ~~..~~~..~~
        LL~,LLL~.LL
        ~~.,~~~~.~~
        ..o.,,.o...
        T...,,....T
        T...,..T..T` },
      { tall: 1, map: `Y222@@222Y2
        22p2@@22222
        2222@@2p222
        2!222@2222!
        ~...@@..~..
        ~~~~@@~~~~~
        LL~~@@~~LLL
        ~~~~@@~~~~~
        ...~@@~....
        !222@@2222!
        2222@@22p22
        Y22p@@22222
        222Y@@2Y222` }],
    camp: [
      { map: `..T.....T..
        .....,.....
        T....,....T
        ..WWW,WWW..
        ..W..,..W..
        ..W.,,.....
        ....,,,.W..
        ..W.,,,.W..
        ..WWW,WWW..
        .....,.....
        .o...,...o.
        .....,.....
        T....,....T` },
      { map: `T.........T
        ..T..,..T..
        .....,.....
        ....oo..T..
        ..o........
        .....o..o..
        ..o.....o..
        ..T........
        ..o.....o..
        ....oo.o...
        .....,.....
        .T.......T.
        T....,....T` },
      { map: `T.........T
        ..o..,..o..
        .T...,...T.
        .....,.....
        ...22!222..
        ..22222p2..
        ..p222222..
        ..2222222..
        ..22222p2..
        ...22!222..
        .....,.....
        .o.......o.
        T....,....T` },
      { tall: 1, map: `T.........T
        ..o..,..T..
        ....2!2....
        .o.22222.o.
        ..2233222..
        ..2444422..
        ..24444422.
        ..2444432..
        ..222222!..
        ..!2222....
        .....,.....
        .T.......T.
        T....,....T` },
      { tall: 1, map: `T....,....T
        .o.......o.
        ..222!222..
        .2222.2222.
        .22.....22.
        .2p..o..p2.
        .22.....22.
        .22.....22.
        .222!.!222.
        ..222.222..
        .....,.....
        .T.......T.
        T....,....T` }],
    hill: [
      { map: `T222.,.222T
        2222.,.2222
        2p22.,.22p2
        2222.,..222
        222p.,.p222
        222..,..222
        22!..,..!22
        T....,....T
        ..o..,..o..
        .T...,...T.
        .....,.....
        ...o.,.o...
        T....,....T` },
      { map: `Y22@2222222
        222@2222p22
        2222@222222
        2p22@@22222
        22222@@@222
        2222p222@@2
        .1222222.!!
        ....T...,,.
        ..o....,,..
        T.....,,.T.
        ..o..,,....
        .....,...o.
        T...,,....T` },
      { map: `T....,....T
        ..o..,..T..
        ....,,.....
        .!!..,..!!.
        22222,22222
        22p22,22p22
        22222,22222
        Y222.,.222Y
        .....,.....
        .T.o.,.o.T.
        .....,.....
        ..o..,..o..
        T....,....T` },
      { tall: 1, map: `Z444%%4444Z
        44z4%%44444
        444444444z4
        43344444433
        22222222222
        2p22Y22p222
        22!22222!22
        ...T..T...T
        ..o..,..o..
        .T...,...T.
        .....,.....
        ...o.,.o...
        T....,....T` },
      { tall: 1, map: `444..,..444
        4z42.,.24z4
        4442.,.2444
        4432.,.2344
        442.o,..244
        4422.,.2244
        4Y2!.,.!2Y4
        222..,..222
        Y....,....Y
        .T...,...T.
        .....,.....
        ..o..,..o..
        T....,....T` }]
  };
  for (const B of BOARDS) {
    B.plans = PLANS[B.id].map(P => ({ map: parse(P.map), tall: P.tall || 0, text: P.text || '', start: P.start || B.start, foes: P.foes || [], lamps: P.lamps, bridge: P.bridge, chest: B.chest && { ...B.chest, at: P.chest }, quest: B.quest && { ...B.quest, at: P.quest } }));
  }
  // Lays a board out one way. The rest of the game reads whatever is laid out now.
  D.use = (bi, k) => { const B = BOARDS[bi], n = B.plans[k] ? k : 0, P = B.plans[n]; Object.assign(B, P, { plan: n, H: P.map.length, W: P.map[0].length }); return B; };
  D.draw = (bi, not) => { const L = BOARDS[bi].plans.flatMap((P, i) => i === not ? [] : P.tall ? [i, i] : [i]); return L[Math.random() * L.length | 0]; };
  BOARDS.forEach((_, i) => D.use(i, 0));
})(typeof window === 'undefined' ? globalThis : window);
