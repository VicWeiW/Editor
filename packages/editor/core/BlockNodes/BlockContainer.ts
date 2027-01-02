import { NodeSpec } from "prosemirror-model";
export const BlockContainer ={
    content:"InlineNodes BlockGroup?",
    attrs:{
      id:{
        default:null
      }  
    },
    toDOM(node){
        return["div",{
            class:"BlockContainer",
            "data-node-type":"BlockContainer",
            "data-id":node.attrs.id
        },0]
    },
    parseDOM:[
        {tag:"div[data-node-type='BlockContainer']",
        getAttrs:(element)=>{
            return {id:element.getAttribute("data-id")}
        }

        }
    ]
}satisfies NodeSpec
