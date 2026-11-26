const KEY='godbox-detailed-sprites-v1';
export const saveGame=d=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}};
export const loadGame=()=>{try{const r=localStorage.getItem(KEY);return r?JSON.parse(r):null}catch(e){return null}};
export const clearSave=()=>localStorage.removeItem(KEY);
export const hasSave=()=>Boolean(localStorage.getItem(KEY));