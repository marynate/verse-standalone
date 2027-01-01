import {courseExamples,courses} from './tutorials.js';
export {courses};

export const examples=[
 {id:'hello',group:'Basics',name:'hello.verse',source:'Print("Hello, Verse!")\n'},
 {id:'values',group:'Basics',name:'values.verse',source:'Name:string = "Verse"\nCount:int = 19\nPrint("{Name} {Count}")\n'},
 {id:'arithmetic',group:'Basics',name:'arithmetic.verse',source:'A:int = 7\nB:int = 5\nPrint("Total: {A + B}")\n'},
 {id:'functions',group:'Basics',name:'functions.verse',source:'Twice(X:int):int = X * 2\nblock:\n    Print("{Twice(21)}")\n'},
 {id:'lookup',group:'Failure & Effects',name:'failure-context.verse',source:'Numbers:[]int = array{4, 8, 15}\nif (Value := Numbers[1]):\n    Print("Found: {Value}")\nelse:\n    Print("Not found")\n'},
 {id:'rollback',group:'Failure & Effects',name:'rollback.verse',source:'block:\n    var X:int = 7\n    var A:[]int = array{10,20}\n    if:\n        set X = 99\n        set A[0] = 88\n        false?\n    then:\n        Print("unexpected")\n    else:\n        if (Y := A[0]):\n            Print("{X+Y}")\n'},
 {id:'sync',group:'Concurrency',name:'sync.verse',source:'Worker(N:int)<suspends>:int =\n    Yield()\n    N\nRun()<suspends>:void =\n    R := sync:\n        Worker(20)\n        Worker(22)\n    Print("{R(0)+R(1)}")\nRun()\n'},
 {id:'error',group:'Diagnostics',name:'invalid-type.verse',source:'Count:int = "not an integer"\nPrint("{Count}")\n'},
 ...courseExamples
];
