import { Node as PMNode } from "prosemirror-model"
import type { Block, InlineContent } from "../types/Block"

//BlockContainer 内的行内节点的 attrs 平铺成 props
function attrsToProps(attrs: Record<string, any>): Block["props"] {
    const props: Record<string, any> = {}
    for (const key of Object.keys(attrs)) {
        const value = attrs[key]
        if (value !== null && value !== undefined) {
            props[key] = value
        }
    }
    return props
}

//行内节点的子节点 -> InlineContent[]
//marks 目前还没有定义,styles 先给空对象;标记同上的 TODO,等 mark 就位后在这里做 marks -> styles 的映射
function textNodesToInline(node: PMNode): InlineContent[] {
    const content: InlineContent[] = []
    node.forEach((child) => {
        if (child.isText && child.text) {
            content.push({ type: "text", text: child.text, styles: {} })
        }
    })
    return content
}

//输入必须是一个 BlockContainer 节点
export function nodeToBlock(node: PMNode): Block {
    if (node.type.name !== "BlockContainer") {
        throw new Error(`[nodeToBlock] expect BlockContainer, got ${node.type.name}`)
    }

    //content 是 "InlineNodes BlockGroup?",第一个子节点必然是行内节点
    const inlineNode = node.firstChild
    if (!inlineNode) {
        throw new Error("[nodeToBlock] BlockContainer has no inline node")
    }

    //子块按类型找 BlockGroup,不要按位置取,以后容器里多一样东西就会错位
    const children: Block[] = []
    node.forEach((child) => {
        if (child.type.name !== "BlockGroup") return
        child.forEach((container) => {
            children.push(nodeToBlock(container))
        })
    })

    return {
        id: node.attrs.id as string,
        type: inlineNode.type.name as Block["type"],
        props: attrsToProps(inlineNode.attrs),
        content: textNodesToInline(inlineNode),
        children,
    }
}
