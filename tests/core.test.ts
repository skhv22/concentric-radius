import {describe, expect, it} from 'vitest';
import {deriveRadii, normalizeRadii, resolveCorner, resolveLength, type Radii} from '../src/core.js';
const uniform = (x:number,y=x):Radii => ({tl:{x,y},tr:{x,y},br:{x,y},bl:{x,y}});
const box = {width:100,height:80};
describe('radius math',()=>{
  it('subtracts the correct physical edges and clamps square corners',()=>{
    expect(deriveRadii(uniform(24),box,box,{left:4,top:8,right:12,bottom:24})).toEqual({
      tl:{x:20,y:16},tr:{x:12,y:16},br:{x:0,y:0},bl:{x:0,y:0}
    });
  });
  it('normalizes all axes by the limiting edge and resolves percentages independently',()=>{
    expect(normalizeRadii(uniform(100),box)).toEqual(uniform(40));
    expect(resolveCorner('50%',box)).toEqual({x:50,y:40});
    expect(deriveRadii(uniform(100),box,{width:20,height:20},{left:0,right:0,top:0,bottom:0})).toEqual(uniform(10));
  });
  it('supports simple calc, preserves fractions, and rejects unsafe inputs',()=>{
    expect(resolveLength('calc(50% - 4.5px)',100)).toBe(45.5);
    expect(resolveLength('min(5px, 10%)',100)).toBeNull();
    expect(resolveLength('calc(1px * 2)',100)).toBeNull();
    expect(()=>normalizeRadii(uniform(NaN),box)).toThrow();
    expect(()=>normalizeRadii(uniform(1),{width:0,height:1})).toThrow();
  });
  it('maintains overlap invariants for asymmetric radii',()=>{
    for(let i=1;i<100;i++){
      const r=normalizeRadii({tl:{x:i*3,y:i},tr:{x:i,y:i*2},br:{x:i*5,y:i*3},bl:{x:i*2,y:i*4}},box);
      expect(r.tl.x+r.tr.x).toBeLessThanOrEqual(100.000001);
      expect(r.bl.x+r.br.x).toBeLessThanOrEqual(100.000001);
      expect(r.tl.y+r.bl.y).toBeLessThanOrEqual(80.000001);
      expect(r.tr.y+r.br.y).toBeLessThanOrEqual(80.000001);
    }
  });
});
