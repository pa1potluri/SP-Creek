import {makeSolidResident} from './solid-residents.js';

const faceMode=new URLSearchParams(location.search).get('characterFaces');
export const profilesEnabled=faceMode!=='original';
const profiles=new Map();let nextResident=0;
if(profilesEnabled){
 try{
  const response=await fetch(new URL('../assets/characters/pipeline-game/manifest.json',import.meta.url));if(!response.ok)throw Error('Profile manifest unavailable');
  const manifest=await response.json();
  for(const entry of manifest.profiles)if(entry.representation==='solid')profiles.set(entry.id,entry);
 }catch(error){console.warn('Approved residents unavailable; keeping code-built heads:',error.message);}
}
const residentIds=['town-101','town-202','town-303','town-404','town-505','town-606','town-700','town-701','town-702','town-703','town-704','town-705'];
export function selectCharacterProfile(outfit){
 if(!profilesEnabled||outfit.kidRole||outfit.ghost)return null;
 const id=outfit.pipelineProfile||residentIds[(nextResident++)%residentIds.length];return profiles.has(id)?id:null;
}
export function profileSkin(id){const skin=profiles.get(id)?.skin;return skin?`rgb(${skin.join(',')})`:null;}
export function attachCharacterProfile(person,id){
 const profile=profiles.get(id);if(!profile)return;
 for(const child of person.head.children)child.visible=false;
 const head=makeSolidResident(profile.profile);person.head.add(head);person.pipelineProfile=id;person.pipelineHead=head;
}
