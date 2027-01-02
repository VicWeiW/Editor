import { NodeSpec} from "prosemirror-model";
export const Paragraph={
    group:"InlineNodes",
    content:"inline*",
    toDOM(){
        return ["div",{
            class:"InlineNodes",
            "data-node-type":"Paragraph"
        },["p",{
            class:"InlineContent",
            "data-editable":''
        },0]]
    },
    parseDOM:[
        {
            tag:"div[data-node-type='Paragraph']",
            contentElement:'[data-editable]'
        },
        {
            tag:"p",
            priority:200,
            getAttrs: element => element.textContent?.trim() ? {} : false
        }
    ]


}satisfies NodeSpec