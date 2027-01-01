export const courses=[
  {
    "id": "intro-verse",
    "title": "Introduction to Verse Programming",
    "group": "Tutorials",
    "playlist": "https://www.youtube.com/playlist?list=PLMS867woBY2A",
    "description": "Independent runnable exercises inspired by Epic's course. UEFN-specific steps are excluded."
  }
];

export const courseExamples=[
  {
    "id": "intro-01",
    "group": "Tutorials",
    "course": "intro-verse",
    "name": "01-what-is-verse.verse",
    "label": "01 · What is Verse?",
    "video": "https://www.youtube.com/watch?v=yBSbnTeZyTg",
    "source": "# 01 · What is Verse?\n# Independent exercise inspired by Epic Games' course.\n# Lesson: https://www.youtube.com/watch?v=yBSbnTeZyTg\n\nComputeBase(N:int)<computes>:int = N * 10\n\nApplyPositive(V:int)<transacts><decides>:int =\n    V > 0\n    ComputeBase(V)\n\nTryBonus(Input:int)<transacts>:int =\n    var Total:int = 5\n    if:\n        set Total += 100\n        Gain := ApplyPositive[Input]\n        set Total += Gain\n    then:\n        Total\n    else:\n        Total\n\nMain()<transacts>:int =\n    Base := block:\n        A := TryBonus(10)\n        B := TryBonus(-1)\n        A * 10 + B\n    Base\n\nPrint(\"{Main()}\")\n"
  },
  {
    "id": "intro-02",
    "group": "Tutorials",
    "course": "intro-verse",
    "name": "02-first-script.verse",
    "label": "02 · First Script",
    "video": "https://www.youtube.com/watch?v=lrJzOJi5iLY",
    "source": "# 02 · First Script\n# Independent exercise inspired by Epic Games' course.\n# Lesson: https://www.youtube.com/watch?v=lrJzOJi5iLY\n\nMain()<suspends>:void =\n    Print(\"Hello, world!\")\n    District:string = \"Harbor\"\n    Visitors:int = 3\n    Print(\"Welcome to {District}: {Visitors + 2} visitors\")\n\nMain()\n"
  },
  {
    "id": "intro-03",
    "group": "Tutorials",
    "course": "intro-verse",
    "name": "03-variables.verse",
    "label": "03 · Variables",
    "video": "https://www.youtube.com/watch?v=dWZWtFXkdPg",
    "source": "# 03 · Variables\n# Independent exercise inspired by Epic Games' course.\n# Lesson: https://www.youtube.com/watch?v=dWZWtFXkdPg\n\nMain()<suspends>:void =\n    RedTeam := 4\n    BlueTeam := 6\n    MaxPlayers:int = RedTeam + BlueTeam\n    var Active:int = MaxPlayers\n    set Active += 4\n    set Active -= 3\n    set Active *= 2\n    var Rate:float = 10.0\n    set Rate /= 4.0\n    var Label:string = \"Team\"\n    set Label += \"-A\"\n    var Slots:[]int = array{1}\n    set Slots += array{2, 3}\n    var Bonus:int = 0\n    if (Active > 20):\n        Step := 5\n        set Bonus += Step\n    if (Slots.Length = 3):\n        Step := 7\n        set Bonus += Step\n    Print(\"{Label} max={MaxPlayers} active={Active} rate={Rate} slots={Slots.Length} bonus={Bonus}\")\n\nMain()\n"
  },
  {
    "id": "intro-04",
    "group": "Tutorials",
    "course": "intro-verse",
    "name": "04-data-types.verse",
    "label": "04 · Data Types",
    "video": "https://www.youtube.com/watch?v=1c4D4mf2llw",
    "source": "# 04 · Data Types\n# Independent exercise inspired by Epic Games' course.\n# Lesson: https://www.youtube.com/watch?v=1c4D4mf2llw\n\nusing { /Verse.org/Verse }\n\nMain()<suspends>:void =\n    MaxPlayers:int = 10\n    RoundLength:float = 90.0\n    TotalDuration:float = MaxPlayers * 1.0 + RoundLength\n    var FloorPos:int = 0\n    var CeilPos:int = 0\n    var FloorNeg:int = 0\n    var CeilNeg:int = 0\n    var Rem:int = 0\n    var Quot:int = 0\n    if (R1 := 7 / 2, R2 := -7 / 2, M := Mod[10, 3], Q := Quotient[10, 3]):\n        set FloorPos = Floor(R1)\n        set CeilPos = Ceil(R1)\n        set FloorNeg = Floor(R2)\n        set CeilNeg = Ceil(R2)\n        set Rem = M\n        set Quot = Q\n    Quote:char = '\\''\n    Word:string = \"Verse\"\n    var ECount:int = 0\n    for (Ch : Word):\n        if (Ch = 'e'):\n            set ECount += 1\n    FlagA:logic = logic{TotalDuration = 100.0}\n    FlagB:logic = false\n    var LogicOk:int = 0\n    if (FlagA? and not FlagB? and FlagA <> FlagB):\n        set LogicOk = 1\n    Print(\"dur={ToString(TotalDuration)} div={FloorPos},{CeilPos},{FloorNeg},{CeilNeg} mq={Rem},{Quot} q={ToString(Quote)} len={Word.Length} e={ECount} logic={LogicOk}\")\n\nMain()\n"
  },
  {
    "id": "intro-05",
    "group": "Tutorials",
    "course": "intro-verse",
    "name": "05-functions.verse",
    "label": "05 · Functions",
    "video": "https://www.youtube.com/watch?v=8xf5Cvgs0W0",
    "source": "# 05 · Functions\n# Independent exercise inspired by Epic Games' course.\n# Lesson: https://www.youtube.com/watch?v=8xf5Cvgs0W0\n\n(N:int).Squared():int = N * N\n\n(Base:int).WithBonus(Active:logic, Amount:int):int =\n    if (Active?) then Base + Amount else Base + 10\n\n(Items:[]int).FirstItem()<transacts><decides>:int = Items[0]\n\nCalculateScore(Elims:int, Assists:int, Streak:int, BonusActive:logic):int =\n    Raw := Elims * 100 + Assists * 25 + Streak.Squared() * 3\n    Raw.WithBonus(BonusActive, 40)\n\nFactorial(N:int):int =\n    if (N <= 1):\n        return 1\n    N * Factorial(N - 1)\n\nMain()<suspends>:void =\n    S1 := CalculateScore(3, 2, 2, true)\n    S2 := CalculateScore(3, 2, 2, false)\n    S3 := CalculateScore(0, 1, 0, false)\n    Chained := (1 + 2).Squared().WithBonus(false, 40)\n    var Picked:int = -1\n    if (Head := array{7, 8}.FirstItem[]):\n        set Picked = Head\n    EmptyArr:[]int = array{}\n    var EmptyHit:int = 0\n    if (Missing := EmptyArr.FirstItem[]):\n        set EmptyHit = Missing\n    Print(\"s1={S1} s2={S2} s3={S3} chain={Chained} head={Picked} empty={EmptyHit} fact5={Factorial(5)}\")\n\nMain()\n"
  },
  {
    "id": "intro-06",
    "group": "Tutorials",
    "course": "intro-verse",
    "name": "06-control-flow.verse",
    "label": "06 · Control Flow",
    "video": "https://www.youtube.com/watch?v=ITSJvNyFP7U",
    "source": "# 06 · Control Flow\n# Independent exercise inspired by Epic Games' course.\n# Lesson: https://www.youtube.com/watch?v=ITSJvNyFP7U\n\nClassify(Score:int, Overtime:logic, Clean:logic)<transacts>:int =\n    if (Score < 0):\n        return 0\n    RankPts := if (Score >= 100):\n        30\n    else if (Score >= 50):\n        20\n    else:\n        10\n    Bonus := if (Overtime?) then 9 else if (Clean?) then 5 else 2\n    RankPts + Bonus\n\nSelectTier(A:int, B:int)<transacts>:int =\n    var Staged:int = 1\n    if:\n        set Staged = 99\n        A > 10\n    then:\n        Staged\n    else if:\n        set Staged = 50\n        B > 5\n    then:\n        Staged\n    else:\n        Staged\n\nMain()<transacts>:int =\n    C1 := Classify(120, true, false)\n    C2 := Classify(60, false, true)\n    C3 := Classify(10, false, false)\n    C4 := Classify(-5, true, true)\n    T1 := SelectTier(2, 8)\n    T2 := SelectTier(2, 1)\n    var DecOk:int = 0\n    if (true? or false? and false?):\n        set DecOk += 1\n    if (not (1 < 5 < 3)):\n        set DecOk += 1\n    if (true? or (Floor(1 / 0) = 0)):\n        set DecOk += 1\n    var Trace:int = 0\n    block:\n        defer:\n            set Trace = Trace * 10 + 1\n        defer:\n            set Trace = Trace * 10 + 2\n        set Trace = Trace * 10 + 9\n    (C1 + C2 + C3 + C4 + T1 + T2 + DecOk) * 1000 + Trace\n\nPrint(\"{Main()}\")\n"
  },
  {
    "id": "intro-07",
    "group": "Tutorials",
    "course": "intro-verse",
    "name": "07-loops-for-case.verse",
    "label": "07 · Loops, For & Case",
    "video": "https://www.youtube.com/watch?v=gaJr5kEMD8U",
    "source": "# 07 · Loops, For & Case\n# Independent exercise inspired by Epic Games' course.\n# Lesson: https://www.youtube.com/watch?v=gaJr5kEMD8U\n\nphase := enum:\n    Start\n    Turn\n    Finish\n\nPhaseCode(P:phase):int =\n    case (P):\n        phase.Start => 1\n        phase.Turn => 2\n        phase.Finish => 3\n\nMain()<suspends>:void =\n    var Sec:int = 3\n    loop:\n        Print(\"{Sec}\")\n        set Sec -= 1\n        if (Sec = 0):\n            break\n    Print(\"Launch\")\n    Pairs := for (I := 1..3, J := 1..2, I <> J):\n        I * 10 + J\n    var PairSum:int = 0\n    for (Idx -> Val : Pairs):\n        set PairSum += Idx * 100 + Val\n    NegSq := for (K := -2..2):\n        K * K\n    var NegSum:int = 0\n    for (V : NegSq):\n        set NegSum += V\n    Delta:int = -1\n    Dir := case (Delta):\n        -1 => \"down\"\n        0 => \"flat\"\n        1 => \"up\"\n        _ => \"other\"\n    Mark:char = 'R'\n    Side := case (Mark):\n        'L' => \"left\"\n        'R' => \"right\"\n        _ => \"none\"\n    Flag:logic = true\n    FlagNum := case (Flag):\n        true => 1\n        false => 0\n        _ => -1\n    var Matched:int = 0\n    Probe:int = 2\n    if:\n        Hit := case (Probe):\n            1 => 10\n            2 => 20\n    then:\n        set Matched = Hit\n    Print(\"pairs={Pairs.Length},{PairSum} neg={NegSum} dir={Dir} side={Side} flag={FlagNum} phase={PhaseCode(phase.Turn)} hit={Matched}\")\n\nMain()\n"
  }
];
