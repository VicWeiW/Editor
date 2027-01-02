import { Node as PMNode, Schema } from "prosemirror-model"
import { EditorState, Transaction } from "prosemirror-state"
import { createSchema } from "./schema/createSchema"
import { builtinPlugins } from "./plugins"
import { blockToNode } from "./convert/blockToNode"
import { nodeToBlock } from "./convert/nodeToBlock"
import { EventEmitter } from "./EventEmitter"
import type { Block } from "./types/Block"
import type { EditorOptions } from "./types/EditorOptions"

export type EditorEvents = {
    change: { editor: Editor; transaction: Transaction }
    selectionChange: { editor: Editor; transaction: Transaction }
}

export type TextCursorPosition = {
    block: Block
    prevBlock?: Block
    nextBlock?: Block
}

//空文档兜底:doc 的 content 是 BlockGroup(要求 BlockContainer+),不能是空数组
const EMPTY_BLOCK: Block = {
    id: "",
    type: "Paragraph",
    props: {},
    content: [],
    children: [],
}

export class Editor {
    readonly schema: Schema
    private emitter = new EventEmitter<EditorEvents>()
    private editable: boolean
    private _state!: EditorState

    constructor(options: EditorOptions = {}) {
        this.schema = createSchema(options.schema)
        this.editable = options.editable ?? true

        const initialBlocks = options.initialContent?.length ? options.initialContent : [EMPTY_BLOCK]
        const doc = this.schema.nodes.doc.create(
            null,
            //id 由 blockToNode 生成,所以初始内容不依赖 uniqueId 插件兜底
            this.schema.nodes.BlockGroup.create(
                null,
                initialBlocks.map((block) => blockToNode(block, this.schema)),
            ),
        )

        //内置插件在前,外部插件在后:外部插件可以覆盖同 key 的内置行为
        const factories = [...builtinPlugins, ...(options.extraPlugins ?? [])]
        //注意顺序:插件工厂能拿到 editor,但此时 state 还不存在
        const plugins = factories.map((factory) => factory(this))

        this._state = EditorState.create({
            doc,
            schema: this.schema,
            plugins,
        })
    }

    //仅供内部和命令函数使用,不对外导出
    get state(): EditorState {
        return this._state
    }

    get isEditable(): boolean {
        return this.editable
    }

    //整篇文档,对外只有 Block[] 这一种形态
    //每次调用都重新从 state 拆一遍,不缓存:缓存会在协同和增量渲染下失效
    //外部改这个数组不会影响内部,因为 nodeToBlock 每次都造新对象
    get document(): Block[] {
        const blocks: Block[] = []
        this.state.doc.forEach((child) => {
            if (child.type.name !== "BlockGroup") return
            child.forEach((container) => {
                blocks.push(nodeToBlock(container))
            })
        })
        return blocks
    }

    //按 id 找块,找不到返回 undefined 而不是抛错
    getBlock(id: string): Block | undefined {
        let target: PMNode | undefined
        this.state.doc.descendants((node) => {
            if (target) return false
            if (node.type.name === "BlockContainer" && node.attrs.id === id) {
                target = node
                return false
            }
            return true
        })
        return target ? nodeToBlock(target) : undefined
    }

    //光标处生效的行内样式
    //Ctrl+A 是全选(AllSelection),此时 $from.marks() 恒为空,返回空对象
    getActiveStyles(): Record<string, boolean> {
        const { selection, storedMarks } = this.state
        //光标停在行内节点末尾时 $from.marks() 是空的,但接下来输入的字会带上 storedMarks
        const marks = storedMarks ?? selection.$from.marks()
        const styles: Record<string, boolean> = {}
        for (const mark of marks) {
            styles[mark.type.name] = true
        }
        return styles
    }

    //光标所在块以及它的前后兄弟块
    getTextCursorPosition(): TextCursorPosition | undefined {
        const { $from } = this.state.selection

        let containerDepth = -1
        for (let depth = $from.depth; depth > 0; depth--) {
            if ($from.node(depth).type.name === "BlockContainer") {
                containerDepth = depth
                break
            }
        }
        //全选或光标不在任何块里
        if (containerDepth < 0) return undefined

        const container = $from.node(containerDepth)
        const parent = $from.node(containerDepth - 1)
        const index = $from.index(containerDepth - 1)

        return {
            block: nodeToBlock(container),
            prevBlock: index > 0 ? nodeToBlock(parent.child(index - 1)) : undefined,
            nextBlock: index < parent.childCount - 1 ? nodeToBlock(parent.child(index + 1)) : undefined,
        }
    }

    //所有写操作的唯一出口
    //返回 false 表示这次事务没有被应用(只读拦截,或者事务本身什么都没改)
    applyTransaction(tr: Transaction, options?: { bypassReadonly?: boolean }): boolean {
        if (!this.editable && !options?.bypassReadonly) {
            return false
        }
        if (!tr.docChanged && !tr.selectionSet) {
            return false
        }

        this._state = this._state.apply(tr)

        if (tr.docChanged) {
            this.emitter.emit("change", { editor: this, transaction: tr })
        }
        if (tr.docChanged || tr.selectionSet) {
            this.emitter.emit("selectionChange", { editor: this, transaction: tr })
        }
        return true
    }

    //订阅文档变化,返回取消订阅的函数
    onChange(callback: (editor: Editor, transaction: Transaction) => void): () => void {
        return this.emitter.on("change", ({ editor, transaction }) => {
            callback(editor, transaction)
        })
    }

    //订阅选区变化:光标移动、文档变化都算
    onSelectionChange(callback: (editor: Editor, transaction: Transaction) => void): () => void {
        return this.emitter.on("selectionChange", ({ editor, transaction }) => {
            callback(editor, transaction)
        })
    }

    //命令函数和 view 都从这里拿事务,保证事务一定基于当前 state
    createTransaction(): Transaction {
        return this._state.tr
    }

    //给 view 用的回调桩,只转发,不允许在这里再回调自己
    dispatchTransaction(tr: Transaction): void {
        this.applyTransaction(tr)
    }
}
