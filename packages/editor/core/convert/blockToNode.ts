import { Node as PMNode, Schema } from "prosemirror-model"
import type { Block, InlineContent } from "../types/Block"
import { createId } from "../plugins/uniqueId"

//props 里值为 null/undefined 的键不写进 attrs,否则 toDOM 会把 "undefined" 输出到标签上
function pickDefined(source: Record<string, any> | undefined): Record<string, any> {
    const result: Record<string, any> = {}
    if (!source) return result
    for (const key of Object.keys(source)) {
        const value = source[key]
        if (value !== null && value !== undefined) {
            result[key] = value
        }
    }
    return result
}

//InlineContent[] -> text 节点数组
//styles 目前还没有对应的 mark 定义,先忽略;等 mark 就位后在这里做 styles -> marks 的映射
function inlineToTextNodes(schema: Schema, content: InlineContent[] | undefined): PMNode[] {
    const nodes: PMNode[] = []
    for (const item of content ?? []) {
        if (!item.text) continue
        nodes.push(schema.text(item.text))
    }
    return nodes
}

//一个 Block = 一个 BlockContainer + 里面的行内节点 + 可选的 BlockGroup 子容器
export function blockToNode(block: Block, schema: Schema): PMNode {
    const inlineType = schema.nodes[block.type]
    if (!inlineType) {
        throw new Error(`[blockToNode] unknown block type: ${block.type}`)
    }

    const inlineNode = inlineType.create(
        pickDefined(block.props),
        inlineToTextNodes(schema, block.content),
    )

    const childNodes = (block.children ?? []).map((child) => blockToNode(child, schema))
    const containerContent: PMNode[] = [inlineNode]
    if (childNodes.length > 0) {
        containerContent.push(schema.nodes.BlockGroup.create(null, childNodes))
    }

    return schema.nodes.BlockContainer.create(
        //新块在这里就拿到 id,不要依赖 uniqueId 插件兜底
        { id: block.id || createId() },
        containerContent,
    )
}
