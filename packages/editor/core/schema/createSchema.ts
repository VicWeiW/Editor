import { NodeSpec, Schema } from "prosemirror-model";
import { blockSpecs } from "./blockSpecs";

export function createSchema(extraNodes?:Record<string,NodeSpec>):Schema{
    const nodes={
        ...blockSpecs,
        ...extraNodes,
        text: { group: "inline" },
        
    }
    return new Schema({
        nodes
    })

}