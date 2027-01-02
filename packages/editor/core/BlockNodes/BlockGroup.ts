import { NodeSpec } from "prosemirror-model";
export const BlockGroup ={
    content:"BlockContainer+",
    toDOM(){
        return ["div",{class:"BlockGroup",
            "data-node-type":"BlockGroup"
        },0]
    },
    parseDOM:[
        {tag:"div[data-node-type='BlockGroup']"}
    ]
}satisfies NodeSpec