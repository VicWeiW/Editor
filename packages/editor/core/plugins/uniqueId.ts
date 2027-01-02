//这个文件的目的是给每一个块补一个稳定不变的id

import { Plugin,PluginKey} from "prosemirror-state"

//生成一个唯一的key😌
export const uniqueIdPluginKey = new PluginKey("uniqueId");

//生成一个唯一不重复的id
export function createId(): string {
  const cryptoObj = globalThis.crypto as Crypto | undefined

  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID()
  }

  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

//生成一个插件,这个插件用于给container加id
export function uniqueId(){
    return new Plugin({
        key:uniqueIdPluginKey,
         appendTransaction(transactions, _oldState, newState){
            const docChanged=transactions.some((tr)=>(tr.docChanged))
            if(!docChanged){
                return 
            }
            const seen=new Set<string>();
            const tr=newState.tr
            let changed=false;
            newState.doc.descendants((node,pos)=>{
                if(node.type.name!=="BlockContainer"){
                    return true
                }
                const id=node.attrs.id as null|string;
                let nextId = id
                if(!nextId){
                    //没有 id:本地补一个随机 id,并避开已出现过的
                    do{
                        nextId = createId()
                    }while(seen.has(nextId))
                }else if(seen.has(nextId)){
                    //id 重复:协同下每个端都会跑到这里,新 id 必须可预测,
                    //否则两端给同一个块写入不同的值,合并后文档不一致
                    let n = 2
                    while(seen.has(`${nextId}-${n}`)){
                        n++
                    }
                    nextId = `${nextId}-${n}`
                }
                seen.add(nextId)
                if(nextId !== id){
                    tr.setNodeMarkup(pos, undefined, { ...node.attrs, id: nextId })
                    changed = true
                }
                 return true
            })
                return changed?tr:null
         }
    })
}