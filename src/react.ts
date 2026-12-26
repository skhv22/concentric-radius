import {useCallback,useEffect,useLayoutEffect,useState} from 'react';
import {attachAutoRadius,type AutoRadiusOptions} from './dom.js';
const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
/** Attach to the returned callback ref; options are compared by their individual values. */
export function useAutoRadius<T extends HTMLElement = HTMLElement>(options:AutoRadiusOptions={}): (node:T|null)=>void {
  const [node,setNode]=useState<T|null>(null);
  const ref=useCallback((element:T|null)=>setNode(element),[]);
  const {mode,strategy,source,minRadius,observe,debug,epsilon}=options;
  useClientLayoutEffect(()=>node?attachAutoRadius(node,{mode,strategy,source,minRadius,observe,debug,epsilon}):undefined,[node,mode,strategy,source,minRadius,observe,debug,epsilon]);
  return ref;
}
