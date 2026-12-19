import test from 'node:test';
import assert from 'node:assert/strict';
import {addTile,mergeLine,move2048,sudokuConflicts,toggleLights,winner} from './core.mjs';

test('2048 merges each tile at most once and respects direction',()=>{assert.deepEqual(mergeLine([2,2,2,2]),{line:[4,4,0,0],score:8});const board=[2,0,2,2,...Array(12).fill(0)];const result=move2048(board,'right');assert.deepEqual(result.board.slice(0,4),[0,0,2,4]);assert.equal(result.score,4);assert.deepEqual(board.slice(0,4),[2,0,2,2]);assert.equal(addTile(Array(16).fill(0),()=>0)[0],2);});
test('Sudoku catches row, column and box conflicts',()=>{const board=Array(81).fill(0);board[0]=3;board[10]=3;board[20]=4;board[29]=4;assert.deepEqual([...sudokuConflicts(board)].sort((a,b)=>a-b),[0,10,20,29]);board[10]=0;board[29]=0;assert.equal(sudokuConflicts(board).size,0);});
test('Lights out toggles only orthogonal neighbours and is reversible',()=>{const start=Array(25).fill(false);const next=toggleLights(start,0);assert.deepEqual(next.map((v,i)=>v?i:null).filter(v=>v!==null),[0,1,5]);assert.deepEqual(toggleLights(next,0),start);});
test('strategy winner detects lines without wrapping',()=>{assert.equal(winner(['X','','','', 'X','','','','X'],3,3),'X');assert.equal(winner(['','','X','X','','','','X',''],3,3),null);});
